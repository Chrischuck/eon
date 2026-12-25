// On-demand, resumable work orders for local illustration. No scheduler,
// API credentials, server or network access are part of this pipeline.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {spawnSync,execFileSync} from 'node:child_process'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'
import {once} from 'node:events'
import {jobFolders,plan,registry,survey} from './museum-plan.mjs'
import {taxonomy} from './taxonomy.mjs'
import {sha} from './museum-albums.mjs'
import {appendPaintings,readPaintings,notesPath,fieldNoteRow} from './museum-art.mjs'

const text=file=>fs.readFileSync(file,'utf8')
const json=file=>JSON.parse(text(file))
const row=c=>[c.id,c.latin,c.display].join('\t')
const promptFile=dir=>path.join(dir,'prompt.txt')
const planFile=dir=>path.join(dir,'plan.json')
const atlasFile=dir=>path.join(dir,'atlas.png')
const escape=str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function validate(dir,catalog){
 const job=json(planFile(dir)),{version,grid,cells,prompt}=job
 assert.ok(version===1&&Number.isSafeInteger(grid)&&grid>=1&&grid<=6&&cells.length===grid*grid&&new Set(cells.map(c=>c.id)).size===cells.length,'Invalid sheet '+dir)
 for(const cell of cells){
  const {id,latin,display,traits,reference}=cell
  fieldNoteRow(cell)
  assert.ok(Number.isSafeInteger(id)&&catalog.ranks[id]===1&&catalog.label(id)===latin&&catalog.path(id).includes(131567),'Invalid species '+id)
  assert.ok(typeof display==='string'&&display.trim()&&display.length<=80&&!/[<>\r\n\t]/.test(display),'Invalid name '+id)
  assert.ok(typeof traits==='string'&&typeof reference==='string'&&!/[\t\r\n]/.test(traits+reference)&&(!reference||/^https?:\/\//.test(reference)),'Invalid reference '+id)
 }
 assert.equal(text(path.join(dir,'labels.tsv')),cells.map(row).join('\n')+'\n','Changed labels in '+dir)
 assert.equal(text(promptFile(dir)),prompt+'\n','Changed prompt in '+dir)
 return job
}
// Capture any unfinished work as another plan input, including cells
// withheld during review. Do not mutate or replace a reviewed source.
export function remaining(dir){
 const catalog=taxonomy(),{museumPortraits,museumSynonyms}=registry()
 const published=new Set([...Object.keys(museumPortraits),...Object.keys(museumSynonyms)])
 for(const line of text('assets/museum/plates.tsv').split(/\r?\n/))published.add(line.split('\t')[0])
 const pending=new Map()
 let total=0,rendered=0,sheets=0
 for(const folder of jobFolders(dir)){
  const job=validate(folder,catalog)
  const done=fs.existsSync(atlasFile(folder))
  sheets++
  for(const c of job.cells){
   total++
   if(published.has(String(c.id)))continue
   if(done)rendered++
   pending.set(c.id,[c.id,c.display,c.traits,c.reference,c.fieldNote,c.form].join('\t').trimEnd())
  }
 }
 return {sheets,total,covered:total-pending.size,awaitingRender:pending.size-rendered,awaitingReviewOrRetry:rendered,rows:[...pending.values()]}
}
async function verify(file,job){
 const {default:sharp}=await import('sharp')
 const image=sharp(file,{limitInputPixels:8192*8192})
 const {format,width,height,hasAlpha,pages}=await image.metadata()
 assert.ok(format==='png'&&(!pages||pages===1)&&width===height&&hasAlpha&&width/job.grid>=192,'Expected square RGBA PNG, at least 192 px per cell')
 const {checkTransparency}=await import('./pack-museum.mjs')
 checkTransparency(await image.toColourspace('srgb').ensureAlpha().raw().toBuffer())
}
export async function render(dir,renderer){
 const catalog=taxonomy()
 const command=path.resolve(renderer)
 let created=0,retained=0
 for(const folder of jobFolders(dir)){
  const job=validate(folder,catalog),file=atlasFile(folder)
  if(fs.existsSync(file)){await verify(file,job);retained++;continue}
  const run=spawnSync(command,[],{input:Buffer.from(job.prompt+'\n'),shell:false,
   env:{...process.env,EON_PLAN:path.resolve(planFile(folder)),EON_GRID:String(job.grid)},
   stdio:['pipe','pipe','inherit'],maxBuffer:64*1024*1024})
  if(run.error)throw run.error
  assert.equal(run.status,0,'Renderer failed on '+folder)
  await verify(run.stdout,job)
  const temp=file+'.'+process.pid+'.tmp'
  fs.writeFileSync(temp,run.stdout,{flag:'wx'})
  try{fs.linkSync(temp,file)}finally{fs.unlinkSync(temp)}
  console.log('Rendered',folder);created++
 }
 return {created,retained}
}
async function inspect(folder,catalog){
 const job=validate(folder,catalog)
 const file=fs.readFileSync(atlasFile(folder))
 const digest=sha(Buffer.concat([Buffer.from(JSON.stringify(job)),file]))
 const {encodeSheet}=await import('./pack-museum.mjs')
 const warnings=new Map()
 const plates=new Map(await encodeSheet(file,job.cells.map(c=>String(c.id)),(id,msg)=>warnings.set(id,[warnings.get(id),msg].filter(Boolean).join(' · '))))
 return {job,digest,plates,warnings}
}
function controls(){
 const boxes=[...document.querySelectorAll('input[data-id]:enabled')]
 function status(){
  document.querySelector('output').textContent=boxes.filter(b=>b.checked).length+' of '+boxes.length+' selected'
 }
 const viewer=document.getElementById('inspect')
 const frame=viewer.querySelector('.frame')
 const zoom=viewer.querySelector('.zoom')
 function magnify(on){
  frame.classList.toggle('zoomed',on)
  zoom.setAttribute('aria-pressed',String(on))
  zoom.textContent=on?'Fit to window':'Zoom 2×'
  frame.scrollLeft=(frame.scrollWidth-frame.clientWidth)/2
  frame.scrollTop=(frame.scrollHeight-frame.clientHeight)/2
 }
 document.addEventListener('click',event=>{
  const button=event.target.closest('.preview')
  if(!button)return
  const article=button.closest('article'),image=button.querySelector('img').cloneNode()
  image.loading='eager'
  viewer.querySelector('h2').textContent=article.querySelector('em').textContent
  frame.replaceChildren(image)
  viewer.showModal()
  magnify(false)
 })
 zoom.onclick=()=>magnify(!frame.classList.contains('zoomed'))
 viewer.querySelector('.close').onclick=()=>viewer.close()
 viewer.addEventListener('close',()=>frame.replaceChildren())
 document.addEventListener('change',status)
 document.querySelector('#save').onclick=()=>{
  const approvals=[...document.querySelectorAll('section')].map(s=>({
   sheet:s.dataset.sheet,digest:s.dataset.digest,
   ids:[...s.querySelectorAll('input[data-id]:checked:enabled')].map(b=>Number(b.dataset.id))
  }))
  const link=document.createElement('a')
  link.download='review.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,approvals},null,2)+'\n'],{type:'application/json'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }
 status()
}
export async function review(dir){
 const catalog=taxonomy(),known=new Set(),sheets=[],cards=[]
 for(const folder of jobFolders(dir)){
  if(!fs.existsSync(atlasFile(folder)))continue
  const {job,digest,plates,warnings}=await inspect(folder,catalog)
  const sheet=path.basename(folder)
  sheets.push({sheet,digest,ids:[]})
  cards.push('<section data-sheet="'+sheet+'" data-digest="'+digest+'"><h2>Sheet '+sheet+'</h2><div class="grid" style="--n:'+job.grid+'">')
  for(const c of job.cells){
   const id=String(c.id),bytes=plates.get(id)
   const duplicate=!!bytes&&known.has(sha(bytes))
   if(bytes)known.add(sha(bytes))
   const warning=duplicate?'Repeated artwork':warnings.get(id)||''
   cards.push('<article><label><input type="checkbox" data-id="'+id+'" '+(!bytes||duplicate?'disabled':'')+'>'+
    'Approve '+escape(c.display)+'</label>'+(bytes?'<button class="preview" aria-label="Enlarge '+escape(c.display)+'"><img alt="'+escape(c.display)+'" loading="lazy" src="data:image/webp;base64,'+bytes.toString('base64')+'"></button>':'')+
    '<em>'+escape(c.latin)+'</em><b>'+escape(warning)+'</b><p>'+escape(c.traits)+'</p>'+
    (c.fieldNote?'<p><strong>'+(c.form?escape(c.form):'Field note')+'</strong><br>'+escape(c.fieldNote)+'</p>':'')+
    '<a target="_blank" rel="noopener noreferrer" href="https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+id+'">Taxon '+id+'</a>'+
    (c.reference?' · <a target="_blank" rel="noopener noreferrer" href="'+escape(c.reference)+'">Reference</a>':'')+'</article>')
  }
  cards.push('</div></section>')
 }
 assert.ok(sheets.length,'Render or supply atlas.png before review')
 const file=path.join(dir,'review.html')
 fs.writeFileSync(file,'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>Eon · Plate review</title><style>body{margin:0 auto;max-width:1200px;background:#07111d;color:white;font:15px/1.5 system-ui;padding:1rem}header{position:sticky;top:0;background:#07111df5;display:flex;align-items:center;gap:1rem;padding:12px 0;z-index:1}h1,h2,em{font-family:Georgia,serif;font-weight:400}h1{font-size:26px;margin:0 auto 0 0}button{padding:12px 16px;border:0;color:#07111d;background:#ffcb74;border-radius:24px;font-weight:700;cursor:pointer}article{border:1px solid #32465c;border-radius:16px;padding:14px;overflow-wrap:anywhere}article:has(:checked){border-color:#ffcb74;background:#ffcb740b}.grid{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:12px}img{width:100%;display:block}label{display:block;cursor:pointer}input{accent-color:#ffcb74}a,output{color:#ffcb74}em{font-size:19px}b{display:block;color:#ffa790}p{color:#b9c8d7}@media(max-width:880px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.grid{display:block}article{margin-top:1rem}h1{display:none}}</style>'+
  '<style>:root{--mount:radial-gradient(ellipse at 50% 41%,#233345 0%,#142130 43%,#09131f 80%);color-scheme:dark}.preview,.frame{background:var(--mount);border-radius:12px}.preview{cursor:zoom-in;display:block;width:100%;padding:0;margin:.6rem auto}.preview img,.frame img{filter:drop-shadow(0 6px 6px #01060980)}dialog{background:#07111d;color:white;max-width:90vw;max-height:94dvh;border:1px solid #32465c;border-radius:18px;box-sizing:border-box;padding:14px}dialog::backdrop{background:#010914dc}dialog h2{margin:0 0 .6rem;font-size:20px}.frame{width:min(76vw,62dvh,640px);aspect-ratio:1;overflow:auto;overscroll-behavior:contain}.frame.zoomed img{width:200%}footer{display:flex;justify-content:space-between;gap:8px;padding-top:12px}.zoom{background:#26394d;color:white}.grid article b:empty{display:none}</style>'+
  '<dialog id="inspect" aria-labelledby="inspectName"><h2 id="inspectName"></h2><div class="frame" id="detail" tabindex="0" role="region" aria-labelledby="inspectName"></div><footer><button class="zoom" aria-controls="detail">Zoom 2×</button><button class="close" autofocus>Close</button></footer></dialog>'+
  '<header><h1>Eon · Plate review</h1><output></output><button id="save">Save review</button></header><p>Open each painting to check its anatomy, markings and edges. Use the checkbox to approve it. Leave uncertain cells unchecked.</p>'+
  cards.join('')+'<script>('+controls.toString()+')()</script></html>')
 fs.writeFileSync(path.join(dir,'blank-review.json'),JSON.stringify({version:1,approvals:sheets},null,2)+'\n')
 return {file,sheets:sheets.length}
}
export async function apply(dir,file){
 const {version,approvals}=json(file)
 assert.ok(version===1&&Array.isArray(approvals)&&approvals.length,'Missing decisions')
 const catalog=taxonomy(),saved=readPaintings(),{museumPortraits,museumSynonyms}=registry()
 const labels=new Set(text('assets/museum/plates.tsv').trim().split(/\r?\n/))
 const seen=new Set(),jobs=new Set(),batch=[],entries=[],notes=[]
 let publishedNotes
 let retained=0
 for(const {sheet,digest,ids} of approvals){
  assert.ok(typeof sheet==='string'&&/^\d{6,}$/.test(sheet)&&!jobs.has(sheet)&&Array.isArray(ids),'Invalid or repeated sheet')
  jobs.add(sheet)
  const {job,digest:expected,plates}=await inspect(path.join(dir,sheet),catalog)
  assert.equal(digest,expected,'Sheet or labels changed. Review '+sheet+' again')
  for(const id of ids){
   const key=String(id),cell=job.cells.find(c=>c.id===id),bytes=plates.get(key)
   assert.ok(cell&&bytes&&!seen.has(id),'Unknown, empty or repeated selection '+key)
   seen.add(id)
   const note=fieldNoteRow(cell)
   if(saved[key]&&labels.has(row(cell))&&saved[key]===bytes.toString('base64')){
    if(note){
     publishedNotes??=new Set(text(notesPath).split(/\r?\n/))
     assert.ok(publishedNotes.has(note),'Published note differs for '+key)
    }
    retained++
    continue
   }
   if(note)notes.push(note)
   assert.ok(!museumPortraits[id]&&!museumSynonyms[id]&&!saved[key],'Already covered by another plate '+key)
   batch.push([key,bytes]);entries.push(row(cell))
  }
 }
 if(batch.length)appendPaintings(batch,entries,notes)
 return {added:batch.length,retained}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {values,positionals:[cmd,dir,arg,...extra]}=parseArgs({allowPositionals:true,options:{
  input:{type:'string'},branch:{type:'string'},grid:{type:'string'},sheets:{type:'string'},note:{type:'string'},renderer:{type:'string'},defer:{type:'boolean'},
  common:{type:'boolean'},limit:{type:'string'},rank:{type:'string'}
 }})
 assert.ok(dir&&!extra.length&&(cmd==='apply'||!arg),'Use survey|gaps|priorities <taxon ID> or plan|render|review|apply|status|remaining <folder> [review.json] [options]')
 if(cmd!=='priorities')assert.ok(values.rank===undefined,'Use --rank with priorities')
 if(cmd!=='gaps'&&cmd!=='priorities')assert.ok(!values.common&&values.limit===undefined,'Use --common and --limit with gaps or priorities')
 if(cmd==='priorities'){
  assert.ok(Object.keys(values).every(k=>['common','rank','limit'].includes(k)),'Give one taxon ID after priorities')
  const {priorities,priorityRows}=await import('./museum-priorities.mjs')
  process.stdout.write(priorityRows(priorities(dir,values)))
 }else if(cmd==='survey'||cmd==='gaps'){
  assert.ok(Object.keys(values).every(k=>k==='common'||k==='limit'),'Give one taxon ID after survey or gaps')
  if(cmd==='survey')console.log(JSON.stringify(await survey(dir),null,2))
  else await survey(dir,values,async chunk=>{
   if(!process.stdout.write(chunk))await once(process.stdout,'drain')
  })
 }else if(cmd==='plan'){
  plan(dir,values)
  if(values.renderer){
   console.log(await render(dir,values.renderer))
   console.log(await review(dir))
  }
 }
 else if(cmd==='remaining'||cmd==='status'){
  const {rows,...stats}=remaining(dir)
  if(cmd==='status')console.log(JSON.stringify(stats))
  else if(rows.length)process.stdout.write(rows.join('\n')+'\n')
 }
 else if(cmd==='render'&&values.renderer)console.log(await render(dir,values.renderer))
 else if(cmd==='review')console.log(await review(dir))
 else if(cmd==='apply'&&arg){
  console.log(await apply(dir,arg))
  if(!values.defer){
   execFileSync(process.execPath,['tools/museum-index.mjs'],{stdio:'inherit'})
   execFileSync(process.execPath,['tools/portrait-audit.mjs','--write'],{stdio:'inherit'})
  }
 }else throw Error('Use plan, render --renderer /path/to/executable, review, or apply folder review.json')
}
