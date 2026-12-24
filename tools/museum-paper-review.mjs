// Build a private proof sheet from the same encoded cutouts shipped to
// browsers. No network access, original scans or live-site changes.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {albums,albumIndex,onPaper,readPacks} from './museum-albums.mjs'
import {paleEdge,reviewScore} from './museum-paper.mjs'

const [dir,...args]=process.argv.slice(2)
const usage='Usage: node tools/museum-paper-review.mjs output-directory [--min-score=40] [collection ...]'
const scoreArgs=args.filter(s=>s.startsWith('--min-score='))
const selected=args.filter(s=>!scoreArgs.includes(s))
assert.ok(dir&&!dir.startsWith('-')&&scoreArgs.length<=1&&selected.every(s=>albums.includes(s))&&
 new Set(selected).size===selected.length,usage)
const minimum=scoreArgs.length?Number(scoreArgs[0].slice('--min-score='.length)):reviewScore
assert.ok(Number.isSafeInteger(minimum)&&minimum>0,usage)
if(!selected.length)selected.push(...albums.filter(onPaper))
const counts=Object.fromEntries(selected.map(a=>[a,0]))
const flagged=[],index=new Map(selected.map(a=>[a,albumIndex(a)]))
for(const {album,images} of readPacks()){
 if(!index.has(album))continue
 for(const [key,encoded] of Object.entries(images)){
  const row=index.get(album).get(+key)
  const bytes=Buffer.from(encoded,'base64')
  const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const patch=paleEdge(data,info)
  counts[album]++
  if(patch&&patch.score>=minimum){
   const {latin,slug,id,hash}=row
   flagged.push({album,latin,slug,id,hash,patch,bytes,width:info.width,height:info.height})
  }
 }
}
flagged.sort((a,b)=>b.patch.score-a.patch.score||a.id-b.id)

// Put the full specimen next to the location with the strongest signal.
// Match the dark gallery mount and leave both images free of annotations.
const pageSize=12,size=216,stride=2*size+22,height=size+62,columns=3
const background='#091523',report={minimum,counts,review:[]}
const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
fs.mkdirSync(dir,{recursive:true})
for(let start=0;start<flagged.length;start+=pageSize){
 const rows=flagged.slice(start,start+pageSize),layers=[]
 const sheet='paper-'+String(1+start/pageSize).padStart(3,'0')+'.png'
 for(const [i,item] of rows.entries()){
  const {bytes,...record}=item
  const {patch:p,width:w,height:h,id,latin}=item
  const left=(i%columns)*stride+10,top=Math.floor(i/columns)*height+9
  const side=Math.min(w,h,Math.max(78,Math.max(p.width,p.height)+46))
  const x=Math.min(w-side,Math.max(0,Math.floor(p.left+(p.width-side)/2)))
  const y=Math.min(h-side,Math.max(0,Math.floor(p.top+(p.height-side)/2)))
  const full=await sharp(bytes).resize(size,size,{fit:'contain',background}).png().toBuffer()
  const detail=await sharp(bytes).extract({left:x,top:y,width:side,height:side}).resize(size).png().toBuffer()
  const label=Buffer.from(`<svg width="${2*size}" height="44" xmlns="http://www.w3.org/2000/svg">
   <text x="6" y="18" font-size="16" font-style="italic" font-family="serif" fill="#f4f6fb">${escape(latin)}</text>
   <text x="6" y="37" font-size="12" font-family="sans-serif" fill="#ffca72">${item.album} · ${id} · score ${p.score}</text>
  </svg>`)
  layers.push({input:full,left,top},{input:detail,left:left+size,top},{input:label,left,top:top+size})
  report.review.push({...record,sheet,position:i+1})
 }
 await sharp({create:{width:columns*stride,height:Math.ceil(rows.length/columns)*height,channels:3,background}})
  .composite(layers).png().toFile(path.join(dir,sheet))
}
const file=path.join(dir,'paper-review.json')
fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n')
console.log({counts,minimum,review:flagged.length,report:file})
