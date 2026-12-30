const $=q=>document.querySelector(q);
const concepts=[
 ['Pixel Forge','Студия пиксельной анимации','Редактор со слоями, палитрами и покадровой анимацией. Полупрозрачный предыдущий кадр помогает рисовать движение. Результат можно будет сохранить как GIF или набор кадров.'],
 ['Showroom 3D','Конструктор витрин для товаров','Продавец загружает модель товара, меняет материалы и свет, выбирает ракурсы. Из одной сцены можно будет получить интерактивную витрину для сайта, серию карточек и короткий ролик.']
];
$('#concepts').innerHTML=concepts.map(([name,tag,description])=>`<details><summary><b>${name}</b><span>${tag}</span></summary><p>${description}</p></details>`).join('');
const dialog=$('dialog'),demo=$('#demo');
function launch(id,route=''){
 const frame=document.createElement('iframe');
 const title=id==='koma'?'KOMA Sushi Club':'Order Desk';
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
$('#previewKoma').onclick=$('#openKoma').onclick=()=>launch('koma','?tour');
$('#jumpBox').onclick=()=>launch('koma','#set');
$('#previewDesk').onclick=$('#openDesk').onclick=()=>launch('desk','?tour');
$('#handsOn').onclick=()=>launch('desk','?manual');
for(const shots of document.querySelectorAll('.shots')){
 const images=[...shots.querySelectorAll('img')];
 const buttons=[...shots.querySelectorAll('.choose button')];
 buttons.forEach((b,i)=>b.onclick=()=>{
  images.forEach((img,j)=>img.hidden=i!==j);
  buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
 });
}
const menu=$('#mobileMenu');
function toggleMenu(show){
 menu.setAttribute('aria-expanded',String(show));$('#links').classList.toggle('open',show);
}
menu.onclick=()=>toggleMenu(!$('#links').classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
$('#size').onclick=()=>expand(!dialog.classList.contains('full'));
$('#exit').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{demo.replaceChildren();expand(false)};
