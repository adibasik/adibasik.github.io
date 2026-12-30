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
 return '<path fill="#196147" d="M0 50Q-12 30-45-24Q-20-20-7 11Q-19-9 10-45L13 5Q15-9 45-31Z"/><path fill="#a2c153" d="M0 54Q-12 33-49 10Q-28 1-13 18L-21-43Q-3-24 0 7Q20-31 34-32L18 17Q26 2 49 9Z"/><path fill="#b6a282" d="M-41 0 11 63 42-3Z"/>'+flowers+'<path d="M-37 14 12 61 24 30Z" fill="#ead9ba"/><path d="M38 10-17 42-7 63Z" fill="#e2bb8a"/><path d="M-8 39 9 44M1 43-16 60M1 43 23 55" stroke="#3758bf" fill="none" stroke-width="4"/>'
}
function illustration(){
 return '<img src="flowers.svg" width="660" height="244" alt="Цветочная мастерская Лист">'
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
let draft={},active,stage=0,section='db',filter='all',mode='manual',session=0;
const chat=$('#history'),board=$('#board');
const hints=['Клиент выбирает букет в Telegram','Филиал определяет, кто получит заказ','Клиент выбирает время самовывоза','Подтверждение сохраняет заказ в базе','Флорист берёт заказ в работу','Флорист отмечает готовность букета','Бот сообщил клиенту о готовности'];
function guide(n,text){
 stage=n;$('#hint').textContent=text||hints[n];
 $('#stage').textContent='0'+Math.min(n+1,6)+' / 06';
 $('.bar i').style.transform='scaleX('+Math.min(1,(n+1)/6)+')';
 all('#route li').forEach((el,k)=>el.dataset.state=n>k?'done':n===k?'now':'next')
}
function pane(view){
 const was=$('main').dataset.view;
 $('main').dataset.view=view;
 all('[data-pane]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pane===view)));
 if(was!==view&&$('#mobile').offsetWidth&&!reduce.matches){
  $(view==='client'?'.chat':'.office').animate([{opacity:.55,transform:'translateX('+(view==='client'?-12:12)+'px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.23,1,.32,1)'})
 }
 if(view==='client')chat.scrollTop=chat.scrollHeight;else if($('.gridView'))$('.gridView').scrollTop=$('.gridView').scrollHeight
}
let pending=null;
function bottom(snap=false){
 chat.scrollTo({top:chat.scrollHeight,behavior:snap||reduce.matches?'instant':'smooth'})
}
function clearReply(){
 if(pending)clearTimeout(pending);
 pending=null;$('.typing')?.remove();$('#presence').textContent='бот'
}
function respond(text,buttons){
 clearReply();const current=session;
 function deliver(){
  clearReply();if(session!==current)return;
  message(text);if(buttons)keys(buttons)
 }
 if(reduce.matches){deliver();return}
 pending=setTimeout(()=>{
  $('#presence').textContent='печатает…';
  chat.insertAdjacentHTML('beforeend','<div class="typing"><i></i><i></i><i></i></div>');bottom();
  pending=setTimeout(deliver,Math.min(840,390+text.length*6))
 },170)
}
function message(text,mine=false,hero=false){
 let el=document.createElement('div');el.className='message'+(mine?' mine':'')+(hero?' greeting':'');
 const time='<time>'+clock(Date.now())+(mine?'<svg viewBox="0 0 20 12"><path d="m1 6 4 4 9-9M9 9l1 1 9-9"/></svg>':'')+'</time>';
 if(hero)el.innerHTML=illustration()+'<div>'+text+time+'</div>';
 else{el.textContent=text;el.insertAdjacentHTML('beforeend',time)}
 chat.append(el);bottom()
}
function keys(choices){
 $('.keys')?.remove();
 let el=document.createElement('div');el.className='keys';
 for(let [action,label,price] of choices){
 const b=document.createElement('button');b.dataset.chat=action;b.textContent=label;
 if(price){b.style.setProperty('--petal',['#fff0c1','#ff99be','#ff9a49'][+action[1]]);let v=document.createElement('strong');v.textContent=money(price);b.append(v)}
 if(action==='yes')b.className='confirm';
 el.append(b)
 }
 chat.append(el);bottom()
}
function start(){
 clearReply();session++;draft={};guide(0);pane('client');
 chat.innerHTML='<div class="date">Сегодня</div>';
 message('/start',true);message('<b>Добро пожаловать в «Лист»!</b>\nКакой букет собрать на завтра?',false,true);
 keys(items.map((n,i)=>['p'+i,n,prices[i]]));bottom(true)
}
function choose(k){
 $('.keys')?.remove();
 let i=Number(k[1]);
 if(k[0]==='p'){
  draft.product=i;message(items[i],true);respond('Где тебе удобно забрать букет?',shops.map((n,j)=>['b'+j,n]));guide(1)
 }else if(k[0]==='b'){
  draft.branch=i;message(shops[i],true);respond('Выбери время на завтра.',slots.map((n,j)=>['t'+j,n]));guide(2)
 }else if(k[0]==='t'){
  draft.slot=i;draft.date=tomorrow();message(slots[i],true);respond('Проверим заказ?\n'+summary(draft)+'\n'+pickup(draft),[['yes','Подтвердить заказ'],['back','Начать заново']]);guide(3)
 }else if(k==='back'){start()}
 else if(k==='yes'&&stage===3){
  let time=Date.now();
  const o={...draft,id:orders[0].id+1,status:0,events:[{time,text:'Заказ добавлен в базу'},{time,text:'Назначен флорист · '+florists[draft.branch]},{time,text:'Строка добавлена в таблицу Excel'},{time,text:'Уведомление владельцу в Telegram'},{time,text:'Подтверждение отправлено в чат'}]};
  orders.unshift(o);active=o.id;draft={};persist(o);
  message('Подтверждаю',true);respond('Заказ №'+o.id+' оформлен. Флорист '+florists[o.branch]+' сообщит, когда он будет готов.',[['office','Посмотреть в Excel →']]);section='db';ownerOpen=false;filter='all';render(true);guide(4,'Бот добавляет строку в Excel')
 }else if(k==='office'){pane('office');section='db';filter='all';active=orders[0].id;render(!!$('#mobile').offsetWidth)}
}
function change(o,status){
 if(!o||o.status>=2||(status!==3&&status!==o.status+1))return;
 o.status=status;
 const time=Date.now();
 o.events.push({time,text:'Статус · '+states[status]},{time,text:'Уведомление отправлено в чат'});
 persist(o);render();
 const texts=['','в работе. Флорист собирает букет.','готов! Самовывоз · '+pickup(o)+'.','отменён.'];
 if(!o.sample){clearReply();message('Заказ №'+o.id+' '+texts[status])}
 if(o.id===orders[0].id&&stage>=4){
  guide(status===1?5:6,status===3?'Заказ отменён. Можно создать новый.':null);
  if(status>=2){$('.keys')?.remove();keys([['back','Заказать ещё']]);if(mode!=='auto')pane('client')}
 }
}
const badge=o=>'<span class="tag s'+o.status+'">'+states[o.status]+'</span>';
function orderCard(o){
 const selected=active===o.id;
 return `<article class="order ${selected?'active':''}"><button class="row" data-order="${o.id}" aria-expanded="${selected}"><span class="thumb" style="background:${['#2a4057','#472e46','#493a27'][o.product]}"><svg viewBox="-57 -51 114 119">${bouquet(o.product)}</svg></span>
 <span class="info">№${o.id} · ${items[o.product]}<small>${shops[o.branch]} · ${slots[o.slot]}${o.sample?' · Пример':''}</small></span>${badge(o)}</button>
 ${selected?`<div class="detail"><div class="line"><small>Самовывоз</small>${o.date} · ${slots[o.slot]}</div>
 <div class="line"><small>Флорист</small>${florists[o.branch]}</div><div class="line"><small>Сумма</small><b>${money(prices[o.product])}</b></div>
 ${o.status<2?`<div class="tools"><button class="primary" data-change="${o.status+1}">${o.status===0?'Взять в работу':'Букет готов'}</button><button class="cancel" data-change="3">Отменить</button></div>`:''}</div>`:''}</article>`
}
const titles=['№','Букет','Сумма, ₽','Статус','Филиал','Дата','Время','Флорист'];
const fields=o=>[o.id,items[o.product],prices[o.product],states[o.status],shops[o.branch],o.date,slots[o.slot],florists[o.branch]];
let ownerOpen=false;
function sheet(fresh){
 const o=orders.find(o=>o.id===active)||orders[0];
 active=o.id;
 board.innerHTML=`<div class="formula"><output id="cell"></output><i>ƒx</i><output id="value"></output>
 <input type="search" class="search" aria-label="Поиск по таблице" placeholder="Поиск"></div>
 <div class="gridView" tabindex="0" role="region" aria-label="Таблица заказов"><table aria-label="Заказы"><thead><tr><th></th>${[...'ABCDEFGH'].map(l=>'<th>'+l+'</th>').join('')}</tr>
 <tr><th>1</th>${titles.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody></tbody></table></div>
 <div class="sheetFoot"><b>Заказы</b><span id="sum"></span><button id="export">${icon('exportIcon')} CSV</button></div>
 <aside id="owner" aria-live="polite"></aside>`;
 let results=[];
 const newest=!o.sample&&o.id===orders[0].id;
 const owner=$('#owner');
 owner.className=fresh?'notify':'';
 if(fresh)owner.addEventListener('animationstart',e=>{
  if(e.target===owner&&stage===4&&mode==='auto')$('#hint').textContent='Владелец получает уведомление'
 },{once:true});
 owner.innerHTML=`<button id="notice" aria-expanded="${ownerOpen}"><img width="42" height="42" src="bloom.svg" alt="">
 <span><small>${icon('plane')} Telegram · Владелец <time>${clock(o.events.at(-1).time)}</time></small>
 <b>${o.sample?'Пример':o.status===0?'Новый заказ':states[o.status]} №${o.id} · ${summary(o)}</b>
 <span>${pickup(o)}</span></span><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>
 <div id="actions" ${ownerOpen?'':'hidden'}><p>Флорист · ${florists[o.branch]}　 ${states[o.status]}</p>
 ${o.status<2?`<div class="tools"><button class="primary" data-change="${o.status+1}">${o.status===0?'Взять в работу':'Букет готов'}</button><button class="cancel" data-change="3">Отменить</button></div>`:''}</div>`;
 $('#notice').onclick=()=>{
  ownerOpen=!ownerOpen;$('#actions').hidden=!ownerOpen;$('#notice').setAttribute('aria-expanded',ownerOpen);
  board.scrollTop=board.scrollHeight
 };
 const grid=$('.gridView');
 function select(td){
  $('.current')?.classList.remove('current');
  $('#cell').value=td?String.fromCharCode(64+td.cellIndex)+td.parentElement.rowIndex:'';
  $('#value').value=td?.textContent||'';
  td?.classList.add('current')
 }
 grid.onclick=e=>{
  const td=e.target.closest('td');if(!td)return;
  $('tr.writing')?.classList.remove('writing');select(td)
 };
 $('.search').oninput=()=>{
  const q=$('.search').value.toLowerCase().trim();
  results=orders.filter(row=>fields(row).join(' ').toLowerCase().includes(q)).reverse();
  $('tbody').innerHTML=results.map((row,i)=>`<tr class="${row.id===active?'selected':''} ${fresh&&newest&&row.id===active&&!q?'writing':''}"><th>${i+2}</th>${fields(row).map((v,j)=>'<td style="--column:'+j+'">'+(j===3?badge(row):j===2?money(v):v)+'</td>').join('')}</tr>`).join('')||'<tr><th>2</th><td colspan="8">Совпадений нет</td></tr>';
  const total=results.reduce((a,r)=>a+(r.status===3?0:prices[r.product]),0);
  $('#sum').textContent=results.length+' · '+money(total);
  $('#export').disabled=$('#xlsx').disabled=!results.length;
  select($('tr.selected td:nth-child(3)')||$('tbody td'));
  grid.scrollTop=grid.scrollHeight;
  const row=$('tr.writing');
  if(row&&!reduce.matches){
   const cells=[...row.querySelectorAll('td')];
   cells.forEach((cell,j)=>cell.addEventListener('animationstart',()=>{
    if(!row.isConnected||!row.classList.contains('writing'))return;
    select(cell);
    if(j===cells.length-1)select(cells[1])
   },{once:true}))
  }
 };
 $('.search').oninput();
 $('#xlsx').onclick=()=>downloadBook([titles,...results.map(fields)]);
 $('#export').onclick=()=>{
  const text='\ufeff'+[titles,...results.map(fields)].map(row=>row.join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));a.download='order-desk.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
}

function render(fresh=false){
 board.classList.toggle('workbook',section==='db');$('#xlsx').hidden=section!=='db';
 all('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===section)));
 const valid=orders.filter(o=>o.status!==3);
 if(section==='orders'){
 const shown=orders.filter(o=>filter==='all'||o.status===+filter);
 board.innerHTML=`<div class="stats"><div class="stat"><small>Новые</small><b>${valid.filter(o=>!o.status).length}</b></div><div class="stat"><small>В работе</small><b>${valid.filter(o=>o.status===1).length}</b></div><div class="stat"><small>Сумма заказов</small><b>${money(valid.reduce((s,o)=>s+prices[o.product],0))}</b></div></div>
 <div class="top"><h3>Заказы · ${shown.length}</h3><select aria-label="Статус заказа" id="filter"><option value="all">Все статусы</option>${states.map((s,i)=>'<option value="'+i+'" '+(String(i)===filter?'selected':'')+'>'+s+'</option>').join('')}</select></div>
 ${shown.map(orderCard).join('')||'<p class="hint">Заказов с таким статусом пока нет.</p>'}`;
 $('#filter').onchange=e=>{filter=e.target.value;render()};
 }else if(section==='db'){sheet(fresh)}else{
 const events=orders.flatMap(o=>o.events.map((e,i)=>({...e,i,o}))).sort((a,b)=>b.time-a.time||b.i-a.i);
 board.innerHTML='<h3>История действий</h3><p class="hint">Филиал определяет флориста. При смене статуса бот уведомляет клиента.</p>'+events.map(({time,text,o})=>`<div class="log">${icon(text.includes('базу')?'db':'bolt')}<div class="info">${text}<small>№${o.id} · ${items[o.product]}${o.sample?' · Пример':''}</small></div><time>${clock(time)}</time></div>`).join('')
 }
 board.scrollTop=0;
 if(!reduce.matches&&section==='db'&&!fresh&&ownerOpen){
  $('tr.selected .tag')?.animate([{opacity:.2,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:200,easing:'cubic-bezier(.23,1,.32,1)'})
 }
 if(!reduce.matches&&section!=='db')board.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.23,1,.32,1)'})
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function restart(){
 $('#commands').hidden=true;$('#menuChat').setAttribute('aria-expanded','false');
 $('#send input').value='';section='db';filter='all';ownerOpen=false;active=orders[0].id;render();start();closeSearch()
}
const steps=[
 ['[data-chat=p1]','Выбираем пионовый букет',1450],
 ['[data-chat=b1]','Бот уточняет филиал',1340],
 ['[data-chat=t2]','Заберём букет в 17:00',1250],
 ['[data-chat=yes]','Проверяем состав и стоимость',1750],
 ['[data-chat=office]','Бот добавляет заказ в Excel',1530],
 ['#notice','Владелец получает уведомление',2300],
 ['[data-change="1"]','Заказ принят в работу',1240],
 ['[data-change="2"]','Флорист сообщает о готовности',1790],
 ['[data-pane=client]','Клиент видит ответ в чате',1750]
].map(([target,label,wait])=>({target,label,wait,skip:()=>['[data-pane=client]','[data-chat=office]'].includes(target)&&!$('#mobile').offsetWidth}));
function intro(){
 restart();
 chat.innerHTML='<div class="aboutBot"><img width="66" height="66" src="bloom.svg" alt=""><b>Что умеет этот бот?</b>Помогу выбрать букет, оформить самовывоз и узнать, когда заказ будет готов.</div>';
}
steps.unshift(
 {label:'Открываем чат с ботом',wait:460,perform:({animate,reduced})=>animate(reduced?30:830,t=>{
  $('#send input').value='/start'.slice(0,Math.ceil(t*6))
 })},
 {target:'#send button',label:'Отправляем /start',wait:260}
);
function control(state){
 if(state==='manual'&&$('.aboutBot')){$('#send input').value='';start()}
 document.body.classList.toggle('paused',state==='paused');
 mode=state==='playing'?'auto':state;
 $('#tour').innerHTML=icon(mode==='auto'?'pause':'play')+'<span>'+({auto:'Пауза',paused:'Дальше',manual:'Автопоказ',ended:'Повторить'})[mode]+'</span>';
 $('#tour').setAttribute('aria-pressed',String(mode!=='manual'));
 $('#manual').setAttribute('aria-label','Перейти в ручной режим');
 $('#manual').setAttribute('aria-pressed',String(mode==='manual'));
 if(state==='ended'){pane('client');guide(6,'Заказ готов. Теперь попробуй сам.')}
}
const player=createWalkthrough({steps,reset:intro,onState:control,guard:'#controls',
 onStep:({label})=>{if(label!=='Владелец получает уведомление')$('#hint').textContent=label}
});
function manual(){player.stop()}
function menu(open){
 $('#commands').hidden=!open;$('#menuChat').setAttribute('aria-expanded',String(open))
}
const chatSearch=$('#chatSearch'),searchBox=$('#chatSearch input');
let found=[],pos=0;
function findMessage(){
 $('.match')?.classList.remove('match');
 $('#chatSearch output').textContent=searchBox.value?(found.length?pos+1+' / '+found.length:'0'):'';
 const m=found[pos];if(m){m.classList.add('match');m.scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'})}
}
function closeSearch(){chatSearch.hidden=true;searchBox.value='';found=[];findMessage();bottom(true)}
$('#findChat').onclick=()=>{if(!chatSearch.hidden){closeSearch();return}chatSearch.hidden=false;searchBox.focus()};
$('#chatSearch button[type=button]').onclick=closeSearch;
searchBox.oninput=()=>{pos=0;found=searchBox.value?all('.message').filter(m=>m.textContent.toLowerCase().includes(searchBox.value.toLowerCase())):[];findMessage()};
chatSearch.onsubmit=e=>{e.preventDefault();pos=(pos+1)%(found.length||1);findMessage()};
$('#chatMore').onclick=()=>menu($('#commands').hidden);
$('#menuChat').onclick=()=>menu($('#commands').hidden);
$('#send').onsubmit=e=>{
 e.preventDefault();const input=$('#send input'),text=input.value.trim();if(!text||pending)return;
 input.value='';menu(false);
 const t=text.toLowerCase();
 if(['/start','старт','заказ','новый заказ'].includes(t)){start();return}
 if(['/my','мои заказы'].includes(t)){$('[data-action=my]').click();return}
 const options=all('[data-chat]');
 const match=options.find(b=>b.firstChild.textContent.toLowerCase().includes(t));
 if(match){match.click();return}
 const buttons=options.map(b=>[b.dataset.chat,b.firstChild.textContent, b.querySelector('strong')?prices[+b.dataset.chat[1]]:null]);
 $('.keys')?.remove();message(text,true);
 respond('Выбери вариант ниже или отправь /start для нового заказа.',buttons.length?buttons:[['back','Новый заказ']])
};
document.addEventListener('click',e=>{
 if(!e.target.closest('#menuChat,#chatMore'))menu(false);
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.chat)choose(d.chat);
 else if(d.pane)pane(d.pane);
 else if(d.tab){section=d.tab;active??=orders[0].id;render()}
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
$('#tour').onclick=()=>player.toggle();
$('#manual').onclick=()=>{manual();if(stage===6)start()};
$('#restart').onclick=()=>player.play();
$('#reset').onclick=()=>{manual();$('dialog').showModal()};
$('#cancel').onclick=()=>$('dialog').close();
$('#erase').onclick=()=>{orders=seed();persist();restart();$('dialog').close()};
load().then(()=>{
 control('manual');restart();
 const params=new URLSearchParams(location.search);
 if((!reduce.matches||params.has('tour'))&&!params.has('manual')&&!document.hidden)player.play()
});
