"""Order Desk. Python 3.11+, SQLite and Telegram Bot API long polling."""
import datetime as dt
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import tempfile
import time
from urllib import request, error

ITEMS = (("Полевой", 2400), ("Пионовый", 3900), ("Цитрус", 3100))
BRANCHES = ("На Садовой", "У парка")
SLOTS = ("10:00", "13:00", "17:00")
STATES = ("Новый", "В работе", "Готов", "Отменён")
LOCAL = dt.timezone(dt.timedelta(hours=3))


class Shop:
    def __init__(self, path, managers, owner=None, workbook=None):
        self.managers = managers
        self.owner = owner
        self.workbook = Path(workbook) if workbook else None
        self.dirty = bool(workbook)
        if self.workbook:
            if self.workbook.suffix.lower() != ".xlsx":
                raise ValueError("ORDER_XLSX должен указывать на файл .xlsx")
            from openpyxl import Workbook
            self.make_book = Workbook
        self.db = sqlite3.connect(path)
        self.db.row_factory = sqlite3.Row
        self.db.executescript("""
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS drafts(
          customer INTEGER PRIMARY KEY, ref TEXT UNIQUE, product INTEGER,
          branch INTEGER, slot INTEGER, pickup TEXT);
        CREATE TABLE IF NOT EXISTS orders(
          id INTEGER PRIMARY KEY, ref TEXT UNIQUE, customer INTEGER NOT NULL,
          manager INTEGER NOT NULL, bouquet TEXT, price INTEGER, branch TEXT,
          pickup TEXT, status INTEGER CHECK(status BETWEEN 0 AND 3) DEFAULT 0,
          created TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS events(
          id INTEGER PRIMARY KEY, order_id INTEGER, status INTEGER, actor INTEGER,
          created TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS processed(update_id INTEGER PRIMARY KEY,
          created TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS outbox(id INTEGER PRIMARY KEY, payload TEXT,
          retry_at INTEGER DEFAULT 0, tries INTEGER DEFAULT 0);
        """)

    def send(self, chat, text, buttons=()):
        payload = dict(chat_id=chat, text=text)
        if buttons:
            payload["reply_markup"] = {"inline_keyboard": [
                [{"text": title, "callback_data": value}] for title, value in buttons
            ]}
        self.db.execute("INSERT INTO outbox(payload) VALUES (?)", (json.dumps(payload),))

    def start(self, uid):
        ref = secrets.token_hex(6)
        self.db.execute("INSERT OR REPLACE INTO drafts(customer,ref) VALUES (?,?)", (uid, ref))
        self.send(uid, "Мастерская «Лист». Какой букет собрать на завтра?", [
            (f"{name} · {price} ₽", f"{ref}:p{i}") for i, (name, price) in enumerate(ITEMS)
        ])

    def show(self, uid, row, staff=False):
        status, oid = row["status"], row["id"]
        buttons = []
        if staff and status < 2:
            label = ("Взять в работу", "Букет готов")[status]
            buttons = [(label, f"order:{oid}:{status + 1}"), ("Отменить", f"order:{oid}:3")]
        elif not staff:
            buttons = [("Новый заказ", "new")]
        self.send(uid, f"№{oid} · {STATES[status]}\n{row['bouquet']} · {row['price']} ₽\n"
                       f"Самовывоз · {row['branch']} · {row['pickup']}", buttons)

    def event(self, row, uid):
        self.db.execute("INSERT INTO events(order_id,status,actor) VALUES (?,?,?)",
                        (row["id"], row["status"], uid))
        self.show(row["customer"], row)
        self.show(row["manager"], row, True)
        if self.owner and self.owner != row["manager"] and row["status"] == 0:
            self.send(self.owner, f"Новый заказ №{row['id']} · {row['bouquet']} · {row['price']} ₽\n"
                                 f"Самовывоз · {row['branch']} · {row['pickup']}")
        self.dirty = bool(self.workbook)

    def sync_excel(self):
        """Rebuild the report from committed data. Retry if Excel holds a lock."""
        if not self.dirty:
            return
        from openpyxl.styles import Font, PatternFill
        book = self.make_book()
        sheet = book.active
        sheet.title = "Заказы"
        sheet.append(["№", "Букет", "Сумма, ₽", "Статус", "Филиал", "Самовывоз"])
        for cell, width in zip(sheet[1], (10, 20, 15, 16, 20, 28)):
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill("solid", fgColor="156444")
            sheet.column_dimensions[cell.column_letter].width = width
        for row in self.db.execute("SELECT id,bouquet,price,status,branch,pickup FROM orders ORDER BY id"):
            sheet.append([row["id"], row["bouquet"], row["price"], STATES[row["status"]],
                          row["branch"], row["pickup"]])
        sheet.freeze_panes = "A2"
        sheet.auto_filter.ref = sheet.dimensions
        tmp = None
        try:
            with tempfile.NamedTemporaryFile(dir=self.workbook.parent, suffix=".xlsx", delete=False) as handle:
                tmp = Path(handle.name)
            book.save(tmp)
            tmp.replace(self.workbook)
            self.dirty = False
        except OSError:
            print("Не удалось обновить Excel. Проверьте путь и закройте файл. Бот повторит запись.")
        finally:
            book.close()
            if tmp:
                tmp.unlink(missing_ok=True)

    def dispatch(self, uid, data, callback):
        if self.managers == (0, 0) and (callback or data != "/id"):
            self.send(uid, "Настройка мастерской. Для получения своего ID отправьте /id.")
            return
        if not callback:
            cmd = data.split("@")[0].strip()
            if cmd == "/id":
                self.send(uid, f"Ваш ID: {uid}")
            elif cmd in ("/orders", "/my"):
                staff = cmd == "/orders"
                if staff and uid not in self.managers:
                    self.send(uid, "Раздел доступен только флористу.")
                    return
                query = ("SELECT * FROM orders WHERE manager=? AND status<2 ORDER BY id LIMIT 10"
                         if staff else "SELECT * FROM orders WHERE customer=? ORDER BY id DESC LIMIT 5")
                rows = self.db.execute(query, (uid,)).fetchall()
                if not rows:
                    self.send(uid, "Заказов пока нет. Новый заказ — /start")
                for row in rows:
                    self.show(uid, row, staff)
            elif cmd == "/start":
                self.start(uid)
            else:
                self.send(uid, "Новый заказ — /start\nМои заказы — /my")
            return

        if data == "new":
            self.start(uid)
            return
        change = re.fullmatch(r"order:([0-9]{1,15}):([123])", data)
        if change:
            oid, target = map(int, change.groups())
            row = self.db.execute("""UPDATE orders SET status=? WHERE id=? AND manager=?
                        AND status<2 AND (status+1=? OR ?=3) RETURNING *""",
                        (target, oid, uid, target, target)).fetchone()
            if row:
                self.event(row, uid)
            else:
                self.send(uid, "Действие недоступно. Проверьте текущий статус.")
            return

        ref, _, key = data.partition(":")
        row = self.db.execute("SELECT * FROM drafts WHERE customer=? AND ref=?", (uid, ref)).fetchone()
        if not row:
            self.send(uid, "Эта кнопка устарела. Проверьте /my или начните заново /start.")
            return
        if row["product"] is None and key in ("p0", "p1", "p2"):
            self.db.execute("UPDATE drafts SET product=? WHERE ref=?", (int(key[1]), ref))
            self.send(uid, "Где заберёте букет?", [(s, f"{ref}:b{i}") for i, s in enumerate(BRANCHES)])
        elif row["product"] is not None and row["branch"] is None and key in ("b0", "b1"):
            self.db.execute("UPDATE drafts SET branch=? WHERE ref=?", (int(key[1]), ref))
            self.send(uid, "Время самовывоза", [(s, f"{ref}:t{i}") for i, s in enumerate(SLOTS)])
        elif row["branch"] is not None and row["slot"] is None and key in ("t0", "t1", "t2"):
            slot = int(key[1])
            date = (dt.datetime.now(LOCAL).date() + dt.timedelta(days=1)).isoformat()
            pickup = date + " " + SLOTS[slot]
            self.db.execute("UPDATE drafts SET slot=?,pickup=? WHERE ref=?", (slot, pickup, ref))
            name, price = ITEMS[row["product"]]
            self.send(uid, f"{name} · {price} ₽\n{BRANCHES[row['branch']]} · {pickup}",
                      [("Подтвердить заказ", ref + ":yes"), ("Начать заново", "new")])
        elif row["slot"] is not None and key == "yes":
            if dt.datetime.fromisoformat(row["pickup"]).replace(tzinfo=LOCAL) <= dt.datetime.now(LOCAL):
                self.send(uid, "Время получения прошло. Выберите новое время через /start.")
                return
            branch = row["branch"]
            result = self.db.execute("""INSERT INTO orders(ref,customer,manager,bouquet,price,branch,pickup)
                      VALUES (?,?,?,?,?,?,?) RETURNING *""",
                      (ref, uid, self.managers[branch], *ITEMS[row["product"]],
                       BRANCHES[branch], row["pickup"])).fetchone()
            self.db.execute("DELETE FROM drafts WHERE ref=?", (ref,))
            self.event(result, uid)
        else:
            self.send(uid, "Этот шаг уже пройден. Используйте последнюю кнопку или /start.")

    def receive(self, update):
        cb = update.get("callback_query")
        msg = cb.get("message", {}) if cb else update.get("message", {})
        chat = msg.get("chat", {})
        sender = (cb or msg).get("from", {}).get("id")
        if chat.get("type") != "private" or not sender or sender != chat.get("id"):
            return
        with self.db:
            if self.db.execute("INSERT OR IGNORE INTO processed(update_id) VALUES (?)",
                               (update["update_id"],)).rowcount:
                self.dispatch(sender, cb.get("data", "") if cb else msg.get("text", ""), bool(cb))

    def flush(self, api):
        pending = self.db.execute(
            "SELECT * FROM outbox WHERE tries<8 AND retry_at<=? ORDER BY id LIMIT 15",
            (int(time.time()),)).fetchall()
        for row in pending:
            with self.db:
                try:
                    api("sendMessage", json.loads(row["payload"]))
                except (OSError, ValueError, RuntimeError) as exc:
                    delay = min(3600, 10 * 2 ** row["tries"])
                    if isinstance(exc, error.HTTPError) and exc.code == 429:
                        delay = max(60, delay)
                    self.db.execute("UPDATE outbox SET tries=tries+1,retry_at=? WHERE id=?",
                                    (int(time.time()) + delay, row["id"]))
                    print("Сообщение в очереди повторной отправки", row["id"])
                else:
                    self.db.execute("DELETE FROM outbox WHERE id=?", (row["id"],))


