// Assemble candidate bird name links for review. Do not update the published
// names, plates or taxonomy. The default runs entirely from local sources.
import fs from 'node:fs'
import path from 'node:path'
import {createInterface} from 'node:readline'
import {pathToFileURL} from 'node:url'
import {setTimeout as pause} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {taxonomy} from './taxonomy.mjs'
import {matches} from './museum-match.mjs'
import {registry,binomial} from './museum-plan.mjs'
import {birdEvidence} from './museum-albums.mjs'

const read=file=>fs.readFileSync(file,'utf8')
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const byline=s=>clean(s).replace(/[^a-z0-9]/g,'')
const epithet=n=>n.split(' ')[1].replace(/(?:um|us|is|e|a)$/,'')
const signature=(name,author)=>name.toLowerCase()+'|'+byline(author)
function group(map,k,value){
 if(!map.has(k))map.set(k,new Set())
 map.get(k).add(value)
}
// Only species names that GBIF returns exactly in Aves can support a
// match. A spelling variant can corroborate an explicit NCBI synonym.
export function gbifMatch(record,name,spelling=false){
 if(!record)return null
 const {usage,acceptedUsage,classification,diagnostics}=record
 const kind=diagnostics?.matchType
 if(!usage||diagnostics?.confidence!==100||
    !classification?.some(v=>v.rank==='CLASS'&&v.name==='Aves'))return null
 if(kind!=='EXACT'||usage.canonicalName!==name){
  if(!spelling||kind!=='VARIANT')return null
 }
 const accepted=acceptedUsage||usage
 if(usage.status==='SYNONYM'){
  // GBIF does not always repeat status inside acceptedUsage. Check the
  // species-level classification and require a direct record in the pair.
  if(!acceptedUsage||accepted.status&&accepted.status!=='ACCEPTED'||record.synonym!==true||
     !classification.some(v=>v.rank==='SPECIES'&&v.key===accepted.key))return null
 }else if(usage.status!=='ACCEPTED'||accepted.key!==usage.key)return null
 for(const entry of [usage,accepted]){
  if(entry.type!=='SCIENTIFIC'||entry.rank!=='SPECIES'||!/^[1-9]\d+$/.test(entry.key))return null
 }
 return {key:usage.key,accepted:accepted.key,canonicalName:usage.canonicalName}
}

const fileFor=(dir,name)=>path.join(dir,name+'.json')
async function download(dir,targets,limit){
 let fetched=0,last=0
 for(const name of targets){
  assert.match(name,binomial)
  const f=fileFor(dir,name)
  if(fs.existsSync(f))continue
  if(fetched>=limit)break
  await pause(Math.max(0,last+1000-Date.now()))
  last=Date.now()
  const url='https://api.gbif.org/v2/species/match?scientificName='+encodeURIComponent(name)+'&class=Aves'
  const reply=await fetch(url,{signal:AbortSignal.timeout(20000),redirect:'error',
   headers:{'User-Agent':'EonMuseum/1.0 (https://github.com/Chrischuck/eon)'}})
  if(!reply.ok)throw Error('GBIF returned '+reply.status+' for '+name)
  const data=await reply.json()
  assert.ok(data.diagnostics?.matchType,'Invalid response for '+name)
  fs.writeFileSync(f,JSON.stringify(data),{flag:'wx'})
  fetched++
 }
 console.error('Added',fetched,'GBIF name records')
}

