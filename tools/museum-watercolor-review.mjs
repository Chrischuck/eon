// Private comparisons of enclosed light areas in Smithsonian watercolors.
// The crop on the left is the source JPEG. The right uses the same scale
// with the final mask on a dark mount. No live assets or approvals change.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {albumIndex,sha} from './museum-albums.mjs'
import {cutPrint} from './museum-matte.mjs'
import {reviewedWalcott,walcottSlug} from './museum-walcott.mjs'

const [dir,out,...args]=process.argv.slice(2)
const ids=args.filter(a=>!a.startsWith('--min='))
const limits=args.filter(a=>a.startsWith('--min='))
const min=limits.length?Number(limits[0].slice(6)):90
assert.ok(dir&&out&&limits.length<=1&&Number.isSafeInteger(min)&&min>0&&
 ids.every(id=>/^[1-9]\d{0,6}$/.test(id))&&new Set(ids).size===ids.length,
 'Usage: node tools/museum-watercolor-review.mjs scan-directory output-directory [--min=90] [taxon ...]')
const index=albumIndex('walcott')
const rows=ids.length?ids.map(id=>index.get(+id)):Array.from(index.values())
assert.ok(rows.length&&rows.every(Boolean),'Expected a Walcott species ID')
fs.mkdirSync(out,{recursive:true})

const batch=[],table=[],cols=4,size=144,pitch=size*2+14,rise=size+26,background='#0e1d2d'
let page=0
async function flush(){
 if(!batch.length)return
 const filename='gaps-'+String(++page).padStart(3,'0')+'.png'
 const layers=[]
 for(const [j,{before,after,record}] of batch.entries()){
  const {id,key,opened}=record,left=j%cols*pitch+5,top=Math.floor(j/cols)*rise+2
  const caption=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size*2}" height="20">
   <text x="1" y="15" font-size="13" fill="#ffca72">${id} · ${key} · ${opened?'opened':'filled'}</text></svg>`)
  layers.push({input:before,left,top},{input:after,left:left+size,top},{input:caption,left,top:top+size})
  table.push({...record,sheet:filename,position:j+1})
 }
 await sharp({create:{width:cols*pitch,height:Math.ceil(batch.length/cols)*rise,channels:3,background}})
  .composite(layers).png().toFile(path.join(out,filename))
 batch.length=0
}

for(const row of rows){
 const {id,slug}=row,file=path.join(dir,walcottSlug(slug).image+'.jpg')
 const bytes=fs.readFileSync(file)
 assert.equal(sha(bytes),reviewedWalcott(row),'Wrong scan for '+slug)
 const {data,info}=await sharp(bytes).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width:w,height:h}=info,raw={width:w,height:h,channels:4}
 const gaps=[]
 let cutout
 cutPrint(data,w,h,'walcott',row,{
  opening(pixels,opened){
   if(!opened&&pixels.length<min)return
   const key=[pixels[0]%w,Math.floor(pixels[0]/w),pixels.length].join(',')
   let l=w,r=0,t=h,b=0
   for(const j of pixels){
    const x=j%w,y=(j-x)/w
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
   }
   gaps.push({id,slug,key,opened,l,r,t,b,area:pixels.length})
  },
  mask(paper,alpha){
   if(!gaps.length)return
   cutout=Buffer.from(paper)
   for(let j=0;j<alpha.length;j++)cutout[j*4+3]=alpha[j]
  }
 })
 gaps.sort((a,b)=>b.area-a.area)
 for(const record of gaps){
  const {l,r,t,b}=record
  const side=Math.min(w,h,Math.max(88,r-l+56,b-t+56))
  const left=Math.max(0,Math.min(w-side,Math.floor((l+r-side)/2)))
  const top=Math.max(0,Math.min(h-side,Math.floor((t+b-side)/2)))
  const scale=size/side
  const box=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
   <rect x="${(l-left)*scale}" y="${(t-top)*scale}" width="${(1+r-l)*scale}" height="${(1+b-t)*scale}"
    stroke="#c6481f" fill="none"/></svg>`)
  const crop=source=>sharp(source,{raw}).extract({left,top,width:side,height:side}).resize(size)
  const before=await crop(data).composite([{input:box}]).png().toBuffer()
  const after=await crop(cutout).flatten({background}).png().toBuffer()
  batch.push({before,after,record})
  if(batch.length===cols*6)await flush()
 }
}
await flush()
const report=path.join(out,'gaps.json')
fs.writeFileSync(report,JSON.stringify(table,null,2)+'\n')
console.log({paintings:rows.length,gaps:table.length,opened:table.filter(o=>o.opened).length,report})