def main():
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    if not token:
        from getpass import getpass
        token = getpass("Токен Telegram (ввод скрыт): ").strip()
    if not re.fullmatch(r"[0-9]+:[a-zA-Z0-9_-]+", token):
        raise SystemExit("Проверьте токен.")
    ids = os.environ.get("ORDER_MANAGERS", "").split(",")
    if ids != ["0", "0"] and (len(ids) != 2 or not all(i.strip().isdigit() and int(i) for i in ids)):
        raise SystemExit("Задайте ORDER_MANAGERS с двумя ID флористов через запятую.")
    path = Path(os.environ.get("ORDER_DB", "orders.sqlite3"))
    owner = os.environ.get("ORDER_OWNER", "").strip()
    if owner and (not owner.isdecimal() or int(owner) < 1):
        raise SystemExit("ORDER_OWNER должен содержать числовой ID владельца.")
    shop = Shop(path, tuple(map(int, ids)), int(owner) if owner else None, os.getenv("ORDER_XLSX"))

    def api(method, payload):
        req = request.Request("https://api.telegram.org/bot" + token + "/" + method,
                              data=json.dumps(payload).encode(),
                              headers={"Content-Type": "application/json"})
        with request.urlopen(req, timeout=40) as response:
            result = json.load(response)
        if not result.get("ok"):
            raise RuntimeError("Telegram API")
        return result["result"]

    offset = None
    while True:
        try:
            shop.sync_excel()
            shop.flush(api)
            args = {"timeout": 12, "allowed_updates": ["message", "callback_query"]}
            if offset is not None:
                args["offset"] = offset
            for update in api("getUpdates", args):
                shop.receive(update)
                offset = update["update_id"] + 1
                if "callback_query" in update:
                    try:
                        api("answerCallbackQuery", {"callback_query_id": update["callback_query"]["id"]})
                    except (OSError, ValueError, RuntimeError):
                        pass
        except error.HTTPError as exc:
            if exc.code in (401, 404, 409):
                raise SystemExit(f"Telegram HTTP {exc.code}. Проверьте токен, webhook и другие процессы.") from None
            time.sleep(10)
        except (OSError, ValueError, RuntimeError):
            print("Нет ответа API. Следующая попытка через 10 секунд.")
            time.sleep(10)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
