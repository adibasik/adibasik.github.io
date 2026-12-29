function cover(key){
 const canvas=makeCanvas(200,100);
 const {g,w,h,rect,disc,star,rand,gradient,glow,pine,hill,sprite}=painter(canvas,892);
 const sky={
 moon:['#141134','#4d3194','#a17aff','#f8c5ed'],
 farm:['#146584','#66d8cf','#fdf8b8','#f8df86'],
 rw:['#2c1429','#682835','#be4923','#ff9e38'],
 tape:['#071834','#155698','#43c0f1','#c4fbfa'],
 auto:['#26122f','#7c295d','#eb6184','#ffcb92']
 }[key];
 gradient(0,85,sky);
 if(key==='farm'){
   disc(141,29,15,'#fff9c6');
   for(let i=0;i<18;i++){
     let x=rand()*w,y=10+rand()*33;
     for(let j=0;j<20;j++)rect(x+rand()*22,y-rand()*5,10,2,'#fffde3aa')
   }
   hill([[0,40],[35,52],[60,37],[98,55],[146,42],[166,53],[200,36]],80,'#3d9d89',1,4);
   hill([[0,48],[44,58],[67,51],[99,60],[162,55],[200,43]],90,'#257667',.6,12);
   gradient(60,100,['#dbe859','#86bd32','#417327']);
   for(let i=0;i<500;i++)rect(rand()*w,60+rand()*40,rand()*8,1,['#364e2066','#fff89a66','#68982666'][i%3]);
   for(let y=61;y<h;y++){
     let x=97+Math.sin(y*.19)*14;
     rect(x-(y-61)*.57,y,(y-61)*1.1+3,1,'#edc567');rect(x+(y-61)*.56,y,2,1,'#bb8739')
   }
   for(let x=0;x<200;x+=10)if(x<69||x>119){
    rect(x,60,2,9,'#694127');rect(x,61,10,2,'#81502d');rect(x,61,10,1,'#f99e44')
   }
   for(let i=0;i<32;i++){
     let y=28+i;rect(87-i*.14,y,19+i*.29,1,'#ffe9b0');rect(99,y,7+i*.14,1,'#c27a44')
   }
   for(let i=0;i<14;i++){rect(96-i,yVal(i),i*2+1,1,'#853729');rect(96-i,yVal(i),i+2,1,'#ed5a28')}
   function yVal(i){return 15+i}
   rect(93,49,6,11,'#452e2c');rect(96,39,4,5,'#402638');
   for(let j=0;j<4;j++)for(let i=1;i<28;i++){
     let a=j*Math.PI/2+.63,x=96+Math.cos(a)*i,y=30+Math.sin(a)*i;
     if(i>7)for(let l=0;l<6;l++)rect(x-Math.sin(a)*l,y+Math.cos(a)*l,2,2,i%5?'#ffffdd':'#e3b777');
     rect(x,y,2,2,'#653323')
   }
   disc(96,30,3,'#562d22');disc(96,30,1,'#ffa539');
   for(let i=0;i<34;i++){let x=i%2?rand()*56:146+rand()*54;pine(x,84,12+rand()*48,'#185143','#4b943d')}
   for(let i=0;i<400;i++){let x=rand()*w,y=76+rand()*26;if(x<60||x>132){rect(x,y,2,rand()*9,'#2e6d2d');rect(x,y,2,2,['#ffed76','#fff','#ffa94b','#9cdb39'][i%4])}}
   return canvas
 }
 glow(100,50,59,sky[2]+'aa',sky[1]+'00');
 for(let i=0;i<90;i++)rect(rand()*w,rand()*70,1,1,'#fff5cd88');
 for(let i=0;i<10;i++)star(rand()*w,rand()*65,'#fff3c9');
 if(key==='moon'){
   let copy=makeCanvas(w,h);copy.getContext('2d').drawImage(canvas,0,0);
   glow(99,41,38,'#ffffe9','#ffb1eb00');
   disc(99,41,24,'#fff1c8');
   for(let i=-22;i<=22;i++){
     let n=Math.round(Math.sqrt(22*22-i*i));
     g.drawImage(copy,109-n,33+i,n*2+1,1,109-n,33+i,n*2+1,1)
   }
   star(109,40,'#ffecb6');star(120,31,'#fff9d4');
   for(let j=0;j<3;j++)for(let i=0;i<28;i++)rect(22+rand()*145,55+rand()*15,rand()*22,1,'#ffbaff42');
   for(let i=0;i<24;i++)rect(60-i,15+i*.55,2,1,'#edd0ffa3')
 }
 hill([[0,58],[30,40],[59,67],[67,59],[94,76],[112,67],[124,72],[153,49],[174,65],[200,43]],92,sky[1],1.2,0,sky[2]);
 hill([[0,56],[51,72],[93,85],[130,74],[166,70],[200,50]],100,sky[0],.85,8);
 for(let i=0;i<38;i++)pine(i%2?rand()*51:154+rand()*46,98,18+rand()*55,'#100e21');
 rect(0,92,w,8,'#100e21');
 if(key==='moon'){
  gradient(82,100,['#d1a2ed','#604dbb','#1c193e']);
  for(let i=0;i<120;i++)rect(36+rand()*128,82+rand()*18,rand()*12,1,i%3?'#3e2d7655':'#ffd1ed99');
  hill([[0,58],[30,77],[83,100],[120,107],[173,78],[200,63]],100,'#100e21',.65,7)
 }
 if(key==='rw'){
  glow(100,47,63,'#ffb33fbb','#ff852100');
  function coin(x,y){
    for(let i=0;i<7;i++)rect(x+(i===0||i===6?2:0),y+i,(i===0||i===6?31:35),1,['#ffed8e','#ffad0a','#ffca20','#b2500d','#e37500','#9d3e09','#381929'][i]);
    for(let i=0;i<6;i++)rect(x+4+i*5,y+2,2,3,'#ffde47')
  }
  for(let i=0;i<4;i++)coin(52,77-i*6);
  for(let i=0;i<6;i++)coin(114,78-i*6);
  let cols=['#4a1b22','#ffa100','#ffe44c','#ffbe03','#b74705','#ff9810'];
  cols.forEach((v,i)=>disc(97,52,30-i*2,v));
  sprite(['     aa  ','    aab  ','   aabb  ','  aabb   ',' aabb    ','aaaaaaaab','bbbbbaab ','    aab  ','   aab   ','  aab    ','  ab     '],84,35,{a:'#fff9aa',b:'#d75300'},3);
  for(let [x,y] of [[61,35],[132,23],[142,40],[78,70]]){star(x,y,'#fff7b2');rect(x-3,y,7,1,'#fff7b2');rect(x,y-4,1,9,'#fff7b2')}
 }
 if(key==='auto'){
   rect(54,22,92,60,'#120f20');rect(56,24,88,56,'#ffa2a5');rect(58,26,84,52,'#211427');rect(58,26,84,10,'#57304e');
   for(let x=62;x<80;x+=6)rect(x,30,3,3,'#ffa899');
   for(let i=0;i<10;i++){rect(76+i,46+i,5,3,'#ff8195');rect(76+i,66-i,5,3,'#ff8195')}
   rect(94,65,21,4,'#ffe7ce')
 }
 if(key==='tape'){
   for(let i=0;i<25;i++)rect(31+rand()*125,25+rand()*54,rand()*20,1,'#87dfff66');
   for(let i=0;i<47;i++){
     let x=76+i,dx=(i-23)/23,y=Math.sqrt(1-dx*dx);
     rect(x,36-y*19,1,25+y*40,'#132142');rect(x,38-y*19,1,19+y*41,'#8feeff');rect(x,39-y*17,1,15+y*36,'#253862');
     rect(x,40-y*15,1,6+y*2,i<22?'#469ed3':'#415684')
   }
   rect(98,18,3,28,'#112241');rect(95,25,9,16,'#111731');rect(97,27,5,11,'#66eaff')
 }
 return canvas
}
