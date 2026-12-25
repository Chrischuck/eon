// Offline proof sheets for the pale pockets left inside bird stickers.
// The proposed table is a draft. It never replaces the reviewed file.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {matches} from './museum-match.mjs'
import {removeSticker} from './museum-matte.mjs'
import {birdCandidates,birdDigest,regionKey} from './museum-bird-openings.mjs'
import {clearOpenings} from './museum-openings.mjs'

const [dir,out,...ids]=process.argv.slice(2)
const selected=new Set(ids.map(Number))
assert.ok(dir&&out&&selected.size===ids.length&&ids.every(id=>/^[1-9]\d{0,6}$/.test(id)),
 'Usage: node tools/museum-bird-review.mjs source-directory output-directory [taxon ...]')
const {rows}=matches('bird',dir)
const available=rows.filter(r=>(!ids.length||selected.has(r.id))&&fs.existsSync(path.join(dir,r.file)))
assert.ok(available.length&&(!ids.length||available.length===ids.length),'Missing Bird Album sources')
fs.mkdirSync(out,{recursive:true})
const table=[],proofs=[]
const size=116,cols=5,limit=cols*6,background='#0e1d2d'
let page=0,total=0
async function flush(){
 if(!proofs.length)return
 const pitch=2*size+8,rise=size+23,layers=[]
 for(const [j,{before,after,text}] of proofs.entries()){
  const left=j%cols*pitch+2,top=Math.floor(j/cols)*rise
  const caption=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${2*size}" height="21">
   <text x="2" y="14" font-size="12" fill="#ffcb77">${text}</text></svg>`)
  layers.push({input:before,left,top},{input:after,left:left+size,top},{input:caption,left,top:top+size})
 }
 const create={width:cols*pitch,height:Math.ceil(proofs.length/cols)*rise,channels:3,background}
 await sharp({create}).composite(layers).png().toFile(path.join(out,'pairs-'+(++page)+'.png'))
 proofs.length=0
}

for(const {id,file} of available.sort((a,b)=>a.id-b.id)){
 const input=sharp(path.join(dir,file),{limitInputPixels:1070**2})
 const {width,height,hasAlpha,format}=await input.metadata()
 assert.ok(format==='webp'&&hasAlpha&&Math.max(width,height)===1070,'Check sticker format for '+id)
 const {data,info}=await input.toColourspace('srgb').resize(535,535,{fit:'inside'}).raw().toBuffer({resolveWithObject:true})
 removeSticker(data,info.width,info.height)
 const regions=birdCandidates(data,info).sort((a,b)=>a.y0-b.y0||a.x0-b.x0||a.area-b.area)
 if(!regions.length)continue
 table.push([id,birdDigest(data),...regions.map(regionKey)].join('\t'))
 for(const q of regions){
  const side=Math.max(72,q.x1-q.x0+35,q.y1-q.y0+35)
  const w=Math.min(info.width,side),h=Math.min(info.height,side)
  const left=Math.max(0,Math.min(info.width-w,Math.floor((q.x0+q.x1-w)/2)))
  const top=Math.max(0,Math.min(info.height-h,Math.floor((q.y0+q.y1-h)/2)))
  const crop=rgba=>sharp(rgba,{raw:info}).extract({left,top,width:w,height:h})
   .resize(size,size,{fit:'contain',background}).png().toBuffer()
  const trial=Buffer.from(data)
  clearOpenings(trial,info,[q])
  proofs.push({before:await crop(data),after:await crop(trial),text:id+' · '+regionKey(q)})
  total++
  if(proofs.length===limit)await flush()
 }
}
await flush()
fs.writeFileSync(path.join(out,'draft.tsv'),table.map(row=>row+'\n').join(''))
console.log({checked:available.length,birds:table.length,regions:total,pages:page})
