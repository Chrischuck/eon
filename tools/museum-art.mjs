// One static script per painting permits lazy file:// loading and safe
// canvas reads. The Pages build extracts only the WebP bytes. Never
// evaluate a contributed script when checking or building the gallery.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const directory='assets/museum/paintings/'
const serialize=(id,encoded)=>'museumLocal['+id+']="'+encoded+'";\n'
function validate(id,bytes){
 assert.ok(/^[1-9]\d{0,6}$/.test(id)&&bytes.toString('ascii',0,4)==='RIFF'&&
  bytes.readUInt32LE(4)+8===bytes.length&&bytes.toString('ascii',8,12)==='WEBP','Bad WebP '+id)
}
export function readPaintings(){
 const entries={},seen=new Set()
 for(const file of readdirSync(directory)){
  if(file.startsWith('.'))continue
  const key=file.split('.')[0]
  const text=readFileSync(directory+file,'utf8')
  const bytes=Buffer.from(text.split('"')[1]||'','base64')
  const encoded=bytes.toString('base64')
  validate(key,bytes)
  assert.ok(file===key+'.js'&&text===serialize(key,encoded),'Malformed painting '+file)
  assert.ok(!seen.has(encoded),'Duplicate image at '+key)
  seen.add(encoded)
  entries[key]=encoded
 }
 return entries
}
export function appendPaintings(batch){
 const entries=readPaintings(),seen=new Set(Object.values(entries))
 for(const [key,bytes] of batch){
  validate(key,bytes)
  assert.ok(!Object.hasOwn(entries,key),'Already illustrated: '+key)
  const encoded=bytes.toString('base64')
  assert.ok(!seen.has(encoded),'Duplicate painting: '+key)
  entries[key]=encoded
  seen.add(encoded)
 }
 for(const [key] of batch)writeFileSync(directory+key+'.js',serialize(key,entries[key]),{flag:'wx'})
}
