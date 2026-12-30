// Landscapes are painted at a low resolution and scaled with nearest-neighbour sampling.
const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function painter(c, seed=441){
 const g=c.getContext('2d'), w=c.width,h=c.height;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function rect(x,y,a,b,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))}
 function disc(x,y,r,color){for(let i=-r;i<=r;i++){let d=Math.round(Math.sqrt(r*r-i*i));rect(x-d,y+i,2*d+1,1,color)}}
 function gradient(y,end,colors){let l=g.createLinearGradient(0,y,0,end);colors.forEach((v,i)=>l.addColorStop(i/(colors.length-1),v));rect(0,y,w,end-y,l)}
 function glow(x,y,r,from,to){let l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,from);l.addColorStop(1,to);rect(x-r,y-r,2*r,2*r,l)}
 function pine(x,y,s,color,lit){
   rect(x,y-s,Math.max(1,s/35),s,color);
   for(let j=2;j<s*.91;j++){
     let t=j/s, d=(.2+.8*t)*s*(.12+rand()*.05)*(.55+.55*((t*7)%1));
     let a=Math.floor(d*(.7+rand()*.6)),b=Math.floor(d*(.7+rand()*.6));
     rect(x-a,y-s+j,a+b+1,1,color);
     if(lit&&rand()>.42)rect(x-a,y-s+j,1+rand()*1.5,1,lit)
   }
 }
 function hill(points,end,color,rough=1,trees=0,highlight=''){
   let n=0,v=0;
   for(let x=0;x<w;x++){
     while(n<points.length-2&&x>points[n+1][0])n++;
     const [a,b]=points[n],[k,m]=points[n+1];
     v=.8*v+(rand()-.5)*rough*2;
     let y=b+(m-b)*(x-a)/(k-a)+v+Math.sin(x*.45)*rough;
     if(y>=end)continue;
     rect(x,y,1,end-y,color);
     if(highlight&&m<b)rect(x,y,1,rand()*3,highlight);
     if(trees&&rand()<.52)pine(x,y+1,Math.min(trees,2+(end-y)*1.5)*(.18+rand()*.82),color)
   }
 }
 function star(x,y,col){rect(x-1,y,3,1,col);rect(x,y-2,1,5,col)}
 function sprite(a,x,y,palette,s=1){a.forEach((row,i)=>[...row].forEach((key,j)=>{if(palette[key])rect(x+j*s,y+i*s,s,s,palette[key])}))}
 return {g,w,h,rand,rect,disc,gradient,glow,pine,hill,star,sprite}
}
function landscape(){
 const sky=document.querySelector('#sky'), output=sky.getContext('2d'), base=makeCanvas(640,250);
 const {g,w,h,rand,rect,disc,gradient,glow,hill,pine,star,sprite}=painter(base);
 gradient(0,158,['#191933','#44335b','#9e5269','#ff8050','#ffcb74']);
 glow(444,115,142,'#ffb343e0','#ff5e3100');
 let stars=[];
 for(let i=0;i<225;i++){
   let x=Math.floor(rand()*w),y=Math.floor(rand()**1.5*89);
   rect(x,y,1,1,'rgba(255,230,200,'+(.15+rand()*.72)+')');
   if(i%11===0)stars.push([x,y])
 }
 for(let [x,y] of [[307,36],[390,58],[492,27],[548,52],[237,79],[343,72]]) star(x,y,'#ffe0b9');
 for(let i=0;i<58;i++){
   let x=rand()*w,y=34+rand()*83;
   if(Math.abs(x-444)<46)continue;
   for(let j=0;j<20;j++){
     let a=rand()*50,t=Math.sin(a/50*Math.PI);
     rect(x+a,y-t*rand()*7,4+rand()*18,1+rand()*2,y>76?'#ff9b6244':'#d684972c')
   }
   rect(x+10,y+2,35,1,'#ffbc813d')
 }
 glow(444,108,72,'#fff570','#ffb33200');
 disc(444,108,31,'#fff4b1');
 for(let i=0;i<8;i++)rect(391+rand()*50,117+i*3,40+rand()*56,1+Math.floor(i/5),'#ffb65c');
 for(let i=0;i<5;i++){
   let x=[385,394,403,397,410][i],y=[87,82,88,93,86][i];
   rect(x-2,y-1,2,1,'#563044');rect(x,y,1,1,'#563044');rect(x+1,y-1,2,1,'#563044')
 }
 hill([[0,95],[273,132],[312,105],[331,119],[359,102],[399,134],[418,126],[441,146],[466,132],[493,115],[510,123],[557,89],[640,119]],163,'#c66658',1.45,0,'#ffac69');
 hill([[0,128],[275,109],[303,121],[321,116],[354,137],[374,124],[415,149],[445,150],[481,130],[500,139],[542,102],[570,122],[640,80]],162,'#88455b',1.18,0,'#ee805c');
 hill([[0,100],[240,102],[293,127],[325,135],[336,130],[396,153],[419,155],[451,157],[488,151],[534,126],[554,131],[600,94],[640,125]],161,'#583551',.86,5);
 hill([[0,120],[280,119],[330,145],[362,150],[394,160],[477,162],[530,146],[610,130],[640,114]],164,'#352844',.55,9);
 gradient(159,250,['#f98b5e','#a34e66','#492b51','#1f1b31']);
 for(let i=0;i<930;i++){
   let x=rand()*w,y=159+rand()*78;let light=Math.abs(x-444)<rand()*((y-159)*.46+10);
   rect(x-rand()*9,y,rand()*17,1,light?'#ffd781':['#42264944','#ffb26977','#ff825355'][i%3])
 }
 hill([[0,120],[199,125],[278,141],[311,155],[358,166],[383,171],[400,176],[640,188]],174,'#30223c',.4,8);
 hill([[0,109],[195,134],[273,151],[324,170],[359,179],[382,187],[640,211]],185,'#201c32',.6,13);
 for(let i=0;i<14;i++)pine(265+rand()*65,177,20+rand()*38,'#201c32');
 for(let i=0;i<36;i++)pine(535+rand()*113,185,20+rand()*67,'#241d32');
 for(let [x,s] of [[562,85],[588,114],[610,91],[631,151],[650,117]])pine(x,192,s,'#161525','#382136');
 hill([[0,162],[272,182],[315,193],[342,213],[404,242],[443,247],[503,207],[538,203],[589,172],[640,148]],250,'#131321',1,12);
 for(let i=0;i<24;i++)pine(242+rand()*102,236,30+rand()*71,'#11111e');
 const rock='#12111d';
 for(let i=0;i<70;i++){
   let x=476+i*.9+Math.floor(i/6)*3+Math.sin(i/4)*4,y=188+i;
   rect(x,y,w-x,1,rock);rect(x,y,rand()*5,1,'#50253a')
 }
 for(let x=476;x<w;x++)rect(x,187-(x-477)*.07+Math.sin(x/11)*1.8,1,10,rock);
 for(let i=0;i<210;i++){
   let x=473+rand()*170,y=187-(x-477)*.07+Math.sin(x/11)*1.8;
   rect(x,y,6,9,rock);rect(x,y,rand()*6,rand()*3,'#893e40');
   rect(x,y-1,rand()*4,1,'#ff9550');if(rand()>.74)rect(x,y-rand()*5,1,5,'#ff9a4c')
 }
 for(let i=0;i<25;i++)pine(570+rand()*91,204,30+rand()*71,rock);
 // A cat perched on the ledge, facing sunset.
 sprite([
 'o       o      ',
 'ob     ob      ',
 'obbbooobb      ',
 'obbbbbbbb      ',
 'obbbbbbbbb     ',
 'obbbbbbbbb     ',
 ' obbbbbbb      ',
 '  obbbbb       ',
 '  rrrrrrr      ',
 '  obbbbbb      ',
 '  obbbbbbb     ',
 ' obbbbbbbb     ',
 ' obbbbbbbbb    ',
 ' obbbbbbbbb    ',
 ' obbbbbbbbb    ',
 ' obbbbbbbbbb   ',
 'obbbbbbbbbbb   ',
 'obbbbbbbbbbbbbb',
 'bbbbbbbbbbbbbbb'
 ],493,150,{o:'#ffaf56',r:'#ef532b',b:rock},2);
const {g:out,rect:dot,star:shine}=painter(sky);
 const night=makeCanvas(w,h),n=painter(night);
 const map=g.getImageData(0,0,w,h),d=map.data;
 // Grade the same painted mountains by luminance so the skyline stays fixed.
 const tones=[[7,10,22],[22,27,54],[36,57,102],[47,92,139],[85,157,184],[169,225,230],[249,239,210]];
 for(let i=0;i<d.length;i+=4){
  const k=Math.min(5.999,(d[i]*.42+d[i+1]*.45+d[i+2]*.13)/255*6);
  const a=Math.floor(k);
  for(let j=0;j<3;j++)d[i+j]=Math.round(tones[a][j]+(tones[a+1][j]-tones[a][j])*(k-a))
 }
 n.g.putImageData(map,0,0);
 n.glow(445,92,92,'#529edf42','#27618a00');
 for(let i=0;i<260;i++){
  const x=rand()*w,y=rand()*85;
  if(Math.hypot(x-444,y-108)>37)n.rect(x,y,1,1,'rgba(215,230,254,'+rand()*.78+')')
 }
 for(let i=0;i<28;i++){
  const x=427+rand()*35,y=86+rand()*23;
  if(Math.hypot(x-444,y-108)<25)n.rect(x,y,1+rand()*4,1+rand()*3,'#9cc8ce77')
 }
 const ripples=Array.from({length:59},()=>[rand()*80-40,160+rand()*57,2+rand()*11]);
 const lights=Array.from({length:24},()=>[268+rand()*345,156+rand()*78,rand()*6.28]);
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const toggle=document.querySelector('#motion'),shift=document.querySelector('#night');
 let paused=media.matches,loop,time=0,evening=false,visible=true;
 function frame(){
   output.drawImage(evening?night:base,0,0);
   stars.forEach(([x,y],i)=>{out.globalAlpha=(Math.sin(time*1.7+i)+1)/2;shine(x,y,'#fff0c1')});
   out.globalAlpha=1;
   ripples.forEach(([x,y,l],i)=>{let k=Math.sin(time*1.9+i);dot(442+x+k*5,y,l*(1+k*.45),1,evening?'#abe4ff96':Math.abs(x)<18?'#ffde81':'#ffaf7466')});
   let t=(time+1)%10;
   if(t<1.6)for(let i=0;i<30;i++){out.globalAlpha=Math.max(0,Math.sin(t/1.6*Math.PI)*(1-i/30));dot(420-t*74+i,7+t*36-i*.48,2,1,'#ffead2')}
   lights.forEach(([x,y,a])=>{
    out.globalAlpha=Math.max(0,Math.sin(time*1.8+a*8))*(evening?.95:.65);
    dot(x+6*Math.cos(a+time*.65),y+5*Math.sin(a+time),1,1,'#ffe8a3')
   });
   out.globalAlpha=1;
   const dark=evening?'#090e1b':rock;
   for(let i=0;i<26;i++){
    const f=i/26,up=Math.sin(f*3.1)*7+Math.sin(time*2-f*3)*f*5;
    dot(517+i,183-up,3,4,dark)
   }
   for(let i=0;i<33;i++){
    const f=i/33,yy=166+Math.sin(f*6-time*2.7)*3*f-f*5;
    dot(507+i,yy,1,3,'#f16234');dot(507+i,yy,1,1,'#ffb151')
   }
   if(!paused)time+=.065
 }
 function play(){
   clearInterval(loop);frame();
   if(!paused&&visible&&!document.hidden&&!document.querySelector('dialog[open]'))loop=setInterval(frame,65);
   toggle.title=paused?'Включить анимацию':'Остановить анимацию';
   toggle.setAttribute('aria-label',toggle.title);toggle.querySelector('use').setAttribute('href',paused?'#play':'#pause')
 }
 function changeScene(){
  evening=!evening;
  if(!paused&&!media.matches){
   const old=sky.cloneNode();old.removeAttribute('id');old.className='lastSky';
   old.getContext('2d').drawImage(sky,0,0);sky.after(old);
   old.animate([{opacity:1},{opacity:0}],{duration:600,easing:'ease-in-out'}).onfinish=()=>old.remove()
  }
  shift.setAttribute('aria-pressed',String(evening));
  shift.querySelector('span').textContent=evening?'Закат':'Ночь';
  shift.querySelector('use').setAttribute('href',evening?'#sun':'#moon');
  document.body.classList.toggle('evening',evening);frame()
 }
 shift.onclick=changeScene;
 media.addEventListener('change',()=>{paused=media.matches;play()});
 toggle.onclick=()=>{paused=!paused;play()};
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()}).observe(sky);
 new MutationObserver(play).observe(document.querySelector('dialog'),{attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',play);play()
}
landscape();
