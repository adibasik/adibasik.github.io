import {loop} from './motion.js';
import {engine} from './models.js';
import {backgrounds,products,finishes,formats,pageNames,poses,productState,draw} from './poster.js';
import {zipSync} from 'fflate';

const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let busy=false;
const {min,max,round}=Math,clamp=(n,a,b)=>min(b,max(a,n)),wrap=n=>((n+540)%360+360)%360-180;
const art=$('#art'),params=$('#params'),out=$('#out'),url=new URLSearchParams(location.search);
const canWebP=document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');
const saveKey='forma-session-v1',undo=[],redo=[],fallbacks=[];
let photo=null,model,spinning=false,raf,lastTick,renderTick,timer,drag=null,spinSnapshot,previewOnly=false;
let state=productState(0),page=0,tab='scene',ext='png',player,suspended;
const frame=()=>state.frames[page];
const ratio=()=>formats[state.ratio][1];
function notify(text){
 clearTimeout(timer);$('#toast').textContent=text;$('#toast').hidden=false;
 timer=setTimeout(()=>$('#toast').hidden=true,2600)
}
function buttons(target,items,key){
 const parent=$(target);
 for(const [i,[name]] of items.entries()){
  const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);b.dataset[key]=i;
  if(key==='design')b.innerHTML='<canvas aria-hidden="true"></canvas>'+name;
  if(key==='page')b.innerHTML='<canvas></canvas><span><small>0'+(i+1)+'</small>'+name+'</span>';
  if(key==='ratio')b.textContent=name;
  if(key==='color')b.style.backgroundColor=items[i][1];
  if(key==='bg')b.style.background='linear-gradient(145deg,'+items[i].slice(1,4).join(',')+')';
  if(key==='product'){b.innerHTML='<canvas width="132" height="132"></canvas>';parent.insertBefore(b,$('#upload'))}
  else parent.append(b)
 }
}
buttons('#layouts',[['Орбита'],['Печать'],['Затмение']],'design');
buttons('#pages',pageNames.map(n=>[n]),'page');buttons('#ratios',formats,'ratio');
buttons('#products',products.slice(0,3),'product');buttons('#colors',finishes,'color');buttons('#backgrounds',backgrounds,'bg');
const ranges=[['light','Свет',40,160,'%'],['zoom','Масштаб',55,145,'%'],['yaw','Поворот',-180,180,'°'],['pitch','Наклон',-55,55,'°']];
for(const [id,title,a,b] of ranges)$('#ranges').insertAdjacentHTML('beforeend','<label>'+title+'<output id="'+id+'Val"></output><input type="range" id="'+id+'" min="'+a+'" max="'+b+'" aria-label="'+title+'"></label>');
for(let i=0;i<3;i++)$('#specs').insertAdjacentHTML('beforeend','<div><label>Значение<input maxlength="14" aria-label="Значение '+(i+1)+'"></label><label>Подпись<input maxlength="26" aria-label="Подпись '+(i+1)+'"></label></div>');
const fields=all('#text input:not([type])');
function selected(key,v){for(const b of all('[data-'+key+']'))b.setAttribute('aria-pressed',String(b.dataset[key]===String(v)))}
function setRanges(){
 for(const [id,,a,b,suffix] of ranges){
  const n=round(id==='light'?state.light:frame()[id]);
  const input=$('#'+id);input.value=n;input.style.setProperty('--at',(n-a)*100/(b-a)+'%');
  $('#'+id+'Val').value=n+suffix
 }
}
function controls(){
 selected('design',state.design);$('#formatInfo').textContent='1200 × '+ratio()+' px';selected('page',page);selected('ratio',state.ratio);
 selected('product',state.product);selected('color',state.color);selected('bg',state.bg);
 $('#productName').value=products[state.product][0]+(!model&&state.product!==3?' · 2D':'');
 $('#colorName').value=finishes[state.color][0];$('#bgName').value=backgrounds[state.bg][0];
 $('#size').textContent='1200 × '+ratio()+' px';
 $('#materials').hidden=state.product===3;
 $('#pitch').parentElement.hidden=state.product===3||!model;
 $('#photo').textContent=state.product===3?'Заменить фото':'Добавить своё фото';
 $('#upload').setAttribute('aria-pressed',state.product===3);
 fields.forEach((f,i)=>{if(f.value!==state.copy[i])f.value=state.copy[i]});
 $('#labelled').checked=state.labelled;
 $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length;
 setRanges()
}
function switchTab(next){
 tab=next;selected('tab',tab);$('#scene').hidden=tab!=='scene';$('#text').hidden=tab!=='text';params.scrollTop=0
}
function snapshot(){return {json:JSON.stringify(state),page,photo}}
function store(){
 const transient=previewOnly||state.product===3;
 $('#status').textContent=transient?'Только в этой вкладке':'Сохранено в браузере';
 if(!transient)try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{$('#status').textContent='Только в этой вкладке'}
}
function remember(s=snapshot()){
 undo.push(s);if(undo.length>28)undo.shift();
 while(new Set(undo.map(x=>x.photo).filter(Boolean)).size>3)undo.shift();redo.length=0;$('#undo').disabled=false;$('#redo').disabled=true
}
function restore(from,to){
 stopSpin();if(!from.length)return;
 const s=from.pop();to.push(snapshot());state=JSON.parse(s.json);page=s.page;photo=s.photo;sync()
}
$('#undo').onclick=()=>restore(undo,redo);$('#redo').onclick=()=>restore(redo,undo);
document.addEventListener('keydown',e=>{
 if(e.target.matches('input')||out.open||!(e.ctrlKey||e.metaKey))return;
 if(['KeyZ','KeyY'].includes(e.code)){e.preventDefault();$(e.code==='KeyY'||e.shiftKey?'#redo':'#undo').click()}
});
function fit(){
 const el=$('#surface'),w=min(el.clientWidth,el.clientHeight*1200/ratio());
 art.style.width=w+'px';art.style.height=w*ratio()/1200+'px'
}
function object(p,px){
 const product=state.product;
 if(product===3)return photo;
 if(!model)return fallbacks[product]?.[state.color];
 return model({...state.frames[p],product,color:finishes[state.color][1],accent:backgrounds[state.bg][4],light:state.light},px)
}
const thumbs=all('#pages canvas');
function paint(canvas,p,width,source){
 const height=round(width*ratio()/1200);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 draw(canvas,state,p,source)
}
let ghost;
function transition(kind,dir=1){
 if(reduced.matches||document.activeElement?.matches(':focus-visible')||!art.width)return;
 ghost?.remove();
 const copy=ghost=document.createElement('canvas');
 copy.setAttribute('aria-hidden','true');copy.width=art.width;copy.height=art.height;
 copy.getContext('2d').drawImage(art,0,0);
 copy.style.cssText='position:absolute;pointer-events:none;width:'+art.style.width+';height:'+art.style.height;
 $('#surface').append(copy);
 const frames=kind==='page'?[{opacity:1,transform:'none'},{opacity:0,transform:'translateX('+(-dir*15)+'px) scale(.97)'}]:
 kind==='design'?[{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 0 100%)'}]:[{opacity:1},{opacity:0}];
 copy.animate(frames,{duration:kind==='design'?400:220,easing:kind==='design'?'cubic-bezier(.77,0,.175,1)':'cubic-bezier(.23,1,.32,1)'}).onfinish=()=>copy.remove()
}
function refresh(full=false,quick=false){
 cancelAnimationFrame(renderTick);
 const width=quick?504:900;
 const src=object(page,width);
 paint(art,page,width,src);
 paint(thumbs[page],page,180,src);
 if(!quick)all('#layouts canvas').forEach((canvas,design)=>{
  canvas.width=78;canvas.height=round(78*ratio()/1200);
  draw(canvas,{...state,design},page,src)
 });
 if(full)thumbs.forEach((canvas,i)=>{if(i!==page)paint(canvas,i,180,object(i,192))});
 fit()
}
function queue(){
 cancelAnimationFrame(renderTick);renderTick=requestAnimationFrame(()=>refresh(false,true))
}
function sync(full=true){controls();refresh(full);store()}
function flip(next){
 stopSpin();if(page===(next+3)%3)return;transition('page',next>page?1:-1);page=(next+3)%3;sync(false)
}
function choose(key,i){
 stopSpin();if(key==='page'){flip(i);return}
 if(state[key]===i)return;
 if(key!=='ratio')transition(key);
 remember();
 if(key==='product'){
  state={...productState(i),design:state.design,bg:state.bg,ratio:state.ratio,color:state.color,light:state.light};photo=null
 }else state[key]=i;
 sync();

}
for(const key of ['page','product','ratio','color','bg','design']){
 all('[data-'+key+']').forEach(b=>b.onclick=()=>choose(key,+b.dataset[key]))
}
for(const b of all('[data-tab]'))b.onclick=()=>switchTab(b.dataset.tab);
$('#prev').onclick=()=>flip(page-1);$('#next').onclick=()=>flip(page+1);
$('#home').onclick=()=>{
 stopSpin();remember();const [yaw,pitch,roll]=poses[page][state.product];Object.assign(frame(),{yaw,pitch,roll,zoom:100});sync(false)
};
$('#reset').onclick=()=>{stopSpin();remember();state=productState(0);page=0;photo=null;switchTab('scene');sync();notify('Настройки сброшены')};
function rangeChange(id,n){
 if(id==='light')state.light=n;else frame()[id]=n;
 setRanges();queue()
}
for(const [id] of ranges){
 const input=$('#'+id);let editing=false;
 input.oninput=()=>{const n=+input.value;stopSpin();if(!editing){remember();editing=true}rangeChange(id,n)};
 input.onchange=()=>{editing=false;sync(id==='light')}
}
fields.forEach((input,i)=>{
 let editing=false;
 input.oninput=()=>{
  stopSpin();if(!editing){remember();editing=true}
  state.copy[i]=input.value;refresh(true);store()
 };input.onblur=()=>editing=false
});
$('#labelled').onchange=e=>{remember();state.labelled=e.target.checked;sync()};
function stopSpin(){
 if(!spinning)return;
 spinning=false;cancelAnimationFrame(raf);$('#spin').setAttribute('aria-pressed','false');
 $('#spin').innerHTML=svg('rotate')+' Вращать';remember(spinSnapshot);sync(false)
}
function spin(t){
 if(!spinning)return;
 const dt=min(70,t-lastTick);lastTick=t;
 frame().yaw=wrap(frame().yaw+dt*.042);setRanges();refresh(false,true);
 raf=requestAnimationFrame(spin)
}
$('#spin').onclick=()=>{
 if(spinning){stopSpin();return}
 spinSnapshot=snapshot();spinning=true;$('#spin').setAttribute('aria-pressed','true');$('#spin').innerHTML=svg('pause')+' Стоп';lastTick=performance.now();raf=requestAnimationFrame(spin)
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpin()});
art.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 stopSpin();art.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,...frame(),before:snapshot()}
};
art.onpointermove=e=>{
 if(!drag||!art.hasPointerCapture(e.pointerId))return;
 frame().yaw=wrap(drag.yaw+(e.clientX-drag.x)*260/art.clientWidth);
 if(model&&state.product!==3)frame().pitch=clamp(drag.pitch+(e.clientY-drag.y)*125/art.clientHeight,-55,55);
 setRanges();queue()
};
art.onlostpointercapture=()=>{if(!drag)return;if(snapshot().json!==drag.before.json)remember(drag.before);drag=null;sync(false)};
art.onkeydown=e=>{
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();stopSpin();remember();const n=e.key.endsWith('Left')||e.key.endsWith('Up')?-10:10;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')frame().yaw=wrap(frame().yaw+n);
 else frame().pitch=clamp(frame().pitch+n,-55,55);
 sync(false)
};
$('#upload').onclick=$('#photo').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>15000000){notify('Выбери PNG, JPG или WebP до 15 МБ');return}
 const src=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=src;await img.decode();
  const scale=min(1,1800/max(img.width,img.height)),buf=document.createElement('canvas');
  buf.width=max(1,round(img.width*scale));buf.height=max(1,round(img.height*scale));buf.getContext('2d').drawImage(img,0,0,buf.width,buf.height);
  stopSpin();remember();photo=buf;
  state={...productState(3),design:state.design,bg:state.bg,ratio:state.ratio,copy:state.product===3?state.copy:products[3].slice(1)};sync();notify('Фото остаётся в этой вкладке')
 }catch{notify('Не удалось открыть фото')}finally{URL.revokeObjectURL(src)}
};
function proof(){
 stopSpin();$('#loop').hidden=!model||state.product===3||!canWebP;$('#proof').replaceChildren(...thumbs.map(t=>{
  const c=document.createElement('canvas');c.width=t.width;c.height=t.height;c.getContext('2d').drawImage(t,0,0);return c
 }));
 $('#resolution').textContent='1200 × '+ratio()+' px';$('#info').textContent='Файлы создаются в браузере';
 $('#single').textContent='Карточка 0'+(page+1);selected('ext',ext);out.showModal()
}
$('#export').onclick=proof;
for(const b of all('[data-ext]'))b.onclick=()=>{ext=b.dataset.ext;selected('ext',ext)};
$('.close').onclick=()=>out.close();
out.oncancel=e=>{if(busy)e.preventDefault()};
out.onclick=e=>{
 const b=out.getBoundingClientRect();
 if(!busy&&e.target===out&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))out.close()
};
$('#loop').onclick=async()=>{
 if(busy)return;
 busy=true;const buttons=all('#out button');buttons.forEach(b=>b.disabled=true);
 const c=document.createElement('canvas'),s=structuredClone(state);
 c.width=600;c.height=ratio()/2;
 try{
  const file=await loop(c,(t,i,total)=>{
   $('#info').textContent='Создаём анимацию · '+i+' / '+total;
   const f=s.frames[page];f.yaw=frame().yaw+t*360;
   const image=model({...f,product:s.product,color:finishes[s.color][1],accent:backgrounds[s.bg][4],light:s.light},640);
   draw(c,s,page,image)
  });
  const a=document.createElement('a');a.download='forma-360.webp';a.href=URL.createObjectURL(file);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000);
  $('#info').textContent='Готово · '+c.width+' × '+c.height+' px'
 }catch{$('#info').textContent='Не удалось собрать WebP. Сохрани кадр в PNG или JPG.'}
 finally{busy=false;buttons.forEach(b=>b.disabled=false)}
};
out.onclose=()=>{if(player.state==='playing'||player.state==='paused')player.stop()};
async function download(series){
 busy=true;const btns=all('#out button');btns.forEach(b=>b.disabled=true);
 const format=ext,filename='forma-'+['wave','focus','nord','photo'][state.product],files={};
 const ids=series?[0,1,2]:[page];
 try{
  const c=document.createElement('canvas');
  for(const id of ids){
   $('#info').textContent='Создаём карточку 0'+(id+1)+'…';
   paint(c,id,1200,object(id,id===1?1500:1200));
   const b=await new Promise(r=>c.toBlob(r,'image/'+format,.96));if(!b)throw Error('encode');
   files[filename+'-0'+(id+1)+'.'+(format==='jpeg'?'jpg':'png')]=new Uint8Array(await b.arrayBuffer())
  }
  const name=Object.keys(files)[0],file=new Blob([series?zipSync(files,{level:0}):files[name]],{type:series?'application/zip':'image/'+format});
  const a=document.createElement('a');a.download=series?filename+'.zip':name;a.href=URL.createObjectURL(file);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000);
  $('#info').textContent=series?'Архив с тремя карточками готов':'Карточка готова'
 }catch{$('#info').textContent='Ошибка экспорта. Попробуй скачать один кадр.'}finally{busy=false;btns.forEach(b=>b.disabled=false)}
}
$('#single').onclick=()=>download(false);$('#all').onclick=()=>download(true);

