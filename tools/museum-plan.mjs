// Create small, repeatable work orders from the local NCBI snapshot.
// Every claim about which species an image represents stays tied to its ID.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {taxonomy} from './taxonomy.mjs'
import {fieldNoteRow} from './museum-art.mjs'

const text=file=>fs.readFileSync(file,'utf8')
export const binomial=/^[A-Z][a-z-]+ [a-z][a-z-]+$/
export function registry(){
 return runInNewContext(text('museum-index.js')+';({museumPortraits,museumBranches,museumSynonyms})')
}
export function coveredIds({museumPortraits,museumSynonyms}){
 const plates=new Set(Object.keys(museumPortraits).map(Number).filter(Number.isInteger))
 const synonyms=new Set(Object.keys(museumSynonyms).map(Number))
 // An apply --defer can leave the compiled registry a batch behind.
 for(const [file,ids] of [['plates',plates],['synonyms',synonyms]]){
  const src='assets/museum/'+file+'.tsv'
  if(!fs.existsSync(src))continue
  for(const row of text(src).split(/\r?\n/))if(/^\d+\t/.test(row))ids.add(parseInt(row,10))
 }
 return {plates,synonyms}
}
export function checkBranch(catalog,branch){
 assert.ok(Number.isSafeInteger(branch)&&branch>1&&branch<catalog.n&&
  catalog.path(branch).includes(131567),'Choose a cellular branch by NCBI ID')
}

// Count only standard binomials as automatic candidates. Report provisional
// records separately, and expose a bounded stream suitable for plan --input.
export async function survey(branch,{common=false,limit=Infinity}={},emit){
 branch=Number(branch)
 limit=Number(limit)
 assert.ok(limit===Infinity||Number.isSafeInteger(limit)&&limit>0,'Choose a positive limit')
 const catalog=taxonomy(),{n,ranks,path:chain,label,record}=catalog
 checkBranch(catalog,branch)
 const index=registry(),{museumBranches}=index
 const {plates,synonyms}=coveredIds(index)
 const stats={id:branch,name:label(branch),records:0,binomials:0,otherNames:0,species:0,synonyms:0,
  waiting:0,commonNamesWaiting:0,genus:0,family:0,broader:0}
 let buffer='',written=0
 for(let id=2;id<n;id++){
  if(ranks[id]!==1)continue
  const ids=chain(id)
  if(!ids.includes(branch))continue
  stats.records++
  const [latin,alias]=record(id)
  if(!binomial.test(latin)){stats.otherNames++;continue}
  stats.binomials++
  if(plates.has(id)){stats.species++;continue}
  if(synonyms.has(id)){stats.synonyms++;continue}
  stats.waiting++
  if(alias)stats.commonNamesWaiting++
  // Use the app's eligible donors, including unranked clades below a
  // formal rank. An exact-only plate is never a fallback for its cousins.
  const shared=ids.find(k=>museumBranches[k])
  const rank=museumBranches[shared]?.[1]
  const level=rank==='genus'||rank==='family'?rank:'broader'
  stats[level]++
  if(!emit||written>=limit||(common&&!alias))continue
  const display=alias&&alias.length<=80&&!/[<>\t\r\n]/.test(alias)?alias[0].toUpperCase()+alias.slice(1):latin
  const family=ids.find(k=>ranks[k]===3)
  const info=[latin,family&&label(family),level+' example'].filter(Boolean).join(' · ')
  buffer+='# '+info.replace(/[\r\n\t]/g,' ')+'\n'+id+'\t'+display+'\n'
  written++
  if(buffer.length>=65536){await emit(buffer);buffer=''}
 }
 if(buffer)await emit(buffer)
 return stats
}
const groupHints=[
 [31031,'Pufferfish in a normal relaxed swimming posture. Rounded beak, no pelvic fins, tiny rear dorsal and anal fins. Side view, mouths closed.'],
 [6855,'Scorpions have a single five-segment tail with a terminal bulb and sting, four pairs of walking legs and a pair of clawed pedipalps. Show all appendages clearly.'],
 [8782,'Natural history bird plates in characteristic adult plumage. Closed wings, side view, both feet shown, no branches.'],
 [40674,'Adult mammal in a natural pose. Fur or skin, markings, head profile, limbs and tail are diagnostic.'],
 [7742,'Natural adult posture with the full silhouette visible, characteristic scales, fin or limb proportions and markings.'],
 // Keep like poses together in new batches. Dorsal views help reviewers
 // distinguish attached legs, antennae and wing pairs from nearby cells.
 [7147,'True flies in dorsal view with the head at the top. Show three legs on each side of the thorax. Winged adults have one pair of flight wings. Leave antennae and tarsi clear of the edge.'],
 [7041,'Adult beetles in dorsal view, head at the top. Three pairs of jointed legs and two antennae. Show the shape, texture and actual coverage of the closed wing cases.'],
 [7399,'Adult Hymenoptera in dorsal view, head at the top. Three legs on each side. On winged forms show a smaller hindwing behind each forewing. Check sex, waist and antennae.'],
 [7088,'Adult moths and butterflies in dorsal view, head at the top. Respect the sex and seasonal form. On winged adults show the full upper surfaces of both pairs, including fringes.'],
 [50557,'Adult entomological specimen, six legs and one pair of antennae. Reproduce wing shape, wing pattern, venation and body proportions.'],
 [6893,'Adult spider with two body sections and four pairs of walking legs attached to the front section. Check the eye pattern, jaws, spinnerets and markings for this species and sex.'],
 [6935,'Adult ticks in dorsal view, body in one piece with four pairs of jointed legs. Check the shield, mouthparts and leg markings for this stage and sex.'],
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
    traits:meta.traits||'',reference:meta.reference||'',fieldNote:meta.fieldNote,form:meta.form,
    hint:groupHints.find(([k])=>hierarchy.includes(k))?.[1]||''}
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
   (c.family?', '+c.family:'')+'. '+[!commonHint&&c.hint,c.traits].filter(Boolean).join(' ')).join('  ')),
  'Count all '+ids.length+' independent positions. No labels. Deliver isolated RGBA cutouts for display on a dark navy mount. All empty space must have zero alpha, including the gaps between tails, limbs or leaves. No paper, solid fill, gradient, checkerboard or cast shadow.'
 ].filter(Boolean).join('\n')
 return {version:1,grid,cells:cells.map(({hint,...c})=>c),prompt}
}
function custom(file,catalog,existing,branch){
 const rows=text(file).trimEnd().split(/\r?\n/),details=new Map()
 for(const row of rows){
  if(!row.trim()||row.startsWith('#'))continue
  const [key,display='',traits='',reference='',fieldNote,form,...rest]=row.split('\t')
  const id=Number(key)
  assert.ok(/^[1-9]\d*$/.test(key)&&catalog.ranks[id]===1&&catalog.path(id).includes(branch)&&catalog.path(id).includes(131567),'Invalid species or outside branch: '+key)
  assert.ok(!existing.has(id)&&!details.has(id),'Repeated, pending or already illustrated: '+key)
  assert.ok(!rest.length&&!/[<>]/.test(display)&&display.length<=80&&traits.length<=600&&(!reference||/^https?:\/\//.test(reference)),'Invalid request for '+key)
  const meta={display,traits,reference,fieldNote:fieldNote||undefined,form:form||undefined}
  fieldNoteRow({id,...meta})
  details.set(id,meta)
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
 checkBranch(catalog,branch)
 const index=registry(),{museumBranches}=index
 const {plates,synonyms}=coveredIds(index)
 const existing=new Set([...plates,...synonyms])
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
