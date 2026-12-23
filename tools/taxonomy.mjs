// Read the same taxid and name tables shipped to the search worker.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

export function taxonomy(){
 const read=file=>readFileSync(file,'utf8')
 const [total,n,size,chunks]=JSON.parse(read('catalog.js').slice('const speciesData='.length).trim().slice(0,-1))
 const unzip=code=>gunzipSync(Buffer.from(code,'base64'))
 const [p,ranks,offset]=chunks.map(unzip)
 const names=Buffer.concat([0,1].map(i=>unzip(read('catalog-names-'+i+'.js').split('"')[1])))
 assert.equal(names.length,size)
 const record=id=>{
  const start=offset.readUInt32LE(id*4)
  return names.toString('utf8',start,names.indexOf(0,start)).split('|')
 }
 const label=id=>record(id)[0]
 function path(id){
  const ids=[]
  while(id>1){
   assert.ok(id<n&&ids.length<128,'Invalid or cyclic taxonomy')
   ids.push(id);id=p.readUInt32LE(id*4)
  }
  return ids
 }
 return {total,n,ranks,record,label,path}
}
