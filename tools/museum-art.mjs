// One static script per painting permits lazy file:// loading and safe
// canvas reads. The Pages build extracts only the WebP bytes. Never
// evaluate a contributed script when checking or building the gallery.
import {readFileSync,writeFileSync,readdirSync,unlinkSync,renameSync} from 'node:fs'
import assert from 'node:assert/strict'
const directory='assets/museum/paintings/'
// Numeric NCBI IDs and the six-digit WSC species LSIDs are separate namespaces.
export const paintingKey=/^(?:[1-9]\d{0,6}|wsc[1-9]\d{0,5})$/
export const paintingTile=key=>key.startsWith('wsc')?20000000+Number(key.slice(3)):10000000+Number(key)
const serialize=(id,encoded)=>'museumLocal['+(id.startsWith('wsc')?JSON.stringify(id):id)+']="'+encoded+'";\n'
function validate(id,bytes){
 assert.ok(paintingKey.test(id)&&bytes.toString('ascii',0,4)==='RIFF'&&
  bytes.readUInt32LE(4)+8===bytes.length&&bytes.toString('ascii',8,12)==='WEBP','Bad WebP '+id)
}
export function readPaintings(){
 const entries={},seen=new Set()
 for(const file of readdirSync(directory)){
  if(file.startsWith('.'))continue
  const key=file.split('.')[0]
  const text=readFileSync(directory+file,'utf8')
  const bytes=Buffer.from(text.split('"').at(-2)||'','base64')
  const encoded=bytes.toString('base64')
  validate(key,bytes)
  assert.ok(file===key+'.js'&&text===serialize(key,encoded),'Malformed painting '+file)
  assert.ok(!seen.has(encoded),'Duplicate image at '+key)
  seen.add(encoded)
  entries[key]=encoded
 }
 return entries
}
export function appendPaintings(batch,labels){
 const manifest='assets/museum/plates.tsv'
 const original=readFileSync(manifest,'utf8')
 assert.ok(labels.length===batch.length&&labels.every((r,i)=>r.split('\t')[0]===batch[i][0]),'Mismatched plate list')
 const entries=readPaintings(),seen=new Set(Object.values(entries))
 for(const [key,bytes] of batch){
  validate(key,bytes)
  assert.ok(!Object.hasOwn(entries,key),'Already illustrated: '+key)
  const encoded=bytes.toString('base64')
  assert.ok(!seen.has(encoded),'Duplicate painting: '+key)
  entries[key]=encoded
  seen.add(encoded)
 }
 const temp=manifest+'.'+process.pid+'.tmp',created=[]
 writeFileSync(temp,original+labels.join('\n')+'\n',{flag:'wx'})
 try{
  for(const [key] of batch){
   const file=directory+key+'.js'
   writeFileSync(file,serialize(key,entries[key]),{flag:'wx'})
   created.push(file)
  }
  assert.ok(readFileSync(manifest,'utf8')===original,'Another import changed the manifest')
  renameSync(temp,manifest)
 }catch(error){
  for(const file of [...created,temp])unlinkSync(file)
  throw error
 }
}
