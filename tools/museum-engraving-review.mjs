// Offline proof of paper removal. Compare the unmodified scan with both
// cutouts before copying any draft decisions into engraving-gaps.tsv.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {albumIndex,readPacks,sha} from './museum-albums.mjs'
import {collections,protectedBox,openingPin,openingKey,checkedEngraving,readEngravings,engravingSource} from './museum-engraving-gaps.mjs'
import {openingProofs} from './museum-opening-proofs.mjs'
import {cutPrint} from './museum-matte.mjs'
import {printSize} from './museum-regions.mjs'

const [album,dir,out,...args]=process.argv.slice(2)
const limits=args.filter(s=>s.startsWith('--min='))
const boxes=args.filter(s=>s.startsWith('--protect=')).map(s=>protectedBox(s.slice(10)))
const extra=args.filter(s=>s.startsWith('--pin=')).map(s=>openingPin(s.slice(6)))
const files=args.filter(s=>s.startsWith('--pins=')).map(s=>s.slice(7))
const batch=new Map()
for(const file of files)for(const line of fs.readFileSync(file,'utf8').trimEnd().split(/\r?\n/)){
 const [id,key,w,h,...other]=line.split('\t')
 assert.ok(!other.length&&/^\d+$/.test(w)&&/^\d+$/.test(h),'Expected a retained.tsv row')
 if(!batch.has(id))batch.set(id,{w:+w,h:+h,pins:[]})
 const row=batch.get(id)
 assert.ok(row.w===+w&&row.h===+h,'Inconsistent pin dimensions for '+id)
 row.pins.push(openingPin(key))
}
const details=args.includes('--details')
const list=details||args.includes('--list')
const compare=args.includes('--compare')
const mark=args.includes('--mark')
const ids=args.filter(s=>!['--mark','--compare','--list','--details'].includes(s)&&
 !['--pin=','--pins=','--min=','--protect='].some(prefix=>s.startsWith(prefix)))
if(batch.size){
 assert.ok(!ids.length&&!extra.length,'Specify either a pin file or individual IDs')
 ids.push(...batch.keys())
}
const min=limits[0]?.slice(6)||'5'
assert.ok(collections.includes(album)&&dir&&out&&limits.length<=1&&/^[1-9]\d{0,5}$/.test(min)&&
 ids.length&&(!extra.length||ids.length===1)&&ids.every(id=>/^[1-9]\d{0,6}$/.test(id))&&new Set(ids).size===ids.length,
 'Usage: node tools/museum-engraving-review.mjs flora|batava|lilies|commons scans output [--compare] [--mark] [--list] [--details] [--min=5] [--protect=L,T,R,B] ([--pin=X,Y,SIZE] taxon ... | --pins=approved.tsv)')
const index=albumIndex(album),published=new Map()
if(compare){
 const wanted=new Set(ids)
 for(const {images} of readPacks(album))for(const [key,img] of Object.entries(images)){
  if(wanted.has(key))published.set(+key,Buffer.from(img,'base64'))
 }
}
fs.mkdirSync(out,{recursive:true})
const draft=[],retained=[],proofs=details&&openingProofs(out)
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
 const group=batch.get(String(id))
 if(group)assert.ok(w===group.w&&h===group.h,'Changed scan dimensions for '+id)
 const pins=group?.pins??extra
 // Explicit thresholds or bounds start a new mask. Otherwise add pins
 // to the accepted mask. Without one, protect the whole plant first.
 const base=boxes.length||limits.length?{min:+min,boxes}:prior??
  {min:+min,boxes:list||pins.length?[[0,0,100,100]]:[]}
 const rule=pins.length?{...base,pins:[...(base.pins??[]),...pins]}:base
 // Keep all diagnostics on a separate copy of the source. Mark only
 // pixels in the proposed openings, so the ink between them stays visible.
 const proof=mark?Buffer.from(data):data
 const detail=details&&proofs.scan(row,data,w,h)
 let result
 function preview(engraving){
  const review={engraving,record(summary){result=summary},
   mask(paper,alpha){if(engraving&&detail)detail.mask(paper,alpha)},
   opening(pixels,open){
    if(!engraving)return
    if(list&&!open&&pixels.length>=engraving.min){
     retained.push([id,openingKey(pixels,w),w,h].join('\t'))
     if(detail)detail.opening(pixels,false)
    }
    if(!mark||!open)return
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
 const after=await preview(compare?{min:rule.min,boxes:rule.boxes,pins:rule.pins}:rule)
 assert.ok(result||compare&&!prior,'No engraving mask for '+slug)
 const {count,area,digest}=result??{count:0,area:0}
 if(compare&&prior&&prior.digest!==digest){
  console.log(id,count?'Review replacement row':'Review removal of previous row')
 }
 if(count)draft.push([id,album,slug,source,rule.min,count,area,digest,...rule.boxes.map(b=>b.join(',')),
  ...(rule.pins??[]).map(pin=>'+'+pin)].join('\t'))
 const background='#0d1b2b',side=Math.max(w,h),layers=[]
 for(const [i,item] of [sharp(proof,{raw:{width:w,height:h,channels:4}}),sharp(before),sharp(after)].entries()){
  const input=await item.resize(side,side,{fit:'contain',background}).png().toBuffer()
  layers.push({input,left:i*side,top:0})
 }
 await sharp({create:{width:3*side,height:side,channels:3,background}}).composite(layers).png().toFile(path.join(out,id+'.png'))
 if(detail)await detail.draw()
 console.log(id,row.latin,count+' openings',area+' pixels')
}
if(proofs)await proofs.finish()
const text=draft.length?draft.join('\n')+'\n':''
if(text)readEngravings(text)
fs.writeFileSync(path.join(out,'draft.tsv'),text)
if(list)fs.writeFileSync(path.join(out,'retained.tsv'),retained.map(row=>row+'\n').join(''))
