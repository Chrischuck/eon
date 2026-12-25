// Offline proof of paper removal. Compare the unmodified scan with both
// cutouts before copying any draft decisions into engraving-gaps.tsv.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {albumIndex,sha} from './museum-albums.mjs'
import {collections,protectedBox,checkedEngraving,readEngravings} from './museum-engraving-gaps.mjs'
import {cutPrint} from './museum-matte.mjs'
import {printSize} from './museum-regions.mjs'

const [album,dir,out,...args]=process.argv.slice(2)
const limits=args.filter(s=>s.startsWith('--min='))
const boxes=args.filter(s=>s.startsWith('--protect=')).map(s=>protectedBox(s.slice(10)))
const ids=args.filter(s=>!s.startsWith('--min=')&&!s.startsWith('--protect='))
const min=limits[0]?.slice(6)||'5'
assert.ok(collections.includes(album)&&dir&&out&&limits.length<=1&&/^[1-9]\d{0,5}$/.test(min)&&
 ids.length&&ids.every(id=>/^[1-9]\d{0,6}$/.test(id))&&new Set(ids).size===ids.length,
 'Usage: node tools/museum-engraving-review.mjs flora|batava|lilies scans output [--min=5] [--protect=L,T,R,B] taxon ...')
const index=albumIndex(album)
fs.mkdirSync(out,{recursive:true})
const draft=[]
for(const id of ids.map(Number).sort((a,b)=>a-b)){
 const row=index.get(id)
 assert.ok(row,'Missing '+album+' taxon '+id)
 const {slug}=row,plate=slug.split('-')[0]
 const file=album==='flora'?'floradanica_'+plate.toUpperCase()+'.jpg':
  album==='batava'?'kb-'+plate+'.jpg':plate+(row.proof[7].endsWith('.png')?'.png':'.jpg')
 const bytes=fs.readFileSync(path.join(dir,file)),source=sha(bytes)
 const prior=checkedEngraving(album,row,source)
 if(album==='lilies')assert.equal(source,row.proof[5],'Changed botanical plate '+slug)
 const image=sharp(bytes,{limitInputPixels:4096*4096}).toColourspace('srgb')
 const {width}=await image.metadata()
 const size=album==='lilies'&&width===1280?1280:printSize(slug)
 if(album!=='flora')image.resize(size,size,{fit:'inside',withoutEnlargement:true})
 const {data,info}=await image.ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width:w,height:h}=info
 // A bare invocation reproduces any existing decision. Explicit flags
 // replace both settings so reviewers can also try a different mask.
 const rule=prior&&!boxes.length&&!limits.length?prior:{min:+min,boxes}
 let result
 function preview(engraving){
  const review={engraving,record(summary){result=summary},opening(){},mask(){}}
  return cutPrint(Buffer.from(data),w,h,album,row,review).image.png().toBuffer()
 }
 const before=await preview(null),after=await preview(rule)
 assert.ok(result,'No engraving mask for '+slug)
 const {count,area,digest}=result
 if(count)draft.push([id,album,slug,source,rule.min,count,area,digest,...rule.boxes.map(b=>b.join(','))].join('\t'))
 const background='#0d1b2b',side=Math.max(w,h),layers=[]
 for(const [i,item] of [sharp(data,{raw:{width:w,height:h,channels:4}}),sharp(before),sharp(after)].entries()){
  const input=await item.resize(side,side,{fit:'contain',background}).png().toBuffer()
  layers.push({input,left:i*side,top:0})
 }
 await sharp({create:{width:3*side,height:side,channels:3,background}}).composite(layers).png().toFile(path.join(out,id+'.png'))
 console.log(id,row.latin,count+' openings',area+' pixels')
}
const text=draft.length?draft.join('\n')+'\n':''
if(text)readEngravings(text)
fs.writeFileSync(path.join(out,'draft.tsv'),text)
