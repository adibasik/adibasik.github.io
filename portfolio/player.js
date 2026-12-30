// Shared interaction player. Steps point at the same controls visitors use.
(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=t=>t*t*t*(10+t*(6*t-15));
 const style=document.createElement('style');
 style.textContent=`
 #demoPointer{position:fixed;left:0;top:0;width:31px;height:36px;pointer-events:none;z-index:2147483645;will-change:transform;transition:opacity .24s;opacity:0}
 #demoPointer svg{display:block;width:31px;height:36px;filter:drop-shadow(0 2px 3px #0009);transform-origin:3px 3px}
 #demoPointer[data-visible]{opacity:1}
 #demoPointer i{position:absolute;top:3px;left:3px;width:42px;height:42px;margin:-21px;opacity:0;border:1.75px solid var(--pointer-color,#80c8ff);border-radius:100%;background:color-mix(in srgb,var(--pointer-color,#80c8ff) 16%,transparent)}
 .demo-aim{box-shadow:0 0 0 2px var(--pointer-color,#80c8ff),0 0 16px #84a1fe35!important;transition:box-shadow .19s}
 @media(prefers-reduced-motion:reduce){#demoPointer{display:none}}`;
 document.head.append(style);
 window.createWalkthrough=function({steps,reset,onState,onStep,root,guard}){
  const pointer=document.createElement('div');pointer.id='demoPointer';pointer.setAttribute('aria-hidden','true');
  pointer.innerHTML='<i></i><svg viewBox="0 0 32 36"><path d="M3 3 Q3 2 4 3L26 18Q27 19 25 19L16 20L12 30Q11 32 10 30Z" stroke="#111927" stroke-width="1.6" fill="#f3f6ff" stroke-linejoin="round"/></svg>';
  document.body.append(pointer);
  let mode='manual',index=0,token=0,x=innerWidth*.45,y=innerHeight*.32,stepAnim,focusTarget;
  const place=(a,b)=>{x=a;y=b;pointer.style.transform='translate3d('+(x-3)+'px,'+(y-3)+'px,0)'};
  const attach=()=>{
   const dest=root?.()||document.body;
   if(pointer.parentElement!==dest)dest.append(pointer)
  };
  const cancel=()=>{
   token++;stepAnim?.();focusTarget?.classList.remove('demo-aim');focusTarget=null;
   pointer.removeAttribute('data-visible')
  };
  function setMode(next){
   mode=next;onState?.(mode,index);attach()
  }
  function stop(next='manual'){
   cancel();setMode(next)
  }
  // Animation time is suspended while paused or while the document is hidden.
  function animate(ms,fn=()=>{}){
   return new Promise(resolve=>{
    let time=0,last=performance.now(),frame;
    const finish=result=>{cancelAnimationFrame(frame);stepAnim=null;resolve(result)};
    stepAnim=()=>finish(false);
    function tick(now){
     if(mode==='playing'&&!document.hidden){
      time+=Math.min(80,Math.max(0,now-last));fn(clamp(time/ms));
      if(time>=ms){finish(true);return}
     }
     last=now;frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
   })
  }
  async function move(tx,ty){
   const sx=x,sy=y,dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
   const bend=Math.min(48,d*.11)*(dx<0?-1:1);
   return animate(reduced.matches?100:Math.min(1020,400+Math.sqrt(d)*20),t=>{
    const f=ease(t),arc=Math.sin(Math.PI*f)*bend;
    place(sx+dx*f-arc*dy/(d||1),sy+dy*f+arc*dx/(d||1))
   })
  }
  function tap(){
   if(reduced.matches)return;
   pointer.querySelector('i').animate([{opacity:.95,transform:'scale(.16)'},{opacity:0,transform:'scale(1.48)'}],{duration:570,easing:'ease-out'});
   pointer.querySelector('svg').animate([{transform:'scale(1)'},{transform:'scale(.76)',offset:.33},{transform:'scale(1)'}],{duration:320})
  }
  async function run(){
   const session=token;
   while(index<steps.length&&session===token){
    const step=steps[index];
    if(step.skip?.()){index++;continue}
    onStep?.(step,index);attach();
    if(!await animate(step.wait??950))return;
    if(step.perform){
     if(!await step.perform({animate,move,tap,place,ease,reduced:reduced.matches,hide:()=>pointer.removeAttribute('data-visible')}))return;
    }else{
     let target;
     for(let attempt=0;attempt<35;attempt++){
      target=document.querySelector(step.target);
      if(target?.offsetWidth&&!target.disabled)break;
      if(!await animate(110))return
     }
     if(!target?.offsetWidth||target.disabled){stop();return}
     if(step.reveal){
      if(!await step.reveal(target,animate,ease))return
     }else{
      const b=target.getBoundingClientRect();
      if(b.top<0||b.bottom>innerHeight||target.closest('#board,#history,dialog')){
       target.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduced.matches?'instant':'smooth'});
       if(!await animate(reduced.matches?40:340))return
      }
     }
     const box=target.getBoundingClientRect();
     const tx=box.left+box.width*(step.x??.56),ty=box.top+box.height*.55;
     pointer.setAttribute('data-visible','');
     if(!await move(tx,ty))return;
     focusTarget=target;target.classList.add('demo-aim');
     if(!await animate(195))return;
     tap();if(!await animate(108))return;
     target.classList.remove('demo-aim');focusTarget=null;
     if(!target.isConnected){stop();return}
     target.click();attach();
     if(!await animate(210))return;
    }
    if(session!==token)return;
    index++
   }
   if(session===token&&await animate(900))stop('ended')
  }
  function play(){
   cancel();index=0;reset?.();place(innerWidth*.48,innerHeight*.32);setMode('playing');run()
  }
  function toggle(){
   if(mode==='playing')setMode('paused');
   else if(mode==='paused')setMode('playing');
   else play()
  }
  function takeover(e){
   if(mode==='manual'||e.target.closest?.(guard||'[data-player]'))return;
   if(e.type==='keydown'&&['Shift','Control','Alt','Meta'].includes(e.key))return;
   stop()
  }
  for(const name of ['pointerdown','keydown','wheel'])document.addEventListener(name,takeover,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')setMode('paused')});
  return {play,stop,toggle,get state(){return mode}}
 }
})();
