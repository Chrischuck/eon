// Cache a small, reproducible set of public museum vouchers at build time.
// No account or requests from the atlas. All coordinates shown are rounded.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {runInNewContext} from 'node:vm'
import {pathToFileURL} from 'node:url'
import {setTimeout as pause} from 'node:timers/promises'
import {taxonomy} from './taxonomy.mjs'

export function focalSpecies(){
 const {ranks,label,path:lineage}=taxonomy()
 const ids=runInNewContext(fs.readFileSync('museum-index.js','utf8')+';Object.keys(museumPortraits)')
 const out=[]
 for(const key of ids){
  const id=Number(key)
  if(!Number.isInteger(id)||ranks[id]!==1)continue
  const branch=lineage(id),scorpion=branch.includes(6855)
  if(!scorpion&&!branch.includes(31031))continue
  const latin=label(id),order=scorpion?'Scorpiones':'Tetraodontiformes'
  const family=label(branch.find(n=>ranks[n]===3))
  assert.match(latin,/^[A-Z][a-z]+ [a-z][a-z-]+$/)
  assert.ok(branch.some(k=>label(k)===order))
  out.push({id,latin,family,order})
 }
 return out.sort((a,b)=>a.id-b.id)
}

export function specimenKey(target,match){
 const {classification=[],usage,diagnostics}=match
 if(usage?.type!=='SCIENTIFIC'||usage.canonicalName!==target.latin||
   usage.rank!=='SPECIES'||usage.status!=='ACCEPTED'||match.synonym!==false||
   diagnostics?.matchType!=='EXACT'||diagnostics.confidence!==100||
   !/^[1-9]\d+$/.test(usage.key))return null
 for(const [rank,name] of [['KINGDOM','Animalia'],['ORDER',target.order],['FAMILY',target.family],['SPECIES',target.latin]]){
  if(!classification.some(x=>x.rank===rank&&x.name===name))return null
 }
 return Number(usage.key)
}

async function cache(dir,targets,limit){
 fs.mkdirSync(dir,{recursive:true})
 let fetched=0,last=0
 async function read(file,url){
  if(fs.existsSync(file))return JSON.parse(fs.readFileSync(file,'utf8'))
  if(fetched>=limit)return null
  for(let i=0;i<3;i++){
   await pause(Math.max(0,last+1000-Date.now()))
   last=Date.now()
   try{
    const res=await fetch('https://api.gbif.org/'+url,{signal:AbortSignal.timeout(30000),redirect:'error',
     headers:{'User-Agent':'EonMuseum/1.0 (+https://github.com/Chrischuck/eon)'}})
    if(!res.ok){
     await res.body?.cancel()
     throw Object.assign(Error('GBIF '+res.status),{stop:res.status<500})
    }
    const pieces=[]
    let size=0
    for await(const chunk of res.body){
     size+=chunk.length
     if(size>2_000_000)throw Object.assign(Error('Large response'),{stop:true})
     pieces.push(chunk)
    }
    const data=JSON.parse(Buffer.concat(pieces))
    const temp=file+'.'+process.pid+'.part'
    fs.writeFileSync(temp,JSON.stringify(data),{flag:'wx'})
    fs.renameSync(temp,file)
    fetched++
    if(fetched===1||!(fetched%25))console.error('Cached',fetched,path.basename(file))
    return data
   }catch(err){
    if(err.stop||i===2)throw err
    last=Date.now()+2000*(i+1)
   }
  }
 }
 for(const target of targets){
  const file=path.join(dir,target.latin)
  const match=await read(file+'.match.json','v2/species/match?scientificName='+encodeURIComponent(target.latin)+'&order='+target.order)
  if(!match)break
  const key=specimenKey(target,match)
  if(key)await read(file+'.places.json','v1/occurrence/search?taxonKey='+key+
   '&hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT&basisOfRecord=PRESERVED_SPECIMEN&license=CC0_1_0&limit=30')
  if(fetched>=limit)break
 }
 console.error('Fetched',fetched)
}

