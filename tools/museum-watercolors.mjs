// A pale wash can be the subject itself. These settings belong to the
// identified, hash-checked Smithsonian scans at their original resolution.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {walcottSlug} from './museum-walcott.mjs'

export function readWatercolorMasks(text=fs.readFileSync(new URL('./walcott-masks.tsv',import.meta.url),'utf8')){
 const result=new Map()
 let prior=0
 for(const line of text.trimEnd().split(/\r?\n/)){
  const [id,slug,mode,settings,...gaps]=line.split('\t')
  assert.ok(/^[1-9]\d{0,6}$/.test(id)&&+id>prior,'Check watercolor ID order')
  walcottSlug(slug)
  assert.ok(!result.has(slug),'Check watercolor accession')
  assert.ok(['edge','soft','foliage','preserve'].includes(mode),'Unknown watercolor mask')
  let foliage
  if(mode==='foliage'||mode==='edge'&&settings!=='-'){
   const [span,left,top,right,bottom]=String(settings).split(',').map(Number)
   assert.ok(settings===[span,left,top,right,bottom].join(',')&&Number.isInteger(span)&&span>=20&&span<=130&&
    left>=0&&left<right&&right<=1&&top>=0&&top<bottom&&bottom<=1,
    'Invalid foliage settings for '+id)
   foliage={span,left,top,right,bottom}
  }else assert.equal(settings,'-')
  assert.ok((gaps.length||mode!=='preserve')&&new Set(gaps).size===gaps.length,'Check openings for '+id)
  for(const gap of gaps){
   const [x,y,n]=gap.split(',').map(Number)
   assert.ok(gap===[x,y,n].join(',')&&[x,y,n].every(Number.isInteger)&&x>0&&y>0&&x<800&&y<800&&n>0&&n<640000,
    'Invalid watercolor opening for '+id)
  }
  result.set(slug,{id:+id,mode,foliage,gaps})
  prior=+id
 }
 return result
}

export const watercolorMasks=readWatercolorMasks()
const clamp=x=>Math.max(0,Math.min(1,x))

// On a dense sprig white paper can show between hundreds of strokes.
// Estimate its RGB from unpainted areas in this scan. Recover partial
// coverage from pigment strength and unmix the light backing. Feather
// the bounds of the reviewed region to protect pale flowers and cones.
export function separateFoliage(pixels,matte,score,w,h,{span,left=0,top,right,bottom=1}){
 const bins=Array.from({length:3},()=>new Uint32Array(256))
 let count=0
 for(let j=0;j<matte.length;j+=2)if(!matte[j]&&score[j]<=10){
  for(let c=0;c<3;c++)bins[c][pixels[j*4+c]]++
  count++
 }
 assert.ok(count>100,'Too little blank paper for a color sample')
 const base=bins.map(bin=>{
  let i=0,n=.5*count
  while(i<255&&n>bin[i])n-=bin[i++]
  return i
 })
 for(let j=0;j<matte.length;j++){
  if(!matte[j])continue
  const k=j*4,x=j%w,y=(j-x)/w
  const blend=Math.min(left?clamp((x/w-left)*24):1,top?clamp((y/h-top)*24):1,
   right<1?clamp((right-x/w)*24):1,bottom<1?clamp((bottom-y/h)*24):1)
  if(!blend)continue
  const amount=Math.max(base[0]-pixels[k],base[1]-pixels[k+1],base[2]-pixels[k+2],score[j]*.7)
  const t=clamp((amount-8)/span)
  if(t===1)continue
  const a=1-blend*(1-t*t*(3-2*t))
  if(a>.14){
   const f=.64*(1-a)/a
   for(let c=0;c<3;c++){
    const v=pixels[k+c]
    pixels[k+c]=Math.max(0,Math.min(255,Math.round(v+(v-base[c])*f)))
   }
  }
  matte[j]=Math.round(matte[j]*a)
 }
}

// Fading a rim can detach a few grains of the page. Keep connected thin
// lines by counting the summed opacity of each eight-connected component.
export function clearGrains(matte,w,h,minimum){
 const seen=new Uint8Array(w*h),queue=new Uint32Array(w*h)
 for(let j=0;j<matte.length;j++){
  if(seen[j]||!matte[j])continue
  let count=1,mass=0
  queue[0]=j;seen[j]=1
  for(let head=0;head<count;head++){
   const p=queue[head],x=p%w
   mass+=matte[p]
   for(let k=p-w;k<=p+w;k+=w)for(let i=k-1;i<=k+1;i++){
    if(!matte[i]||seen[i]||Math.abs(i%w-x)>1)continue
    seen[i]=1;queue[count++]=i
   }
  }
  if(mass<minimum*255)for(let i=0;i<count;i++)matte[queue[i]]=0
 }
}
