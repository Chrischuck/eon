// Look for flat, light patches that touch transparency on the delivered WebP.
// Some are white feathers, petals or scales. This ranks areas for inspection.
// It must never remove a pixel or reject a painting on the basis of color.
import assert from 'node:assert/strict'

export const reviewScore=40

export function paleEdge(data,{width:w,height:h,channels}){
 assert.ok(Number.isInteger(w)&&w>0&&Number.isInteger(h)&&h>0&&channels===4&&data.length===w*h*4,
  'Paper review requires a decoded RGBA image')
 const n=w*h,lum=new Uint8Array(n),flat=new Uint8Array(n)
 for(let j=0,i=0;j<n;j++,i+=4)lum[j]=(data[i]+2*data[i+1]+data[i+2]+2)>>2
 // Allow the warm tint of old paper. Ignore color in invisible pixels
 // and preserve local changes in brightness from ink or brush strokes.
 for(let y=1;y<h-1;y++)for(let j=y*w+1;j<(y+1)*w-1;j++){
  const i=j*4
  if(data[i+3]<208||lum[j]<207||data[i+2]<158||data[i+1]<194||data[i]-data[i+2]>77)continue
  let min=256,max=0,count=0
  for(let k=j-w;k<=j+w;k+=w)for(let v=k-1;v<=k+1;v++){
   if(data[4*v+3]<210)continue
   min=Math.min(min,lum[v]);max=Math.max(max,lum[v]);count++
  }
  if(count>=6&&max-min<=9)flat[j]=1
 }
 const steps=[1,-1,w,-w]
 let best=null,queue
 for(let j=w+1;j<n-w-1;j++)if(flat[j]){
  queue??=new Uint32Array(n)
  let start=0,end=1,exposed=0,left=w,right=0,top=h,bottom=0,light=0
  flat[j]=0
  queue[0]=j
  while(start<end){
   const k=queue[start++],x=k%w,y=(k-x)/w
   let edge=false
   if(x<left)left=x
   if(x>right)right=x
   if(y<top)top=y
   if(y>bottom)bottom=y
   light+=lum[k]
   // Inspect up to three pixels past the soft transition at an edge.
   for(const step of steps){
    const neighbor=k+step
    if(flat[neighbor]){queue[end++]=neighbor;flat[neighbor]=0}
    if(edge)continue
    const room=step===1?w-1-x:step===-1?x:step===w?h-1-y:y
    for(let d=1;d<=Math.min(room,3);d++)if(data[(k+step*d)*4+3]<86){edge=true;break}
   }
   if(edge)exposed++
  }
  const width=right-left+1,height=bottom-top+1
  if(end<18||exposed<4||Math.min(width,height)<5)continue
  // Rank broad patches with long exposed edges above isolated highlights.
  // Scores order the review queue and have no probabilistic interpretation.
  const brightness=(light/end-197)/55
  const weight=Math.min(1,exposed/(3*Math.sqrt(end)))
  const score=Math.round(weight*Math.sqrt(end*exposed)*brightness**2)
  if(score>(best?.score??0))best={score,left,top,width,height,area:end,exposed}
 }
 return best
}
