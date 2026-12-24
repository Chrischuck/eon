// Offline integrity audit of the very same rules used in the browser.
// Species with identical rule ancestry reuse a timeline. Every species ID,
// lineage, genus, family and silhouette edge is still checked individually.
import fs from 'node:fs'
import vm from 'node:vm'
import {taxonomy} from './taxonomy.mjs'
import {binomial} from './museum-plan.mjs'
import {compileMuseum,ownOnly,museumCategory} from './museum-index.mjs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8')
const catalog=taxonomy()
const {total,n,ranks,path,label}=catalog
assert.ok(compileMuseum(catalog)===read('museum-index.js'),'Regenerate with node tools/museum-index.mjs')
const ctx=vm.createContext({})
vm.runInContext(['silhouettes','form-index','form-rules','museum-index','museum'].map(f=>read(f+'.js')).join('\n')+
 '\nthis.api={historyFor,presentMatch,formRules,silhouettes,namedArt,comparisonTaxa,featuredAncestors,museumBranches,museumPortraits,museumSynonyms}',ctx)
const {historyFor,presentMatch,formRules,silhouettes,namedArt,comparisonTaxa,featuredAncestors,museumBranches,museumPortraits,museumSynonyms}=ctx.api
const tileCount=JSON.parse(read('portrait-geometry.js').slice('const bodySurfaces='.length).trim().slice(0,-1)).length
const validTile=tile=>Number.isInteger(tile)&&(
 tile>=0&&tile<tileCount||tile>=10000000&&museumPortraits[tile-10000000]?.[0]===tile)
