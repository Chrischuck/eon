// Optional build-time download from open illustration collections.
// Run explicitly. One connection, bounded responses, paced requests. Cache
// complete files across runs and stop on a rate limit or denied access.
import fs from 'node:fs'
import path from 'node:path'
import {setTimeout as pause} from 'node:timers/promises'
import {lilyURL} from './museum-lilies.mjs'
import {walcottURL} from './museum-walcott.mjs'
import {commonsURL} from './museum-commons.mjs'
import {batavaURL} from './museum-batava.mjs'
import {onPaper} from './museum-albums.mjs'
import {floraImage} from './museum-flora.mjs'
import {matches} from './museum-match.mjs'
import assert from 'node:assert/strict'

const [, ,album,dir,limitArg]=process.argv
const locations={
 lilies:['','','metadata.json',''],
 walcott:['','','metadata.json',''],
 flora:['','','metadata.json',''],
 batava:['','','metadata.json',''],
 commons:['','','metadata.json',''],
 magazine:['','','magazine-candidates.json',''],
 sea:['https://seaalbum.com/','search.json','catalog.json','img/l/'],
 arcadia:['https://arcadia-science.github.io/organism-illustration-library/','','index.html','previews/']
}
const limit=Number(limitArg??Infinity)
assert.ok(Object.hasOwn(locations,album)&&dir&&(limit===Infinity||Number.isSafeInteger(limit)&&limit>0),'Usage: node tools/museum-fetch.mjs sea|arcadia|flora|batava|commons|magazine|walcott|lilies cache-folder [limit]')
fs.mkdirSync(dir,{recursive:true})
const [site,index,metadata,images]=locations[album]
const drafts=album==='magazine',commons=drafts||album==='commons',paper=drafts||onPaper(album)
let next=0
async function get(url,file,slug=''){
 const target=path.join(dir,file)
 if(fs.existsSync(target))return false
 const catalog=file===metadata
 const fullFish=album==='commons'&&/^clarke-[1-9]\d+\.jpg$/.test(file)
 const magazine=commons&&/^magazine-[1-9]\d+\.(?:jpg|png)$/.test(file)
 const originalPNG=album==='commons'&&/^original-[1-9]\d+\.png$/.test(file)
 const insectSheet=album==='commons'&&/-(reitter|jacobson|seitz)-/.test(slug)
 const max=insectSheet?8.5e6:catalog||fullFish||magazine||originalPNG?5e6:1e6
 for(let attempt=0;attempt<3;attempt++){
  await pause(Math.max(0,next-Date.now()))
  next=Date.now()+(commons||album==='lilies'?2300:album==='batava'?1800:1000)
  try{
   const response=await fetch(site+url,{redirect:'error',signal:AbortSignal.timeout(25000),headers:{'User-Agent':'EonMuseum/1.0 (+https://github.com/Chrischuck/eon)'}})
   if(response.status===404){await response.body?.cancel();console.warn('Unavailable',file);return false}
   if(!response.ok){
    await response.body?.cancel()
    if(response.status===429&&attempt<2){
     const seconds=Number(response.headers.get('Retry-After'))
     next=Date.now()+1000*Math.max(65,Number.isFinite(seconds)?seconds:0)
     continue
    }
    if(response.status<500)throw Object.assign(Error('Download stopped, HTTP '+response.status),{fatal:true})
    throw Error('HTTP '+response.status)
   }
   const chunks=[]
   let size=0
   for await(const chunk of response.body){
    size+=chunk.byteLength
    if(size>max)throw Error('File too large')
    chunks.push(chunk)
   }
   const bytes=Buffer.concat(chunks)
   if(catalog)assert.ok(album==='arcadia'?bytes.includes('application/ld+json'):Array.isArray(JSON.parse(bytes)))
   else if((commons||album==='lilies')&&file.endsWith('.png'))assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
   else if(paper)assert.ok(bytes.readUInt16BE(0)===0xffd8&&bytes.readUInt16BE(size-2)===0xffd9,'Invalid scan '+file)
   else assert.ok(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'&&bytes.readUInt32LE(4)+8===size)
   const tmp=target+'.'+process.pid+'.tmp'
   fs.writeFileSync(tmp,bytes,{flag:'wx'})
   fs.renameSync(tmp,target)
   return true
  }catch(error){
   if(error.fatal||attempt===2)throw error
   console.warn('Retry',file,error.cause?.code||error.message)
   next=Date.now()+3000*(attempt+1)
  }
 }
}
if(paper)assert.ok(fs.existsSync(path.join(dir,metadata)),'Prepare the index with python3 tools/museum-'+album+'.py'+(drafts?' --review':'')+' first')
else await get(index,metadata)
const {rows,reasons}=drafts?{rows:(await import('./museum-magazine-guide.mjs')).candidateList(dir),reasons:'unreviewed prints'}:matches(album,dir)
console.log(rows.length,'eligible',reasons)
let count=0
for(const row of rows){
 const {file,slug}=row
 const url=drafts?row.url:album==='lilies'?lilyURL(row):album==='walcott'?walcottURL(row):album==='commons'?commonsURL(row):album==='batava'?batavaURL(row):album==='flora'?floraImage(slug.split('-')[0]):images+file
 if(await get(url,file,slug)){
  count++
  if(count%50===0||count===1)console.log('Cached',count,file)
  if(count>=limit)break
 }
}
console.log('Fetched',count)
