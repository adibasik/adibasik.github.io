import unittest
import tempfile
from pathlib import Path
from order_bot import Shop


class BotTests(unittest.TestCase):
    def setUp(self):
        self.shop = Shop(":memory:", (20, 30))
        self.db = self.shop.db
        self.addCleanup(self.db.close)
        self.n = 0

    def send(self, key, uid=10, repeat=False):
        if not repeat:
            self.n += 1
        msg = {"chat": {"type": "private", "id": uid}, "from": {"id": uid}}
        update = {"update_id": self.n}
        if key.startswith("/"):
            update["message"] = dict(msg, text=key)
        else:
            update["callback_query"] = {"message": msg, "data": key, "from": {"id": uid}}
        self.shop.receive(update)

    def draft(self):
        self.send("/start")
        ref = self.db.execute("SELECT ref FROM drafts").fetchone()[0]
        for action in ("p1", "b1", "t2"):
            self.send(ref + ":" + action)
        return ref + ":yes"

    def test_owner_and_excel(self):
        from openpyxl import load_workbook
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "report.xlsx"
            self.shop = Shop(":memory:", (20, 30), 40, path)
            self.db = self.shop.db
            self.addCleanup(self.db.close)
            key = self.draft()
            self.send(key)
            self.send(key, repeat=True)
            self.shop.sync_excel()
            def rows():
                book = load_workbook(path)
                result = list(book["Заказы"].values)
                book.close()
                return result
            self.assertEqual(len(rows()), 2)
            self.assertEqual(rows()[1][:4], (1, "Пионовый", 3900, "Новый"))
            self.send("order:1:1", 40)
            self.send("order:1:1", 30)
            self.send("order:1:2", 30)
            self.shop.sync_excel()
            self.assertEqual(rows()[1][3], "Готов")
            sent = []
            self.shop.flush(lambda name, payload: sent.append(payload))
            owner = [r for r in sent if r["chat_id"] == 40]
            self.assertEqual(len(owner), 2)
            self.assertIn("Новый заказ №1", owner[0]["text"])
            self.assertNotIn("reply_markup", owner[0])
            self.assertIn("недоступно", owner[1]["text"])

    def test_duplicates_and_permissions(self):
        key = self.draft()
        self.send(key, 99)
        self.assertFalse(self.db.execute("SELECT * FROM orders").fetchall())
        self.send(key)
        self.send(key, repeat=True)
        self.send(key)
        rows = self.db.execute("SELECT * FROM orders").fetchall()
        self.assertEqual(len(rows), 1)
        self.assertEqual((rows[0]["price"], rows[0]["manager"]), (3900, 30))
        self.send("order:1:1", 20)
        self.send("order:1:2", 30)
        self.assertEqual(self.db.execute("SELECT status FROM orders").fetchone()[0], 0)
        self.send("order:1:1", 30)
        self.send("order:1:2", 30)
        self.send("order:1:3", 30)
        self.assertEqual([r[0] for r in self.db.execute("SELECT status FROM events")], [0, 1, 2])

    def test_cancel_and_delivery(self):
        self.send(self.draft())
        self.send("order:1:3", 30)
        self.send("order:1:1", 30)
        self.send("/my")
        self.send("/orders", 30)
        sent = []
        self.shop.flush(lambda name, payload: sent.append(payload))
        self.assertTrue(any("Отменён" in r["text"] and r["chat_id"] == 10 for r in sent))
        self.assertEqual(sent[-1]["text"], "Заказов пока нет. Новый заказ — /start")

    def test_queue_and_expired_buttons(self):
        key = self.draft()
        self.send("/start")
        self.send(key)
        self.assertFalse(self.db.execute("SELECT * FROM orders").fetchall())
        def offline(*_):
            raise OSError()
        self.shop.flush(offline)
        self.assertEqual(self.db.execute("SELECT min(tries) FROM outbox").fetchone()[0], 1)
        self.db.execute("UPDATE outbox SET retry_at=0")
        self.shop.flush(lambda *_: None)
        self.assertFalse(self.db.execute("SELECT * FROM outbox").fetchall())


if __name__ == "__main__":
    unittest.main()
