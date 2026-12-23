// Create small, repeatable work orders from the local NCBI snapshot.
// Every claim about which species an image represents stays tied to its ID.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {taxonomy} from './taxonomy.mjs'

const text=file=>fs.readFileSync(file,'utf8')
export const binomial=/^[A-Z][a-z-]+ [a-z][a-z-]+$/
export function registry(){
 return runInNewContext(text('museum-index.js')+';({museumPortraits,museumBranches,museumSynonyms})')
}
const groupHints=[
 [31031,'Pufferfish in a normal relaxed swimming posture. Rounded beak, no pelvic fins, tiny rear dorsal and anal fins. Side view, mouths closed.'],
 [6855,'Scorpions have a single five-segment tail with a terminal bulb and sting, four pairs of walking legs and a pair of clawed pedipalps. Show all appendages clearly.'],
 [8782,'Natural history bird plates in characteristic adult plumage. Closed wings, side view, both feet shown, no branches.'],
 [40674,'Adult mammal in a natural pose. Fur or skin, markings, head profile, limbs and tail are diagnostic.'],
 [7742,'Natural adult posture with the full silhouette visible, characteristic scales, fin or limb proportions and markings.'],
 [50557,'Adult entomological specimen, six legs and one pair of antennae. Reproduce wing shape, wing pattern, venation and body proportions.'],
 [6854,'Adult arachnid. Four pairs of walking legs, no antennae. Pay close attention to the mouthparts and body segments.'],
 [6447,'Natural view of a living specimen with the characteristic shell or soft anatomy visible.'],
 [33090,'Natural botanical specimen. Show one representative sprig or whole plant. Respect leaf arrangement, flower structure and typical colors.'],
 [4751,'Mycological specimen with characteristic form, substrate-free. Depict visible structures for the species.'],
 [2,'Scientific rendering of cells at microscopic scale with restrained illustrative color.'],
 [2157,'Scientific rendering of cells at microscopic scale with restrained illustrative color.']
]
function workOrder(catalog,ids,grid,note,details){
 const {label,path:chain}=catalog
 const cells=ids.map(id=>{
  const meta=details.get(id)||{}
  const hierarchy=chain(id)
  const rank=r=>hierarchy.find(k=>catalog.ranks[k]===r)
  const family=rank(3),order=rank(4)
  const common=catalog.record(id)[1]
  const display=meta.display||((common&&common.length<=80&&!/[<>]/.test(common))?common[0].toUpperCase()+common.slice(1):label(id))
  return {id,latin:label(id),display,family:family?label(family):'',order:order?label(order):'',
    traits:meta.traits||'',reference:meta.reference||'',hint:groupHints.find(([k])=>hierarchy.includes(k))?.[1]||''}
 })
 const commonHint=cells.every(c=>c.hint===cells[0].hint)?cells[0].hint:''
 const prompt=[
  'Create ONE square transparent RGBA atlas of '+ids.length+' independent natural history paintings in a strict '+grid+' by '+grid+' square grid. Every cell occupies equal space.',
  'Eon museum series. Detailed realistic scientific gouache, delicate edges, convincing anatomy, restrained rich natural color and softly modeled volume. Soft upper-left daylight. No text, labels, letters, frames, lines, ground, background, objects, shadows or decorations. Surround each specimen with true zero-alpha transparency.',
  'One complete isolated specimen per cell. Center at the midpoint of the cell and fill 78 to 84 percent of its width or height. Leave clear gutters. No cropping, overlap, detached parts or edges touching neighboring cells. Vary the true shape, pattern, coloration and proportions by species.',
  'Keep every position exactly as specified. Match each scientific name and distinguishing traits. If a species cannot be depicted, leave only its own cell empty. Never substitute a lookalike, repeat a specimen or move the other subjects.',
  commonHint,note,
  ...Array.from({length:grid},(_,row)=>'Row '+(row+1)+' from left to right. '+cells.slice(row*grid,(row+1)*grid).map((c,x)=>
   'Column '+(x+1)+'. '+c.latin+(c.display===c.latin?'':' ('+c.display+')')+
   (c.family?', '+c.family:'')+'. '+(c.traits||(!commonHint?c.hint:''))).join('  ')),
  'Count all '+ids.length+' independent positions. No labels.'
 ].filter(Boolean).join('\n')
 return {version:1,grid,cells:cells.map(({hint,...c})=>c),prompt}
}
function custom(file,catalog,existing,branch){
 const rows=text(file).trimEnd().split(/\r?\n/),details=new Map()
 for(const row of rows){
  if(!row.trim()||row.startsWith('#'))continue
  const [key,display='',traits='',reference='',...rest]=row.split('\t')
  const id=Number(key)
  assert.ok(/^[1-9]\d*$/.test(key)&&catalog.ranks[id]===1&&catalog.path(id).includes(branch)&&catalog.path(id).includes(131567),'Invalid species or outside branch: '+key)
  assert.ok(!existing.has(id)&&!details.has(id),'Repeated, pending or already illustrated: '+key)
  assert.ok(!rest.length&&!/[<>]/.test(display)&&display.length<=80&&traits.length<=600&&(!reference||/^https?:\/\//.test(reference)),'Invalid request for '+key)
  details.set(id,{display,traits,reference})
 }
 return {ids:[...details.keys()],details}
}
// One representative per uncovered order, then family, then genus. Continue
// with individual species even after every represented branch has a plate.
// Typed arrays keep the full 2.8M-row planning pass bounded on laptops.
function automatic(catalog,existing,branch,branches,limit){
 const {n,ranks,path:chain,record}=catalog
 const candidates=[],rare=new Uint32Array(n),weight=new Uint32Array(n)
 const common=new Uint8Array(n),groups=new Set()
 for(let id=2;id<n;id++){
  if(ranks[id]!==1||existing.has(id))continue
  const [latin,alias]=record(id)
  if(!binomial.test(latin))continue
  const ids=chain(id)
  if(!ids.includes(branch)||!ids.includes(131567)||ids.includes(10239))continue
  candidates.push(id)
  common[id]=alias?1:0
  for(const k of ids){
   if(branches[k])break
   if(ranks[k]<2||ranks[k]>4)continue
   weight[k]++
   const old=rare[k]
   if(!old||common[id]>common[old])rare[k]=id
   groups.add(k)
  }
 }
 const picked=new Set()
 for(const k of [...groups].sort((a,b)=>ranks[b]-ranks[a]||weight[b]-weight[a]||a-b)){
  picked.add(rare[k])
  if(picked.size===limit)break
 }
 for(const hasCommon of [1,0]){
  for(const id of candidates){
   if(picked.size===limit)break
   if(common[id]===hasCommon)picked.add(id)
  }
 }
 const ids=[...picked]
 // Coherent neighbors help the illustrator compare the relevant differences.
 const keys=new Map(ids.map(id=>[id,groupHints.findIndex(([k])=>chain(id).includes(k))]))
 ids.sort((a,b)=>keys.get(a)-keys.get(b)||a-b)
 return {ids,details:new Map(),available:candidates.length}
}
export function plan(dir,{input,grid=4,sheets=1,branch=131567,note=''}={}){
 grid=Number(grid);sheets=Number(sheets);branch=Number(branch)
 assert.ok(Number.isInteger(grid)&&grid>=1&&grid<=6&&Number.isInteger(sheets)&&sheets>0&&sheets<=1024,'Grid size must be 1–6 and sheet count 1–1024')
 const catalog=taxonomy()
 assert.ok(branch===131567||catalog.path(branch).includes(131567),'Choose a cellular branch by NCBI ID')
 const {museumPortraits,museumBranches,museumSynonyms}=registry()
 const existing=new Set([...Object.keys(museumPortraits),...Object.keys(museumSynonyms)].map(Number))
 for(const line of text('assets/museum/plates.tsv').trim().split(/\r?\n/))existing.add(parseInt(line,10))
 fs.mkdirSync(dir,{recursive:true})
 const jobs=jobFolders(dir)
 for(const f of jobs){
  const job=JSON.parse(text(path.join(f,'plan.json')))
  for(const row of job.cells)existing.add(row.id)
 }
 const {ids,details,available}=input?custom(input,catalog,existing,branch):automatic(catalog,existing,branch,museumBranches,sheets*grid*grid)
 if(input)assert.ok(ids.length,'No valid requests found')
 let serial=jobs.length?Number(path.basename(jobs.at(-1)))+1:1
 const created=[]
 for(let pos=0;pos<ids.length;){
  // Fit the tail of any run without repeating species in empty cells.
  const side=Math.min(grid,Math.floor(Math.sqrt(ids.length-pos)))
  const job=workOrder(catalog,ids.slice(pos,pos+side*side),side,note,details)
  const folder=path.join(dir,String(serial++).padStart(6,'0'))
  fs.mkdirSync(folder)
  fs.writeFileSync(path.join(folder,'plan.json'),JSON.stringify(job,null,2)+'\n')
  fs.writeFileSync(path.join(folder,'prompt.txt'),job.prompt+'\n')
  fs.writeFileSync(path.join(folder,'labels.tsv'),job.cells.map(c=>[c.id,c.latin,c.display].join('\t')).join('\n')+'\n')
  created.push(folder);pos+=job.cells.length
 }
 console.log(JSON.stringify({species:ids.length,sheets:created.length,first:created[0],last:created.at(-1),available}))
 return created
}
export function jobFolders(dir){
 return fs.readdirSync(dir).filter(f=>/^\d{6,}$/.test(f)).sort().map(f=>path.join(dir,f))
}