export async function proposals(base,limit=0){
 const {n,ranks,path:chain,label}=taxonomy()
 const {museumPortraits,museumSynonyms}=registry()
 const previous=birdEvidence()
 const raw=path.join(base,'huashu'),cache=path.join(base,'avi')
 const source=JSON.parse(read(path.join(raw,'data/species.json'))).species
 const original=new Map()
 for(const line of read(path.join(cache,'original-names.tsv')).trimEnd().split(/\r?\n/)){
  const [latin,avibase,name,...extra]=line.split('\t')
  assert.ok(!extra.length&&!original.has(latin),'Bad AviList record '+latin)
  if(!/^avibase-[0-9A-F]{8}$/.test(avibase))continue
  const plain=name.replace(/\([A-Za-z-]+\) /,'').trim()
  // A trinomial is not a species key. The current name can still be
  // checked independently against both NCBI and GBIF at species rank.
  const nameAtSpecies=/^[A-Z][a-z-]+ [A-Za-z-]+$/.test(plain)?plain[0]+plain.slice(1).toLowerCase():null
  original.set(latin,{avibase,name:nameAtSpecies})
 }
 const {skipped}=matches('bird',raw,{useLinks:false})
 const missing=new Set(skipped.filter(r=>r.why==='no species in branch'||r.why==='check classification').map(r=>r.name))
 const birds=source.filter(r=>missing.has(r.scientificName)&&r.taxonConcept==='same'&&!r.extinctionStatus&&
  r.authority&&original.has(r.scientificName)&&original.get(r.scientificName).avibase===r.ids.avibase)
 const ids=new Set(),signatures=new Map(),included=new Map(),names=new Map()
 const available=new Set(),family=new Map(),auth=new Map(),named=new Map()
 const desired=new Set(birds.map(b=>b.scientificName))
 for(let id=2;id<n;id++)if(ranks[id]===1&&chain(id).includes(8782)&&binomial.test(label(id))){
  ids.add(id)
  if(museumSynonyms[id]||museumPortraits[id]&&!previous.has(id))continue
  available.add(id)
  const f=chain(id).find(k=>ranks[k]===3)
  if(f)family.set(id,label(f))
 }
 const file=path.join(base,'ncbi/names.dmp')
 for await(const line of createInterface({input:fs.createReadStream(file),crlfDelay:Infinity})){
  const id=Number(line.slice(0,line.indexOf('\t')))
  if(!ids.has(id))continue
  const [,name,,type]=line.split('\t|\t')
  if(type==='authority\t|'){
   const match=name.match(/^([A-Z][a-z-]+ [a-z-]+) (.*\d{4}.*)$/)
   if(!match)continue
   const [,latin,authority]=match
   group(signatures,signature(latin,authority),id)
   if(available.has(id)){
    group(auth,id,byline(authority))
    group(named,epithet(label(id))+'|'+byline(authority),id)
   }
  }else if(desired.has(name)){
   if(type==='scientific name\t|'||type==='synonym\t|')group(names,name,id)
   if(type==='includes\t|')group(included,name,id)
  }
 }
 const queue=[],requests=new Set()
 for(const bird of birds){
  const {scientificName:alt,authority,taxonomy,ids:{avibase}}=bird
  const protonym=original.get(alt).name
  const byOriginal=protonym&&signatures.get(signature(protonym,authority))
  const byName=names.get(alt)
  const candidates=new Set([...byOriginal||[],...byName||[]])
  if(!candidates.size)for(const id of named.get(epithet(alt)+'|'+byline(authority))||[])candidates.add(id)
  if(candidates.size!==1)continue
  const [id]=candidates
  if(!available.has(id)||!auth.get(id)?.has(byline(authority)))continue
  const latin=label(id),sameFamily=family.get(id)===taxonomy.family
  if(included.has(alt)&&(!included.get(alt).has(id)||included.get(alt).size!==1))continue
  const explicit=byName?.has(id)&&!included.has(alt)
  const first=byOriginal?.has(id)
  if(!explicit&&epithet(alt)!==epithet(latin))continue
  const evidence=first&&sameFamily&&!included.has(alt)?'protonym':null
  if(!evidence&&!explicit&&!sameFamily&&!first)continue
  requests.add(alt);requests.add(latin)
  queue.push({id,latin,alt,avibase,authority,protonym:first?protonym:'-',explicit,evidence})
 }
 if(limit)await download(cache,requests,limit)
 const pending=[...requests].filter(name=>!fs.existsSync(fileFor(cache,name)))
 if(pending.length)console.error('Pending GBIF name checks:',pending.length)
 const lookup=name=>{
  const file=fileFor(cache,name)
  return fs.existsSync(file)?JSON.parse(read(file)):null
 }
 const rows=new Map()
 for(const {id,latin,alt,avibase,authority,protonym,explicit,evidence} of queue){
  const local=lookup(latin),remote=lookup(alt)
  if(!local||!remote)continue
  const l=gbifMatch(local,latin,explicit),r=gbifMatch(remote,alt,explicit)
  // Conflicting identifiers require individual investigation.
  if(l&&r&&l.accepted!==r.accepted)continue
  if([l,r].some(v=>v&&![latin,alt].includes(v.canonicalName)))continue
  const match=l&&r&&l.accepted===r.accepted&&(l.key===l.accepted||r.key===r.accepted)
  if(!evidence&&!match)continue
  const reason=evidence||(explicit?'name+gbif':'authority+gbif')
  const row=[id,latin,alt,avibase,authority,protonym,reason,...(evidence?['-','-','-']:[l.key,r.key,l.accepted])]
  // More than one source cannot take ownership of the same local record.
  rows.set(id,rows.has(id)?null:row)
 }
 const accepted=new Map()
 for(const row of rows.values())if(row&&row[9]!=='-')group(accepted,row[9],row[0])
 return [...rows.values()].filter(row=>row&&(row[9]==='-'||accepted.get(row[9]).size===1)).sort((a,b)=>a[0]-b[0])
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [base,flag,max,...extra]=process.argv.slice(2)
 const limit=flag?Number(max??Infinity):0
 assert.ok(base&&!extra.length&&(!flag||flag==='--fetch'&&(limit===Infinity||Number.isSafeInteger(limit)&&limit>0)),
  'Use node tools/museum-bird-names.mjs sources/studio [--fetch [limit]]')
 for(const row of await proposals(base,limit))console.log(row.join('\t'))
}
