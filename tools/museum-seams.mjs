// Some of the older timeline scans straddle a cell boundary. Recover a
// whole drawing from the sheet before cutting it into individual images.
// These are build tools. Never sample or group pixels on the client.
import assert from 'node:assert/strict'
import {tileBox} from './museum-sheets.mjs'

const visible=25
export function reachesEdge(px,{width:w,height:h}){
 const hit=i=>px[4*i+3]>=visible
 for(let x=0;x<w;x++)if(hit(x)||hit((h-1)*w+x))return true
 for(let y=1;y<h-1;y++)if(hit(y*w)||hit((y+1)*w-1))return true
 return false
}

// Identify the one main connected drawing per cell. Reject joined drawings
// and ambiguous composites. Attribute stray hairs and low-alpha antialiasing
// by distance from those drawings, even on the other side of the seam.
function owners({data,width:w,height:h},grid){
 const size=w*h,seen=new Uint8Array(size),queue=new Int32Array(size)
 const owner=new Int32Array(size).fill(-1),found=new Set()
 const visit=(j,add)=>{
  const x=j%w,y=Math.floor(j/w)
  for(let r=Math.max(0,y-1);r<=Math.min(h-1,y+1);r++)
   for(let c=Math.max(0,x-1);c<=Math.min(w-1,x+1);c++)add(r*w+c)
 }
 for(let j=0;j<size;j++){
  if(seen[j]||data[4*j+3]<3)continue
  let n=1,sx=0,sy=0
  seen[j]=1
  queue[0]=j
  const enqueue=k=>{
   if(!seen[k]&&data[4*k+3]>=3){
    seen[k]=1
    queue[n++]=k
   }
  }
  for(let i=0;i<n;i++){
   const k=queue[i]
   sx+=k%w;sy+=Math.floor(k/w)
   visit(k,enqueue)
  }
  if(n<size/(grid*grid)*.02)continue
  const id=Math.floor(sy*grid/(n*h))*grid+Math.floor(sx*grid/(n*w))
  assert.ok(!found.has(id),'Several drawings in a single cell')
  found.add(id)
  for(let i=0;i<n;i++)owner[queue[i]]=id
 }
 assert.equal(found.size,grid*grid,'Check for missing or connected drawings')
 let tail=0
 for(let j=0;j<size;j++)if(owner[j]>=0)queue[tail++]=j
 for(let i=0;i<tail;i++){
  const id=owner[queue[i]]
  visit(queue[i],k=>{
   if(owner[k]<0){
    owner[k]=id
    queue[tail++]=k
   }
  })
 }
 return owner
}

export function realign(image,grid){
 const {data,width:w,height:h}=image
 const owner=owners(image,grid)
 const boxes=Array.from({length:grid*grid},(_,id)=>({
  ...tileBox(id%grid,Math.floor(id/grid),grid,w,h),
  x0:w,x1:-1,y0:h,y1:-1
 }))
 for(let j=0;j<owner.length;j++)if(data[4*j+3]>=visible){
  const b=boxes[owner[j]],x=j%w,y=Math.floor(j/w)
  b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x)
  b.y0=Math.min(b.y0,y);b.y1=Math.max(b.y1,y)
 }
 function shift(start,extent,min,max){
  const spare=extent-(max-min+1)
  assert.ok(max>=min&&spare>=2,'Drawing cannot fit with a safe margin')
  if(min>start&&max<start+extent-1)return 0
  return start+Math.floor(spare/2)-min
 }
 for(const b of boxes){
  b.dx=shift(b.left,b.width,b.x0,b.x1)
  b.dy=shift(b.top,b.height,b.y0,b.y1)
 }
 const output=Buffer.alloc(data.length)
 // Translate whole pixels. Never resize, erase white or invent colours.
 for(let j=0;j<owner.length;j++){
  const b=boxes[owner[j]],x=j%w+b.dx,y=Math.floor(j/w)+b.dy
  if(x<b.left||x>=b.left+b.width||y<b.top||y>=b.top+b.height){
   assert.ok(data[4*j+3]<visible,'A visible pixel would be lost')
   continue
  }
  const pos=(y*w+x)*4
  data.copy(output,pos,4*j,4*j+4)
 }
 return {output,boxes}
}
