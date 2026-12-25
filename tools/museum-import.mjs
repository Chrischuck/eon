// Resize an open collection into stable, taxon-keyed file:// data packs.
// The importer never evaluates third-party scripts or downloads anything.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {onPaper,checkPrint} from './museum-albums.mjs'
import {checkedEngraving,engravingGaps} from './museum-engraving-gaps.mjs'
import {reviewedWalcott} from './museum-walcott.mjs'
import {magazinePrint,reviewedFish,reviewedMammal,reviewedFungus,reviewedInsect,clippingDigest,reviewedMount,reviewedFigure} from './museum-commons.mjs'
import {matches} from './museum-match.mjs'
import {albums,albumIndex,root,part,sha,serialize,readPacks} from './museum-albums.mjs'
import {cutPrint,checkPlateMask,trimExportFrame,removeSticker,fitSpecimen,marineSpecimen} from './museum-matte.mjs'
import {printSignature,checkPrintReuse} from './museum-reuse.mjs'
import {savePrintComparisons} from './museum-print-comparisons.mjs'
import {printSize} from './museum-regions.mjs'
import {paleEdge,reviewScore} from './museum-paper.mjs'
import {readPaintings} from './museum-art.mjs'
import {birdReviews,clearBirdOpenings} from './museum-bird-openings.mjs'

const [, ,album,dir,mode,...taxa]=process.argv
const refresh=mode==='--refresh'
const requested=new Set(taxa.map(Number))
assert.ok(albums.includes(album)&&dir&&(!mode||mode==='--check'||mode==='--preview'||mode==='--extend'||refresh),
 'Usage: node tools/museum-import.mjs bird|arcadia|sea|flora|batava|commons|walcott|lilies source-folder [--preview|--check|--extend|--refresh taxon ...]')
assert.ok(refresh?onPaper(album)&&taxa.length>0&&requested.size===taxa.length&&taxa.every(id=>/^[1-9]\d{0,9}$/.test(id)):!taxa.length,
 'Specify one or more unique species IDs with --refresh for a print collection')
const {rows,reasons,skipped}=matches(album,dir)
const previous=albumIndex(album)
const openings=album==='bird'?birdReviews():null
if(openings){
 const eligible=new Set(rows.map(r=>r.id))
 for(const id of openings.keys())assert.ok(eligible.has(id),'Review orphaned bird opening '+id)
}
if(refresh)for(const id of requested)assert.ok(previous.has(id),'Not in this collection '+id)
const selected=rows.filter(r=>(refresh?requested.has(r.id):mode!=='--extend'||!previous.has(r.id))&&
 (album!=='walcott'||reviewedWalcott(r))&&fs.existsSync(path.join(dir,r.file)))
