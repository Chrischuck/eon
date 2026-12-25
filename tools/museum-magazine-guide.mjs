// Try the actual cutout pipeline on unapproved botanical sheets. The HTML,
// settings and evidence all stay inside a fresh, local review directory.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {magazineCandidate} from './museum-commons.mjs'
import {albums} from './museum-albums.mjs'
import {cutPrint,checkPlateMask} from './museum-matte.mjs'
import {paleEdge,reviewScore} from './museum-paper.mjs'
import {findFold} from './museum-folds.mjs'
import {studyProfiles,largeWhite,pale,faintLines} from './museum-regions.mjs'

const sha=(bytes,name='sha256')=>createHash(name).update(bytes).digest('hex')
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const profiles=[
 ['Default',{}],
 ['Remove studies',{studyProfiles:12}],
 ['Protect shading',{studyProfiles:-10}],
 ['Small pale details',{pale:[0,0,1,1],largeWhite:.003}],
 ['Fine outlines',{pale:[0,0,1,1],faintLines:true}]
]
const settings={studyProfiles,largeWhite,pale,faintLines}

// Several original prints may depict the same species. Keep the candidates
// separate, skip species since covered and reject ambiguous cache file names.
export function candidateList(dir){
 const root=new URL('../assets/museum/',import.meta.url)
 const mounted=new Set(),files=new Set(),rows=[]
 for(const file of ['plates.tsv',...albums.map(a=>'albums/'+a+'/manifest.tsv')]){
  for(const line of fs.readFileSync(new URL(file,root),'utf8').trimEnd().split('\n'))mounted.add(+line.split('\t',1)[0])
 }
 const items=JSON.parse(fs.readFileSync(path.join(dir,'magazine-candidates.json'),'utf8'))
 assert.ok(Array.isArray(items),'Run museum-magazine.py --review first')
 for(const item of items){
  if(mounted.has(item.id))continue
  const row=magazineCandidate(item)
  assert.ok(!files.has(row.file),'Repeated source scan '+row.file)
  files.add(row.file)
  const pendingCaption=item.book.startsWith('orchidalbum-')&&item.pendingCaption!==false
  rows.push({...row,item,pendingCaption})
 }
 return rows
}

export async function decodeSheet(bytes,row){
 const {width,kind,original}=row.item
 const source=sharp(bytes,{limitInputPixels:4096*4096})
 const meta=await source.metadata()
 assert.equal(meta.format,kind==='png'?'png':'jpeg','Unexpected scan format')
 assert.ok(meta.width===width&&meta.height>=300&&meta.height<=3482&&(meta.pages??1)===1,'Unexpected scan dimensions')
 if(new URL(row.url).hostname==='upload.wikimedia.org')assert.equal(sha(bytes,'sha1'),original,'Original scan changed')
 return source.toColourspace('srgb').resize(1280,1280,{fit:'inside',withoutEnlargement:true})
  .ensureAlpha().raw().toBuffer({resolveWithObject:true})
}

// cutPrint constructs its RGBA buffer synchronously. Release the trial
// settings before encoding or doing any other asynchronous work.
export function trialPrint(row,{data,info},options){
 const slug=row.slug
 const fresh=Object.keys(options).filter(k=>!settings[k].has(slug))
 try{
  for(const key of fresh){
   if(key==='faintLines')faintLines.add(slug)
   else settings[key].set(slug,options[key])
  }
  return cutPrint(Buffer.from(data),info.width,info.height,'commons',row)
 }finally{
  for(const key of fresh)settings[key].delete(slug)
 }
}

function draftLine(row,digest){
 const {id,latin,family,key,earlier,old,basis,rights,original,width,title}=row.item
 return [id,row.slug,latin,family,key,earlier,old,basis,rights,original,width,digest,title].join('\t')
}

async function evaluate(row,source,folder){
 const bytes=fs.readFileSync(source)
 const digest=sha(bytes),decoded=await decodeSheet(bytes,row)
 const {data,info:{width,height}}=decoded
 const folds=[]
 for(const vertical of [false,true]){
  const line=findFold(data,width,height,vertical)
  if(line)folds.push(line)
 }
 const scan=row.slug+'.jpg'
 await sharp(data,{raw:{width,height,channels:4}}).flatten().jpeg({quality:92}).toFile(path.join(folder,scan))
 const trials=[],seen=new Set()
 for(const [name,profile] of profiles){
  let bytes,flags=[]
  try{
   const print=trialPrint(row,decoded,profile)
   bytes=await print.image.webp({quality:88,alphaQuality:94,effort:4}).toBuffer()
   const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
   if(checkPlateMask(data,info,row.latin).straightMargin)flags.push('Straight edge')
   const patch=paleEdge(data,info)
   if(patch&&patch.score>=reviewScore)flags.push('Check paper at '+patch.left+', '+patch.top)
  }catch(e){
   trials.push({name,error:e.message.slice(0,160)})
   continue
  }
  const hash=sha(bytes)
  if(seen.has(hash))continue
  seen.add(hash)
  const file=row.slug+'-'+trials.length+'.webp'
  fs.writeFileSync(path.join(folder,file),bytes,{flag:'wx'})
  const edits=Object.entries(profile).filter(([key])=>!settings[key].has(row.slug)).map(([key,value])=>
   key+(key==='faintLines'?".add('"+row.slug+"')":".set('"+row.slug+"',"+JSON.stringify(value)+")"))
  trials.push({name,file,hash,flags,edits})
 }
 const proposal=seen.size&&!row.pendingCaption?draftLine(row,digest):null
 return {scan,digest,width,height,folds,trials,proposal}
}

