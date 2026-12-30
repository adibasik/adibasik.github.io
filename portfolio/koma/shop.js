'use strict';
const $=q=>document.querySelector(q);
function theme(value){
 document.documentElement.dataset.theme=value;
 const label=value==='dark'?'Включить светлую тему':'Включить тёмную тему';
 $('#theme').title=label;$('#theme').setAttribute('aria-label',label);
 $('meta[name=theme-color]').content=value==='dark'?'#191816':'#fbf8f0'
}
theme(document.documentElement.dataset.theme);
$('#theme').onclick=()=>{
 const t=document.documentElement.dataset.theme==='dark'?'light':'dark';
 theme(t);try{localStorage.setItem('koma-theme',t)}catch{}
};
const menu=[
 ['Филадельфия',720,260,'Лосось, сливочный сыр, огурец, авокадо'],
 ['Калифорния',640,230,'Снежный краб, икра тобико, авокадо, огурец'],
 ['Зелёный дракон',760,245,'Креветка, авокадо, сливочный сыр, огурец'],
 ['Текка маки',380,140,'Тунец, рис и нори'],
 ['Каппа маки',260,135,'Огурец, рис и нори'],
 ['Сяке маки',520,200,'Лосось, белый кунжут, рис и нори'],
 ['Нигири с лососем',360,75,'Лосось и рис'],
 ['Нигири с тунцом',390,75,'Тунец и рис'],
 ['Нигири с креветкой',340,70,'Тигровая креветка и рис']
];
const cats=['Все','Роллы','Маки','Нигири'];
const rub=n=>n.toLocaleString('ru-RU')+' ₽';
const icon=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>';
const photo=i=>'<span class="photo" style="--x:'+i%3*50+'%;--y:'+Math.floor(i/3)*50+'%"></span>';
const portion=i=>(i<6?8:2)+' шт. · '+menu[i][2]+' г';
const tourPage=new URLSearchParams(location.search).has('tour');
const storage='koma-basket-v1';
let cart={},favorites=[],rows=[0,2,3],filter=0,mode='delivery',q=1,timeout,viewer;
try{
 const saved=!tourPage&&JSON.parse(localStorage.getItem(storage));
 if(saved){
   for(const [k,v] of Object.entries(saved.cart))if(/^([0-8]|s[0-5]{3})$/.test(k)&&Number.isInteger(v)&&v>0&&v<=99)cart[k]=v;
   favorites=saved.favorites.filter(i=>Number.isInteger(i)&&menu[i]);
   if(Array.isArray(saved.rows)&&saved.rows.length===3&&saved.rows.every(i=>Number.isInteger(i)&&i>=0&&i<6))rows=saved.rows
 }
}catch{}
const subTotal=()=>Object.entries(cart).reduce((a,[k,n])=>a+price(k)*n,0);
const price=k=>String(k)[0]==='s'?[...k.slice(1)].reduce((a,i)=>a+menu[i][1]/2,0):menu[k][1];
function save(){
 if(!tourPage)try{localStorage.setItem(storage,JSON.stringify({cart,favorites,rows}))}catch{}
 $('#count').textContent=Object.values(cart).reduce((a,b)=>a+b,0);
 $('#saved').classList.toggle('active',favorites.length>0)
}
function notify(text){
 clearTimeout(timeout);$('#toast').textContent=text;
 timeout=setTimeout(()=>$('#toast').textContent='',1900)
}
function qty(k,n,min=0){
 return `<div class="qty"><button data-act="minus" data-id="${k}" aria-label="Уменьшить" ${n<=min?'disabled':''}>−</button>${n}<button data-act="plus" data-id="${k}" aria-label="Увеличить" ${n>=99?'disabled':''}>+</button></div>`
}
function display(){
 $('#tabs').innerHTML=cats.map((c,i)=>`<button data-act="tab" data-id="${i}" aria-pressed="${filter===i}">${c}</button>`).join('')+(filter===4?'<button data-act="tab" data-id="4" aria-pressed="true">Избранное</button>':'');
 const search=$('#query').value.toLowerCase().trim().replaceAll('ё','е');
 $('#dishes').innerHTML=menu.map(([name,value,,description],i)=>{
   if(filter===4?!favorites.includes(i):filter&&filter!==1+Math.floor(i/3))return '';
   if(!(name+' '+description).toLowerCase().replaceAll('ё','е').includes(search))return '';
   return `<article class="product">
   <button class="picture" data-act="dish" data-id="${i}" aria-label="Открыть ${name}">${photo(i)}</button>
   <button class="fav ${favorites.includes(i)?'active':''}" aria-label="В избранное · ${name}" aria-pressed="${favorites.includes(i)}" data-act="fav" data-id="${i}">${icon('heart')}</button>
   <div class="between"><button class="pname" data-act="dish" data-id="${i}">${name}</button><small>${portion(i)}</small></div>
   <p class="description">${description}</p>
   <div class="between"><span class="price">${rub(value)}</span>${cart[i]?qty(i,cart[i]):`<button class="plus" data-act="plus" data-id="${i}" aria-label="Добавить ${name}">${icon('plus')}</button>`}</div></article>`
 }).join('')||`<div class="none"><p>${filter===4&&!favorites.length?'Нажми на сердечко, чтобы сохранить блюдо.':'По этому запросу ничего не нашлось.'}</p><button class="pill" data-act="all">Показать всё меню</button></div>`;
}
function adjust(k,delta){
 const prev=cart[k]||0;
 if(prev+delta>99){notify('Не больше 99 порций');return false}
 if(prev+delta<=0)delete cart[k];else cart[k]=prev+delta;
 save();display();return true
}
const modal=$('dialog');
function panel(title,body,kind='info'){
 modal.dataset.kind=kind;
 $('#content').innerHTML=`<div class="modalhead"><h2 id="modalTitle">${title}</h2><button class="x" aria-label="Закрыть" data-act="close">${icon('cross')}</button></div>`+body;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0
}
function product(i){
 const [name,value,,desc]=menu[i];
 panel(name,`<div class="picture">${photo(i)}</div><small>${portion(i)}</small><p class="description">${desc}${i<3?', рис и нори':''}</p>
 <div class="between"><b class="price">${rub(value*q)}</b>${qty('dish',q,1)}</div>
 <button class="pill wide red" id="confirmDish" data-act="add" data-id="${i}" ${(cart[i]||0)+q>99?'disabled':''}>${(cart[i]||0)+q>99?'Лимит 99 порций':'Добавить в корзину'} ${icon('bag')}</button>`,'dish')
}
function cartPanel(keep=false){
 const y=modal.scrollTop;
 if(!subTotal()){panel('Корзина','<div class="none"><p>Здесь появятся выбранные блюда.</p><a class="pill" href="#menu" data-act="close">Открыть меню</a></div>');return}
 let parts=Object.entries(cart).map(([k,n])=>{
  const set=k[0]==='s',ids=set?[...k.slice(1)]:[];
  return `<div class="line">${set?'<span class="setThumb">'+ids.map(photo).join('')+'</span>':photo(k)}<div class="flex">
  <h3>${set?'Свой сет · 12 шт.':menu[k][0]}</h3><div class="description">${set?ids.map(i=>menu[i][0]).join(' · '):portion(k)}</div>
  <div class="between">${qty(k,n)}<b>${rub(price(k)*n)}</b></div></div></div>`
 }).join('');
 const total=subTotal();
 panel('Корзина',parts+`<p class="note">${total<1800?'До бесплатной доставки ещё '+rub(1800-total):'Доставка бесплатно'}</p>
 <div class="between total">Блюда <span>${rub(total)}</span></div>
 <button class="pill red wide" data-act="checkout">К оформлению ${icon('arrow')}</button>
 <p class="note">Демо-режим. Деньги не списываются.</p>`,'cart');
 if(keep)modal.scrollTop=y
}
function checkout(){
 const total=subTotal(),delivery=mode==='delivery',fee=delivery&&total<1800?190:0;
 panel('Оформление',`<p class="note">Демо-заказ. Данные не отправляются в ресторан. Личные данные не нужны.</p>
 <div class="segments"><button data-act="method" data-id="delivery" aria-pressed="${delivery}">Доставка</button><button data-act="method" data-id="pickup" aria-pressed="${!delivery}">Самовывоз</button></div>
 <form><label class="field">${delivery?'Демо-адрес':'Пункт выдачи'}<select>${delivery?'<option>Сосновая, 12</option><option>Парковая, 4</option>':'<option>KOMA · Центр</option><option>KOMA · Набережная</option>'}</select></label>
 <label class="field">Время<select><option>Как можно скорее · ${delivery?'45–60':'20–30'} мин</option><option>Через 1 час</option><option>Через 2 часа</option></select></label>
 <label class="field">Приборы<select>${Array.from({length:7},(_,i)=>'<option '+(i===2?'selected':'')+'>'+(i?i+' компл.':'Не нужны')+'</option>').join('')}</select></label>
 <div class="between">Блюда<b>${rub(total)}</b></div><div class="between">${delivery?'Доставка':'Самовывоз'}<b>${rub(fee)}</b></div>
 <div class="between total">Итого<b>${rub(total+fee)}</b></div>
 <button type="submit" class="pill red wide">Завершить демо-заказ ${icon('arrow')}</button></form>
 <button class="pill wide" data-act="cart">Вернуться в корзину</button>`,'checkout');
 $('form').onsubmit=e=>{
   e.preventDefault();
   const [where,when,how]=Array.from(e.currentTarget.querySelectorAll('select'),s=>s.value);
   cart={};save();display();
   panel('Демо завершено',`<h3>${rub(total+fee)} · ${delivery?'Доставка':'Самовывоз'}</h3>
   <p class="description">${where}<br>${when}<br>Приборы — ${how}</p><p class="note">Это пример оформления. Ресторан не получил заказ, деньги не списаны.</p><a class="pill wide" href="#menu" data-act="close">Вернуться в меню ${icon('arrow')}</a>`)
 }
}
function drawRows(){
 document.querySelectorAll('[data-recipe]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.recipe===rows.join(''))));
 $('#rows').innerHTML=rows.map((n,r)=>`<div class="choice">${photo(n)}<label><small>Ряд 0${r+1}</small><select data-row="${r}">${menu.slice(0,6).map(([name],i)=>'<option value="'+i+'" '+(n===i?'selected':'')+'>'+name+'</option>').join('')}</select></label><b>${rub(menu[n][1]/2)}</b></div>`).join('');
 $('#addSet').innerHTML='В корзину <span>'+rub(price('s'+rows.join('')))+'</span>';
 viewer?.update(rows);save()
}
$('#rows').onchange=e=>{const i=+e.target.dataset.row;rows[i]=+e.target.value;drawRows();$('#rows').querySelectorAll('select')[i].focus({preventScroll:true})};
$('#query').oninput=display;
modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act,id:k}=b.dataset,i=Number(k);
 switch(act){
 case 'close':modal.close();break;
 case 'nav':panel('KOMA','<a class="navlink" data-act="close" href="#menu">Меню</a><a class="navlink" data-act="close" href="#set">Собрать сет в 3D</a><button class="navlink" data-act="delivery">Доставка</button>');break;
 case 'delivery':panel('Доставка',`<h3>Курьером · 45–60 мин</h3><p class="description">До 1 800 ₽ стоимость доставки 190 ₽. От 1 800 ₽ привезём бесплатно.</p>
 <h3>Самовывоз · 20–30 мин</h3><p class="description">Можно забрать заказ бесплатно в одной из двух точек.</p><p class="note">KOMA — демонстрационный проект. Условия и цены приведены для примера.</p><a href="#menu" class="pill" data-act="close">К меню</a>`);break;
 case 'tab':case 'saved':case 'all':
   filter=act==='tab'?i:act==='all'?0:4;$('#query').value='';display();
   if(act==='saved')$('#menu').scrollIntoView();break;
 case 'fav':favorites=favorites.includes(i)?favorites.filter(n=>n!==i):[...favorites,i];save();display();break;
 case 'dish':q=1;product(i);break;
 case 'add':if(adjust(k,q)){modal.close();notify('Добавлено в корзину')}break;
 case 'plus':case 'minus':{
   const delta=act==='plus'?1:-1;
   if(k==='dish'){q+=delta;product(+$('#confirmDish').dataset.id)}
   else {adjust(k,delta);if(modal.open)cartPanel(true)}
   break}
 case 'addSet':if(adjust('s'+rows.join(''),1))cartPanel();break;
 case 'cart':cartPanel();break;
 case 'checkout':checkout();break;
 case 'method':mode=k;checkout();break;
 case 'rotate':viewer?.rotate(i);break;
 case 'reset':viewer?.rotate(0);break
 }
});
const shared=new URLSearchParams(location.search).get('set');
if(/^[0-5]{3}$/.test(shared))rows=[...shared].map(Number);
document.querySelectorAll('[data-recipe]').forEach(b=>b.onclick=()=>{rows=[...b.dataset.recipe].map(Number);drawRows()});
$('#share').onclick=async()=>{
 const url=new URL(location.protocol==='file:'?'https://adibasik.github.io/portfolio/koma/':location.href);
 url.search='?set='+rows.join('');url.hash='set';
 try{await navigator.clipboard.writeText(url.href);notify('Ссылка на сет скопирована')}
 catch{panel('Поделиться сетом','<label class="field">Ссылка на выбранный сет<input id="shareUrl" readonly></label>');$('#shareUrl').value=url.href;$('#shareUrl').select()}
};
display();drawRows();
function fallback(){
 $('#renderState').textContent='Вид сверху · без WebGL';$('.camera').hidden=true;$('.camera').style.display='none';
 viewer={update(items){$('#scene').innerHTML='<div style="width:68%;display:grid;grid-template-columns:repeat(4,1fr);gap:3px;padding:8px;background:#1f1e1a">'+items.map(n=>photo(n).repeat(4)).join('')+'</div>'},rotate(){}};
 viewer.update(rows)
}
function loadView(){
 const script=document.createElement('script');script.src='view.js?v=9';script.onerror=fallback;
 script.onload=()=>{try{viewer=window.komaView($('#scene'));viewer.update(rows)}catch{fallback()}};
 document.body.append(script)
}
const watch=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){watch.disconnect();loadView()}},{rootMargin:'650px'});
watch.observe($('#preview'));

