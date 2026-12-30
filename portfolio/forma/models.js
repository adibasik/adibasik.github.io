import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const pi=Math.PI;
function mesh(parent,geo,mat,x=0,y=0,z=0){
 const o=geo?new T.Mesh(geo,mat):new T.Group();
 o.position.set(x,y,z);parent.add(o);return o
}
const group=(p,x,y,z)=>mesh(p,null,null,x,y,z);
const box=(p,m,w,h,d,r,x,y,z)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);
const cyl=(p,m,r,h,x,y,z,n=64)=>mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
const ring=(p,m,r,t,x,y,z)=>{const a=mesh(p,new T.TorusGeometry(r,t,12,72),m,x,y,z);a.rotation.x=pi/2;return a};
function lathe(p,m,points,y=0){
 return mesh(p,new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),80),m,0,y,0)
}
function mat(color,metalness=.1,roughness=.42){return new T.MeshStandardMaterial({color,metalness,roughness})}
function noise(){
 const a=new Uint8Array(256*256);let seed=33;
 for(let i=0;i<a.length;i++){seed=seed*16807%2147483647;a[i]=seed%256}
 const t=new T.DataTexture(a,256,256,T.RedFormat);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,1);t.needsUpdate=true;return t
}
const black=mat(0x16171b,.18,.38), seam=mat(0x07080b,.12,.6), steel=mat(0xbcc0c5,.92,.19);
const rubber=mat(0x28282c,.04,.64),paint=mat(0xdbdad2,.5,.28),trim=mat(0xff5814,.25,.29);
const satin=mat(0x8c9199,.8,.33),glass=mat(0x101223,.58,.08);
rubber.bumpMap=noise();rubber.bumpScale=.003;
const mark=mat(0xf8f5ed,.06,.36);
function emblem(p,m,x,y,z,size){
 const g=group(p,x,y,z);g.scale.setScalar(size);
 for(let i=0;i<3;i++){const o=box(g,m,.085,[.31,.48,.27][i],.028,.013,(i-1)*.153,0,0);o.rotation.z=-.34}
}
// A solid bowed strap with a rounded cross-section, metal sliders and soft lining.
function strap(parent,material,r,thick,depth,angle,offset){
 const points=[],indices=[],uv=[],N=70,K=24;
 const soft=v=>Math.sign(v)*Math.pow(Math.abs(v),.52);
 for(let i=0;i<=N;i++){
  const t=(i/N-.5)*angle;
  for(let j=0;j<=K;j++){
   const a=j/K*2*pi,rad=r+thick*soft(Math.cos(a));
   points.push(Math.sin(t)*rad,Math.cos(t)*rad+offset,soft(Math.sin(a))*depth);uv.push(i/N,j/K);
   if(i<N&&j<K){const n=i*(K+1)+j;indices.push(n,n+1,n+K+1,n+1,n+K+2,n+K+1)}
  }
 }
 const geo=new T.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return mesh(parent,geo,material)
}
function headphones(){
 const h=new T.Group();
 strap(h,paint,1.35,.067,.265,2.77,.22);
 strap(h,rubber,1.245,.114,.253,2.38,.22);
 strap(h,seam,1.29,.032,.254,2.69,.22);
 strap(h,steel,1.345,.04,.157,3.54,.22);
 for(const side of [-1,1]){
  const arm=group(h,side*1.323,.48,0);arm.rotation.z=side*.16;
  box(arm,paint,.154,.314,.53,.069,0,0,0);
  box(arm,black,.139,.058,.423,.02,.002,-.141,0);
  box(arm,steel,.142,.25,.234,.04,0,-.282,0);
  box(arm,trim,.145,.024,.241,.01,0,-.269,0);
  const pivot=group(h,side*1.17,-.61,0);pivot.rotation.z=-side*.19;pivot.rotation.y=-side*.115;
  const cup=group(pivot);cup.rotation.z=-side*pi/2;cup.scale.x=1.125;
  lathe(cup,black,[[0,-.22],[.604,-.22],[.676,-.205],[.719,-.166],[.739,-.127],[.738,.004],[.71,.067],[0,.067]]);
  ring(cup,seam,.715,.026,0,-.161,0);
  ring(cup,steel,.733,.014,0,-.046,0);
  const pad=lathe(cup,rubber,[[.54,-.16],[.416,-.19],[.369,-.26],[.354,-.41],[.36,-.504],[.385,-.555],[.431,-.588],[.51,-.605],[.602,-.598],[.653,-.582],[.687,-.55],[.715,-.496],[.729,-.36],[.722,-.28],[.703,-.21],[.671,-.179],[.54,-.16]]);
  const pos=pad.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   const a=Math.atan2(pos.getX(i),pos.getZ(i)),f=1+.0035*Math.sin(37*a)+.002*Math.sin(69*a);
   pos.setX(i,pos.getX(i)*f);pos.setZ(i,pos.getZ(i)*f)
  }
  pad.geometry.computeVertexNormals();
  ring(cup,black,.722,.009,0,-.31,0);
  cyl(cup,seam,.42,.04,0,-.245,0);
  for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++)if(i*i+j*j<24)cyl(cup,rubber,.015,.008,i*.064,-.269,j*.064,8);
  lathe(cup,paint,[[0,.003],[.705,.003],[.731,.017],[.743,.048],[.745,.16],[.735,.204],[.715,.243],[.685,.271],[.637,.296],[.568,.318],[.457,.34],[.24,.357],[0,.36]]);
  ring(cup,satin,.587,.008,0,.313,0);
  ring(cup,steel,.729,.008,0,.213,0);
  const logo=group(cup,0,.36,0);logo.rotation.x=-pi/2;logo.rotation.z=side*pi/2;emblem(logo,black,0,0,0,.7);
  for(let k=0;k<8;k++){const a=side*(1.17+k*.054);const pin=cyl(cup,seam,.012,.014,.743*Math.cos(a),.128,.743*Math.sin(a),10);pin.rotation.z=-pi/2;pin.rotation.y=-a;pin.rotation.order='YXZ'}
  box(cup,paint,.33,.2,.26,.075,-side*.695,.134,0);
  for(const z of [-1,1]){const screw=cyl(cup,satin,.051,.022,-side*.74,.139,z*.134);screw.rotation.x=pi/2}
  const dial=cyl(cup,side===1?trim:steel,.092,.057,side*.389,.132,.655);
  dial.rotation.x=1.53;dial.rotation.z=-side*.52;
  box(cup,seam,.19,.05,.028,.012,0,.111,.743)
 }
 return h
}
function camera(){
 const p=new T.Group();
 box(p,paint,3.36,2.02,1.06,.22,0,0,0);
 box(p,rubber,3.39,1.45,1.085,.15,0,-.11,0);
 box(p,steel,3.33,.047,1.04,.02,0,.622,0);
 box(p,black,.55,1.55,1.35,.23,-1.395,-.147,.125);
 box(p,paint,.6,.357,.06,.055,1.14,.783,.535);
 box(p,black,.49,.263,.051,.059,1.14,.783,.564);
 box(p,glass,.35,.173,.04,.038,1.14,.783,.589);
 box(p,mark,.518,.193,.061,.03,-.68,.806,.535);
 for(let i=0;i<14;i++)box(p,satin,.009,.16,.01,.004,-.9+i*.034,.806,.57);
 emblem(p,mark,1.298,.334,.56,.58);
 const lens=group(p,.104,-.058,.48);lens.rotation.x=pi/2;
 for(const [m,r,y,h] of [[steel,.94,.06,.12],[black,.907,.2,.19],[trim,.887,.288,.053],[seam,.87,.465,.357],[black,.855,.7,.123],[steel,.849,.78,.024],[black,.848,.82,.077],[seam,.69,.873,.039],[glass,.547,.895,.024]]){
  cyl(lens,m,r,h,0,y,0,96)
 }
 for(let i=0;i<96;i++){
  const a=i/48*pi;box(lens,rubber,.029,.27,.043,.009,.87*Math.sin(a),.48,.87*Math.cos(a)).rotation.y=a
 }
 for(const r of [.787,.678,.6,.55,.49,.37])ring(lens,r===.55?satin:black,r,.012,0,.915,0);
 mesh(lens,new T.SphereGeometry(.47,56,28),glass,0,.912,0).scale.y=.29;
 cyl(lens,mat(0x101025,.25,.19),.19,.01,0,1.049,0);
 for(const [x,r,m] of [[-1.21,.25,trim],[-.568,.29,black],[1.18,.268,steel]]){
  cyl(p,black,r+.026,.13,x,1.018,0);cyl(p,m,r,.1,x,1.111,0);
  for(let i=0;i<32;i++)cyl(p,m,.015,.082,x+r*Math.cos(i*pi/16),1.11,r*Math.sin(i*pi/16),6)
 }
 box(p,seam,2.16,1.308,.061,.048,.327,-.11,-.559);
 box(p,glass,2,1.16,.037,.036,.327,-.11,-.604);
 for(const y of [.23,-.27,-.55])cyl(p,steel,.111,.07,-1.157,y,-.55).rotation.x=pi/2;
 return p
}
function flask(){
 const p=new T.Group();
 lathe(p,paint,[[0,-1.97],[.594,-1.97],[.655,-1.946],[.682,-1.895],[.688,-1.809],[.688,.987],[.673,1.051],[.636,1.124],[.481,1.29],[.452,1.352],[.45,1.52],[0,1.52]]);
 cyl(p,rubber,.695,.157,0,-1.893,0);ring(p,steel,.675,.02,0,-1.793,0);
 cyl(p,steel,.471,.152,0,1.431,0);ring(p,trim,.489,.048,0,1.525,0);
 cyl(p,black,.55,.42,0,1.77,0);ring(p,black,.51,.04,0,1.982,0);
 for(let i=0;i<64;i++){const a=i*pi/32;cyl(p,rubber,.019,.306,.548*Math.cos(a),1.767,.548*Math.sin(a),8)}
 ring(p,satin,.405,.014,0,1.988,0);cyl(p,black,.39,.036,0,1.985,0);
 emblem(p,black,0,.13,.69,1.08);
 for(let i=0;i<22;i++)box(p,black,i%5===0?.23:.09,.013,.012,.005,0,-1.285+i*.097,-.69);
 for(let i=0;i<3;i++)ring(p,paint,.686,.012,0,-1.48-i*.084,0);
 return p
}
function studioMap(){
 const w=256,h=128,data=new Float32Array(w*h*4);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a=i/w*pi*2,b=(j/h-.5)*pi,x=Math.cos(a)*Math.cos(b),z=Math.sin(a)*Math.cos(b),y=Math.sin(b);
  let v=.08+Math.max(0,y)*.53;
  if((x<-.53&&z>.04&&y>-.32&&y<.82)||(z<-.78&&x>.05))v+=3.8;
  if(x>.66&&z>.31&&z<.48)v+=6.2;
  if(y>.83)v+=3.1;if(y<-.82)v+=.37;
  data.set([v,v,v*1.02,1],(j*w+i)*4)
 }
 const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
 t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;return t
}
export function engine(){
 const scene=new T.Scene(),camera3=new T.OrthographicCamera(-1,1,1,-1,.1,30);
 camera3.position.z=10;
 const gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 gl.toneMapping=T.ACESFilmicToneMapping;
 const env=studioMap(),pmrem=new T.PMREMGenerator(gl);
 scene.environment=pmrem.fromEquirectangular(env).texture;
 pmrem.dispose();env.dispose();scene.environmentIntensity=.84;
 const key=new T.DirectionalLight(0xfff6ea,2.23);key.position.set(-4,6,3);scene.add(key);
 const rim=new T.DirectionalLight(0xff6623,3.8);rim.position.set(1,-.28,-1);scene.add(rim);
 const models=[],rot=new T.Group();scene.add(rot);
 return ({product,color,yaw,pitch,roll,light,accent},size)=>{
  if(!models[product]){
   const m=[headphones,camera,flask][product]();models[product]=m;rot.add(m)
  }
  for(const m of models)if(m)m.visible=m===models[product];
  paint.color.set(color);trim.color.set(accent);rim.color.set(accent);gl.toneMappingExposure=light/100;
  const scale=[.484,.441,.437][product];rot.scale.setScalar(scale);
  rot.rotation.set(pitch*pi/180,yaw*pi/180,roll*pi/180,'ZXY');
  if(gl.domElement.width!==size)gl.setSize(size,size,false);
  gl.render(scene,camera3);
  return gl.domElement
 }
}
