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

// A reviewer may approve public copy alongside the artwork. Drawing
// instructions are private to the work order and never become field notes.
export function fieldNoteRow({id,fieldNote,reference,form}){
 if(fieldNote===undefined&&form===undefined)return ''
 assert.ok(paintingKey.test(id)&&typeof fieldNote==='string'&&fieldNote.trim()&&fieldNote.length<=300&&
  !/[\t\r\n<>]/.test(fieldNote),'Invalid field note '+id)
 assert.ok(typeof reference==='string'&&/^https:\/\//.test(reference)&&!/[<>"\s]/.test(reference)&&
  URL.canParse(reference),'Invalid field note source '+id)
 const url=new URL(reference)
 assert.ok(!url.username&&!url.password,'Invalid field note source '+id)
 const fields=[id,fieldNote,reference]
 if(form!==undefined){
  assert.ok(typeof form==='string'&&/^[A-Z][A-Za-z -]{1,21}$/.test(form)&&form===form.trim()&&!/  /.test(form),
   'Invalid specimen label '+id)
  fields.push(form)
 }
 return fields.join('\t')
}
export const notesPath='assets/museum/field-notes.tsv'
export function appendPaintings(batch,labels,notes=[]){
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
 const staged=[]
 const stage=(file,old,next)=>staged.push({file,old,next,temp:file+'.'+process.pid+'.tmp'})
 if(notes.length){
  const before=readFileSync(notesPath,'utf8')
  const rows=before.split(/\r?\n/).filter(Boolean)
  const occupied=new Set(rows.map(s=>s.split('\t')[0]))
  const pending=new Set(batch.map(([key])=>key))
  for(const line of notes){
   const [id,fieldNote,reference,form]=line.split('\t')
   assert.ok(pending.delete(id)&&!occupied.has(id)&&line===fieldNoteRow({id,fieldNote,reference,form}),
    'Invalid or conflicting field note '+id)
  }
  // Keep all existing text in place, including the separate spider registry.
  const separator=before&&!before.endsWith('\n')?'\n':''
  stage(notesPath,before,before+separator+notes.join('\n')+'\n')
 }
 stage(manifest,original,original+labels.join('\n')+'\n')
 const created=new Set(),published=[]
 try{
  for(const {temp,next} of staged){
   writeFileSync(temp,next,{flag:'wx'})
   created.add(temp)
  }
  for(const [key] of batch){
   const file=directory+key+'.js'
   writeFileSync(file,serialize(key,entries[key]),{flag:'wx'})
   created.add(file)
  }
  for(const change of staged){
   const {file,old,temp}=change
   assert.ok(readFileSync(file,'utf8')===old,'Another import changed '+file)
   renameSync(temp,file)
   created.delete(temp)
   published.push(change)
  }
 }catch(error){
  for(const {file,old,next} of published){
   if(readFileSync(file,'utf8')===next)writeFileSync(file,old)
  }
  for(const file of created)unlinkSync(file)
  throw error
 }
}
