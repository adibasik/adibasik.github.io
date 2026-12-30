// Pack independently encoded WebP frames into one looping RIFF animation.
const uint=(n,count)=>Array.from({length:count},(_,i)=>(n>>>(8*i))&255);
const ascii=s=>Array.from(s,c=>c.charCodeAt(0));
function chunk(type,bytes){
 const body=new Uint8Array(8+bytes.length+(bytes.length&1));
 body.set(ascii(type));body.set(uint(bytes.length,4),4);body.set(bytes,8);return body
}
export async function loop(canvas,render){
 const frames=96,w=canvas.width,h=canvas.height;
 const chunks=[
  chunk('VP8X',[2,0,0,0,...uint(w-1,3),...uint(h-1,3)]),
  chunk('ANIM',[0,0,0,255,0,0])
 ];
 for(let i=0;i<frames;i++){
  render(i/frames,i+1,frames);
  const image=await new Promise(r=>canvas.toBlob(r,'image/webp',.89));
  if(image?.type!=='image/webp')throw Error('WebP');
  const bytes=new Uint8Array(await image.arrayBuffer());
  let offset=12;
  while(offset+8<bytes.length){
   const tag=String.fromCharCode(...bytes.slice(offset,offset+4));
   const len=new DataView(bytes.buffer).getUint32(offset+4,true);
   const end=offset+8+len+(len&1);
   if(tag==='VP8 '||tag==='VP8L'){
    const frame=new Uint8Array(16+end-offset);
    frame.set([...uint(w-1,3),...uint(h-1,3),...uint(63,3),2],6);
    frame.set(bytes.subarray(offset,end),16);chunks.push(chunk('ANMF',frame));break
   }
   offset=end
  }
  if(chunks.length!==i+3)throw Error('Frame')
 }
 const bytes=4+chunks.reduce((n,c)=>n+c.length,0);
 return new Blob([new Uint8Array([...ascii('RIFF'),...uint(bytes,4),...ascii('WEBP')]),...chunks],{type:'image/webp'})
}