if(refresh)assert.equal(selected.length,requested.size,'Missing approved source for a requested species')
assert.equal(new Set(rows.map(r=>r.id)).size,rows.length,'Two source images claim the same species')
console.log({album,eligible:rows.length,available:selected.length,previous:previous.size,reasons})
if(mode==='--preview')process.exit(0)
if(!selected.length&&mode==='--extend'&&previous.size){
 console.log('No new images to import')
 process.exit(0)
}
assert.ok(selected.length,'No files found in '+dir)
const seen=new Set(Object.values(readPaintings()).map(data=>sha(Buffer.from(data,'base64'))))
for(const other of albums)if(other!==album)for(const row of albumIndex(other).values())seen.add(row.hash)
const target=root+'/'+album
fs.mkdirSync(root,{recursive:true})
const work=fs.mkdtempSync(root+'/.build-'+album+'-')
const issues=[],marginReview=[],paperReview=[],signatures=[],prepared=new Map()
let count=0,totalBytes=0
async function encode(row){
 const file=path.join(dir,row.file)
 const clarke=album==='commons'&&row.slug.endsWith('-clarke')
 const insect=album==='commons'&&reviewedInsect(row)
 const input=sharp(file,{limitInputPixels:clarke?4e7:insect?22e6:4096*4096})
 const {format,width,height,hasAlpha,pages}=await input.metadata()
 // Verify original scans before isolating a specimen for the shared gallery.
 const paper=onPaper(album),watercolour=row.slug.endsWith('-kawahara')
 if(engravingGaps.has(row.slug))checkedEngraving(album,row,sha(fs.readFileSync(file)))
 if(album==='lilies'){
  checkPrint(album,row)
  assert.ok(format===(row.file.endsWith('.png')?'png':'jpeg')&&(!pages||pages===1))
  assert.equal(width,+row.proof[6])
  assert.ok(height>=width&&height<width*2)
  assert.equal(sha(fs.readFileSync(file)),row.proof[5],'Changed botanical plate '+row.slug)
 }else if(album==='walcott'){
  assert.equal(sha(fs.readFileSync(file)),reviewedWalcott(row),'Changed Smithsonian scan '+row.slug)
  assert.ok(format==='jpeg'&&(!pages||pages===1)&&[799,800].includes(Math.max(width,height))&&Math.min(width,height)>=240,'Unexpected Smithsonian image')
 }else if(album==='commons'){
  assert.ok(format===(row.file.endsWith('.png')?'png':'jpeg')&&(!pages||pages===1))
  const full=new URL(row.url).hostname==='upload.wikimedia.org'
  if(full){
   const digest=createHash('sha1').update(fs.readFileSync(file)).digest('hex')
   assert.equal(digest,row.proof[7],'Original scan differs from catalog')
  }
  const engraving=magazinePrint(row),fish=reviewedFish(row),mammal=reviewedMammal(row),fungus=reviewedFungus(row)
  if(insect){
   assert.ok(full&&width===insect.width&&height===insect.height,'Unexpected insect sheet')
   input.extract(insect.box)
  }else if(fungus){
   assert.ok(full&&format==='png'&&width===fungus.width&&height===fungus.height,'Unexpected mycological scan')
  }else if(mammal){
   assert.ok(full&&format==='jpeg'&&width===mammal.width&&height===mammal.height,'Unexpected original mammal scan')
  }else if(fish){
   assert.ok(full&&format==='jpeg'&&width===fish.width&&height===fish.height,'Unexpected original fish scan')
   input.extract(fish.box)
  }else if(engraving){
   assert.equal(width,engraving.width)
   assert.ok(height>=300&&height<=3482)
   assert.equal(sha(fs.readFileSync(file)),engraving.digest,'Changed botanical scan '+row.slug)
  }else if(watercolour)assert.ok(full&&Math.min(width,height)>=640&&Math.max(width,height)<=2048,'Bad Naturalis scan')
  else if(row.slug.endsWith('-amsterdam')){
   assert.ok(!full&&format==='jpeg'&&width===1280&&height>=970&&height<=3483,'Bad Amsterdam scan')
   assert.equal(sha(fs.readFileSync(file)),clippingDigest(row.slug),'Mounted print changed since review')
  }
  else if(/-(bleeker|wings)$/.test(row.slug)){
   const region=reviewedFigure(row)
   assert.ok(!full&&format==='jpeg'&&width===1280&&height>=480&&height<=3500)
   assert.equal(sha(fs.readFileSync(file)),reviewedMount(row).hash,'Changed mounted image')
   assert.ok(region.left+region.width<=width&&region.top+region.height<=height)
   input.extract(region)
  }
  else if(/-(shells|insects)-/.test(row.slug)){
   const region=reviewedFigure(row),shell=row.slug.includes('-shells-')
   assert.ok(full&&format==='jpeg')
   if(shell)assert.ok(width>=1300&&width<=1600&&height>=2200&&height<=2600)
   else assert.ok(width>=700&&width<=2400&&height>=1200&&height<=4000)
   assert.ok(region.left+region.width<=width&&region.top+region.height<=height)
   input.extract(region)
  }
  else if(clarke)assert.ok(full&&format==='jpeg'&&Math.min(width,height)>=800&&Math.max(width,height)<=7800,'Bad Te Papa scan')
  else if(row.slug.endsWith('-cooke')&&full)assert.ok(Math.min(width,height)>=500&&Math.max(width,height)<=2560,'Bad fungi scan')
  else assert.ok((full?width>=270&&width<=500:width===500)&&height>=88&&height<=1360,'Unexpected scan dimensions')
 }else if(album==='batava')assert.ok(format==='jpeg'&&width===500&&height>=400&&height<=1350,'Unexpected public print dimensions')
 else if(paper)assert.ok(format==='jpeg'&&Math.max(width,height)===640&&Math.min(width,height)>=132,'Unexpected library scan')
 else assert.ok(format==='webp'&&hasAlpha&&Math.max(width,height)>=256&&(!pages||pages===1),'Unexpected WebP')
 const image=input.toColourspace('srgb')
 if(paper){
  if(album!=='flora'){
   const size=(album==='lilies'&&width===1280||album==='commons'&&magazinePrint(row))?1280:printSize(row.slug)
   image.resize(size,size,{fit:'inside',withoutEnlargement:true})
  }
  image.ensureAlpha()
 }else if(album==='bird'){
  assert.equal(Math.max(width,height),1070,'Review changed Bird Album export')
  image.resize(535,535,{fit:'inside'})
 }
 const {data,info}=await image.raw().toBuffer({resolveWithObject:true})
 const {channels}=info
 assert.equal(channels,4)
 const size=info.width*info.height
 let visible=0
 for(let i=3;i<data.length;i+=4)if(data[i]>=96)visible++
 if(paper){
  let dark=255,bright=0
  for(let i=0;i<data.length;i+=4)if(data[i+3]>=96){
   const v=(data[i]+data[i+1]+data[i+2])/3
   dark=Math.min(dark,v);bright=Math.max(bright,v)
  }
  // Some early editions have dark tan paper. The cutout and its decoded
  // opacity are checked below, independently of the page's brightness.
  assert.ok(visible>=size*.005&&bright-dark>48,'Blank or unreadable scan')
 }else{
  // A razor clam can nearly fill the source rectangle. The decoded
  // fitted plate must still pass the shared transparent margin checks.
  const occupancy=visible/size
  assert.ok(occupancy>.005&&occupancy<(album==='sea'?0.96:0.78),'Empty or opaque artwork')
 }
 if(album==='bird'){
  removeSticker(data,info.width,info.height)
  clearBirdOpenings(data,info,openings.get(row.id))
 }
 if(album==='arcadia')trimExportFrame(data,info.width,info.height)
 const subject=paper?cutPrint(data,info.width,info.height,album,row).image:
  album==='sea'?await marineSpecimen(data,info.width,info.height):fitSpecimen(data,info.width,info.height)
 const options=paper?{quality:88,alphaQuality:94,effort:4}:album==='bird'?
  {quality:81,alphaQuality:55,effort:4}:{quality:85,alphaQuality:92,effort:4}
 const bytes=await subject.webp(options).toBuffer()
 const hash=sha(bytes)
 const decoded=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {straightMargin}=checkPlateMask(decoded.data,decoded.info,row.latin)
 if(paper){
  if(straightMargin)marginReview.push({id:row.id,slug:row.slug,name:row.latin})
  const patch=paleEdge(decoded.data,decoded.info)
  if(patch&&patch.score>=reviewScore)paperReview.push({id:row.id,slug:row.slug,name:row.latin,patch})
  signatures.push(printSignature(decoded.data,decoded.info,row.latin,hash))
 }
 fs.writeFileSync(work+'/'+row.id+'.webp',bytes,{flag:'wx'})
 totalBytes+=bytes.length
 prepared.set(row.id,{...row,hash})
}
const queue=selected.values()
try{
 if((mode==='--extend'||refresh)&&previous.size){
  const byId=new Map(rows.map(row=>[row.id,row]))
  for(const pack of readPacks(album))for(const [key,encoded] of Object.entries(pack.images)){
   const old=previous.get(+key),row=byId.get(+key)
   assert.ok(old&&row&&old.latin===row.latin&&old.slug===row.slug&&old.display===row.display,'Metadata changed. Review '+key)
   if(onPaper(album))assert.deepEqual(old.proof,row.proof,'Changed identification '+key)
   if(requested.has(+key))continue
   const bytes=Buffer.from(encoded,'base64')
   fs.writeFileSync(work+'/'+key+'.webp',bytes,{flag:'wx'})
   if(onPaper(album)){
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    signatures.push(printSignature(data,info,old.latin,old.hash))
   }
   prepared.set(+key,old)
   totalBytes+=bytes.length
  }
 }
 await Promise.all(Array.from({length:5},async()=>{
  for(const row of queue){
   try{await encode(row)}
   catch(e){issues.push({name:row.latin,why:e.message})}
   if(++count%1000===0)console.log('Checked',count,'of',selected.length)
  }
 }))
 // Check the complete album before changing any published file. The site
 // audit repeats this across albums from the actual delivery assets.
 if(onPaper(album))checkPrintReuse(signatures,undefined,pairs=>savePrintComparisons(pairs,prepared,work,album))
 const buckets=new Map(),lines=[],records=[]
 for(const [id,row] of [...prepared].sort((a,b)=>a[0]-b[0])){
  if(seen.has(row.hash)){
   issues.push({name:row.latin,why:'repeated image'})
   continue
  }
  seen.add(row.hash)
  if(!buckets.has(part(id)))buckets.set(part(id),[])
  buckets.get(part(id)).push(id)
  lines.push([id,row.latin,row.display,row.slug,row.hash].join('\t'))
  if(onPaper(album)){
   checkPrint(album,row)
   records.push([id,row.slug,...row.proof].join('\t'))
  }
  previous.delete(id)
 }
 const report='sources/'+album+'-import.json'
 fs.mkdirSync('sources',{recursive:true})
 marginReview.sort((a,b)=>a.id-b.id)
 paperReview.sort((a,b)=>b.patch.score-a.patch.score||a.id-b.id)
 fs.writeFileSync(report,JSON.stringify({reasons,issues,marginReview,paperReview,skipped},null,2)+'\n')
 console.log({included:lines.length,issues:issues.length,marginReview:marginReview.length,paperReview:paperReview.length,totalBytes,report})
 assert.ok(lines.length&&previous.size===0,'Would drop '+previous.size+' published plates. Check source files and review '+report)
 function save(name,value){
  if(mode==='--check'){
   assert.ok(fs.readFileSync(target+'/'+name,'utf8')===value,'Import differs in '+name)
  }else fs.writeFileSync(work+'/'+name,value)
 }
 for(const [key,ids] of buckets){
  const images={}
  for(const id of ids){
   const file=work+'/'+id+'.webp'
   images[id]=fs.readFileSync(file).toString('base64')
   fs.unlinkSync(file)
  }
  save(key+'.js',serialize(images))
 }
 save('manifest.tsv',lines.join('\n')+'\n')
 if(onPaper(album))save('records.tsv',records.join('\n')+'\n')
 // Quarantined duplicates are never included in the published packs.
 for(const item of fs.readdirSync(work))if(item.endsWith('.webp'))fs.unlinkSync(work+'/'+item)
 if(mode!=='--check'){
  const prior=work+'.prior'
  if(fs.existsSync(target))fs.renameSync(target,prior)
  try{fs.renameSync(work,target)}
  catch(error){if(fs.existsSync(prior))fs.renameSync(prior,target);throw error}
  if(fs.existsSync(prior))fs.rmSync(prior,{recursive:true})
 }
}finally{
 fs.rmSync(work,{force:true,recursive:true})
}