for(const [id,[tile,latin]] of Object.entries(museumPortraits)){
 if(id.startsWith('wsc')){
  assert.equal(tile,20000000+Number(id.slice(3)))
  assert.ok(!namedArt.has(id))
  continue
 }
 assert.ok(validTile(tile)&&label(+id)===latin&&namedArt.get(+id)===tile,'Invalid species plate '+id)
}
assert.equal(museumPortraits.wsc13872[1],'Meta dolloff')
// Two different Kauaʻi honeycreepers share an epithet under modern names.
assert.equal(catalog.record(3036909)[1],'Kauai akialoa')
// The genus of these morays belongs under Muraeninae in this snapshot.
assert.deepEqual(catalog.record(189497),['Echidna'])
assert.equal(catalog.path(189497)[1],182222)
for(const id of [3354557,876624,876625]){
 assert.equal(catalog.path(id)[1],189497)
 assert.match(museumPortraits[id][1],/^Echidna /)
}
assert.ok(!museumPortraits[1156122][4].includes('Ophichthys polyophthalmus'))
// A historical homonym can put a completely different animal in search.
for(const [id,expected] of [
 [40316,['Ctenodrilus serratus']],
 [795474,['Oedipina nica','Jinotega worm salamander','Nicaraguan worm lizard']],
 [1053695,['Apristurus ampliceps','roughskin catshark']],
 [1562751,['Anolis phyllorhinus','leaf-nosed anole','bat anole']]
]){
 assert.deepEqual(catalog.record(id),expected)
 assert.equal(museumPortraits[id][1],expected[0])
}
assert.equal(museumPortraits[570635][1],'Hemignathus kauaiensis')
assert.equal(museumPortraits[570635][5][2],'Chlorodrepanis stejnegeri')
assert.equal(museumPortraits[3036909][1],'Akialoa stejnegeri')
assert.equal(museumPortraits[260500][7],'Black form')
assert.ok(ownOnly.has(260500)&&museumPortraits[260500][6][0].includes('katipō'))
assert.equal(museumPortraits[175337][7],'Species complex')
assert.ok(ownOnly.has(175337)&&museumPortraits[175337][6][0].includes('several ladybird spiders'))
assert.ok(ownOnly.has(3036909)&&!ownOnly.has(570635))
for(const id of [39053,48784,106734,118797,136416,174718,175474,175475,180174,1873747,2546660,2779815,3383205])assert.ok(ownOnly.has(id))
for(const id of ['wsc13872',407817,1506251,1661403,2016311,394811,34297,34296,3414,3415,8496,38654,7897,106881]){
 assert.ok(museumPortraits[id],'Lost the plate for '+id)
}
// Build a separate index of all reachable comparison branches. This catches
// a missing branch even if both compiler and UI make the same omission.
const eligible=new Set()
for(const id of namedArt.keys())if(!ownOnly.has(id)){
 for(const p of path(id).slice(1))if(p!==131567&&ranks[p]!==1&&ranks[p]!==9)eligible.add(p)
}
assert.equal(eligible.size,Object.keys(museumBranches).length)
for(const [key,[donor,rank,group,closer]] of Object.entries(museumBranches)){
 const node=+key
 assert.ok(path(node).includes(131567))
 assert.ok(eligible.has(node)&&namedArt.has(donor)&&!ownOnly.has(donor)&&path(donor).includes(node),'Invalid painted relative '+donor)
 assert.equal(closer||group,label(node))
 const rankIndex=['','species','genus','family','order','class','phylum','kingdom','domain'].indexOf(rank)
 if(rankIndex>=2)assert.ok(path(node).some(k=>ranks[k]===rankIndex&&label(k)===group))
}
for(const [id,chain] of Object.entries(featuredAncestors))assert.deepEqual(path(+id).slice(1),[...chain])
for(const [k,[name,uuid,credit,png]] of Object.entries(silhouettes)){
 const id=+k
 assert.equal(ranks[id],1);assert.equal(label(id),name)
 assert.match(uuid,/^[a-f0-9-]{36}$/);assert.ok(credit)
 const img=Buffer.from(png,'base64')
 assert.equal(img.readUInt32BE(16),192);assert.equal(img.readUInt32BE(20),192)
 assert.ok(!path(id).includes(10239))
}
for(const [k,ref] of Object.entries(comparisonTaxa)){
 assert.ok(silhouettes[ref]&&!silhouettes[ref][5]&&path(ref).includes(+k),'Invalid comparison '+k)
}
const paintedSpecies=new Map([...namedArt].map(([id,tile])=>[tile,id]))
assert.equal(paintedSpecies.size,namedArt.size,'Two species claim the same painting')
const scope=new Set(formRules.map(r=>r[0]))
for(const [id,old,young,tile] of formRules){
 const source=paintedSpecies.get(tile)
 if(source)assert.ok(path(source).includes(id),label(source)+' used as a member of '+label(id))
 const validRaster=validTile(tile)
 const validSilhouette=typeof tile==='string'&&/^p\d+$/.test(tile)&&silhouettes[tile.slice(1)]&&path(+tile.slice(1)).includes(id)
 assert.ok(label(id)&&old>=young&&young>=0&&old<=3800&&(validRaster||validSilhouette),'Invalid form rule '+id+' '+tile)
}
// Regression cases where an illustrative relative was easily mistaken for
// something with a different body plan. Keep an eligible plate in each branch.
const protectedGroups=[8459,8487,8570,7540,7553,6939,6050,27932,6855,31031]
for(const group of protectedGroups)assert.ok(museumBranches[group],'Lost the last example of '+label(group))
// Protect the family coverage of named scorpions and puffers. Track
// provisional names separately so an unidentified record is never treated
// as a new species from the presence of a common name or collection tag.
const focusGroups=[6855,6882,31031,8487,40674,2778087,326984,8292,1294634,
 52185,52187,261508,52170,1329921,223784,43602,8536,8459,8504,8570,8782,8457,32523,8287,7878,7894,1476529,2748623,7777,7898,7742,6935]