// Only accept records identified to the same species. GBIF's geospatial
// flags are useful, but alone do not catch uncertain IDs or captive material.
export function usableSpecimen(target,key,s){
 const x=s.decimalLongitude,y=s.decimalLatitude
 if(!key||s.speciesKey!==key||s.taxonKey!==key||s.species!==target.latin||
  s.order!==target.order||s.family!==target.family||s.kingdom!=='Animalia'||
  s.taxonRank!=='SPECIES'||s.taxonomicStatus!=='ACCEPTED'||
  !['DETECTED','PRESENT'].includes(s.occurrenceStatus)||s.basisOfRecord!=='PRESERVED_SPECIMEN'||
  !/^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/(?:legalcode)?$/.test(s.license)||
  !Number.isSafeInteger(s.key)||s.key<1||!/^[a-f0-9-]{36}$/.test(s.datasetKey)||
  !Number.isInteger(s.year)||s.year<1800||s.year>2026||
  !/^[A-Z]{2}$/.test(s.countryCode)||!s.institutionCode||!/^[\p{L}0-9&.,()' -]{2,72}$/u.test(s.institutionCode)||
  !Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>180||Math.abs(y)>90||
  Math.abs(x)<1&&Math.abs(y)<1||s.informationWithheld||s.identificationQualifier||
  s.coordinateUncertaintyInMeters!=null&&!(s.coordinateUncertaintyInMeters>=0&&s.coordinateUncertaintyInMeters<=50000)||
  !Array.isArray(s.issues)||s.issues.some(i=>/TAXON_MATCH|TAXON_CONCEPT_ID|COUNTRY_COORDINATE_MISMATCH|COORDINATE_(?!ROUNDED)|GEODETIC_DATUM_INVALID|RECORDED_DATE_|COUNTRY_INVALID/.test(i))||
  /captive|aquari|market|fish(?:ing|ery) port|fish landing|dealer|purchas|obtained from|trawler landing|caught in trade|zoo\b|introduced|farmed|pet (?:trade|shop)|import|hatchery|uncertain|questionable|traded|invasive/i.test(
    [s.locality,s.habitat,s.occurrenceRemarks,s.establishmentMeans,s.pathway].filter(Boolean).join(' ')))return false
 return true
}

// Hold back isolated outliers and historical names that need a range
// revision. The input remains in the source's public collection.
const reviewArea={
 'Pandinus imperator':['LR'],
 'Centruroides exilicauda':['MX'],
 'Scorpio maurus':[],
 'Canthigaster jactator':['US','UM'],
 'Canthigaster rivulata':['SO','NC'],
 'Canthigaster callisterna':['AU'],
 'Sphoeroides marmoratus':['AO','PT','CV'],
 'Lagocephalus suezensis':['SO','ER'],
 'Takifugu exascurus':[],
 'Colomesus psittacus':['BR','VE','TT','GY']
}
export function samples(target,key,results){
 const kept=[]
 const accepted=results.filter(s=>usableSpecimen(target,key,s))
  .sort((a,b)=>b.year-a.year||a.key-b.key)
 for(const s of accepted){
  if(Object.hasOwn(reviewArea,target.latin)&&!reviewArea[target.latin].includes(s.countryCode))continue
  const x=Math.round(2*s.decimalLongitude)/2,y=Math.round(2*s.decimalLatitude)/2
  if(kept.some(([,,lon,lat])=>Math.hypot((lon-x)*Math.cos(y*Math.PI/180),lat-y)<1.5))continue
  kept.push([target.id,target.latin,x,y,s.countryCode,s.year,s.institutionCode,s.key,s.datasetKey])
  if(kept.length>=6)break
 }
 return kept
}

export function assemble(dir){
 const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
 const curated=new Set(read('assets/geography/studies.json').map(o=>o.id))
 const accepted=[]
 for(const target of focalSpecies()){
  if(curated.has(target.id))continue
  const file=path.join(dir,target.latin)
  if(!fs.existsSync(file+'.match.json'))continue
  const key=specimenKey(target,read(file+'.match.json'))
  if(!key||!fs.existsSync(file+'.places.json'))continue
  accepted.push(...samples(target,key,read(file+'.places.json').results))
 }
 console.error('Found',accepted.length,'records for',new Set(accepted.map(r=>r[0])).size,'species')
 return accepted.map(row=>row.join('\t')+'\n').join('')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [dir,mode,bound]=process.argv.slice(2)
 const limit=Number(bound||Infinity)
 assert.ok(dir&&(!mode||mode==='--fetch'&&(limit===Infinity||Number.isSafeInteger(limit)&&limit>0)),'Expected a cache path and optional --fetch [limit]')
 if(mode)await cache(dir,focalSpecies(),limit)
 else process.stdout.write(assemble(dir))
}