function page(reports){
 const artwork=(file,label)=>'<a href="'+file+'"><img loading="lazy" src="'+file+'" alt="'+label+'"></a>'
 const sections=reports.map(r=>{
  const heading='<h2><i>'+esc(r.latin)+'</i> · '+r.id+'</h2><p><a href="https://commons.wikimedia.org/?curid='+r.page+'">'+esc(r.title)+'</a> · '+esc(r.family)+' · '+esc(r.rights)+'</p>'
  if(r.error)return '<section>'+heading+'<p class="flag">'+esc(r.error)+'</p></section>'
  const trials=r.trials.map(t=>'<figure>'+(t.file?artwork(t.file,t.name):'')+'<figcaption>'+t.name+
   (t.error?'<p class="flag">'+esc(t.error)+'</p>':t.flags.map(f=>'<p class="flag">'+esc(f)+'</p>').join('')+
    (t.edits.length?'<details><summary>Settings</summary><pre>'+esc(t.edits.join('\n'))+'</pre></details>':''))+'</figcaption></figure>')
  const notes=(r.pendingCaption?'<span class="flag">Check the printed name using --captions to prepare a draft.</span> · ':'')+
   (r.earlier==='-'?'':'Earlier name '+esc(r.earlier)+' · ')+
   '<a href="https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'+r.key+'">Kew '+r.key+'</a>'+
   (r.folds.length?' · <span class="flag">Check possible crease</span>':'')
  const draft=r.proposal?'<details><summary>Draft row for review</summary><pre>'+esc(r.proposal)+'</pre></details>':''
  return '<section>'+heading+notes+'<div class="prints"><figure>'+artwork(r.scan,'Sheet')+
   '<figcaption>Original sheet</figcaption></figure>'+trials.join('')+'</div>'+draft+'</section>'
 })
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
  '<title>Botanical prints · Eon plate review</title><style>body{color:#eef4fa;background:#06101d;font:1rem/1.45 system-ui;margin:3%}'+
  'h1,h2{font-family:Georgia,serif}a,summary{color:#ffca77}summary{cursor:pointer}section{border-top:1px solid #334553;padding-bottom:2rem}'+
  '.flag{color:#ffad97}.prints{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(174px,100%),1fr));gap:1rem;margin:1rem 0}'+
  'figure{margin:0;min-width:0}img{height:280px;width:100%;object-fit:contain;background:radial-gradient(#1b2a3b,#09131f);border-radius:12px}'+
  'pre{overflow:auto;padding:.8rem;background:#112034}p{overflow-wrap:anywhere}</style></head><body><main><h1>Botanical prints · Plate review</h1>'+
  '<p>Open each image to inspect it. Check the name, pale tissue, tips, detached studies and spaces between stems. All entries are drafts.</p>'+
  sections.join('')+'</main></body></html>'
}

export async function compare(dir,output,ids=[]){
 const selected=candidateList(dir).filter(row=>!ids.length||ids.includes(row.id))
 for(const id of ids)assert.ok(selected.some(row=>row.id===id),'No unpublished candidate for '+id)
 fs.mkdirSync(output,{recursive:true})
 const folder=fs.mkdtempSync(path.join(output,'botanical-'))
 const reports=[]
 for(const row of selected){
  const {id,latin,page,title,rights,earlier,key,family}=row.item
  const report={id,latin,page,title,rights,earlier,key,family,pendingCaption:row.pendingCaption}
  const source=path.join(dir,row.file)
  if(!fs.existsSync(source))report.error='Missing '+row.file
  else{
   const stats=fs.statSync(source)
   if(!stats.isFile()||stats.size>5e6)report.error='Unexpected scan file'
   else try{Object.assign(report,await evaluate(row,source,folder))}
   catch(e){
    if(e.code&&e.code!=='ERR_ASSERTION')throw e
    report.error=e.message.slice(0,180)
   }
  }
  reports.push(report)
  if(reports.length%20===0)console.log('Compared',reports.length,'of',selected.length)
 }
 fs.writeFileSync(path.join(folder,'drafts.json'),JSON.stringify(reports,null,2)+'\n',{flag:'wx'})
 fs.writeFileSync(path.join(folder,'index.html'),page(reports),{flag:'wx'})
 return {folder,sheets:reports.length,unavailable:reports.filter(x=>x.error).length,
  proposals:reports.filter(x=>x.proposal).length,cutouts:reports.reduce((n,r)=>n+(r.trials?.filter(t=>t.file).length||0),0)}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [dir,output,...ids]=process.argv.slice(2)
 assert.ok(dir&&output&&ids.every(v=>/^[1-9]\d{0,9}$/.test(v)),
  'Usage: node tools/museum-magazine-guide.mjs review-cache output-directory [species-id ...]')
 console.log(await compare(dir,output,ids.map(Number)))
}