const calm=matchMedia('(prefers-reduced-motion:reduce)');
const outCurve='cubic-bezier(.23,1,.32,1)';
$('#mix').onclick=()=>{
 const remaining=[0,1,2,3,4,5];
 rows=rows.map(current=>{
  const pool=remaining.filter(n=>n!==current),n=pool[Math.floor(Math.random()*pool.length)];
  remaining.splice(remaining.indexOf(n),1);return n
 });
 drawRows();
 if(!calm.matches)$('#mix svg').animate([{transform:'rotate(-24deg)'},{transform:'none'}],{duration:220,easing:outCurve})
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const {act,id}=b.dataset;
 if(e.detail===0&&act&&['tab','fav','plus','minus'].includes(act)&&!modal.open){
  const next=document.querySelector('[data-act="'+act+'"][data-id="'+id+'"]')||document.querySelector('[data-id="'+id+'"]');
  if(next)next.focus({preventScroll:true})
 }
 if(calm.matches||e.detail===0&&!tourPage)return;
 if(act==='tab'||act==='all'||act==='saved'){
  document.querySelectorAll('.product').forEach((el,i)=>el.animate([{opacity:.32,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:240,delay:Math.min(i,5)*40,easing:outCurve,fill:'backwards'}))
 }
 if(['add','plus','minus','addSet'].includes(act)&&id!=='dish'){
  $('#count').animate([{transform:'scale(.95)'},{transform:'scale(1.2)'},{transform:'none'}],{duration:250,easing:outCurve})
 }
 if(act==='fav'){
  document.querySelector('.fav[data-id="'+id+'"] svg')?.animate([{transform:'scale(.94)'},{transform:'scale(1.22)'},{transform:'none'}],{duration:240,easing:outCurve})
 }
 if(b.hasAttribute('data-recipe')||b.id==='mix'){
  document.querySelectorAll('.choice .photo').forEach((el,i)=>el.animate([{transform:'translateX(-10px) rotate(-22deg)',opacity:.25},{transform:'none',opacity:1}],{duration:250,easing:outCurve,delay:i*40,fill:'backwards'}))
 }
 if(modal.open&&['checkout','method','cart'].includes(act)){
  $('#content').animate([{opacity:.5,transform:'translateX(12px)'},{opacity:1,transform:'none'}],{duration:200,easing:outCurve})
 }
});
