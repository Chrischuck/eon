// Read the Royal Danish Library's identifications, not the historical
// binomials in the titles. One sheet must describe one unambiguous species.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

export function floraImage(slug,size=640){
 assert.match(slug,/^s?\d{4}$/)
 assert.ok([640,1600].includes(size))
 const extra=slug[0]==='s'
 const number=Number(slug.slice(-4))
 assert.ok(number>=1&&number<=(extra?180:3060))
 const issue=(extra?'suppl':'h')+String(Math.ceil(number/60)).padStart(2,'0')
 return 'https://kb-images.kb.dk/DAMJP2/online_master_arkiv/non-archival/DUP/floradanica/'+
  issue+'/floradanica_'+slug.toUpperCase()+'/full/!'+size+','+size+'/0/native.jpg'
}

// NCBI clades corresponding to the library's historical subject headings.
// Admit only groups for which the name and authority check also passed.
export const historicGroups={Mosser:[3208,3195],Svampe:[4751],Laver:[4751],Alger:[304574]}
const citation=s=>s.replace(/,?\s+(?:1[5-9]|20)\d\d$/,'').replace(/[.\s]/g,'')
const publishedName=/^[A-Z][a-z]+ [a-z][a-z-]+ (?:\([A-Z][A-Za-z. ]+\) *)?[A-Z][A-Za-z. ]{0,38}$/

