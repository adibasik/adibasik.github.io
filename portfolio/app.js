const $=q=>document.querySelector(q);
const dialog=$('dialog'),demo=$('#demo');
function launch(id,route=''){
 const frame=document.createElement('iframe');
 const title={forma:'FORMA',koma:'KOMA Sushi Club',desk:'Order Desk'}[id];
 $('#projectTitle').textContent=title;
 $('#source').href='https://github.com/adibasik/adibasik.github.io/tree/main/portfolio/'+id;
 frame.title=title+' · демо';
 frame.src=id+'/index.html'+route;
 frame.addEventListener('load',()=>{
   try{frame.contentDocument.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!frame.contentDocument.querySelector('dialog[open]'))dialog.close()
   })}catch{}
 });

 demo.replaceChildren(frame);
 dialog.showModal();
 $('#exit').focus();
}
function expand(full){
 dialog.classList.toggle('full',full);
 $('#size use').setAttribute('href',full?'#shrink':'#expand');
 $('#size').setAttribute('aria-label',full?'Свернуть':'Развернуть');
}
$('#previewForma').onclick=$('#openForma').onclick=()=>launch('forma','?tour');
$('#editForma').onclick=()=>launch('forma','?manual');
$('#previewKoma').onclick=$('#openKoma').onclick=()=>launch('koma','?tour');
$('#jumpBox').onclick=()=>launch('koma','#set');
$('#previewDesk').onclick=$('#openDesk').onclick=()=>launch('desk','?tour');
$('#handsOn').onclick=()=>launch('desk','?manual');
for(const shots of document.querySelectorAll('.shots')){
 const images=[...shots.querySelectorAll('[data-view]')];
 const buttons=[...shots.querySelectorAll('.choose button')];
 buttons.forEach((b,i)=>b.onclick=e=>{
  if(!images[i].hidden)return;
  images.forEach((img,j)=>img.hidden=i!==j);
  if(!silent.matches&&e.detail)images[i].animate([{opacity:.42,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.23,1,.32,1)'});
  buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
 });
}
const menu=$('#mobileMenu');
function toggleMenu(show){
 menu.setAttribute('aria-expanded',String(show));$('#links').classList.toggle('open',show);
}
menu.onclick=()=>toggleMenu(!$('#links').classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
$('#size').onclick=()=>expand(!dialog.classList.contains('full'));
$('#exit').onclick=()=>{demo.replaceChildren();dialog.close()};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{if(!dialog.open){demo.replaceChildren();expand(false)}};

const silent=matchMedia('(prefers-reduced-motion: reduce)');
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggleMenu(false);menu.focus()}
});
const pixels=$('#pixels'),ctx=pixels.getContext('2d');
const palette=['#232132','#fa854b','#ffd178','#ffeece','#9ebaf7','#91c8a9','#df7995'];
const names=['Чернильный','Рыжий','Медовый','Молочный','Небесный','Мятный','Розовый'];
let paint=4;
const template=[
'0000000000000000',
'0000000000000000',
'0010000000000100',
'0011000000001100',
'0012100000012100',
'0011111111111100',
'0111111111111110',
'0111111111111110',
'0110011111100110',
'0110011111100110',
'0111122002211110',
'0011122222211100',
'0001111111111000',
'0000444444440000',
'0000044444400000',
'0000000000000000'];
function initial(){
 template.forEach((s,y)=>[...s].forEach((n,x)=>{ctx.fillStyle=palette[n];ctx.fillRect(x,y,1,1)}))
}
initial();
palette.forEach((color,i)=>{
 const b=document.createElement('button');b.style.background=color;
 b.setAttribute('aria-label',names[i]);b.title=names[i];b.setAttribute('aria-pressed',String(i===paint));
 b.onclick=()=>{$('#palette [aria-pressed=true]').setAttribute('aria-pressed','false');paint=i;b.setAttribute('aria-pressed','true')};$('#palette').append(b)
});
let cell=[7,7],last;
const cursor=document.createElement('span');cursor.className='brush';cursor.setAttribute('aria-hidden','true');
const pad=document.createElement('div');pad.className='pixelArt';pixels.before(pad);pad.append(pixels,cursor);
function position(x,y){
 cell=[Math.min(15,Math.max(0,x)),Math.min(15,Math.max(0,y))];
 cursor.style.transform='translate('+cell[0]*100+'%,'+cell[1]*100+'%)'
}
function dab(){
 const [x,y]=cell,[a,b]=last||cell,n=Math.max(1,Math.abs(a-x),Math.abs(b-y));
 ctx.fillStyle=palette[paint];
 for(let j=1;j<=n;j++)ctx.fillRect(Math.round(a+(x-a)*j/n),Math.round(b+(y-b)*j/n),1,1);
 last=cell
}
function pointer(e){
 const b=pixels.getBoundingClientRect();
 position(Math.floor(16*(e.clientX-b.left)/b.width),Math.floor(16*(e.clientY-b.top)/b.height));
 if(pixels.hasPointerCapture(e.pointerId))dab()
}
pixels.onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;last=null;pixels.setPointerCapture(e.pointerId);pointer(e)};
pixels.onpointermove=pointer;pixels.onlostpointercapture=()=>last=null;
pixels.onkeydown=e=>{
 const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 if(dirs[e.key]){e.preventDefault();position(cell[0]+dirs[e.key][0],cell[1]+dirs[e.key][1])}
 else if(e.key===' '||e.key==='Enter'){e.preventDefault();last=null;dab()}
};
position(7,7);
$('#resetCat').onclick=initial;
$('#saveCat').onclick=()=>{
 const full=document.createElement('canvas');full.width=full.height=512;
 const g=full.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(pixels,0,0,512,512);
 const a=document.createElement('a');a.download='pixel-cat.png';a.href=full.toDataURL();a.click()
};

// Animate a gallery only on its first appearance in the viewport.
if(!silent.matches){
 const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   reveal.unobserve(entry.target);
   if(silent.matches||entry.boundingClientRect.top<60)continue;
   entry.target.animate([{transform:'translateY(16px)',opacity:.64},{transform:'none',opacity:1}],{duration:480,easing:'cubic-bezier(.23,1,.32,1)'})
  }
 },{threshold:.12});
 document.querySelectorAll('.shots,.pixelArt').forEach(el=>reveal.observe(el))
}
