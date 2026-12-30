'use strict';
if(tourPage){
 const bar=$('#showbar'),pause=$('#pauseTour'),phase=$('#phase');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const anchor=$('.heroBtns [href="#set"]');
 const cameraHidden=()=>$('.camera').hidden;
 async function reveal(el,animate,ease){
  const rect=el.getBoundingClientRect(),panel=modal.open;
  const top=panel?$('.modalhead').offsetHeight:$('header').offsetHeight;
  const bottom=innerHeight-bar.offsetHeight-36;
  if(rect.top>=top+8&&rect.bottom<=bottom)return true;
  const scroller=panel?modal:document.scrollingElement,from=scroller.scrollTop;
  const distance=rect.top+rect.height/2-(top+bottom)/2;
  const dest=Math.max(0,Math.min(scroller.scrollHeight-scroller.clientHeight,from+distance));
  return animate(reduce.matches?30:620,t=>scroller.scrollTo({top:from+(dest-from)*ease(t),behavior:'instant'}))
 }
 const steps=[
  ['.heroBtns [href="#set"]','Открываем конструктор',1350],
  ['[data-recipe="051"]','Выбираем лосось',1900],
  ['[data-act=rotate][data-id="-1"]','Поворачиваем сет',930,cameraHidden],
  ['[data-act=reset]','Смотрим сверху',1120,cameraHidden],
  ['#addSet','Добавляем 12 роллов',1350],
  ['[data-act=checkout]','Проверяем корзину',1700],
  ['[data-id=pickup]','Выбираем самовывоз',1280],
  ['form button[type=submit]','Завершаем демо-заказ',1560]
 ].map(([target,label,wait,skip])=>({target,label,wait,skip,reveal}));
 const show=createWalkthrough({
  steps,guard:'#showbar,#startTour',
  root(){
   const parent=modal.open?modal:document.body;
   if(bar.parentElement!==parent)parent.append(bar);
   return parent
  },
  reset(){
   modal.close();cart={};rows=[0,2,3];favorites=[];filter=0;mode='delivery';
   $('#query').value='';display();drawRows();viewer?.home?.();
   scrollTo({top:0,behavior:'instant'})
  },
  onStep(step){phase.textContent=step.label},
  onState(state){
   bar.hidden=state==='manual';
   pause.textContent=({playing:'Пауза',paused:'Дальше',ended:'Повторить'})[state]||'Автопоказ';
   if(state==='ended')phase.textContent='Готово · без оплаты'
  }
 });
 anchor.addEventListener('click',e=>{
  if(show.state!=='playing')return;
  e.preventDefault();scrollTo({top:$('#set').getBoundingClientRect().top+scrollY-$('header').offsetHeight,behavior:reduce.matches?'instant':'smooth'})
 });
 $('#startTour').onclick=e=>{e.preventDefault();show.play()};
 pause.onclick=()=>show.toggle();
 $('#ownTour').onclick=()=>show.stop();
 show.play()
}
