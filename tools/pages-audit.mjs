// Run the real web search worker on every compressed table in the release.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readPaintings} from './museum-art.mjs'
import sharp from 'sharp'

const read=p=>fs.readFileSync('sources/pages/'+p)
const base=read('sw.js').toString().match(/^const base="([^"]+)"/)[1]
const app=read(base+'app.js').toString()
const [count,,, ,{prefixes}]=JSON.parse('['+app.trim().split('\n').at(-1).slice('indexSpecies('.length,-1)+']')
const registry=vm.runInNewContext(fs.readFileSync('museum-index.js','utf8')+';museumPortraits')
const artNames=Object.fromEntries(Object.entries(registry)
 .filter(([, [tile,latin,display]])=>tile>=10000000&&display!==latin).map(([id,[,,name]])=>[id,name]))
const all=new Set(),used=new Set()
let response
const worker={
 TextEncoder,TextDecoder,Response,DecompressionStream,
 postMessage:m=>{response=m},
 fetch:async path=>{
  const packed=read(base+path)
  const bytes=gunzipSync(packed),n=bytes.readUInt32LE(0)
  assert.equal(n%4,0)
  for(let i=2;i<n;i++)if(bytes[4+4*n+i]===1)all.add(bytes.readUInt32LE(bytes.length-4*n+4*i))
  used.add(path)
  return new Response(packed)
 }
}
vm.runInNewContext(read(base+'worker.js').toString(),worker)
await worker.onmessage({data:{prefixes,artNames,wasm:fs.readFileSync('assets/core.wasm')}})
assert.equal(response,'ready')
for(const [prefix,part] of Object.entries(prefixes)){
 await worker.onmessage({data:prefix})
 assert.equal(response.q,prefix)
 assert(!response.error,'Search failed for '+prefix)
 assert(used.has('search/'+part+'.bin'),'Unreachable search file '+part)
}
assert.equal(all.size,count)
console.log('Verified',used.size,'search files and',all.size,'distinct species IDs')

// Each card must open its own search row and its actual decoded WebP.
// Keep bulk painting data out of the startup bundle.
const paintings=readPaintings()
assert.equal(fs.readdirSync('sources/pages/'+base+'assets/museum/').length,Object.keys(paintings).length)
assert.ok(app.includes('const museumLocal={}'),'Museum paintings were inlined in the web application')
for(const [key,[tile,latin]] of Object.entries(registry)){
 const id=+key
 await worker.onmessage({data:{q:latin,channel:'museum',taxon:id}})
 assert.equal(response.channel,'museum')
 assert.ok(response.hits?.length===1&&response.hits[0].id===id&&response.hits[0].latin===latin,'Wrong gallery result for '+latin)
 const extra=tile>=10000000
 const bytes=read(base+(extra?'assets/museum/'+id:'art/'+tile)+'.webp')
 if(extra)assert.deepEqual(bytes,Buffer.from(paintings[key],'base64'))
 const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 assert.ok(info.width>=128&&info.height>=128&&info.channels===4,'Bad size for '+latin)
 let visible=0
 for(let i=3;i<data.length;i+=4)visible+=data[i]>=96
 assert.ok(visible>info.width*info.height*.005,'Blank painting for '+latin)
}
console.log('Verified all',Object.keys(registry).length,'gallery selections and paintings')
