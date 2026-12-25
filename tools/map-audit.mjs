// Resolve the actual offline map lookup for every searchable catalog row.
// The checked-in release is self-contained. No network or Python needed.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {runInNewContext} from 'node:vm'
import {readMapPacks} from './map-packs.mjs'
import {taxonomy} from './taxonomy.mjs'

const read=path=>readFileSync(path,'utf8')
const metadata=JSON.parse(read('map-coverage.json'))
if(!process.argv.includes('--preview'))assert.equal(metadata.cubeBatches,1737,'Incomplete global sample stream')
const {ranks,n,label,path}=taxonomy()
const {mapKey,mapCell,readLocations,interpretLocations,alternateLayers,outlineRing}=runInNewContext(
 read('regions.js')+'\n'+read('geography.js')+'\n;({mapKey,mapCell,readLocations,interpretLocations,alternateLayers,outlineRing})',
 {refs:{kew:['Kew','https://www.kew.org/'],mdd:['MDD','https://www.mammaldiversity.org/'],vert:['Reference','https://www.iucnredlist.org/']}})
const mapIndex=readMapPacks()
const rangeIndex=JSON.parse(read('range-index.js').slice('const rangeIndex='.length).trim().slice(0,-1))
const regionCount=runInNewContext(read('regions.js')+';regions.length')
const pageBase=process.argv.includes('--pages')?read('sources/pages/sw.js').match(/^const base="([^"]+)"/)[1]:null
const table=code=>JSON.parse(gunzipSync(Buffer.from(code,'base64')))
const [raw,areas,checklists]=table(mapIndex[0])[0]
const bits=Buffer.from(raw,'base64'),present=id=>!!(bits[id>>>3]&(1<<(id&7)))
assert.equal(bits.length,Math.ceil(n/8))
const sources=['study','checklist','voucher','archive','grid','ants','catalogue','cluster','ocean','gard','basin','link','plantName','context','historical','kew','ioc','mdd','vert','material','tagged','aquatic','inventory','museum']
const types=new Uint8Array(n),areaTypes=new Uint8Array(n)
const supported=new Uint8Array(n)
const byRank=['','species','genus','family','order','class','phylum','kingdom','domain','subspecies','clade']
const binomial=/^[A-Z][a-z-]+ [a-z][a-z-]+$/
const classes={},illustrated={},found={},totals={},closest={}
const registry=runInNewContext(read('museum-index.js')+';museumPortraits')
// Some illustrated species have an external authority and a curated region,
// without a numeric catalog ID. Exercise those paths independently.
const {members,refs:links}=runInNewContext(read('relatives.js')+';({members:featured,refs})',{
 refs:{},featured:[],events:[],museumPortraits:registry,
 datedRecord:()=>null,mkLine:line=>line,greatCircleDeg:()=>1,slerpGeo:a=>a.slice()
})
const supplements=members.filter(s=>s.plateKey),plateGaps=[]
const inc=(o,k)=>{o[k]=(o[k]||0)+1}
const reported=new Set()
const byId=new Map()
for(const obj of JSON.parse(read('assets/geography/studies.json'))){
 assert.equal(label(obj.id),obj.latin)
 assert(!byId.has(obj.id))
 byId.set(obj.id,['study',obj.place,obj.description,obj.sources,obj.sites,obj.status||null])
}
for(const item of JSON.parse(read('assets/geography/fish-history.json'))){
 assert.ok(['EX','EW'].includes(item.status)&&item.areas.length&&item.species.length)
 for(const [id,latin,code,taxon,assessment] of item.species){
  assert.equal(label(id),latin)
  assert(!byId.has(id)&&path(id).some(k=>[7898,7777,7878,7745].includes(k)))
  assert([code,taxon,assessment].every(v=>Number.isSafeInteger(v)&&v>0))
  const refs=[['FishBase · '+latin,'https://www.fishbase.se/summary/'+code],
   ['IUCN Red List · Assessment','https://www.iucnredlist.org/species/'+taxon+'/'+assessment],item.source]
  byId.set(id,['study',item.place,item.description,refs,item.areas.map(area=>[...area,0]),item.status])
 }
}
const plantNames=new Set(),plantSources=new Set()
for(const row of read('assets/geography/former-plants.tsv').trim().split('\n')){
 const [key,name,family,plant,source,region,sites]=row.split('\t')
 const id=+key,ids=path(id),areas=JSON.parse(sites)
 assert.equal(label(id),name)
 assert.equal(ranks[id],1)
 assert(!byId.has(id)&&ids.includes(33090))
 assert.equal(label(ids.find(k=>ranks[k]===3)),family)
 assert.equal(label(ids.find(k=>ranks[k]===2)),name.split(' ')[0])
 assert(/^\d+$/.test(plant)&&/^\d+-\d+$/.test(source)&&/^[A-Z]{3}$/.test(region))
 assert(!plantNames.has(plant)&&!plantSources.has(source))
 plantNames.add(plant)
 plantSources.add(source)
 const data=['past','kew:'+source,areas]
 const view=readLocations(data)
 assert.equal(view.historical,'Historical records')
 assert.equal(view.points.length,areas.length)
 assert(view.points.every(p=>p.region&&!p.introduced&&p.cite[1].endsWith(':names:'+source)))
 assert(!view.other&&!view.alternatives)
 byId.set(id,data)
}
for(const [group,branch] of [['birds',8782],['mammals',40674]]){
 for(const row of read('assets/geography/former-'+group+'.tsv').trim().split('\n')){
  const [key,name,source,sites]=row.split('\t')
  assert.equal(label(+key),name)
  assert(!byId.has(+key)&&path(+key).includes(branch))
  assert(branch===8782?['ioc','avilist'].includes(source):/^1\d{6}$/.test(source))
  byId.set(+key,['past',source,JSON.parse(sites)])
 }
}
for(const row of read('assets/geography/bird-areas.tsv').trim().split('\n')){
 const [key,name,accepted,avibase,place,points]=row.split('\t')
 assert.equal(label(+key),name)
 assert(!byId.has(+key)&&path(+key).includes(8782))
 assert(/^avibase-[A-F0-9]{8}$/.test(avibase))
 byId.set(+key,['checklist',place,accepted,avibase,JSON.parse(points)])
}
for(const row of read('assets/geography/specimens.tsv').trim().split('\n')){
 const [key,name,x,y,code,year,museum,id,dataset]=row.split('\t')
 assert.equal(label(+key),name)
 assert(!reported.has(id))
 reported.add(id)
 if(!byId.has(+key))byId.set(+key,['voucher',[]])
 byId.get(+key)[1].push([+x,+y,code,+year,museum,+id,dataset])
}
for(const [part,code] of rangeIndex.entries())for(const [key,v] of Object.entries(table(code))){
 assert.equal(+key%rangeIndex.length,part)
 assert(v[2].length+v[3].length>0)
 areaTypes[key]=sources.indexOf(v[0])+1
 assert(areaTypes[key])
}
const checkURL=url=>{assert(/^https:\/\/[^<>"\s]+$/.test(url),url)}
const validXY=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=180&&Math.abs(y)<=90
const validCell=c=>Number.isInteger(c)&&c>0&&c<=64800
const regionKey=key=>(Number.isInteger(key)&&key>=0&&key<regionCount)||Object.hasOwn(areas,key)
for(const [x,y] of Object.values(areas))assert(validXY(x,y))
const collections=JSON.parse(read('assets/geography/collection-sources.json'))
const collectionAreas={},collectionRefs=new Set()
for(const line of read('assets/geography/collection-specimens.tsv').trim().split('\n')){
 const [key,latin,family,phylum,src,num,ref,year,location,iso,anchor,division,gbif,...rest]=line.split('\t')
 const id=+key,ids=path(id),region=/^\d+$/.test(anchor)?+anchor:anchor
 assert(!rest.length&&regionKey(region)&&(location||iso)&&!areaTypes[id])
 assert.equal(label(id),latin)
 assert(binomial.test(latin)&&ids.includes(33208)&&ranks[id]===1)
 for(const [rank,expected] of [[2,latin.split(' ')[0]],[3,family],[6,phylum]]){
  assert(ids.some(i=>ranks[i]===rank&&label(i)===expected))
 }
 assert(!division||/^(?:island|islandGroup|stateProvince|county|locality)=[^=]+$/.test(division))
 assert(collections[src]&&checklists['museum:'+src])
 assert(/^[a-zA-Z0-9][a-zA-Z0-9 .:/_-]{0,64}$/.test(num))
 assert((/^[a-f0-9-]{36}$/.test(ref)||(src==='naturalis'||src.startsWith('naturalis-'))&&ref==='https://data.biodiversitydata.nl/naturalis/specimen/'+num)&&!collectionRefs.has(ref))
 assert(!reported.has(gbif)&&Number.isSafeInteger(+gbif)&&+gbif>0)
 assert(year==='0'||/^\d{4}$/.test(year)&&+year>=1700&&+year<=2026)
 reported.add(gbif)
 collectionRefs.add(ref)
 if(!byId.has(id))byId.set(id,['museum',[]])
 const [kind,rows]=byId.get(id)
 assert(kind==='museum'&&!rows.some(r=>r[0]===region))
 rows.push([region,+year,src,num,+gbif])
 inc(collectionAreas,src)
}
assert.deepEqual(collectionAreas,metadata.collectionAreas)
const collectionNames=new Set(),collectionCodes=new Set(),usedPublications=new Set()
const collectionCredits=JSON.parse(read('assets/geography/collection-credits.json'))
for(const line of read('assets/geography/collection-names.tsv').trim().split('\n')){
 const [key,latin,code,author,local,listed,phylum,rank,group,source,occurrences,...rest]=line.split('\t')
 const id=+key,proof=byId.get(id),chain=path(id)
 assert(!rest.length&&proof?.[0]==='museum'&&!collectionNames.has(id)&&label(id)===latin)
 assert(/^[A-Z0-9]{2,12}$/.test(code)&&!collectionCodes.has(code)&&/\d{4}/.test(author))
 assert(/^[A-Z][a-z-]+$/.test(listed)&&local!==listed&&/^[45]$/.test(rank))
 for(const [level,value] of [[3,local],[6,phylum],[+rank,group]]){
  assert.deepEqual(chain.filter(k=>ranks[k]===level).map(label),[value])
 }
 assert.equal(occurrences,proof[1].map(p=>p[4]).sort((a,b)=>a-b).join(','))
 assert(collectionCredits[source])
 assert.deepEqual(checklists[source],collectionCredits[source])
 proof.push([code,id,local,listed,author,+source,+rank,group])
 collectionNames.add(id)
 collectionCodes.add(code)
 usedPublications.add(source)
}
assert.equal(collectionNames.size,metadata.collectionAuthorities)
assert.equal(usedPublications.size,Object.keys(collectionCredits).length)
for(const [key,[name,url,license,region,note]] of Object.entries(checklists)){
 if(region!==undefined){
  assert.equal(key,'taiwan')
  assert.equal(url,'https://doi.org/10.48580/d4gj')
  assert.equal(region,'Taiwan and offshore islands')
  assert(regionKey(region)&&note)
 }else if(key.startsWith('museum:')){
  const id=key.slice(7),info=collections[id]
  assert(info&&collectionAreas[id]>0)
  assert.equal(url,'https://doi.org/'+info.doi)
  assert.equal(name,info.attribution)
  assert.equal(license,info.license)
  assert(/^[a-f0-9-]{36}$/.test(info.dataset)&&/^[a-f0-9]{64}$/.test(info.sha256))
  checkURL(info.archive)
 }else assert(/^\d+$/.test(key))
 assert(name&&['CC0','CC BY'].includes(license))
 checkURL(url)
}
for(const s of supplements){
 assert.equal(s.latin,registry[s.plateKey]?.[1])
 assert(!s.id&&s.place&&validXY(...s.aim))
 checkURL(links[s.ref][1])
 inc(illustrated,'external')
}
assert.deepEqual(supplements.map(s=>s.plateKey).sort().join(' '),
 Object.keys(registry).filter(key=>!/^\d+$/.test(key)).sort().join(' '))
const sampled={},nativeWaters={},comparisons={},threeViews={},fourViews={},waterIDs=new Set()
const waterNames=new Map(),owners=new Set(),waterSynonyms={},comparisonEntries={}
for(const line of read('assets/geography/water-names.tsv').trim().split(/\r?\n/)){
 const [key,latin,num,alias,family,author,...rest]=line.split('\t')
 const code=+num
 assert(!rest.length&&Number.isInteger(code)&&code&&binomial.test(alias)&&binomial.test(latin)&&latin!==alias)
 assert.equal(label(+key),latin)
 assert.equal(ranks[+key],1)
 assert(path(+key).some(k=>ranks[k]===3&&label(k)===family))
 assert(!owners.has(+key)&&!waterNames.has(code)&&author&&/\d{4}/.test(author))
 owners.add(+key)
 waterNames.set(code,[+key,alias])
}
const checklistNames=new Map(),checklistOwners=new Set(),checklistSynonyms={}
const itisCoverage=new Set(),itisRegions={}
const bioregions=new Map(),longLists=new Map(),typeCountries={}
const subdivisions=new Map(),features=new Set(),scopes=new Map()
for(const line of read('assets/geography/subdivisions.tsv').trim().split('\n')){
 const [code,feature,name,x,y,...extra]=line.split('\t')
 assert(!extra.length&&/^[A-Z]{2}-[A-Z0-9]{1,3}$/.test(code)&&/^\d+$/.test(feature))
 assert(name&&!scopes.has(name)&&!features.has(feature)&&!subdivisions.has(code))
 assert.deepEqual(areas[name],[+x,+y])
 features.add(feature)
 subdivisions.set(code,name)
 scopes.set(name,new Set())
}
const terms=new Set()
for(const line of read('assets/geography/checklist-places.tsv').trim().split('\n')){
 const [scope,term,...refs]=line.split('\t')
 assert(term&&!term.includes('?')&&refs.length)
 for(const publisher of scope.split(' ')){
  const key=publisher+'\t'+term
  assert(!terms.has(key)&&(/^[1-9]\d*$/.test(publisher)||publisher==='iso'))
  terms.add(key)
  for(const ref of refs){
   assert(/^(?:ne|w|iso|area):.+/.test(ref))
   if(!ref.startsWith('ne:'))continue
   const region=subdivisions.get(ref.slice(3))
   assert.ok(region,'Unknown subdivision '+ref)
   scopes.get(region).add(publisher)
  }
 }
}
for(const set of scopes.values())assert(set.size)
for(const line of read('assets/geography/bioregions.tsv').trim().split('\n')){
 const [src,raw,code,name,x,y]=line.split('\t')
 assert([2130,2144].includes(+src)&&raw&&code&&!bioregions.has(name))
 assert.deepEqual(areas[name],[+x,+y])
 assert(Math.abs(+x)<=180&&Math.abs(+y)<=90)
 bioregions.set(name,+src)
}
const checklistAuthors={},authorRows=new Map(),mappedAuthorities=new Set()
const authoritySources=JSON.parse(read('assets/geography/author-sources.json'))
for(const [key,src] of Object.entries(authoritySources))assert.deepEqual(checklists[key],src)
for(const line of read('assets/geography/checklist-authors.tsv').trim().split(/\r?\n/)){
 const [key,latin,code,writer,local,listed,phylum,rank,group,source,points,...rest]=line.split('\t')
 const id=+key,chain=path(id)
 assert(!rest.length&&/^[A-Z0-9]{2,12}$/.test(code)&&!authorRows.has(code)&&binomial.test(latin))
 assert.equal(ranks[id],1)
 assert.equal(label(id),latin)
 const lineage=r=>chain.filter(i=>ranks[i]===r).map(label)
 assert(chain.includes(33208)&&/^(4|5)$/.test(rank)&&/\d{4}/.test(writer)&&authoritySources[source])
 assert.deepEqual(lineage(2),[latin.split(' ')[0]])
 assert.deepEqual(lineage(3),local==='-'?[]:[local])
 assert.deepEqual(lineage(+rank),[group])
 assert.deepEqual(lineage(6),[phylum])
 assert(listed==='-'||local!==listed)
 authorRows.set(code,[[code,id,null,local,listed,writer,+source],JSON.parse(points)])
}
const mapNames={}
function verifyAlias(id,alias){
 const names=mapNames[id]??=[]
 if(!names.includes(alias))names.push(alias)
 names.sort()
}
for(const line of read('assets/geography/checklist-names.tsv').trim().split(/\r?\n/)){
 const [key,latin,code,alias,family,author,...rest]=line.split('\t')
 assert(!rest.length&&/^[A-Z0-9]{2,12}$/.test(code)&&binomial.test(alias)&&binomial.test(latin)&&latin!==alias)
 assert.equal(label(+key),latin)
 assert.equal(ranks[+key],1)
 assert(path(+key).some(k=>ranks[k]===3&&label(k)===family))
 assert(!checklistOwners.has(+key)&&!checklistNames.has(code)&&author&&/\d{4}/.test(author))
 checklistOwners.add(+key)
 checklistNames.set(code,[+key,alias])
}
const reciprocalNames=new Map(),pairIDs=new Set(),pairCoverage={}
for(const line of read('assets/geography/checklist-pairs.tsv').trim().split(/\r?\n/)){
 const [key,latin,code,alias,family,source,other,writer,otherWriter,...rest]=line.split('\t')
 const id=+key,chain=path(id)
 assert(!rest.length&&binomial.test(latin)&&binomial.test(alias)&&latin!==alias)
 assert.equal(label(id),latin)
 assert.equal(ranks[id],1)
 assert(chain.some(k=>ranks[k]===3&&label(k)===family))
 assert(chain.some(k=>[33208,33090,4751].includes(k)))
 assert(writer&&otherWriter&&checklists[source]&&code!==other)
 for(const id of [code,other]){
  assert(/^[A-Z0-9]{2,12}$/.test(id)&&!checklistNames.has(id)&&!pairIDs.has(id))
  pairIDs.add(id)
 }
 assert(!checklistOwners.has(id))
 checklistOwners.add(id)
 checklistNames.set(code,[id,alias])
 reciprocalNames.set(code,+source)
}
const seaNames=new Map(),byAphia=new Map(),seenSea=new Set(),marineSupplement={}
const seaCredits=JSON.parse(read('assets/geography/sea-credits.json'))
for(const line of read('assets/geography/sea-names.tsv').trimEnd().split(/\r?\n/)){
 const [key,latin,ref,name,method,group,code,source,author,...rest]=line.split('\t')
 const id=+key,aphia=+ref
 assert(!rest.length&&label(id)===latin&&ranks[id]===1&&binomial.test(latin)&&binomial.test(name))
 assert(Number.isSafeInteger(aphia)&&aphia>0&&!byAphia.has(aphia)&&!seaNames.has(id))
 const registry=method==='registry'
 assert(path(id).some(k=>ranks[k]===(registry?6:3)&&label(k)===group))
 if(registry){
  assert(/^[A-Z0-9]{2,12}$/.test(code)&&/^\d+$/.test(source)&&/\b\d{4}\b/.test(author))
  assert(Object.hasOwn(seaCredits,source))
 }else assert(method==='lineage'&&name===latin&&code==='-'&&source==='0'&&author==='-')
 const alias=latin===name?null:name
 seaNames.set(id,{method,alias,value:registry?[aphia,id,alias,code,+source]:aphia})
 byAphia.set(aphia,id)
}
for(const line of read('assets/geography/sea-review.tsv').trimEnd().split(/\r?\n/)){
 const [key,latin,excluded,note,link,...rest]=line.split('\t')
 const entry=seaNames.get(+key)
 assert(!rest.length&&entry?.method==='registry'&&!entry.excluded&&latin===label(+key)&&note)
 checkURL(link)
 entry.excluded=excluded.split(',').map(Number)
 assert(entry.excluded.every(validCell))
 entry.value.push(note,link)
}
const majorAreas=new Set([18,21,27,31,34,37,41,47,48,51,57,58,61,67,71,77,81,87,88])
for(const [key,[x,y,place,code]] of Object.entries(areas))if(key.startsWith('@')){
 assert(majorAreas.has(code)&&key.split('/')[0]==='@'+code)
 assert(/^@[1-8][0-9](?:\/[A-Z0-9]{2,5})?$/.test(key))
 assert(typeof place==='string'&&place.length>0&&place.length<80&&!/[<>]/.test(place))
 assert(Math.max(Math.abs(x),Math.abs(y))>1)
}
// Screen the primary map, alternate layers, and the copies that can
// appear as context for relatives. Every excluded fish still needs a
// map of its own, even when it has no plate yet.
const noInland=new Set()
for(const line of read('assets/geography/basin-review.tsv').trimEnd().split('\n')){
 const [raw,latin,original,reviewed,scope,via]=line.split('\t')
 const id=Number(raw)
 assert(!noInland.has(id)&&ranks[id]===1&&label(id)===latin)
 assert(Number(original)>0&&Number(reviewed)>0&&['marine','brackish'].includes(scope))
 assert(['name','code','review'].includes(via))
 if(via!=='name')assert.equal(original,reviewed)
 noInland.add(id)
}
assert(noInland.has(3352788)&&noInland.has(173244)&&noInland.has(445388))
assert(!noInland.has(1747994))
// Name links use the WGSRPD table. Political codes later in regions.js
// can reuse three-letter codes, so only read the botanical countries.
const botanical=new Map(Array.from(runInNewContext(read('regions.js')+';regions.slice(0,369)'),(r,i)=>[r[3],i]))
assert.equal(botanical.size,369)
const plantLinks={native:0,introduced:0},plantReferences=new Set()
for(const line of read('assets/geography/plant-names.tsv').trimEnd().split(/\r?\n/)){
 const [key,latin,family,old,ref,name,accepted,current,method,native,introduced,...extra]=line.split('\t')
 const id=+key,ids=path(id)
 assert(!extra.length&&!areaTypes[id]&&!byId.has(id)&&ranks[id]===1&&label(id)===latin&&ids.includes(58023))
 assert(binomial.test(name)&&binomial.test(latin)&&latin!==name)
 assert.deepEqual(ids.filter(i=>ranks[i]===3).map(label),[family])
 assert.deepEqual(ids.filter(i=>ranks[i]===2).map(label),[latin.split(' ')[0]])
 assert(/^\d+$/.test(old)&&/^\d+$/.test(accepted)&&old!==accepted)
 assert(/^\d+-\d+$/.test(ref)&&/^\d+-\d+$/.test(current)&&ref!==current&&!plantReferences.has(ref))
 assert(method==='synonym'||method==='homotypic')
 plantReferences.add(ref)
 const home=native.split(',').map(v=>botanical.get(v)),away=introduced==='-'?[]:introduced.split(',').map(v=>botanical.get(v))
 const all=home.concat(away)
 assert(home.length&&all.every(Number.isInteger)&&new Set(all).size===all.length)
 plantLinks.native+=home.length
 plantLinks.introduced+=away.length
 inc(plantLinks,method)
 byId.set(id,['plantName',ref,name,current,method,home,away])
}
assert.deepEqual(plantLinks,metadata.plantNames)
const checked=new Set(),protectedHistory=new Set()
function checkRow(id,row,depth=0,secondary=false){
 assert(depth<3)
 const [type,x,y]=row
 if(type==='context'){
  assert.equal(depth,0)
  assert(x.length>0&&x.length<=3)
  for(const [donor,name,point] of x){
   assert(!collectionNames.has(donor),'Specimen with differing family on another species’ map')
   assert.equal(label(donor),name)
   assert(path(donor).includes(id),'Unrelated map example for '+id)
   assert.equal(ranks[donor],1)
   assert(!['link','context'].includes(point[0])&&!['EX','EW','CR(PE)','historical','recovery'].includes(point[5]))
   checkRow(donor,point,depth+1)
  }
 }else if(type==='link'){
  assert.equal(depth,0);assert.equal(label(x),y)
  checkURL(row[3]);checkRow(x,row[4],depth+1)
 }else if(type==='plantName'){
  assert.equal(depth,0,'Plant name maps cannot serve as relatives')
  const view=readLocations(row,areas,checklists)
  assert(view.area.includes(y)&&view.desc.includes(y)&&view.credits.length===3)
  assert.equal(view.points.length,row[5].length+row[6].length)
  for(const [,url]of view.credits)checkURL(url)
  for(const [j,p]of view.points.entries()){
   assert(p.name&&validXY(p.x,p.y)&&p.cite[1].endsWith(row[3])&&p.region)
   assert.equal(p.introduced,j>=row[5].length)
  }
 }else if(type==='past'){
  assert.equal(depth,0,'Former distributions cannot serve as examples for other species')
  assert(y.length)
  for(const [lon,lat,name] of y)assert(validXY(lon,lat)&&name)
 }else if(type==='grid'){
  assert(Number.isInteger(x)&&x>0&&y.length>0&&y.length<=12)
  for(const v of y){
   assert(Number.isSafeInteger(v)&&validCell(v%65536))
   const year=Math.floor(v/67108864)
   assert(year>=1900&&year<=2026&&Math.floor(v/65536)%1024<=676)
  }
 }else if(type==='gard'){
  assert(/^R[0-9]{5}$/.test(x)&&path(id).includes(8457)&&!path(id).includes(8782))
  assert(y.length>0&&y.length<=5)
  for(const [lon,lat,name] of y)assert(validXY(lon,lat)&&typeof name==='string')
  assert(Array.isArray(row[3])&&(!depth||!row[3].length))
  for(const ring of row[3]){
   assert(/^[?-~]+$/.test(ring))
   const pts=outlineRing(ring)
   assert(pts.length>=3&&pts.every(([lon,lat])=>Number.isFinite(lon)&&Math.abs(lat)<=90))
  }
 }else if(type==='basin'){
  assert(!noInland.has(id),'Conflicting inland marker for '+label(id))
  assert(x.length>0&&x.length<=12&&x.length<=y+row[3])
  assert([7898,7777,7878,7745].some(i=>path(id).includes(i)))
  assert(y>=0&&row[3]>=0&&(!y||!x[0][3]))
  for(const [lon,lat,name,status] of x)assert(validXY(lon,lat)&&name&&[0,1].includes(status))
 }else if(type==='aquatic'){
  assert(Number.isInteger(x)&&x!==0&&binomial.test(label(id)))
  assert(path(id).includes(33208)&&[7898,7777,7878,7745].some(i=>path(id).includes(i))===(x>0))
  assert(y.length&&y.length<=12&&new Set(y).size===y.length&&y.every(regionKey))
  if(y.some(v=>String(v).includes('/')))assert(!/^@\d+$/.test(y[0]))
  assert.equal(row.length,waterNames.has(x)?4:3)
  if(waterNames.has(x)){
   assert.deepEqual(row[3],waterNames.get(x))
   assert.equal(row[3][0],id)
   const loc=readLocations(row,areas,checklists)
   assert(loc.desc.includes(row[3][1])&&loc.area.includes(row[3][1]))
   assert(loc.credits.some(([,href])=>href==='https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+id))
   if(!depth)verifyAlias(id,row[3][1])
   if(!depth)inc(waterSynonyms,(x>0?'fishbase':'sealifebase')+(secondary?'Alternate':'Primary'))
  }
  if(!depth){
   assert(!waterIDs.has(x),'Aquatic record assigned twice '+x)
   waterIDs.add(x)
   inc(nativeWaters,(x>0?'fishbase':'sealifebase')+(secondary?'Alternate':'Primary'))
  }
 }else if(type==='ocean'){
  const aphia=Array.isArray(x)?x[0]:x
  assert(Number.isSafeInteger(aphia)&&aphia>0&&y.length>0&&y.length<=12)
  const proof=seaNames.get(id)
  if(proof&&byAphia.get(aphia)===id){
   assert.deepEqual(x,proof.value)
   const loc=readLocations(row,areas,checklists)
   assert(loc.credits.some(([,href])=>href.endsWith('p=taxdetails&id='+aphia)))
   if(proof.excluded){
    assert(y.every(v=>!proof.excluded.includes(v%65536)))
    assert(loc.area.includes(x[5])&&loc.credits.some(([,href])=>href===x[6]))
   }
   if(proof.method==='registry'){
    assert.deepEqual(checklists[x[4]],seaCredits[x[4]])
    assert(loc.credits.some(([,href])=>href===seaCredits[x[4]][1]))
    assert(loc.credits.some(([,href])=>href.endsWith('/taxon/'+x[3])))
    assert(loc.credits.some(([,href])=>href.endsWith('wwwtax.cgi?id='+id)))
    if(proof.alias){
     assert.equal(loc.alias,proof.alias)
     assert(loc.desc.includes(proof.alias)&&loc.area.includes(proof.alias))
     if(!depth)verifyAlias(id,proof.alias)
    }
   }
   if(!depth){
    assert(!seenSea.has(id)&&!secondary)
    seenSea.add(id)
    inc(marineSupplement,proof.alias?'synonym':proof.method)
   }
  }else assert(!byAphia.has(aphia)&&Number.isInteger(x),'Unexpected marine name for '+id)
  for(const v of y){
   assert(Number.isSafeInteger(v)&&validCell(v%65536)&&((v>>>16)&3))
   const year=v>>>18
   assert(!year||year>=1800&&year<=2026)
  }
 }else if(type==='ants'){
  assert(x.length&&x.length<=12&&path(id).includes(36668))
  assert.equal(new Set(x.map(p=>p[2])).size,x.length)
  for(const [lon,lat,place,record] of x){
   assert(validXY(lon,lat)&&place&&Number.isInteger(record)&&record>0&&record<1e8)
  }
 }else if(type==='inventory'){
  assert(binomial.test(label(id))&&x.length&&new Set(x.map(r=>r[0])).size===x.length)
  for(const [key,code] of x){
   assert(key==='taiwan'&&/^t[0-9]{7}$/.test(code))
   assert(checklists[key]?.[3]&&path(id).some(k=>[33208,33090,4751].includes(k)))
  }
 }else if(type==='type'){
  const [code,taxon,alias]=Array.isArray(x)?x:[x]
  assert(secondary&&!depth&&row.length===5&&regionKey(y))
  assert(['holotype','lectotype','neotype','type'].includes(row[4]))
  assert(checklists[row[3]]&&/^[A-Z0-9]{2,12}$/.test(code))
  const loc=readLocations(row,areas,checklists)
  if(alias)assert(taxon===id&&loc.alias===alias&&loc.area.includes(alias))
  assert(loc.key==='Type specimen country'&&loc.points.length===1&&loc.points[0].region)
  assert(!loc.points[0].introduced&&loc.points[0].name===loc.place)
  assert(loc.credits.some(credit=>credit[1].endsWith('/taxon/'+code)))
  assert.equal(loc.points[0].cite[1],checklists[row[3]][1])
  inc(typeCountries,row[4])
 }else if(type==='catalogue'){
  const [code,taxon,alias]=Array.isArray(x)?x:[x]
  assert(/^[A-Z0-9]{2,12}$/.test(code)&&y.length>0)
  if(!depth&&y.length>12)longLists.set(id,y.length)
  for(const [region,,source] of y){
   if(bioregions.has(region))assert.equal(source,bioregions.get(region))
   const allowed=scopes.get(region)
   if(allowed)assert(allowed.has(String(source))||allowed.has('iso'),'Wrong region publisher for '+region)
  }
  if(y.some(([,status,source])=>source===2130&&status!==3)){
   const view=readLocations(row,areas,checklists)
   assert.equal(view.key,'Biogeographic regions')
   assert(view.area.includes('springtail checklist')&&view.points.every(p=>p.region))
   assert(view.credits.some(s=>s[1]==='https://collembola.org/loc/regions.htm'))
  }
  if(authorRows.has(code)){
   const [expected,regions]=authorRows.get(code)
   assert.deepEqual(x,expected)
   assert.deepEqual(y,depth?regions.slice(0,1):regions)
   assert.equal(taxon,id)
   const loc=readLocations(row,areas,checklists)
   assert(!loc.alias&&loc.area.includes('authorship')&&loc.area.includes(x[5].replace(/^\((.+)\)$/,'$1')))
   assert(loc.credits.some(src=>src[1]===authoritySources[x[6]][1]))
   assert(loc.credits.some(src=>src[1].endsWith('wwwtax.cgi?id='+id)))
   assert(loc.credits.some(src=>src[1].endsWith('/taxon/'+code)))
   if(!depth){
    assert(!secondary&&!mappedAuthorities.has(id))
    mappedAuthorities.add(id)
    inc(checklistAuthors,y[0][1]===3?'type':'distribution')
   }
  }else if(Array.isArray(x)){
   assert.equal(x.length,3)
   assert.equal(taxon,id)
   assert.deepEqual([taxon,alias],checklistNames.get(code))
   const loc=readLocations(row,areas,checklists)
   assert.equal(loc.alias,alias)
   assert(loc.desc.includes(alias)&&loc.area.includes(alias))
   assert(loc.credits.some(src=>src[1].endsWith('/taxon/'+code)))
   assert(loc.credits.some(src=>src[1].endsWith('wwwtax.cgi?id='+id)))
   if(reciprocalNames.has(code)){
    const publisher=reciprocalNames.get(code)
    assert(y.some(p=>p[2]===publisher)&&loc.points.some(p=>p.cite[1]===checklists[publisher][1]))
    if(!depth)inc(pairCoverage,secondary?'alternate':'primary')
   }
   if(!depth)verifyAlias(id,alias)
   if(!depth)inc(checklistSynonyms,secondary?'alternate':'primary')
  }else assert(!checklistNames.has(code))
  if(y.some(p=>p[2]===2144)){
   const loc=readLocations(row,areas,checklists)
   assert(loc.divisions&&loc.credits.some(src=>src[1]==='https://itis.gov/data_definition.html'))
   for(const [i,[region,,source]] of y.entries()){
    if(source!==2144)continue
    const point=loc.points[i]
    assert(point.region&&point.name!=='Australia'&&validXY(point.x,point.y))
    if(region===594)assert(point.name==='Australasia'&&loc.area.includes('New Guinea'))
    if(region==='Southern Asia')assert.equal(point.name,'South, East and Southeast Asia')
    if(!depth){
     itisCoverage.add(id)
     inc(itisRegions,point.name)
    }
   }
  }
  assert.equal(new Set(y.map(p=>p[0])).size,y.length)
  for(const [region,flag,source] of y){
   assert(regionKey(region)&&[0,1,2,3].includes(flag))
   assert(source===0||Object.hasOwn(checklists,source))
   if(flag===3)assert.equal(y.length,1)
  }
 }else if(type==='cluster'||type==='material'||type==='tagged'){
  if(type==='cluster')assert(/^BOLD:[A-Z]{3}\d{4}$/.test(x)&&label(id).endsWith(' '+x))
  else{
   assert.equal(label(id),x)
   if(type==='material')assert(binomial.test(x))
   else{
    assert.match(x,/^[A-Z][a-z-]+ sp\. (?=[A-Za-z0-9._-]*[A-Za-z])(?=\D*\d{2})[A-Za-z0-9][A-Za-z0-9._-]{4,45}$/)
    assert.equal(depth,0)
   }
  }
  assert(y.length>0&&y.length<=12&&path(id).includes(33208))
  for(const [region,cell,year,tag] of y){
   assert(regionKey(region)&&(!cell||validCell(cell)))
   assert(!year||year>=1800&&year<=2026)
   assert(/^[A-Z0-9]{3,24}-\d{2}$/.test(tag))
  }
 }else if(type==='museum'){
  const expected=byId.get(id),view=readLocations(row,areas,checklists)
  assert(expected&&expected[0]==='museum'&&view.key==='Collection areas'&&view.credits.length)
  assert(x.length>0&&x.length===view.points.length&&(!depth||x.length===1))
  if(collectionNames.has(id)){
   assert(!depth&&y)
   const [code,taxon,local,listed,author,source,rank,group]=y
   assert.equal(taxon,id)
   assert([local,listed,author.replace(/[()]/g,''),(rank===4?'order ':'class ')+group].every(v=>view.area.includes(v)))
   for(const link of ['https://www.catalogueoflife.org/data/taxon/'+code,
    'https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+id,collectionCredits[source][1]]){
    assert(view.credits.some(([,href])=>href===link))
   }
  }else assert.equal(y,undefined)
  for(let i=0;i<x.length;i++){
   const [anchor,year,src,num,gbif]=x[i],p=view.points[i],credit=checklists['museum:'+src]
   assert.deepEqual(x[i],expected[1][i])
   assert(regionKey(anchor)&&p.region&&p.year===year&&p.detail==='Specimen · '+num)
   assert.equal(p.cite[1],'https://www.gbif.org/occurrence/'+gbif)
   assert(view.credits.some(([name,url])=>name.includes(credit[2])&&url===credit[1]))
  }
 }else if(type==='archive'){
  assert(x.length>0&&x.length<=12)
  for(const [r,cell,year,key,source] of x){
   assert((r===-1&&cell)||(Number.isInteger(r)&&r>=0&&r<regionCount)||Object.hasOwn(areas,r))
   assert(!cell||validCell(cell))
   assert([0,1,2].includes(source)&&(!year||year>=1800&&year<=2026))
   assert(/^[A-Z]{1,7}[0-9]{4,15}$/.test(key))
  }
 }else if(type==='area'){
  assert(depth>0&&Number.isInteger(y)&&y>=0&&y<regionCount)
 }else if(type==='checklist'){
  assert(x&&y&&row[4].length)
  for(const [lon,lat,name] of row[4])assert(validXY(lon,lat)&&name)
 }else if(type==='study'){
  for(const [text,url] of row[3]){assert(text);checkURL(url)}
  for(const [lon,lat,name,ref] of row[4])assert(validXY(lon,lat)&&name&&row[3][ref])
 }else{
  assert(type==='voucher'&&x.length>0)
  for(const [lon,lat,country,year,institution,key,dataset] of x){
   assert(validXY(lon,lat)&&/^[A-Z]{2}$/.test(country)&&year>=1800&&year<=2026&&institution)
   assert(Number.isSafeInteger(key)&&key>0&&/^[a-f0-9-]{36}$/.test(dataset))
  }
 }
 const options=alternateLayers(row)
 if(options.length){
  assert(!secondary&&!depth,'Nested or inherited comparison for '+id)
  inc(comparisonEntries,type)
  const names=[type,...options.map(a=>a[0])]
  assert(options.length<=2||(options.length===3&&names.at(-1)==='type'),'Unexpected view for '+id)
  assert.equal(new Set(names).size,names.length,'Repeated view for '+id)
  if(type==='study')assert([null,'region'].includes(row[5]),'Historical study has a modern layer')
  for(const [index,alternate] of options.entries()){
   const other=alternate[0]
   const allowed={
    study:['gard','basin','aquatic','grid','archive','catalogue','ocean'],
    voucher:['gard','basin'],
    grid:['aquatic','catalogue','inventory'], archive:['aquatic','catalogue','inventory'],
    ocean:['aquatic','inventory','catalogue'], catalogue:['aquatic','archive','ocean','material','inventory'],
    gard:['grid','catalogue','archive','ocean','material'],basin:['grid','catalogue','archive','ocean','material']
   }
   if(other==='type'){
    assert.equal(index,options.length-1)
    const distribution=[row,...options].find(layer=>layer[0]==='catalogue')
    assert(distribution&&distribution[2][0][1]!==3,'Missing distribution for '+id)
    assert.deepEqual(alternate[1],distribution[1],'Type identity mismatch for '+id)
    checkRow(id,alternate,0,true)
    continue
   }
   assert(allowed[type]?.includes(other),'Unsupported comparison '+type+'/'+other)
   if(index||(other==='catalogue'&&Array.isArray(alternate[1]))||(!['gard','basin','aquatic'].includes(other)&&!['gard','basin'].includes(type))){
    inc(comparisons,type+'/'+other)
   }
   checkRow(id,alternate,0,true)
  }
  if(options.length>=2){
   inc(options.length===3?fourViews:threeViews,names.join('/'))
   const primary=readLocations(row,areas,checklists)
   const all=[primary,...primary.alternatives]
   for(const view of all){
    assert.equal(view.alternatives.length,options.length)
    assert.equal(view.other,view.alternatives[0])
    assert.deepEqual([...view.alternatives],all.filter(v=>v!==view))
    assert(view.key&&view.place&&view.points.length)
   }
  }
 }
 if(!depth&&['voucher','study','past','checklist','museum','plantName'].includes(type)){
  assert.deepEqual(row.slice(0,row.length-options.length),byId.get(id),'Map differs from vetted data for '+id)
  checked.add(id)
 }
 if(!['link','context'].includes(type)&&((sampled[type]||0)<250||['study','voucher','checklist','aquatic','inventory','museum'].includes(type))){
  inc(sampled,type)
  for(const p of readLocations(row,areas,checklists).points){
   assert(p.name&&validXY(p.x,p.y))
   checkURL(p.cite[1])
  }
 }
}
for(const [part,code] of mapIndex.entries()){
 if(pageBase){
  assert(readFileSync('sources/pages/'+pageBase+'records/m'+part+'.bin').equals(Buffer.from(code,'base64')))
 }
 for(const [key,row] of Object.entries(table(code))){
  const id=+key
  if(!id)continue
  assert.equal(id%mapIndex.length,part)
  assert(present(id)&&!types[id])
  checkRow(id,row)
  if(row[0]==='context')assert([2,3,4,5,6,7,8,10].includes(ranks[id]))
  else assert.equal(ranks[id],1)
  const source=row[0]==='past'||row[0]==='study'&&['EX','EW','CR(PE)','historical'].includes(row[5])?'historical':row[0]
  if(row[0]==='study'&&row[5]==='recovery')protectedHistory.add(id)
  assert(sources.includes(source))
  types[id]=sources.indexOf(source)+1
  if((source==='study'||source==='voucher'||source==='link')&&[6883,1220767,115709].includes(id)){
   const data=interpretLocations({id},id,row,areas,checklists)
   assert(data.place&&data.desc&&data.area&&data.points.length)
  }
 }
}
assert.equal(checked.size,byId.size)
assert.deepEqual(Array.from(mapCell(1)),[-179.5,-89.5])
assert.deepEqual(Array.from(mapCell(64800)),[179.5,89.5])
// Recompute the nearest evidenced branch independently of the bitset.
for(let id=2;id<n;id++){
 assert.equal(present(id),!!types[id])
 if(ranks[id]!==1)continue
 const src=sources[(types[id]||areaTypes[id])-1]
 if(!src||protectedHistory.has(id)||collectionNames.has(id)||src==='link'||src==='plantName'||src==='historical'||src==='tagged'||src==='ioc'||[9606,436495,37349,9275,187135,13266].includes(id))continue
 for(const node of path(id).slice(1))if(node!==131567&&[2,3,4,5,6,7,8,10].includes(ranks[node]))supported[node]=1
}
for(let id=2;id<n;id++){
 if(ranks[id]!==1)continue
 const ids=path(id)
 if(!ids.includes(131567)){assert(!types[id]);continue}
 inc(totals,'searchable')
 const source=sources[(types[id]||areaTypes[id])-1]
 let kind
 if(source){
  kind=source==='historical'?'historical':source==='cluster'?'clusters':source==='tagged'?'sampleLabels':source==='link'||source==='plantName'?'nameLink':'direct'
  if(kind==='direct')inc(found,source)
 }else{
  kind='relatives'
  const line=ids.slice(1).map(id=>({id})),key=mapKey({id,line},bits)
  assert(key&&ranks[key]!==1&&sources[types[key]-1]==='context','Missing context '+id)
  assert.equal(key,ids.find(i=>supported[i]),'Skipped a closer branch for '+id)
  inc(closest,byRank[ranks[key]])
 }
 if(noInland.has(id))assert.equal(kind,'direct','Missing replacement map for '+label(id))
 inc(totals,kind)
 if(registry[id]){
  inc(illustrated,kind)
  if(kind==='relatives'&&!members.some(s=>s.id===id&&validXY(...s.aim)))plateGaps.push(id+' '+label(id))
 }
 if(binomial.test(label(id)))inc(classes,kind)
}
assert.equal(Object.values(illustrated).reduce((a,b)=>a+b,0),Object.keys(registry).length)
if(plateGaps.length)console.warn('Plates with only a relative’s location',plateGaps.length,plateGaps.slice(0,20))
if(process.argv.includes('--plates'))assert.equal(plateGaps.length,0,'Dedicated plates still rely on a relative’s map')
assert.deepEqual(comparisons,metadata.comparisons)
assert.deepEqual(comparisonEntries,metadata.comparisonEntries)
assert.deepEqual(threeViews,metadata.threeViews)
assert.deepEqual(fourViews,metadata.fourViews)
assert.deepEqual(typeCountries,metadata.typeCountries)
console.log('Verified separate type countries',typeCountries)
assert.deepEqual(nativeWaters,metadata.nativeWaters)
assert.deepEqual(waterSynonyms,metadata.waterSynonyms)
assert.deepEqual(marineSupplement,metadata.marineSupplement)
assert.deepEqual(checklistSynonyms,metadata.checklistSynonyms)
assert(pairCoverage.primary>=524&&pairCoverage.alternate>=1013)
console.log('Verified reciprocal synonym maps',pairCoverage)
if(!process.argv.includes('--preview')){
 for(const [key,min] of [[170843,242],[249532,207],[32264,105]]){
  assert(longLists.get(key)>=min,'Truncated checklist for '+label(key))
 }
}
console.log('Checked',longLists.size,'species with more than twelve checklist regions')
console.log('Checked ITIS regions for',itisCoverage.size,'species, including',itisRegions.Australasia,'in Australasia')
assert.equal(mappedAuthorities.size,authorRows.size)
assert.deepEqual(checklistAuthors,metadata.checklistAuthors)
assert.deepEqual(mapNames,JSON.parse(read('map-names.js').trim().slice('const mapNames='.length,-1)))
assert.deepEqual(totals,metadata.counts)
console.log('Checked',noInland.size,'replacements for inland fish markers')
assert.deepEqual(found,metadata.directSources)
assert.deepEqual(closest,metadata.sharedRank)
console.log('Verified all cellular map paths',totals,'Binomials',classes,'Dedicated plates',illustrated)
