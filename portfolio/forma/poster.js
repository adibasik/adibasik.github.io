export const backgrounds=[
 ['Магма','#ff8d4a','#f84916','#56101a','#ff6819'],
 ['Ирис','#b69ffd','#6041d0','#17153f','#aa85ff'],
 ['Океан','#42d1f6','#156dd2','#061432','#4fbaff'],
 ['Хвоя','#75cfa8','#118674','#062326','#57edb5'],
 ['Графит','#88888c','#393a43','#0b0c11','#ec5323']
];
export const products=[
 ['Наушники','WAVE','Беспроводные наушники','48 ч','Автономность','ANC','Шумоподавление','5.3','Bluetooth'],
 ['Камера','FOCUS','Компактная камера','24 Мп','Матрица','4K','Видео','26 мм','Объектив'],
 ['Термос','NORD','Термос из стали','750 мл','Объём','12 ч','Держит тепло','340 г','Вес'],
 ['Моё фото','FORMA','Коллекция','01','Материал','02','Размер','03','Цвет']
];
export const finishes=[['Серебро','#cbcdcf'],['Графит','#30323a'],['Мандарин','#ff531c'],['Лаванда','#a693fe'],['Мята','#73e2c1']];
export const formats=[['3:4',1600],['4:5',1500],['1:1',1200]];
export const pageNames=['Обложка','Акцент','Параметры'];
export const poses=[
 [[-39,14,-19],[-31,15,-14],[-22,10,-20],[0,0,0]],
 [[-67,14,22],[22,25,18],[-18,23,17],[0,0,0]],
 [[-4,2,0],[0,3,0],[0,2,0],[0,0,0]]
];
export function productState(p){
 return {product:p,design:0,color:0,bg:0,ratio:0,light:98,labelled:true,copy:products[p].slice(1),
  frames:poses.map(arr=>{const [yaw,pitch,roll]=arr[p];return {yaw,pitch,roll,zoom:100}})}
}
const tau=2*Math.PI;
function lettering(ctx,str,x,y,max,size,weight=700,align='left',space=-.038){
 ctx.save();ctx.translate(x,y);
 ctx.font=weight+' '+size+'px Onest, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
 ctx.letterSpacing=(space*size)+'px';const w=ctx.measureText(str).width;
 if(w>max)ctx.scale(max/w,1);
 ctx.fillText(str,0,0);ctx.restore()
}
let grain;
function noise(c,w,h){
 if(!grain){
  grain=document.createElement('canvas');grain.width=grain.height=240;
  const g=grain.getContext('2d'),d=g.createImageData(240,240);let n=671;
  for(let i=0;i<d.data.length;i+=4){n=(n*16807)%2147483647;
   d.data[i]=d.data[i+1]=d.data[i+2]=n%255;d.data[i+3]=24}
  g.putImageData(d,0,0)
 }
 c.save();c.globalCompositeOperation='overlay';c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,w,h);c.restore()
}
function shadow(c,x,y,w,h,alpha){
 c.save();c.translate(x,y);c.scale(w,h);
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(9,3,10,'+alpha+')');g.addColorStop(1,'rgba(10,4,0,0)');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function drawSource(c,model,state,index,x,y,size){
 const product=state.product;
 if(model){
  c.save();c.translate(x,y);
  if(product===3||model.tagName==='IMG'){
   c.rotate((state.frames[index].yaw-(product===3?0:poses[0][product][0]))*Math.PI/180);
   c.filter='brightness('+state.light+'%)'
  }
  const aspect=model.width/model.height,w=size*Math.min(1,aspect),h=size*Math.min(1,1/aspect);
  c.drawImage(model,-w/2,-h/2,w,h);c.restore()
 }
}
// Two print layouts share the same frame and source as the orbital design.
function print(c,s,i,source,H){
 const {copy:t,bg,labelled,product}=s,night=s.design===2,q=H/1600;
 const [,light,base,dark]=backgrounds[bg],ink=night?'#f8f6f1':'#161616';
 c.fillStyle=night?'#111114':'#e5e1d7';c.fillRect(0,0,1200,H);
 const text=(n,x,y,w,z,b=620,a='left',sp=-.028)=>{
  if(!labelled)return;
  c.fillStyle=ink;lettering(c,t[n],x,H*y,w,z*q,b,a,sp)
 };
 const line=y=>{c.strokeStyle=night?'#fafafa5f':'#16161670';c.lineWidth=2;c.beginPath();c.moveTo(72,H*y);c.lineTo(1128,H*y);c.stroke()};
 if(night){
  c.save();
  c.translate(i===1?850:610,H*(i===2?.437:.51));
  const size=H*(i===2?.209:.317),g=c.createLinearGradient(-size,-size,size,size);
  g.addColorStop(0,dark);g.addColorStop(.51,base);g.addColorStop(1,light);
  c.fillStyle=g;c.beginPath();c.arc(0,0,size,0,tau);c.fill();
  c.strokeStyle=light;c.lineWidth=2;
  for(let j=1;j<=6;j++){c.globalAlpha=.6-j*.08;c.beginPath();c.arc(0,0,size+j*18,0,tau);c.stroke()}
  c.restore()
 }else{
  c.fillStyle=base;
  if(i===1){c.beginPath();c.arc(913,H*.66,H*.34,0,tau);c.fill()}
  else c.fillRect(0,H*(i===2?.32:.394),1200,H*(i===2?.24:.246));
 }
 noise(c,1200,H);
 if(labelled){
  text(1,72,.055,1004,38,580);
  c.fillStyle=ink;lettering(c,'0'+(i+1),1126,H*.055,98,37*q,650,'right');
  line(.095);
  if(i===1){text(3,68,.155,960,56);text(2,52,.28,1080,244,850);text(0,66,.921,550,78,830)}
  else text(0,57,.186,1070,220,880,'left',-.048)
 }
 const detail=i===1,scale=(product===2?.87:1)*s.frames[i].zoom/100;
 const sz=H*[.568,.737,.444][i]*scale,x=detail?840:600,y=H*[.541,.678,.469][i];
 shadow(c,x,y+sz*.405,sz*.42,sz*.061,night?.85:.35);
 drawSource(c,source,s,i,x,y,sz);
 if(!labelled||detail)return;
 if(i===0){
  line(.843);
  for(let j=0;j<3;j++){text(j*2+2,74+356*j,.895,329,75,780);text(j*2+3,74+356*j,.953,325,35,530)}
 }else{
  for(let j=0;j<3;j++){line(.704+.091*j);text(3+j*2,72,.748+.091*j,550,48,490);text(2+j*2,1128,.748+.091*j,475,74,780,'right')}
 }
}

