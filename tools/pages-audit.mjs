// Run the real web search worker on every compressed table in the release.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'

const read=p=>fs.readFileSync('sources/pages/'+p)
const base=read('sw.js').toString().match(/^const base="([^"]+)"/)[1]
const app=read(base+'app.js').toString()
const [count,,, ,{prefixes}]=JSON.parse('['+app.trim().split('\n').at(-1).slice('indexSpecies('.length,-1)+']')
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
await worker.onmessage({data:{prefixes,wasm:fs.readFileSync('assets/core.wasm')}})
assert.equal(response,'ready')
for(const [prefix,part] of Object.entries(prefixes)){
 await worker.onmessage({data:prefix})
 assert.equal(response.q,prefix)
 assert(!response.error,'Search failed for '+prefix)
 assert(used.has('search/'+part+'.bin'),'Unreachable search file '+part)
}
assert.equal(all.size,count)
console.log('Verified',used.size,'search files and',all.size,'distinct species IDs')
