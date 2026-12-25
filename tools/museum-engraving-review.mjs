// Offline proof of paper removal. Compare the unmodified scan with both
// cutouts before copying any draft decisions into engraving-gaps.tsv.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {albumIndex,readPacks,sha} from './museum-albums.mjs'
import {collections,protectedBox,checkedEngraving,readEngravings,engravingSource} from './museum-engraving-gaps.mjs'
import {cutPrint} from './museum-matte.mjs'
import {printSize} from './museum-regions.mjs'

const [album,dir,out,...args]=process.argv.slice(2)
const limits=args.filter(s=>s.startsWith('--min='))
const boxes=args.filter(s=>s.startsWith('--protect=')).map(s=>protectedBox(s.slice(10)))
const compare=args.includes('--compare')
const mark=args.includes('--mark')
const ids=args.filter(s=>s!=='--mark'&&s!=='--compare'&&!s.startsWith('--min=')&&!s.startsWith('--protect='))
const min=limits[0]?.slice(6)||'5'
assert.ok(collections.includes(album)&&dir&&out&&limits.length<=1&&/^[1-9]\d{0,5}$/.test(min)&&
 ids.length&&ids.every(id=>/^[1-9]\d{0,6}$/.test(id))&&new Set(ids).size===ids.length,
 'Usage: node tools/museum-engraving-review.mjs flora|batava|lilies|commons scans output [--compare] [--mark] [--min=5] [--protect=L,T,R,B] taxon ...')
const index=albumIndex(album),published=new Map()
if(compare){
 const wanted=new Set(ids)
 for(const {images} of readPacks(album))for(const [key,img] of Object.entries(images)){
  if(wanted.has(key))published.set(+key,Buffer.from(img,'base64'))
 }
}
fs.mkdirSync(out,{recursive:true})
const draft=[]
for(const id of ids.map(Number).sort((a,b)=>a-b)){
 const row=index.get(id)
 assert.ok(row,'Missing '+album+' taxon '+id)
 const {slug}=row,{file,scan}=engravingSource(album,row)
 const bytes=fs.readFileSync(path.join(dir,file)),source=sha(bytes)
 const prior=checkedEngraving(album,row,source)
 if(album==='lilies')assert.equal(source,row.proof[5],'Changed botanical plate '+slug)
 const image=sharp(bytes,{limitInputPixels:4096*4096}).toColourspace('srgb')
 const {width}=await image.metadata()
 if(scan){
  assert.equal(source,scan.digest,'Changed botanical scan '+slug)
  assert.equal(width,scan.width)
 }
 const size=(album==='lilies'&&width===1280||scan)?1280:printSize(slug)
 if(album!=='flora')image.resize(size,size,{fit:'inside',withoutEnlargement:true})
 const {data,info}=await image.ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width:w,height:h}=info
 // A bare invocation reproduces any existing decision. Explicit flags
 // replace both settings so reviewers can also try a different mask.
 const rule=prior&&!boxes.length&&!limits.length?prior:{min:+min,boxes}
 // Keep all diagnostics on a separate copy of the source. Mark only
 // pixels in the proposed openings, so the ink between them stays visible.
 const proof=mark?Buffer.from(data):data
 let result
 function preview(engraving){
  const review={engraving,record(summary){result=summary},mask(){},
   opening(pixels,open){
    if(!mark||!engraving||!open)return
    for(const p of pixels){
     const i=p*4
     proof[i]=245;proof[i+1]=25;proof[i+2]=172;proof[i+3]=255
    }
   }}
  return cutPrint(Buffer.from(data),w,h,album,row,review).image.png().toBuffer()
 }
 // On a changed contour, compare the packed illustration with a new
 // proposal using the original limits. This never writes the registry.
 // The normal replay still checks every recorded opening exactly.
 const before=compare?published.get(id):await preview(null)
 assert.ok(before,'Missing packed illustration '+id)
 const after=await preview(compare?{min:rule.min,boxes:rule.boxes}:rule)
 assert.ok(result||compare&&!prior,'No engraving mask for '+slug)
 const {count,area,digest}=result??{count:0,area:0}
 if(compare&&prior&&prior.digest!==digest){
  console.log(id,count?'Review replacement row':'Review removal of previous row')
 }
 if(count)draft.push([id,album,slug,source,rule.min,count,area,digest,...rule.boxes.map(b=>b.join(','))].join('\t'))
 const background='#0d1b2b',side=Math.max(w,h),layers=[]
 for(const [i,item] of [sharp(proof,{raw:{width:w,height:h,channels:4}}),sharp(before),sharp(after)].entries()){
  const input=await item.resize(side,side,{fit:'contain',background}).png().toBuffer()
  layers.push({input,left:i*side,top:0})
 }
 await sharp({create:{width:3*side,height:side,channels:3,background}}).composite(layers).png().toFile(path.join(out,id+'.png'))
 console.log(id,row.latin,count+' openings',area+' pixels')
}
const text=draft.length?draft.join('\n')+'\n':''
if(text)readEngravings(text)
fs.writeFileSync(path.join(out,'draft.tsv'),text)
