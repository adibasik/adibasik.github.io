import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
window.komaView=host=>{
 const gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 gl.setPixelRatio(Math.min(2,devicePixelRatio));
 host.replaceChildren(gl.domElement);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,4,-4,.1,80);
 const pi=Math.PI;
 let seed=807,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function tex(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');paint(ctx);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture
 }
 function grain(c,amount){
   const {width:w,height:h}=c.canvas;
   let a=c.getImageData(0,0,w,h);
   for(let i=0;i<a.data.length;i+=4){let n=(rand()-.5)*amount;for(let j=0;j<3;j++)a.data[i+j]+=n}
   c.putImageData(a,0,0)
 }
 function skin(i){
  return tex(768,256,c=>{
   c.fillStyle=['#fa713c','#eb4d07','#b6ca40','#151a15','#191913','#faead7'][i];c.fillRect(0,0,768,256);
   for(let x=-200;x<800;x+=i===0?43:i===2?90:4){
    c.beginPath();c.moveTo(x,0);
    if(i===0){
     c.bezierCurveTo(x+2,89,x+78,160,x+95,280);c.lineTo(x+112,280);
     c.bezierCurveTo(x+73,153,x+13,101,x+6,0);
     c.fillStyle='rgba(255,215,164,'+(.35+rand()*.45)+')';c.fill()
    }else if(i===2){
     const g=c.createLinearGradient(x,0,x+72,0);g.addColorStop(0,'#42771d');g.addColorStop(.2,'#83ae28');g.addColorStop(.95,'#d7e35c');
     c.fillStyle=g;c.lineTo(x+98,0);c.lineTo(x+68,256);c.lineTo(x-25,256);c.fill()
    }else if(i===3||i===4){
     c.lineTo(x+rand()*12,256);c.strokeStyle='rgba(168,180,128,'+rand()*.32+')';c.lineWidth=rand()*3;c.stroke()
    }
   }
   grain(c,i===3||i===4?54:24)
  })
 }
 function top(i){
  return tex(384,384,c=>{
   c.translate(192,192);
   const dot=(x,y,r,s,col,a=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,s,a,0,pi*2);c.fill()};
   c.fillStyle=['#ff8348','#ff740f','#b7d43d','#141511','#141511','#edd1a1'][i];c.fillRect(-192,-192,384,384);
   const r=[160,177,163,182,182,175][i];dot(0,0,r,r,'#e1cba9');
   for(let j=0;j<1400;j++){
    const t=rand()*pi*2,d=Math.sqrt(rand())*(r-8),x=Math.cos(t)*d,y=Math.sin(t)*d,a=rand()*pi;
    dot(x+1,y+1,14,7,'#b7a688',a);dot(x,y,13,6.6,['#fff7e2','#f1e7cf','#fffbec','#f2eada'][j%4],a)
   }
   const mid=[108,106,108,100,97,102][i];dot(0,0,mid+4,mid+5,'#262415');
   c.save();c.beginPath();c.arc(0,0,mid-3,0,pi*2);c.clip();
   if(i===0||i===1||i===2||i===4){
    c.fillStyle=i===4?'#5e841c':'#f9edcd';c.fillRect(-124,-124,248,248);
    for(let n=0;n<(i===4?13:5);n++){
     c.save();c.translate((n%3-1)*63+(rand()-.5)*10,Math.floor(n/3)*61-85);c.rotate(rand()*.35);
     c.fillStyle=['#91bc34','#d2dd71','#b3cc4b','#84ae2a'][n%4];c.fillRect(-30,-30,59,59);
     c.fillStyle='#386b1b';c.fillRect(-30,-30,6,59);
     c.fillStyle='#e7e791';c.fillRect(-13,-20,20,36);c.restore()
    }
    if(i===1||i===2){for(let j=0;j<26;j++)dot(rand()*178-85,rand()*85+25,31,9,j%2?'#f68956':'#fff4dc',rand()*pi)}
   }else{
    c.fillStyle=i===3?'#ae2131':'#fb672e';c.fillRect(-120,-120,240,240);
    for(let x=-170;x<180;x+=37){c.beginPath();c.moveTo(x,-130);c.quadraticCurveTo(x-9,0,x+120,130);c.lineWidth=4;c.strokeStyle=i===3?'#c73c44':'#ffa762';c.stroke()}
   }
   c.restore();grain(c,22)
  })
 }
 function mesh(parent,geo,mat,x=0,y=0,z=0){
  let m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m
 }
 const mat=(color,roughness=.55,map=null)=>new T.MeshStandardMaterial({color,roughness,map});
 const black=mat(0x282522,.45),lacquer=mat(0xb22d18,.38);
 const tray=new T.Group();scene.add(tray);
 const box=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,3,r);
 mesh(tray,box(5.35,.27,4.1,.13),black,0,-.17);
 mesh(tray,box(5.32,.08,4.08,.04),lacquer,0,-.08);
 for(let side of [-1,1]){
  mesh(tray,box(5.33,.32,.115,.05),black,0,.065,side*1.986);
  mesh(tray,box(.115,.32,3.98,.05),black,side*2.605,.065)
 }
 const shade=tex(256,256,c=>{
  const g=c.createRadialGradient(128,128,56,128,128,128);g.addColorStop(0,'#0e0702da');g.addColorStop(1,'#0e070200');c.fillStyle=g;c.fillRect(0,0,256,256)
 });
 function shadow(parent,w,d,x,y,z,opacity=1){
  const m=mesh(parent,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,opacity,depthWrite:false}),x,y,z);
  m.rotation.x=-pi/2
 }
 const soft=tex(512,512,c=>{
  c.filter='blur(19px)';c.fillStyle='#32180c';c.fillRect(51,55,410,402)
 });
 const floor=mesh(tray,new T.PlaneGeometry(6.7,5.25),new T.MeshBasicMaterial({map:soft,transparent:true,opacity:.39,depthWrite:false}),.17,-.32,-.15);
 floor.rotation.x=-pi/2;
 const cache=new Map();
 function roll(i){
  if(cache.has(i))return cache.get(i).clone();
  const group=new T.Group(),r=[.535,.52,.545,.46,.46,.52][i],h=.84;
  const geom=new T.CylinderGeometry(r,r,h,72,1,false);
  const skinMap=skin(i);
  const outside=mat(0xffffff,i===0?.34:.6,skinMap);
  outside.bumpMap=skinMap;outside.bumpScale=.022;
  mesh(group,geom,[outside,mat(0xffffff,.55,top(i)),black],0,h/2);
  const rice=new T.InstancedMesh(new T.SphereGeometry(1,7,5),mat(0xfff8e6,.55),192);
  let grainObj=new T.Object3D();
  for(let n=0;n<192;n++){
   const a=rand()*2*pi,d=r*(.613+rand()*(i===0||i===2?.18:.265));
   grainObj.position.set(d*Math.cos(a),h+rand()*.015,d*Math.sin(a));
   grainObj.scale.set(.043,.024,.024);
   grainObj.rotation.set(0,rand()*pi,(rand()-.5)*.8);grainObj.updateMatrix();rice.setMatrixAt(n,grainObj.matrix);
   rice.setColorAt(n,new T.Color(n%3?0xfffbef:0xf8ebd9))
  }
  group.add(rice);
  if(i===1||i===5){
    const count=i===1?750:460;
    const elements=new T.InstancedMesh(new T.SphereGeometry(1,7,5),mat(0xffffff,i===1?.26:.48),count);
    const obj=new T.Object3D();
    for(let j=0;j<count;j++){
      const a=rand()*2*pi,s=.034+rand()*.023;obj.position.set(r*Math.cos(a),rand()*.8+.02,r*Math.sin(a));
      obj.scale.set(s,i===1?s:s*.61,s);obj.rotation.set(rand(),rand(),rand()*pi);obj.updateMatrix();
      elements.setMatrixAt(j,obj.matrix);elements.setColorAt(j,new T.Color(i===1?(j%3?0xff7311:0xed4006):(j%4?0xffd385:0xd59942)))
    }
    group.add(elements)
  }
  shadow(group,r*2.7,r*2.7,.03,.003,-.02);
  cache.set(i,group);return group.clone()
 }
 const layers=[0,1,2].map(()=>{let g=new T.Group();tray.add(g);return g});
 scene.add(new T.HemisphereLight(0xfff9e9,0xf4ddce,1.24));
 const sun=new T.DirectionalLight(0xfff5e8,1.84);sun.position.set(-5,8,4);scene.add(sun);
 const rim=new T.DirectionalLight(0xffffff,.68);rim.position.set(1,3,-4);scene.add(rim);
 let yaw=-.48,tilt=.87,start;
 function render(){
  camera.position.set(Math.sin(yaw)*Math.cos(tilt)*12,Math.sin(tilt)*12,Math.cos(yaw)*Math.cos(tilt)*12);
  camera.lookAt(0,.23,0);gl.render(scene,camera)
 }
 function resize(){
  let w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  gl.setSize(w,h,false);let scale=Math.max(7.85/w,8.65/h)/2;
  camera.left=-w*scale;camera.right=w*scale;camera.top=h*scale;camera.bottom=-h*scale;
  camera.updateProjectionMatrix();render()
 }
 new ResizeObserver(resize).observe(host);resize();
 let flight;
 host.onpointerdown=e=>{cancelAnimationFrame(flight);host.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,yaw,tilt]};
 host.onpointermove=e=>{if(!start)return;yaw=start[2]-(e.clientX-start[0])*.009;tilt=Math.min(1.565,Math.max(.25,start[3]+(e.clientY-start[1])*.007));render()};
 host.onlostpointercapture=host.onpointercancel=host.onpointerup=()=>start=null;
 function rotate(n){
  cancelAnimationFrame(flight);
  const a=yaw,b=tilt,toA=n?a+n*pi/8:0,toB=n?(b>1.55?.87:b):(b>1.55?.87:1.565);
  const begin=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:780;
  function tick(now){
   const t=duration?Math.min(1,(now-begin)/duration):1;
   const f=t*t*(3-2*t);
   yaw=a+(toA-a)*f;tilt=b+(toB-b)*f;render();
   if(t<1)flight=requestAnimationFrame(tick)
  }
  tick(begin)
 }
 host.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();rotate(e.key==='ArrowLeft'?-1:1)}};
 return {rotate,home(){cancelAnimationFrame(flight);yaw=-.48;tilt=.87;render()},update(rows){rows.forEach((value,k)=>{
   const layer=layers[k];if(layer.userData.value===value)return;
   if(layer.userData.value!=null&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    cancelAnimationFrame(layer.userData.frame);
    const begin=performance.now();
    function settle(now){
     const t=Math.max(0,Math.min(1,(now-begin-k*60)/480));
     const drift=Math.pow(1-t,3);
     layer.position.y=.86*drift;layer.position.x=(k%2?1:-1)*.84*drift;
     layer.rotation.y=(k%2?1:-1)*.18*drift;render();
     if(t<1)layer.userData.frame=requestAnimationFrame(settle)
    }
    layer.userData.frame=requestAnimationFrame(settle)
   }
   layer.clear();layer.userData.value=value;
   for(let j=0;j<4;j++){
    let piece=roll(value);piece.position.set((j-1.5)*1.22,0,(k-1)*1.22);
    piece.rotation.y=rand()*.8;layer.add(piece)
   }
 });render()}}
};