export function draw(canvas,state,index,model){
 const c=canvas.getContext('2d'),H=formats[state.ratio][1],q=H/1600;
 const {bg,copy,labelled,product}=state;
 c.save();c.scale(canvas.width/1200,canvas.height/H);
 if(state.design){print(c,state,index,model,H);c.restore();return}
 const [,glow,base,shade]=backgrounds[bg];
 const paint=c.createRadialGradient(282,H*.34,5,346,H*.36,H*.76);
 paint.addColorStop(0,glow);paint.addColorStop(.46,base);paint.addColorStop(1,shade);
 c.fillStyle=paint;c.fillRect(0,0,1200,H);
 c.save();c.translate(625,H*.55);c.rotate(-.43);
 for(let i=0;i<15;i++){
  c.beginPath();c.ellipse(0,0,645+i*23,235+i*11,0,0,tau);
  c.strokeStyle='rgba(255,244,227,'+(.34-i*.019)+')';c.lineWidth=i===0?3:1.75;c.stroke()
 }
 c.restore();noise(c,1200,H);
 const ivory='#fff7e9';
 if(labelled){
  c.fillStyle=ivory;
  c.save();c.translate(74,76*q);c.transform(1,0,-.31,1,0,0);
  for(let i=0;i<3;i++){let h=[30,48,25][i];c.fillRect(i*18,-h/2,11,h)}
  c.restore();
  lettering(c,copy[1].toUpperCase(),153,79*q,785,32,650,'left',.058);
  lettering(c,'0'+(index+1)+'  /  03',1129,79*q,168,32,600,'right',.02);
  if(index===0){
   c.save();c.translate(587,299*q);c.transform(1,0,-.085,1,0,0);
   lettering(c,copy[0].toUpperCase(),0,0,1080,356*q,950,'center',-.071);
   c.restore()
  }
  if(index===1){
   lettering(c,copy[3],64,217*q,1050,76*q,600);
   lettering(c,copy[2],49,445*q,1050,324*q,900,'left',-.075)
  }
  if(index===2){
   lettering(c,copy[0].toUpperCase(),62,260*q,1080,197*q,900,'left',-.064)
  }
 }
 const y=[product===2?.538:.524,product===2?.742:.695,product===2?.451:.443][index]*H;
 const x=[600,product===3?600:813,600][index];
 const size=[product===2?960:1090,product===3?1010:product===2?1170:1350,product===2?770:870][index]*Math.pow(q,.88)*state.frames[index].zoom/100;
 shadow(c,x,y+size*.389,size*.42,size*.085,.44);
 drawSource(c,model,state,index,x,y,size);
 if(labelled){
  const fade=c.createLinearGradient(0,H*(index===2?.56:.7),0,H);
  fade.addColorStop(0,'#09071200');fade.addColorStop(1,shade+'ed');c.fillStyle=fade;c.fillRect(0,0,1200,H);
  c.fillStyle=ivory;
  function line(a,b,x,y){c.strokeStyle='#fff5de85';c.lineWidth=2;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}
  if(index===0){
   line(70,H*.837,1130,H*.837);
   for(let i=0;i<3;i++){
    const cx=246+i*354;
    if(i>0)line(cx-177,H*.865,cx-177,H*.961);
    lettering(c,copy[2+2*i],cx,H*.896,315,77*q,800,'center');
    lettering(c,copy[3+2*i],cx,H*.949,314,35*q,510,'center',-.015)
   }
  }else if(index===1){
   lettering(c,copy[0].toUpperCase(),65,H*.931,1034,101*q,880);
  }else{
   for(let i=0;i<3;i++){
    const cy=H*(.739+i*.098);line(70,cy-H*.051,1130,cy-H*.051);
    lettering(c,copy[3+2*i],70,cy,620,49*q,500);
    lettering(c,copy[2+2*i],1129,cy,407,74*q,800,'right')
   }
  }
 }
 c.restore()
}