export function floraEntry(row){
 const {A:file,F:year,G:note='',H:group='',J:rights}=row
 assert.equal(rights,'Materialet er fri af ophavsret','Missing public domain designation')
 assert.match(file,/^floradanica_S?\d{4}\.tif$/)
 const slug=file.slice(12,-4).toLowerCase()
 const number=Number(slug.slice(-4)),issue=(slug.startsWith('s')?'Suppl. ':'Hft. ')+Math.ceil(number/60)
 const heading='Flora Danica '+issue+', Tab. '+number
 assert.ok(note.startsWith(heading+'\n'),'Mismatched plate number '+file)
 const reject=why=>({name:file,why})
 const kind=group.split(':').at(-1)
 if(kind!=='Karplanter'&&!Object.hasOwn(historicGroups,kind))return reject('outside reviewed groups')
 if(!note.startsWith(heading+'\n\nFigur 1\n')||[...note.matchAll(/^Figur /gm)].length!==1)return reject('multiple or missing figures')
 const names=[...note.matchAll(/^Latinsk navn: (.+)$/gm)],families=[...note.matchAll(/^Latinsk familienavn: (.+)$/gm)]
 if(!/^\d{4}$/.test(year)||+year<1761||+year>1883)return reject('check year')
 if(kind!=='Karplanter'){
  const cited=[...note.matchAll(/^Lange nomenklator: (.+)$/gm)]
  if(names.length!==1||names[0][1].trim()!=='-'||cited.length!==1)return reject('missing historical authority')
  const identity=cited[0][1].trim()
  if(!publishedName.test(identity))return reject('ambiguous historical authority')
  const latin=identity.split(' ').slice(0,2).join(' ')
  return {latin,source:latin,authorityGroup:kind,identity,slug:slug+'-'+year,year,file:file.replace('.tif','.jpg')}
 }
 if(names.length!==1||families.length!==1)return reject('ambiguous identification')
 const identity=names[0][1].trim(),family=families[0][1].trim()
 // A varietal autonym is usable only as a view of the accepted parent.
 // Reject named varieties, combinations with another rank and authors
 // following the repeated epithet.
 const variety=/^[A-Z][a-z]+ ([a-z][a-z-]+) .+ var\. \1$/.test(identity)
 const normalized=variety?identity.replace(' var. ',' ssp. '):identity
 const match=normalized.match(/^([A-Z][a-z]+ [a-z][a-z-]+) ([(A-Z][^/]*?)(?: ssp\. ([a-z][a-z-]+)(?: ([(A-Z].*))?)?$/)
 if(!match||!/^([A-Z][a-z]+aceae)$/.test(family)||
  /\b(x|var|subsp|forma|hybr|coll|agg|aggr|sensu|non|auct|s\.l|s\.str)\b|×|[?/=]/i.test(normalized)||
  /\bssp\b/i.test(match[2])||variety&&match[4]||/[\t<>]/.test(identity))return reject('review identification')
 const [,latin,author,sub]=match
 const source=sub?latin+(variety?' var. ':' subsp. ')+sub:latin
 return {latin,source,family,slug:slug+'-'+year,year,identity,author,sub,variety,subAuthor:match[4],file:file.replace('.tif','.jpg')}
}

const cleanAuthor=s=>s.replace(/[.\s]/g,'')
const validKey=s=>/^\d+-\d+$/.test(s)
export function verifyPlant(entry,botany,byName){
 const {latin,source,family,author,sub}=entry
 const direct=byName.get(latin)
 const reject=why=>({why})
 if(direct===null)return reject('ambiguous local name')
 if(entry.authorityGroup){
  if(!direct||!historicGroups[entry.authorityGroup]?.some(k=>direct.branch.includes(k)))return reject('wrong historical branch')
  const authorities=(botany.authorities?.[direct.id]||[]).filter(s=>s.startsWith(latin+' '))
  if(authorities.length!==1||citation(authorities[0])!==citation(entry.identity))return reject('unverified historical authority')
  const method='nomenclator',proof=[latin,entry.authorityGroup,direct.family,method,authorities[0],'-',entry.identity]
  const title=direct.common||latin,display=title[0].toUpperCase()+title.slice(1)
  return {...entry,id:direct.id,display,proof,method}
 }
 if(direct?.branch&&!direct.branch.includes(58023))return reject('wrong plant branch')
 const names=botany.taxa[latin]||[]
 const authorities=names.filter(n=>n.rank==='Species'&&cleanAuthor(n.authority)===cleanAuthor(author))
 // A cross-family assignment, genus change, or specified subspecies needs
 // additional evidence in Kew's checklist. The parent must be unambiguous.
 const exact=authorities.length===1?authorities[0]:null
 const valid=exact&&exact.status==='Accepted'&&exact.accepted===exact.id&&validKey(exact.key)
 let target=direct,method='family',key='-'
 if(sub){
  const children=botany.taxa[source]||[]
  const child=children.length===1?children[0]:null
  if(!direct||!valid||direct.family!==exact.family)return reject('check infraspecific name')
  if(entry.variety){
   if(sub!==latin.split(' ')[1]||entry.subAuthor||family!==direct.family||
    children.length&&!(child?.rank==='Variety'&&child.family===direct.family&&
     (child.status==='Accepted'&&child.parent===exact.id||child.status==='Synonym'&&child.accepted===exact.id)))
    return reject('check varietal autonym')
   method='variety';key=exact.key
  }else if(child?.rank==='Subspecies'&&child.status==='Accepted'&&child.parent===exact.id&&
   child.family===direct.family&&validKey(child.key)){
   method='subspecies';key=child.key
  }else if(sub===latin.split(' ')[1]&&!entry.subAuthor&&
    (!children.length||child?.status==='Synonym'&&child.accepted===exact.id)){
   // An autonym repeats the species epithet and has no separate author.
   // Only the accepted parent gets a plate. Keep the source label intact.
   method='autonym';key=exact.key
  }else return reject('check infraspecific name')
 }else if(direct&&direct.family===family){
  if(authorities.length>1||exact&&['Illegitimate','Invalid','Artificial Hybrid'].includes(exact.status))
   return reject('check homonym')
 }else if(direct){
  if(!valid||direct.family!==exact.family)return reject('check family')
  method='classification';key=exact.key
 }else{
  // Only changes of name based on the same nomenclatural type qualify.
  if(!exact||!exact.homotypic||exact.status!=='Synonym')return reject('no confirmed species')
  const accepted=botany.accepted[exact.accepted]
  if(!accepted||accepted.rank!=='Species'||!validKey(accepted.key))return reject('check accepted name')
  target=byName.get(accepted.name)
  if(!target||target.family!==accepted.family||accepted.family!==exact.family)return reject('check accepted family')
  method='homotypic';key=accepted.key
 }
 const candidates=(botany.usda[target.latin]||[]).filter(r=>r.family===target.family)
 const usda=candidates.length===1?candidates[0]:null
 const english=usda?.english
 const usable=name=>name&&name.length<=80&&!/[\\<>\u0000-\u001f]/.test(name)
 const common=usable(english)?english:usable(target.common)?target.common:null
 const display=common?common[0].toUpperCase()+common.slice(1):target.latin
 const code=usable(english)&&common===english?usda.code:'-'
 const proof=[source,family,target.family,method,key,code,entry.identity]
 return {...entry,id:target.id,latin:target.latin,display,proof,method}
}

export function plantMatches(dir,{n,ranks,label,record,path:lineage},already){
 const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'))
 const data=read('metadata.json'),botany=read('botany.json')
 assert.equal(data[0].A,'Record Name')
 assert.equal(data.length,3241)
 const inputs=[],files=new Set(),skipped=[],reasons={}
 function skip(name,why){
  skipped.push({name,why})
  reasons[why]=(reasons[why]||0)+1
 }
 for(const row of data.slice(1)){
  assert.ok(!files.has(row.A),'Repeated record '+row.A)
  files.add(row.A)
  const entry=floraEntry(row)
  if(entry.why){skip(entry.name,entry.why);continue}
  inputs.push(entry)
 }
 const byName=new Map(),lookup=new Set([...inputs.map(x=>x.latin),...Object.values(botany.accepted).map(x=>x.name)])
 for(let id=2;id<n;id++){
  if(ranks[id]!==1)continue
  const latin=label(id)
  if(!lookup.has(latin))continue
  const branch=lineage(id)
  if(!branch.includes(58023)&&!Object.values(historicGroups).some(keys=>keys.some(k=>branch.includes(k))))continue
  const families=branch.filter(k=>ranks[k]===3)
  const value=families.length===1?{id,latin,common:record(id)[1],family:label(families[0]),branch}:null
  byName.set(latin,byName.has(latin)?null:value)
 }
 const rows=[],order=['family','classification','homotypic','subspecies','autonym','nomenclator','variety']
 const chosen=new Set()
 const candidates=inputs.map(entry=>{
  const row=verifyPlant(entry,botany,byName)
  if(row.why)skip(entry.file,row.why)
  return row
 }).filter(r=>!r.why)
 for(const row of candidates.sort((a,b)=>order.indexOf(a.method)-order.indexOf(b.method))){
  // Lindman shows the bellflower's blossoms and a more complete view of
  // the fairy slipper. Keep the same choice on a clean, empty rebuild.
  if((row.id===239410&&row.slug==='0085-1763')||(row.id===78714&&row.slug==='s0099-1865')){
   skip(row.file,'use the flowering specimen from Nordens Flora');continue
  }
  if(already.has(row.id)){skip(row.file,'existing Eon plate');continue}
  if(chosen.has(row.id)){skip(row.file,'another sheet for this species');continue}
  chosen.add(row.id)
  rows.push(row)
 }
 return {rows,skipped,reasons}
}
// Compiling the gallery only needs the published tables. Keep the larger
// library, WCVP and USDA inputs with the offline review material.
export function checkPlantProof(row){
 const {latin,display,proof}=row
 assert.ok(proof?.length===7&&proof.every(x=>typeof x==='string'&&x.length>0&&x.length<=190&&!/[\t<>\r\n]/.test(x)),
  'Incomplete plant record for '+latin)
 const [source,historical,family,method,key,code,identity]=proof
 if(method==='nomenclator'){
  assert.match(family,/^[A-Z][a-z]+aceae$/)
  assert.ok(Object.hasOwn(historicGroups,historical)&&latin===source&&code==='-')
  assert.ok(identity.startsWith(latin+' ')&&publishedName.test(identity)&&key.startsWith(latin+' ')&&
   citation(key)===citation(identity),'Different authority for '+latin)
  return
 }
 for(const name of [historical,family])assert.match(name,/^[A-Z][a-z]+aceae$/)
 assert.match(source,/^[A-Z][a-z]+ [a-z][a-z-]+(?: (?:subsp|var)\. [a-z-]+)?$/)
 assert.ok(identity.startsWith(source.split(/ (?:subsp|var)\. /)[0]+' '),'Wrong plant identity for '+latin)
 if(code!=='-'){
  assert.match(code,/^[A-Z0-9]{2,14}$/)
  assert.notEqual(latin,display,'Missing USDA name')
 }
 if(method==='family'){
  assert.ok(historical===family&&source===latin&&key==='-','Bad plant name or family for '+latin)
 }else{
  assert.ok(validKey(key),'Missing Kew reference for '+latin)
  if(method==='classification')assert.ok(historical!==family&&source===latin)
  else if(method==='homotypic')assert.ok(source!==latin&&source.split(' ').length===2)
  else if(method==='variety'){
   assert.equal(historical,family)
   assert.equal(source,latin+' var. '+latin.split(' ')[1])
   assert.ok(identity.endsWith(' var. '+latin.split(' ')[1]))
  }else{
   if(method==='autonym'){
    assert.equal(source,latin+' subsp. '+latin.split(' ')[1])
    assert.ok(identity.endsWith(' ssp. '+latin.split(' ')[1]))
   }else assert.equal(method,'subspecies')
   assert.ok(source.startsWith(latin+' subsp. ')&&identity.includes(' ssp. '+source.split(' subsp. ')[1]))
  }
 }
}
