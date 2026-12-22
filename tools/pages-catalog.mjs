// The web build gives each name prefix a small, standalone copy of the WASM
// table. Keep the full lineage locally in each shard so a hit needs no joins.
import {readFileSync} from 'node:fs'
import {gunzipSync, gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

export function splitCatalog(write){
 const read=file=>readFileSync(file,'utf8')
 const unzip=code=>gunzipSync(Buffer.from(code,'base64'))
 const [count,n,size,chunks]=JSON.parse(read('catalog.js').slice('const speciesData='.length).trim().slice(0,-1))
 const [parents,ranks,offsets]=chunks.map(unzip)
 const names=Buffer.concat([0,1].map(i=>unzip(read('catalog-names-'+i+'.js').split('"')[1])))
 assert.equal(names.length,size)
 const start=id=>offsets.readUInt32LE(id*4)
 const record=id=>names.subarray(start(id),names.indexOf(0,start(id))+1)
 const aliases=id=>record(id).subarray(0,-1).toString('utf8').toLowerCase().replace(/[ _'’‐‑–-]/g,'').split('|')
 const prefixes=Object.create(null)
 let files=0,largest=0
 function pack(prefix,ids){
  // IDs are shard-local. The final column maps them back to NCBI taxon IDs.
  const rows=[0,1,...ids],local=new Map(rows.map((id,i)=>[id,i]))
  for(let i=2;i<rows.length;i++){
   const parent=parents.readUInt32LE(rows[i]*4)
   if(!local.has(parent)){local.set(parent,rows.length);rows.push(parent)}
  }
  // The WASM offsets view starts after 5 * n bytes, aligned to 32 bits.
  const len=Math.ceil(rows.length/4)*4,meta=Buffer.alloc(4+len*9),original=Buffer.alloc(len*4)
  const labels=[Buffer.alloc(1)]
  let pos=1
  meta.writeUInt32LE(len)
  for(let i=2;i<rows.length;i++){
   const id=rows[i],label=record(id)
   original.writeUInt32LE(id,i*4)
   meta.writeUInt32LE(local.get(parents.readUInt32LE(id*4)),4+i*4)
   meta[4+len*4+i]=ranks[id]
   meta.writeUInt32LE(pos,4+len*5+i*4)
   labels.push(label);pos+=label.length
  }
  const data=gzipSync(Buffer.concat([meta,...labels,original]))
  prefixes[prefix]=files
  write('search/'+(files++)+'.bin',data)
  largest=Math.max(largest,data.length)
 }
 function split(prefix,ids){
  if(prefix&&ids.length<=12000){pack(prefix,ids);return}
  const children=new Map(),exact=[]
  for(const id of ids){
   const keys=new Set()
   for(const name of aliases(id))if(name.startsWith(prefix)&&name.length)keys.add(name.slice(0,prefix.length+1))
   for(const key of keys){
    if(key===prefix){exact.push(id);continue}
    if(!children.has(key))children.set(key,[])
    children.get(key).push(id)
   }
  }
  // A short prefix gets its own suggestions. Include every exact match.
  if(prefix)pack(prefix,[...new Set([...exact,...ids.slice(0,64)])])
  for(const [key,list] of children)split(key,list)
 }
 const species=[]
 for(let id=2;id<n;id++)if(ranks[id]===1&&start(id))species.push(id)
 assert.equal(species.length,count)
 split('',species)
 console.log(count,'species in',files,'search files, largest',largest,'bytes')
 return {count,prefixes}
}
