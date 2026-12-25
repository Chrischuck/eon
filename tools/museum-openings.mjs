// An exterior flood fill cannot reach the white inside a loop of stem,
// feather or tentacle. Locate islands with a flat white core. Color is
// only a review signal. Snowy plumage or a petal can be just as bright.
import assert from 'node:assert/strict'
import {releasePaper} from './museum-matte.mjs'

export function whiteIslands(data,{width:w,height:h,channels}){
 assert.ok(Number.isInteger(w)&&Number.isInteger(h)&&w>=2&&h>=2&&channels===4&&data.length===4*w*h,'Expected RGBA')
 const n=w*h,mask=new Uint8Array(n),results=[]
 let any=false
 for(let i=0,k=0;i<n;i++,k+=4){
  if(data[k+3]<182)continue
  const low=Math.min(data[k],data[k+1],data[k+2])
  if(low>=226){mask[i]=1;if(low>=247)any=true}
 }
 if(!any)return results
 const queue=new Int32Array(n),steps=[1,-1,w,-w]
 for(let i=0;i<n;i++)if(mask[i]){
  let end=1,white=0,pure=0,exposed=0,perimeter=0,x0=w,x1=-1,y0=h,y1=-1
  queue[0]=i;mask[i]=0
  for(let head=0;head<end;head++){
   const j=queue[head],x=j%w,y=(j-x)/w,k=j*4
   if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y
   const low=Math.min(data[k],data[k+1],data[k+2])
   if(low>=247)white++
   if(low>=252)pure++
   for(const d of steps){
    const v=j+d
    if(v<0||v>=n||d===1&&x===w-1||d===-1&&!x){perimeter++;exposed++;continue}
    if(mask[v]){queue[end++]=v;mask[v]=0;continue}
    if(data[v*4+3]<90)exposed++
    if(data[v*4+3]<182||Math.min(data[4*v],data[4*v+1],data[4*v+2])<226)perimeter++
   }
  }
  if(white<3)continue
  results.push({x0,x1,y0,y1,area:end,white,pure,perimeter,exposed,indices:queue.slice(0,end)})
 }
 return results.sort((a,b)=>b.white-a.white||b.area-a.area)
}

// Optical highlights tend to vary in tone. White paper instead fills
// nearly the entire gap with unmodulated color. Rank these for review.
export function suspectedOpenings(data,info){
 return whiteIslands(data,info).filter(o=>
  o.white>=.45*o.area&&o.pure>=.30*o.area&&o.exposed<=o.perimeter*.03)
}

// Only touch explicitly reviewed regions and their one-pixel transitions.
// A private opaque mask keeps releasePaper away from existing silhouettes.
export function clearOpenings(data,info,regions){
 const {width:w,height:h}=info,n=w*h
 assert.ok(info.channels===4&&data.length===4*n,'Expected RGBA')
 if(!regions.length)return 0
 const matte=new Uint8Array(n).fill(255)
 let l=w,r=0,t=h,b=0,count=0
 for(const {indices} of regions)for(const j of indices){
  assert.ok(j>=0&&j<n&&matte[j]===255,'Invalid opening')
  const x=j%w,y=(j-x)/w
  if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
  matte[j]=0
  count++
 }
 const colors=Buffer.from(data)
 releasePaper(colors,matte,w,h,l-1,r+1,t-1,b+1)
 for(let i=0,k=0;i<n;i++,k+=4)if(matte[i]<data[k+3]){
  if(matte[i]){
   for(let c=0;c<3;c++)data[k+c]=colors[k+c]
  }
  data[k+3]=matte[i]
 }
 return count
}
