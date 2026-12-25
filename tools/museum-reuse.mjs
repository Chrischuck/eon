// A scan can be resized, tinted, and published under two names. Exact byte
// comparisons miss those conflicts. Compare the extracted figures on the
// same transparent square, without confusing the paper with the subject.
import assert from 'node:assert/strict'

import fs from 'node:fs'

// Some species are alike at thumbnail size. Only the separately reviewed
// name and WebP pairs in the same group may share such a close signature.
// Changing either file, even under the same name, requires another review.
const reviewed=new Map()
for(const line of fs.readFileSync(new URL('./museum-similar.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)){
 const [group,name,hash]=line.split('\t')
 assert.match(group,/^[1-9]\d*$/)
 assert.match(hash,/^[a-f0-9]{64}$/)
 assert.ok(name&&!reviewed.has(hash))
 reviewed.set(hash,{name,group})
}
const side=20
export function printSignature(data,{width,height,channels},name,hash){
 assert.ok(channels===4&&data.length===width*height*4)
 const pixels=new Float32Array(side*side*4)
 const scale=side/Math.max(width,height)
 const dx=(side-width*scale)*.5,dy=(side-height*scale)*.5
 const weight=scale*scale/(255*255)
 for(let y=0;y<height;y++){
  const row=Math.floor(dy+(y+.5)*scale)*side
  for(let x=0;x<width;x++){
   const k=4*(y*width+x),a=data[k+3]
   if(a<12)continue
   const cell=(row+Math.floor(dx+(x+.5)*scale))*4
   pixels[cell]+=data[k]*a*weight
   pixels[cell+1]+=data[k+1]*a*weight
   pixels[cell+2]+=data[k+2]*a*weight
   pixels[cell+3]+=255*a*weight
  }
 }
 let mass=0
 for(const v of pixels)mass+=v
 assert.ok(mass>0,'Blank scan '+name)
 const match=reviewed.get(hash)
 return {name,hash,mass,pixels,review:match?.name===name?match.group:null}
}

// L1 distance on premultiplied channels, relative to the visible ink.
// Skip impossible pairs by the triangle inequality. Compare central rows
// first so clearly distinct drawings rarely need a full comparison.
const order=Array.from({length:side},(_,i)=>i).sort((a,b)=>Math.abs(a-9.5)-Math.abs(b-9.5))
export function reuseDistance(a,b,limit=1){
 const total=a.mass+b.mass,cap=limit*total
 if(Math.abs(a.mass-b.mass)>cap)return Infinity
 let distance=0
 for(const y of order){
  const end=(y+1)*side*4
  for(let i=y*side*4;i<end;i++)distance+=Math.abs(a.pixels[i]-b.pixels[i])
  if(distance>cap)return Infinity
 }
 return distance/total
}

export function checkPrintReuse(signatures,limit=.075,review){
 const conflicts=[]
 const items=[...signatures].sort((a,b)=>a.mass-b.mass)
 for(let i=0;i<items.length;i++){
  const a=items[i]
  for(let j=i+1;j<items.length;j++){
   const b=items[j]
   if(b.mass-a.mass>limit*(a.mass+b.mass))break
   if(a.review&&a.review===b.review&&a.name!==b.name)continue
   const distance=reuseDistance(a,b,limit)
   if(distance<=limit){
    conflicts.push({a,b,distance})
    if(!review)break
   }
  }
  if(!review&&conflicts.length)break
 }
 if(!conflicts.length)return
 const {a,b}=conflicts[0]
 const report=review?.(conflicts)
 assert.fail('Review possible duplicate illustrations of '+a.name+' and '+b.name+(report?' in '+report:''))
}
