// Run the real web search worker on every compressed table in the release.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {unpackMotion} from './motion-codec.mjs'
import {unpackMuseum} from './museum-codec.mjs'
import {readPaintings} from './museum-art.mjs'
import {albums,albumIndex,sha,onPaper} from './museum-albums.mjs'
import sharp from 'sharp'
import {printSignature,checkPrintReuse} from './museum-reuse.mjs'
import {checkPlateMask} from './museum-matte.mjs'
import {suspectedOpenings} from './museum-openings.mjs'
import {birdCandidates,regionKey} from './museum-bird-openings.mjs'
import {reachesEdge} from './museum-seams.mjs'
import {sheets,gridSize} from './museum-sheets.mjs'

const read=p=>fs.readFileSync('sources/pages/'+p)
const workerSource=read('sw.js').toString()
const base=workerSource.match(/^const base="([^"]+)"/)[1]
const release=JSON.parse(read('release.json'))
assert.equal(release.base,base)
assert.ok(workerSource.includes('compatibility='+JSON.stringify(release.compatibility)+'\n'))
for(const key of ['catalog','records','art','tiles','relief'])assert.match(release.compatibility[key],/^[a-f0-9]{64}$/)
assert.ok(read(base+'offline.html').equals(read('index.html')),'Offline HTML belongs to a different release')
// Decode the actual motion table and verify every value against the source.
assert.ok(read('index.html').toString().includes(unpackMotion.toString()),'Different browser motion decoder')
const rawMotion=vm.runInNewContext(fs.readFileSync('motion.js','utf8')+';plateData')
const motion=unpackMotion(gunzipSync(read(base+'plates.bin')))
for(const key of ['ids','ages'])assert.deepEqual(motion[key],Array.from(rawMotion[key]),key)
for(const key of ['poles','points','indices']){
 assert.ok(Buffer.from(motion[key].buffer).equals(Buffer.from(rawMotion[key],'base64')),'Motion mismatch in '+key)
}
console.log('Verified',motion.poles.length/4,'plate rotations,',motion.points.length/6,'vertices and',motion.indices.length/3,'triangles')
// Every stage can appear on the timeline, including the early scenes
// without museum entries. Check the actual delivered cutouts as well as
// the gallery catalog. Sealed white islands survive exterior flood fills.
const stageCount=sheets.reduce((n,_,i)=>n+gridSize(i)**2,0)
for(let tile=0;tile<stageCount;tile++){
 const {data,info}=await sharp(read(base+'art/'+tile+'.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 checkPlateMask(data,info,'stage '+tile)
 assert.ok(!reachesEdge(data,info),'Check timeline crop '+tile+' with tools/museum-sheet-review.mjs --seams')
 const sealed=suspectedOpenings(data,info).find(o=>o.white>=32)
 assert.ok(!sealed,'Check enclosed white area on tile '+tile+' at '+sealed?.x0+','+sealed?.y0+
  ' with tools/museum-sheet-review.mjs')
}
console.log('Verified transparent backgrounds for',stageCount,'timeline stages')
const app=read(base+'app.js').toString()
const [count,,, ,{prefixes:keys}]=JSON.parse('['+app.trim().split('\n').at(-1).slice('indexSpecies('.length,-1)+']')
assert.ok(read('index.html').toString().includes(unpackMuseum.toString()),'Different browser museum decoder')
const packed=JSON.parse(gunzipSync(read(base+'museum.bin')))
const decoded=unpackMuseum(packed)
const prefixes=Object.fromEntries(keys.map((key,i)=>[key,i]))
assert.equal(keys.length,Object.keys(prefixes).length)
const source=vm.runInNewContext(fs.readFileSync('museum-index.js','utf8')+';({museumPortraits,museumBranches,museumSynonyms,museumClades})')
source.mapNames=vm.runInNewContext(fs.readFileSync('map-names.js','utf8')+';mapNames')
assert.ok(JSON.stringify(decoded)===JSON.stringify(source),'Web museum does not match the local catalog')
assert.ok(app.includes('const {'+Object.keys(source).join(',')+'}=window.eonMuseum'),'Missing registry in Pages runtime')
const {museumPortraits:registry}=decoded
const artNames=vm.runInNewContext(fs.readFileSync('database.js','utf8')+';museumSearchNames')(registry)
const all=new Set(),used=new Set()
let response,reads=0
const worker={
 TextEncoder,TextDecoder,Response,DecompressionStream,
 postMessage:m=>{response=m},
 fetch:async path=>{
  reads++
  const packed=read(base+path)
  const bytes=gunzipSync(packed),n=bytes.readUInt32LE(0)
  assert.equal(n%4,0)
  for(let i=2;i<n;i++)if(bytes[4+4*n+i]===1)all.add(bytes.readUInt32LE(bytes.length-4*n+4*i))
  used.add(path)
  return new Response(packed)
 }
}
vm.runInNewContext(read(base+'worker.js').toString(),worker)
await worker.onmessage({data:{prefixes:keys,artNames,mapNames:source.mapNames,wasm:fs.readFileSync('assets/core.wasm')}})
assert.equal(response,'ready')
for(const prefix of keys){
 await worker.onmessage({data:prefix})
 assert.equal(response.q,prefix)
 assert(!response.error,'Search failed for '+prefix)
 assert(used.has('search/q-'+prefix+'.bin'),'Unreachable search file '+prefix)
}
assert.equal(all.size,count)
console.log('Verified',used.size,'search files and',all.size,'distinct species IDs')

for(const [query,id] of [['cloudberry',57936],['deathstalker',6883],['death stalker scorpion',6883],['pea puffer',1220767],['Corydoras panda',927922],['Dichotomyctere nigroviridis',2608428],
 ['Travancore tortoise',260633],['Forsten’s tortoise',260613],['Ploughshare tortoise',532073],
 ['Kākāpō',2489341],['Tauraco rossae',119412],['Palawan frogmouth',3149464],['Pomatomus saltatrix',94948],['Giardia intestinalis',5741]]){
 await worker.onmessage({data:query})
 assert.equal(response.hits[0]?.id,id,'Unexpected result for '+query)
 if(id===260633)assert(!response.hits.some(r=>r.id===260613),'Old Travancore alias resurfaced')
}
// Selecting an alternate name must retain that row's own map. The source
// of the shared plate must still be offered under the same search.
for(const [key,[target,,,name]] of Object.entries(source.museumSynonyms)){
 await worker.onmessage({data:name})
 assert.equal(response.hits[0]?.id,+key,'Lost record for '+name)
 assert(!response.hits[0].fuzzy)
 assert(response.hits.some(x=>x.id===target),'Lost plate owner for '+name)
}
for(const [query,group] of [['pufferfish','tetraodontidae'],['scorpion','scorpiones']]){
 assert.equal(source.museumClades[query],group)
 await worker.onmessage({data:query})
 assert.ok(response.hits.some(r=>registry[r.id]?.[4]?.includes(query)),'Group absent from search '+query)
}
// Each card must open its own search row and its actual decoded WebP.
// Keep bulk painting data out of the startup bundle.
const paintings=readPaintings()
const imported=new Map(albums.flatMap(a=>[...albumIndex(a)]))
assert.equal(fs.readdirSync('sources/pages/'+base+'assets/museum/').length,Object.keys(paintings).length+imported.size)
assert.ok(app.includes('const museumLocal={}'),'Museum paintings were inlined in the web application')
// Group lookups by shard. Each switch decompresses a complete WASM table.
function shard(latin){
 const key=latin.toLowerCase().replace(/[^a-z0-9]/g,'')
 let prefix=key.slice(0,1)
 while(prefix.length<key.length&&Object.hasOwn(prefixes,key.slice(0,prefix.length+1)))prefix=key.slice(0,prefix.length+1)
 return prefixes[prefix]
}
// A species remains searchable under names used by its published maps,
// including records with no museum illustration of their own.
const alternatives=Object.entries(source.mapNames).flatMap(([id,list])=>list.map(n=>[+id,n,shard(n)]))
for(const [id,name] of alternatives.sort((a,b)=>a[2]-b[2])){
 const before=reads
 await worker.onmessage({data:name})
 assert.ok(reads-before<=1,'Unnecessary search files for '+name)
 assert.equal(response.hits?.[0]?.id,id,'Wrong historical name match for '+name)
 assert(!response.hits[0].fuzzy)
}
console.log('Verified',alternatives.length,'map search aliases')
for(const [name,taxon] of [['red foot tortoise',50047],['death stalker scorpion',6883],
 ['Canthigaster punctata',3052905],['Drosophila suzukii',28584],['iiwi',3149790]]){
 const before=reads
 await worker.onmessage({data:name})
 assert.ok(reads-before<=1,'Unnecessary search files for '+name)
 assert.equal(response.hits[0]?.id,taxon,'Wrong exact result for '+name)
}
for(const [name,expected] of [['platipus',9258],['pupfsh',69136],['chimpanze',9598]]){
 await worker.onmessage({data:name})
 assert.ok(response.hits.slice(0,5).some(r=>r.id===expected),'Missing suggestion for '+name)
}
for(const name of ['adenovirus','coronavirus']){
 await worker.onmessage({data:name})
 assert.equal(response.hits.length,0,'Viral match in cellular search for '+name)
}
// Large, flat white patches are rare after fitting and encoding a bird.
// Keep the reviewed tail streamers, wing bars and crest. Check new patches
// on the actual Pages WebPs even when the source checkout is unavailable.
const birdWhites=new Set([
 '107201,122,185,292,216,719','46513,255,212,300,282,372',
 '768640,219,191,238,205,125','83301,89,42,105,59,125',
 '681200,256,183,271,216,140','2744960,223,200,239,207,67'
])
const signatures=[],marine=[]
const cards=Object.entries(registry).map(([key,p])=>[key,p,shard(p[1])]).sort((a,b)=>a[2]-b[2])
// This worker has a single WASM memory and one current search table.
async function checkSelections(){
 for(const [key,[,latin]] of cards){
  const id=key.startsWith('wsc')?key:+key
  if(typeof id==='number'){
   await worker.onmessage({data:{q:latin,channel:'museum',taxon:id}})
   assert.equal(response.channel,'museum')
   assert.ok(response.hits?.length===1&&response.hits[0].id===id&&response.hits[0].latin===latin,'Wrong gallery result for '+latin)
  }else{
   assert.ok(!artNames[id]&&app.includes("plateKey:'"+id+"'")&&app.includes("latin:'"+latin+"'"),'Missing WSC journey '+latin)
  }
 }
}
async function checkPainting([key,[tile,latin,,, ,source]]){
 const id=key.startsWith('wsc')?key:+key
 const extra=tile>=10000000
 const bytes=read(base+(extra?'assets/museum/'+id:'art/'+tile)+'.webp')
 const entry=imported.get(id)
 if(source){
  assert.ok(entry&&entry.album===source[0]&&entry.slug===source[1]&&entry.latin===latin&&entry.hash===sha(bytes),'Wrong album artwork for '+latin)
  imported.delete(id)
 }else if(extra)assert.deepEqual(bytes,Buffer.from(paintings[key],'base64'))
 const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 checkPlateMask(data,info,latin)
 if(source?.[0]==='bird'){
  for(const region of birdCandidates(data,info))if(region.pure>=25){
   const key=id+','+regionKey(region)
   assert.ok(birdWhites.delete(key),'Review sticker residue on '+latin+' at '+key+' with tools/museum-bird-review.mjs')
  }
 }
 if(source?.[0]==='sea'){
  assert.ok(info.width===576&&info.height===576,'Small marine export for '+latin)
  marine.push(printSignature(data,info,latin))
 }
 if(source&&onPaper(source[0]))signatures.push(printSignature(data,info,latin,entry.hash))
}
// Decode a bounded number of WebPs alongside the serial search checks.
// Limit peak memory even when the total number of plates grows.
async function checkPaintings(){
 const batch=4
 for(let i=0;i<cards.length;i+=batch)await Promise.all(cards.slice(i,i+batch).map(checkPainting))
}
await Promise.all([checkSelections(),checkPaintings()])
assert.equal(birdWhites.size,0,'Check lost white plumage on '+[...birdWhites].join(' / '))
// Pale, round bivalves can have nearly identical silhouettes. Use a
// tighter threshold here than for differently cleaned scans of one print.
checkPrintReuse(marine,.025)
console.log('Compared',marine.length,'marine illustrations for reuse')
checkPrintReuse(signatures)
console.log('Compared',signatures.length,'scanned illustrations for reuse')
assert.equal(imported.size,0,'Unlinked album artwork')
for(const [key,[target,,,latin]] of Object.entries(source.museumSynonyms)){
 const taxon=Number(key)
 assert.ok(registry[target]&&!registry[key],'Invalid shared plate '+latin)
 await worker.onmessage({data:{q:latin,channel:'museum',taxon}})
 assert.equal(response.hits?.length,1)
 assert.equal(response.hits[0].id,taxon,'Lost alternate record '+latin)
 assert.equal(response.hits[0].latin,latin)
}
console.log('Verified all',Object.keys(registry).length,'gallery selections and transparent paintings')