const coverageByBranch=Object.fromEntries(focusGroups.map(id=>[label(id),{
 id,records:0,binomials:0,species:0,synonyms:0,genus:0,family:0,commonNamesWaiting:0
}]))
const counts={species:0,synonym:0,genus:0,family:0,order:0,group:0,gap:0,viral:0,nonCellular:0}
const missing=new Map(),timelines=new Map()
let painted=0
const plates=new Set(namedArt.values()),broad={}
function verifyHistory(ids){
 const key=ids.filter(k=>scope.has(k)).join('/')
 if(timelines.has(key))return timelines.get(key)
 const history=historyFor(new Set(ids))
 const at=age=>history.findLast(s=>age<=s[0])?.[1]??null
 let prevRank=Infinity,prevLabel=''
 for(const stage of history){
  const [start,tile,label]=stage
  if(tile==null)continue
  const matched=formRules.filter(r=>ids.includes(r[0])&&r[3]===tile&&r[4]===label&&start<=r[1]&&(!r[2]||start>r[2]))
  assert.ok(matched.length>0,'Unmatched stage '+label+' at '+start)
  const bestRank=Math.min(...matched.map(r=>ids.indexOf(r[0])))
  const kpgExtinct=start===66&&ids.includes(436486)&&!ids.includes(8782)
  if(!kpgExtinct)assert.ok(bestRank<=prevRank,'Taxonomic reversion from index '+prevRank+' to '+bestRank+' at '+start+' ('+prevLabel+' -> '+label+')')
  prevRank=bestRank;prevLabel=label
  if([2,17,23,28,29,30,31,63,84].includes(tile))assert.ok(ids.includes(8504)||ids.includes(8509),'Lepidosaur illustration outside Lepidosauria')
  if([56,57,58,59,60,61].includes(tile))assert.ok(ids.includes(8459),'Turtle illustration outside Testudines')
  if(tile===37)assert.ok(ids.includes(7041),'Beetle outside Coleoptera')
  if(tile===35)assert.ok(ids.includes(5340),'Mushroom outside approved genus')
  if(tile===22)assert.ok(ids.includes(6939),'Hard tick outside Ixodidae')
  if(tile===31)assert.ok(ids.includes(8683),'Sea snake outside Hydrophis')
 }
 for(const a of [66,50,10,1,.381492,0]){
  assert.ok(![2,16,24].includes(at(a))||at(a)===24&&a>50,'Early form persisted into recent history')
  if(ids.includes(8459))assert.ok([56,57,58,59,60,61].includes(at(a)))
  if(ids.includes(8487)&&a<=50)assert.ok([58,59].includes(at(a)))
 }
 timelines.set(key,history)
 return history
}
const collections={},coverageByGroup={},backlog={binomials:0,otherNames:0}
for(let k=1;k<n;k++){
 if(ranks[k]!==1)continue
 const ids=path(k)
 if(ids.includes(10239)){assert.ok(!silhouettes[k]&&!namedArt.has(k));counts.viral++;continue}
 if(!ids.includes(131567)){counts.nonCellular++;continue}
 const history=verifyHistory(ids)
 const family=ids.find(i=>ranks[i]===3)
 const [kind,tile,shared,source]=presentMatch(k,ids)
 assert.ok(history.every(st=>st[1]!=null),'Cellular history gap at '+k+' '+label(k))
 assert.notEqual(kind,'gap','Cellular present gap at '+k+' '+label(k))
 counts[kind]++
 if(ids.includes(6893)&&binomial.test(label(k))&&catalog.record(k)[1])
  assert.ok(kind==='species'||kind==='synonym','Missing named spider '+label(k))
 for(const id of focusGroups)if(ids.includes(id)){
  const summary=coverageByBranch[label(id)]
  summary.records++
  if(!binomial.test(label(k)))continue
  summary.binomials++
  assert.ok(['species','synonym','genus','family'].includes(kind),'Lost close plate for '+label(k))
  // Some families (including Liolaemidae) are unranked in this snapshot.
  // Require a shared genus when there is no formally ranked family.
  const branch=family||ids.find(i=>ranks[i]===2)
  if(k===2919740){
   assert.ok(kind==='synonym'&&source===323579&&branch===2024747&&path(source).includes(3843548))
  }else if(k===497058){
   assert.ok(kind==='synonym'&&source===3150343&&ids.includes(461255)&&path(source).includes(461255))
  }else assert.ok(branch&&path(source).includes(branch),'Wrong family or genus for '+label(k))
  if(id===7878||id===7894||id===2748623)assert.equal(kind,'species','Missing dedicated fish plate for '+label(k))
  if(id===52187)assert.equal(kind,'species','Missing Bipes plate for '+label(k))
  if(id===2778087||id===326984){
   assert.equal(kind,'species','Missing extinct species '+label(k))
   assert.equal(museumPortraits[k][7],'Extinct')
   assert.ok(ownOnly.has(k))
  }
  if(id===1294634)assert.equal(kind,'species','Missing crocodilian '+label(k))
  if(id===6935&&catalog.record(k)[1])assert.equal(kind,'species','Missing tick plate for '+label(k))
  if(id===6882)assert.equal(kind,'species','Missing deathstalker '+label(k))
  if(id===31031||id===8487)assert.ok(kind==='species'||kind==='synonym','Missing plate for '+label(k))
  summary[kind==='synonym'?'synonyms':kind]++
  if((kind==='genus'||kind==='family')&&catalog.record(k)[1])summary.commonNamesWaiting++
 }
 const group=museumCategory(ids)||'Other cellular records'
 const coverage=coverageByGroup[group]??={records:0,species:0,synonyms:0,binomialsWaiting:0,otherNamesWaiting:0}
 coverage.records++
 if(kind==='species'){
  const plate=museumPortraits[k]
  assert.equal(group,plate[3])
  const album=plate[5]?.[0]||(tile<10000000?'atlas':'eon')
  collections[album]=(collections[album]||0)+1
  coverage.species++
 }else if(kind==='synonym')coverage.synonyms++
 else{
  const type=binomial.test(label(k))?'binomials':'otherNames'
  backlog[type]++
  coverage[type+'Waiting']++
 }
 assert.ok(plates.has(tile),'Missing painting at '+k)
 painted++
 if(namedArt.has(k)){
  assert.ok(kind==='species'&&source===k&&shared===k&&tile===namedArt.get(k),'Wrong species painting '+k)
 }else if(museumSynonyms[k]){
  assert.ok(kind==='synonym'&&source===museumSynonyms[k][0]&&shared===k&&tile===namedArt.get(source),'Incorrect reviewed synonym '+k)
 }else{
  assert.notEqual(kind,'species')
  assert.equal(shared,ids.find(id=>eligible.has(id)),'A closer branch was skipped for '+k)
  const [donor,rank]=museumBranches[shared]
  assert.equal(source,donor)
  for(const group of protectedGroups){
   if(ids.includes(group))assert.ok(path(donor).includes(group),'Portrait outside '+label(group)+' at '+k)
  }
  assert.equal(tile,namedArt.get(donor))
  if(kind==='group')broad[rank]=(broad[rank]||0)+1
  if(kind!=='group')assert.equal(kind,rank)
 }
 if(!['species','synonym','genus','family'].includes(kind)&&family)missing.set(family,(missing.get(family)||0)+1)

}
assert.equal(Object.values(counts).reduce((s,n)=>s+n),total)
assert.equal(Object.values(collections).reduce((sum,n)=>sum+n,0),counts.species)
assert.equal(counts.species+counts.synonym+backlog.binomials+backlog.otherNames,painted)
const gallery={plates:Object.keys(museumPortraits).length,ncbi:counts.species,worldSpiderCatalog:Object.keys(museumPortraits).filter(k=>k.startsWith('wsc')).length}
assert.equal(gallery.plates,gallery.ncbi+gallery.worldSpiderCatalog)
const report={total,uniqueHistories:timelines.size,cc0Silhouettes:Object.keys(silhouettes).length,painted,gallery,modernPortraits:counts,broaderExamples:broad,collections,backlog,coverageByGroup,coverageByBranch,
 largestFamiliesWithoutClosePlates:[...missing].sort((a,b)=>b[1]-a[1]).slice(0,40).map(([id,count])=>({id,family:label(id),count}))}
const content=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--write'))fs.writeFileSync('portrait-coverage.json',content)
else assert.equal(read('portrait-coverage.json'),content,'Regenerate portrait coverage after reviewing changed matches')
console.log('Checked',total,'records across',timelines.size,'histories',counts)