// The guide drives actual controls. It never writes over the visitor's saved session.
const guide=$('#guide');
async function reveal(el,animate,ease){
 const box=params.getBoundingClientRect(),r=el.getBoundingClientRect();
 if(!params.contains(el)||r.top>=box.top+4&&r.bottom<=box.bottom-4)return true;
 const start=params.scrollTop,end=clamp(start+r.top-box.top-(box.height-r.height)/2,0,params.scrollHeight-params.clientHeight);
 return animate(reduced.matches?1:440,t=>params.scrollTop=start+(end-start)*ease(t))
}
const step=(target,label,wait=740)=>({target,label,wait,reveal});
const steps=[
 step('[data-color="3"]','Выбираем лавандовый корпус',1350),
 step('[data-bg="1"]','Подбираем фон'),
 {label:'Поворачиваем наушники',wait:670,perform:async({animate,ease,move,tap,place,reduced})=>{
  const r=art.getBoundingClientRect(),x=r.left+r.width*.33,y=r.top+r.height*.54;
  if(!await move(x,y))return false;
  tap();remember();
  const from=frame().yaw;
  if(!await animate(reduced?35:1670,t=>{
   const f=ease(t);place(x+f*r.width*.37,y-r.height*.11*Math.sin(f*Math.PI));
   frame().yaw=from+96*f;frame().pitch=14+14*Math.sin(Math.PI*f);setRanges();refresh(false,true)
  }))return false;
  sync(false);return true
 }},
 step('[data-design="2"]','Пробуем тёмный макет'),
 step('[data-page="1"]','Смотрим деталь крупным планом',1030),
 step('[data-page="2"]','Проверяем характеристики',1250),
 step('[data-page="0"]','Возвращаемся к обложке',980),
 step('[data-tab="text"]','Меняем название'),
 step('#name','Вводим название модели',500),
 {label:'Обновляем всю серию',wait:220,perform:async({animate,reduced})=>{
  remember();
  return animate(reduced?35:900,t=>{
   const text='WAVE PRO'.slice(0,4+Math.floor(t*4));
   if(state.copy[0]!==text){state.copy[0]=text;$('#name').value=text;refresh(true)}
  })
 }},
 step('#export','Смотрим готовую серию',1230)
];
player=createWalkthrough({
 steps,guard:'#controls',root:()=>out.open?out:document.body,
 reset(){
  stopSpin();
  if(!previewOnly)suspended={snapshot:snapshot(),undo:undo.slice(),redo:redo.slice()};
  previewOnly=true;undo.length=redo.length=0;photo=null;page=0;state=productState(0);switchTab('scene');sync()
 },
 onStep(s,i){
  $('#counter').textContent=(i+1)+' / '+steps.length;$('#hint').textContent=s.label;$('#guide i').style.transform='scaleX('+((i+1)/steps.length)+')'
 },
 onState(mode){
  guide.hidden=mode==='manual'||mode==='ended';
  $('#own').hidden=!previewOnly;$('#own').title='Вернуться к своему проекту';
  $('#tour').innerHTML=svg(mode==='playing'?'pause':'play')+({playing:'Пауза',paused:'Дальше',manual:'Автопоказ',ended:'Повторить'})[mode];
  if(mode==='ended')$('#info').textContent='Выбери формат или закрой окно, чтобы продолжить вручную'
 }
});
$('#tour').onclick=()=>player.toggle();
$('#own').onclick=()=>{
 stopSpin();previewOnly=false;player.stop();
 if(suspended){
  state=JSON.parse(suspended.snapshot.json);photo=suspended.snapshot.photo;page=suspended.snapshot.page;
  undo.splice(0,undo.length,...suspended.undo);redo.splice(0,redo.length,...suspended.redo);suspended=null;
  switchTab('scene');sync()
 }
};
function loadLocal(){
 try{
  const v=JSON.parse(localStorage.getItem(saveKey));
  if(!v||![0,1,2].includes(v.product)||![0,1,2].includes(v.ratio)||![0,1,2,3,4].includes(v.color)||![0,1,2,3,4].includes(v.bg))return;
  if(v.frames?.length!==3||!v.frames.every(f=>['yaw','pitch','zoom','roll'].every(k=>Number.isFinite(f[k])))||!Number.isFinite(v.light))return;
  if(v.copy?.length!==8||!v.copy.every(s=>typeof s==='string'))return;
  v.design=[0,1,2].includes(v.design)?v.design:0;state=v
 }catch{}
}
async function init(){
 loadLocal();
 try{model=engine()}catch{
  await new Promise((ok,fail)=>{
   const script=document.createElement('script');
   script.onload=ok;script.onerror=fail;script.src='stills.js';
   document.head.append(script)
  });
  await Promise.all(products.slice(0,3).map(async(_,i)=>{
   fallbacks[i]=[];
   await Promise.all(finishes.map(async(_,j)=>{
    const im=new Image();im.src=window.formaStills[i][j];await im.decode();fallbacks[i][j]=im
   }))
  }));
  notify('WebGL недоступен. Используем плоские ракурсы.')
 }
 for(const [i,c] of all('#products canvas').entries()){
  const m=model?model({product:i,color:finishes[0][1],accent:'#ff6724',light:103,yaw:poses[0][i][0],pitch:12,roll:-11},132):fallbacks[i][0];
  c.getContext('2d').drawImage(m,4,4,124,124)
 }
 await Promise.all([document.fonts.load('900 42px Onest','АБW'),document.fonts.load('500 30px Onest','Проверка')]);
 $('#loading').remove();document.body.inert=false;new ResizeObserver(fit).observe($('#surface'));
 switchTab('scene');sync();document.body.dataset.ready='true';
 if(url.has('tour')&&!url.has('manual'))player.play();
 else player.stop()
}
init().catch(()=>{$('#loading').textContent='Не удалось загрузить студию. Обнови страницу.'});
