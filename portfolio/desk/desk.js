'use strict';
const $=q=>document.querySelector(q);
const all=q=>[...document.querySelectorAll(q)];
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const items=['Полевой','Пионовый','Цитрус'],prices=[2400,3900,3100];
const shops=['На Садовой','У парка'],florists=['Анна','Мария'];
const slots=['10:00','13:00','17:00'],states=['Новый','В работе','Готов','Отменён'];
const money=n=>n.toLocaleString('ru-RU')+' ₽';
const clock=t=>new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
const tomorrow=()=>{let d=new Date();d.setDate(d.getDate()+1);return d.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric'})};
const summary=o=>items[o.product]+' · '+money(prices[o.product]);
const pickup=o=>shops[o.branch]+', '+o.date+' в '+slots[o.slot];
function bouquet(i){
 const palette=[['#fffbef','#f9c727','#9198ff'],['#ff7192','#ffc8d2','#ef4366'],['#ff883e','#ffc029','#fff9ec']][i];
 let flowers='';
 [[-24,1,1],[24,-3,1],[0,-19,1],[13,10,.88],[-11,10,.92],[0,-2,1.08]].forEach(([x,y,r],j)=>{
 const color=palette[j%3];
 let petals=Array.from({length:9},(_,k)=>'<ellipse rx="5.6" ry="9.5" cy="-7" fill="'+color+'" transform="rotate('+(k*40)+')"/>').join('');
 flowers+='<g transform="translate('+x+' '+y+') scale('+r+')">'+petals+'<circle r="6" fill="'+(i===1?'#ba2c58':'#c27712')+'"/><circle r="3" fill="#ffdb59"/></g>'
 });
 return '<path fill="#196147" d="M0 50Q-12 30-45-24Q-20-20-7 11Q-19-9 10-45L13 5Q15-9 45-31Z"/><path fill="#a2c153" d="M0 54Q-12 33-49 10Q-28 1-13 18L-21-43Q-3-24 0 7Q20-31 34-32L18 17Q26 2 49 9Z"/><path fill="#fff9db" d="M-41 0 11 63 42-3Z"/>'+flowers+'<path d="M-37 14 12 61 24 30Z" fill="#fff5cd"/><path d="M38 10-17 42-7 63Z" fill="#e2bb8a"/><path d="M-8 39 9 44M1 43-16 60M1 43 23 55" stroke="#3758bf" fill="none" stroke-width="4"/>'
}
function illustration(){
 return '<svg viewBox="0 0 340 119" aria-hidden="true" style="background:#fbe2d2"><rect width="340" height="119" fill="#fbe2d2"/><path d="M0 80Q165 46 340 85v40H0" fill="#f2bc9e"/>'+[0,1,2].map((i)=>'<g transform="translate('+(60+i*110)+' 48) rotate('+((i-1)*11)+')">'+bouquet(i)+'</g>').join('')+'</svg>'
}
let orders=[],db,local=true;
function seed(){
 const data=[[2,0,1,0],[0,1,0,1],[1,1,2,2]];
 return data.map(([product,branch,slot,status],i)=>{
 const time=Date.now()-(i+1)*1800000;
 return {id:103-i,product,branch,slot,status,date:tomorrow(),sample:true,events:[{time,text:'Заказ добавлен в базу'},{time:time+1000,text:'Назначен флорист · '+florists[branch]},...Array.from({length:status},(_,s)=>({time:time+30000*(s+1),text:'Статус · '+states[s+1]}))]}
 })
}
function storageLabel(){
 $('#storage').textContent=local?'Демо · IndexedDB в браузере':'Демо · только в этой вкладке'
}
function persist(record){
 if(!db)return;
 try{
 const tx=db.transaction('orders','readwrite'),store=tx.objectStore('orders');
 if(record)store.put(record);else {store.clear();orders.forEach(o=>store.put(o))}
 tx.onabort=()=>{db=null;local=false;storageLabel()}
 }catch{db=null;local=false;storageLabel()}
}
async function load(){
 try{
 db=await new Promise((ok,fail)=>{
 const req=indexedDB.open('order-desk-demo',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('orders',{keyPath:'id'});
 req.onsuccess=()=>ok(req.result);req.onerror=fail;req.onblocked=fail
 });
 orders=await new Promise((ok,fail)=>{
 const req=db.transaction('orders').objectStore('orders').getAll();
 req.onsuccess=()=>ok(req.result.reverse());req.onerror=fail
 })
 }catch{local=false;db=null}
 if(!orders.length){orders=seed();persist()}
 storageLabel()
}
let draft={},active,stage=0,section='orders',filter='all',mode='manual',substep=0,track=0;
const chat=$('#history'),board=$('#board'),cursor=$('#cursor');
const hints=['Клиент выбирает букет в Telegram','Филиал определяет, кто получит заказ','Клиент выбирает время самовывоза','Подтверждение сохраняет заказ в базе','Флорист берёт заказ в работу','Флорист отмечает готовность букета','Бот сообщил клиенту о готовности'];
function guide(n,text){
 stage=n;$('#hint').textContent=text||hints[n];
 $('#stage').textContent='0'+Math.min(n+1,6)+' / 06';
 $('.bar i').style.width=Math.min(100,(n+1)*100/6)+'%'
}
function pane(view){
 $('main').dataset.view=view;
 all('[data-pane]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pane===view)));
 if(view==='client')chat.scrollTop=chat.scrollHeight
}
function message(text,mine=false,hero=false){
 let el=document.createElement('div');el.className='message'+(mine?' mine':'')+(hero?' greeting':'');
 const time='<time>'+clock(Date.now())+(mine?' ✓✓':'')+'</time>';
 if(hero)el.innerHTML=illustration()+'<div>'+text+time+'</div>';
 else{el.textContent=text;el.insertAdjacentHTML('beforeend',time)}
 chat.append(el);chat.scrollTop=chat.scrollHeight
}
function keys(choices){
 $('.keys')?.remove();
 let el=document.createElement('div');el.className='keys';
 for(let [action,label,price] of choices){
 const b=document.createElement('button');b.dataset.chat=action;b.textContent=label;
 if(price){let v=document.createElement('strong');v.textContent=money(price);b.append(v)}
 if(action==='yes')b.className='confirm';
 el.append(b)
 }
 chat.append(el);chat.scrollTop=chat.scrollHeight
}
function start(){
 draft={};guide(0);pane('client');
 chat.innerHTML='<div class="date">Сегодня</div>';
 message('<b>Добро пожаловать в «Лист»!</b>\nКакой букет собрать на завтра?',false,true);
 keys(items.map((n,i)=>['p'+i,n,prices[i]]))
}
function choose(k){
 $('.keys')?.remove();
 let i=Number(k[1]);
 if(k[0]==='p'){
  draft.product=i;message(items[i],true);message('Где тебе удобно забрать букет?');
  keys(shops.map((n,j)=>['b'+j,n]));guide(1)
 }else if(k[0]==='b'){
  draft.branch=i;message(shops[i],true);message('Выбери время на завтра.');
  keys(slots.map((n,j)=>['t'+j,n]));guide(2)
 }else if(k[0]==='t'){
  draft.slot=i;draft.date=tomorrow();message(slots[i],true);message('Проверим заказ?\n'+summary(draft)+'\n'+pickup(draft));
  keys([['yes','Подтвердить заказ'],['back','Начать заново']]);guide(3)
 }else if(k==='back'){start()}
 else if(k==='yes'&&stage===3){
  let time=Date.now();
  const o={...draft,id:orders[0].id+1,status:0,events:[{time,text:'Заказ добавлен в базу'},{time,text:'Назначен флорист · '+florists[draft.branch]},{time,text:'Подтверждение отправлено в чат'}]};
  orders.unshift(o);active=o.id;draft={};persist(o);
  message('Подтверждаю',true);message('Заказ №'+o.id+' оформлен. Флорист '+florists[o.branch]+' сообщит, когда он будет готов.');
  keys([['office','Открыть мастерскую →']]);section='orders';filter='all';render();guide(4)
 }else if(k==='office'){pane('office');section='orders';filter='all';active=orders[0].id;render()}
}
function change(o,status){
 if(!o||o.status>=2||(status!==3&&status!==o.status+1))return;
 o.status=status;
 const time=Date.now();
 o.events.push({time,text:'Статус · '+states[status]},{time,text:'Уведомление отправлено в чат'});
 persist(o);render();
 const texts=['','в работе. Флорист собирает букет.','готов! Самовывоз · '+pickup(o)+'.','отменён.'];
 if(!o.sample)message('Заказ №'+o.id+' '+texts[status]);
 if(o.id===orders[0].id&&stage>=4){
  guide(status===1?5:6,status===3?'Заказ отменён. Можно создать новый.':null);
  if(status>=2){$('.keys')?.remove();keys([['back','Заказать ещё']]);if(mode!=='auto')pane('client')}
 }
}
const badge=o=>'<span class="tag s'+o.status+'">'+states[o.status]+'</span>';
function orderCard(o){
 const selected=active===o.id;
 return `<article class="order ${selected?'active':''}"><button class="row" data-order="${o.id}" aria-expanded="${selected}"><span class="thumb" style="background:${['#e1edfb','#ffe5eb','#ffecd2'][o.product]}"><svg viewBox="-57 -51 114 119">${bouquet(o.product)}</svg></span>
 <span class="info">№${o.id} · ${items[o.product]}<small>${shops[o.branch]} · ${slots[o.slot]}${o.sample?' · Пример':''}</small></span>${badge(o)}</button>
 ${selected?`<div class="detail"><div class="line"><small>Самовывоз</small>${o.date} · ${slots[o.slot]}</div>
 <div class="line"><small>Флорист</small>${florists[o.branch]}</div><div class="line"><small>Сумма</small><b>${money(prices[o.product])}</b></div>
 ${o.status<2?`<div class="tools"><button class="primary" data-change="${o.status+1}">${o.status===0?'Взять в работу':'Букет готов'}</button><button class="cancel" data-change="3">Отменить</button></div>`:''}</div>`:''}</article>`
}
function render(){
 all('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===section)));
 const valid=orders.filter(o=>o.status!==3);
 if(section==='orders'){
 const shown=orders.filter(o=>filter==='all'||o.status===+filter);
 board.innerHTML=`<div class="stats"><div class="stat"><small>Новые</small><b>${valid.filter(o=>!o.status).length}</b></div><div class="stat"><small>В работе</small><b>${valid.filter(o=>o.status===1).length}</b></div><div class="stat"><small>Сумма заказов</small><b>${money(valid.reduce((s,o)=>s+prices[o.product],0))}</b></div></div>
 <div class="top"><h3>Заказы · ${shown.length}</h3><select aria-label="Статус заказа" id="filter"><option value="all">Все статусы</option>${states.map((s,i)=>'<option value="'+i+'" '+(String(i)===filter?'selected':'')+'>'+s+'</option>').join('')}</select></div>
 ${shown.map(orderCard).join('')||'<p class="hint">Заказов с таким статусом пока нет.</p>'}`;
 $('#filter').onchange=e=>{filter=e.target.value;render()};
 }else if(section==='db'){
 board.innerHTML=`<div class="top"><h3>База заказов · ${orders.length}</h3><button class="primary" id="export">${icon('exportIcon')} CSV</button></div>
 <p class="hint">Заказы хранятся ${local?'в IndexedDB этого браузера':'в памяти вкладки'}. Данные демо не отправляются в Telegram.</p>
 <input type="search" class="search" placeholder="Номер, букет, филиал или флорист" aria-label="Поиск по базе">
 <div class="dbWrap"><table><thead><tr><th>Номер</th><th>Букет</th><th>Статус</th><th>Сумма</th><th>Самовывоз</th><th>Флорист</th></tr></thead><tbody></tbody></table></div>`;
 const cells=o=>['№'+o.id,items[o.product],states[o.status],prices[o.product],pickup(o),florists[o.branch]];
 let results;
 $('.search').oninput=()=>{
  results=orders.filter(o=>cells(o).join(' ').toLowerCase().includes($('.search').value.toLowerCase().trim()));
  $('tbody').innerHTML=results.map(o=>'<tr>'+cells(o).map((v,i)=>'<td>'+(i===2?badge(o):v)+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="6">Совпадений нет</td></tr>';
  $('#export').disabled=!results.length
 };$('.search').oninput();
 $('#export').onclick=()=>{
  const text='\ufeffНомер;Букет;Статус;Сумма;Самовывоз;Флорист\r\n'+results.map(o=>cells(o).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));a.download='order-desk.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 }else{
 const events=orders.flatMap(o=>o.events.map((e,i)=>({...e,i,o}))).sort((a,b)=>b.time-a.time||b.i-a.i);
 board.innerHTML='<h3>История действий</h3><p class="hint">Филиал определяет флориста. При смене статуса бот уведомляет клиента.</p>'+events.map(({time,text,o})=>`<div class="log">${icon(text.includes('базу')?'db':'bolt')}<div class="info">${text}<small>№${o.id} · ${items[o.product]}${o.sample?' · Пример':''}</small></div><time>${clock(time)}</time></div>`).join('')
 }
 board.scrollTop=0
}
function control(state){
 mode=state;track++;cursor.hidden=true;
 all('.aim').forEach(el=>el.classList.remove('aim'));
 $('#tour').innerHTML=icon(mode==='auto'?'pause':'play')+'<span>'+({auto:'Пауза',paused:'Дальше',manual:'Автопоказ',ended:'Повторить'})[mode]+'</span>';
 $('#manual').setAttribute('aria-label','Перейти в ручной режим');
 $('#tour').setAttribute('aria-pressed',String(mode!=='manual'));
 $('#manual').setAttribute('aria-pressed',String(mode==='manual'))
}
function manual(){
 if(mode!=='manual'){control('manual');if(stage===6)guide(6,'Создай новый заказ или открой базу')}
}
function restart(){
 substep=0;section='orders';filter='all';active=orders[0].id;render();start()
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const targets=['[data-chat=p1]','[data-chat=b1]','[data-chat=t2]','[data-chat=yes]','[data-chat=office]','[data-tab=db]','[data-tab=orders]','[data-change="1"]','[data-change="2"]','[data-tab=log]','[data-pane=client]'];
const labels=['Клиент выбирает букет','Клиент выбирает филиал','Клиент выбирает время','Бот проверяет заказ','Заказ передан в мастерскую','Проверяем запись в базе','Возвращаемся к заказу','Флорист начинает сборку','Флорист отмечает готовность','Проверяем журнал уведомлений','Клиент видит ответ в чате'];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
async function play(resume=false){
 control('auto');const token=track;
 if(!resume)restart();
 cursor.hidden=false;
 while(substep<targets.length){
  const n=substep;let b=$(targets[n]);
  if(!b){manual();return}
  if(n===10&&b.offsetWidth===0){pane('client');break}
  $('#hint').textContent=labels[n];
  await wait(n===0?1020:n===6||n===10?1750:970);
  if(token!==track)return;
  b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  const rect=b.getBoundingClientRect();
  const dest='translate('+(rect.x+rect.width*.61)+'px,'+(rect.y+rect.height*.58)+'px)';
  cursor.style.transition=motion.matches?'none':'transform .72s cubic-bezier(.27,.05,.22,1)';
  cursor.style.transform=dest;
  await wait(780);if(token!==track)return;
  b.classList.add('aim');cursor.classList.remove('tap');void cursor.offsetWidth;cursor.classList.add('tap');
  await wait(230);if(token!==track)return;
  b.classList.remove('aim');b.click();substep++;
 }
 if(token===track){control('ended');guide(6,'Готово! Попробуй оформить заказ самостоятельно.')}
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#controls'))manual()},true);
document.addEventListener('keydown',e=>{if(!e.target.closest('#controls'))manual()},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.chat)choose(d.chat);
 else if(d.pane)pane(d.pane);
 else if(d.tab){section=d.tab;render()}
 else if(d.order){active=active===+d.order?null:+d.order;render()}
 else if(d.change)change(orders.find(o=>o.id===active),+d.change);
 else if(d.action==='new'){start()}
 else if(d.action==='my'){
  const own=orders.filter(o=>!o.sample);
  start();message('Мои заказы',true);$('.keys')?.remove();
  message(own.length?own.slice(0,8).map(o=>'№'+o.id+' · '+summary(o)+'\n'+pickup(o)+' · '+states[o.status]).join('\n\n'):'У тебя пока нет заказов.');
  keys([['back','Оформить заказ']]);guide(0,'Список последних заказов')
 }
});
$('#tour').onclick=()=>mode==='auto'?control('paused'):play(mode==='paused');
$('#manual').onclick=()=>{manual();if(stage===6)start()};
$('#restart').onclick=()=>play();
$('#reset').onclick=()=>{manual();$('dialog').showModal()};
$('#cancel').onclick=()=>$('dialog').close();
$('#erase').onclick=()=>{orders=seed();persist();restart();$('dialog').close()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='auto')control('paused')});
window.addEventListener('resize',()=>{if(mode==='auto')control('paused')});
load().then(()=>{
 control('manual');restart();
 if(!motion.matches&&!location.search.includes('manual')&&!document.hidden)play()
});
