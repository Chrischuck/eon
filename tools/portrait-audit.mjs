// Offline integrity audit of the very same rules used in the browser.
// Species with identical rule ancestry reuse a timeline. Every species ID,
// lineage, genus, family and silhouette edge is still checked individually.
import fs from 'node:fs'
import vm from 'node:vm'
import zlib from 'node:zlib'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8')
const ctx=vm.createContext({})
vm.runInContext(['silhouettes','form-index','form-rules'].map(f=>read(f+'.js')).join('\n')+
 '\nthis.api={historyFor,presentMatch,formRules,silhouettes,namedArt,comparisonTaxa,featuredAncestors}',ctx)
const {historyFor,presentMatch,formRules,silhouettes,namedArt,comparisonTaxa,featuredAncestors}=ctx.api
const [total,n,size,chunks]=JSON.parse(read('catalog.js').split(/=(?=\[)/)[1].trim().slice(0,-1))
const unzip=code=>zlib.gunzipSync(Buffer.from(code,'base64'))
const [p,ranks,offset]=chunks.map(unzip)
const names=Buffer.concat([0,1].map(i=>unzip(read('catalog-names-'+i+'.js').split('"')[1])))
assert.equal(names.length,size)
const parents=new Uint32Array(p.buffer,p.byteOffset,n)
const label=id=>{
 const start=offset.readUInt32LE(id*4)
 return names.toString('utf8',start,names.indexOf(0,start)).split('|')[0]
}
function path(id){
 const ids=[]
 while(id>1){
  assert.ok(id<n&&ids.length<128,'Invalid or cyclic taxonomy')
  ids.push(id);id=parents[id]
 }
 return ids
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
const scope=new Set(formRules.map(r=>r[0]))
for(const [id,old,young,tile] of formRules){
 const validRaster=Number.isInteger(tile)&&tile>=0&&tile<280
 const validSilhouette=typeof tile==='string'&&/^p\d+$/.test(tile)&&silhouettes[tile.slice(1)]&&path(+tile.slice(1)).includes(id)
 assert.ok(label(id)&&old>=young&&young>=0&&old<=3800&&(validRaster||validSilhouette),'Invalid form rule '+id+' '+tile)
}
const illustratedPaths=new Map(Object.keys(silhouettes).map(k=>['p'+k,new Set(path(+k))]))
const counts={species:0,genus:0,family:0,group:0,gap:0,viral:0,nonCellular:0}
const missing=new Map(),timelines=new Map()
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
for(let k=1;k<n;k++){
 if(ranks[k]!==1)continue
 const ids=path(k)
 if(ids.includes(10239)){assert.ok(!silhouettes[k]&&!namedArt.has(k));counts.viral++;continue}
 if(!ids.includes(131567)){counts.nonCellular++;continue}
 const history=verifyHistory(ids)
 const genus=ids.find(i=>ranks[i]===2),family=ids.find(i=>ranks[i]===3)
 const [kind,tile]=presentMatch(k,ids,genus,family,history.at(-1))
 assert.ok(history.every(st=>st[1]!=null),'Cellular history gap at '+k+' '+label(k))
 assert.notEqual(kind,'gap','Cellular present gap at '+k+' '+label(k))
 counts[kind]++
 if(kind==='species')assert.ok(tile===namedArt.get(k)||tile==='p'+k)
 if(kind==='genus'||kind==='family')assert.ok(illustratedPaths.get(tile).has(kind==='genus'?genus:family),'Comparison escaped its shared rank at '+k)
 if(kind==='gap'&&family)missing.set(family,(missing.get(family)||0)+1)
}
assert.equal(Object.values(counts).reduce((s,n)=>s+n),total)
const report={total,uniqueHistories:timelines.size,cc0Silhouettes:Object.keys(silhouettes).length,modernPortraits:counts,
 largestFamilyGaps:[...missing].sort((a,b)=>b[1]-a[1]).slice(0,40).map(([id,count])=>({id,family:label(id),count}))}
const content=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--write'))fs.writeFileSync('portrait-coverage.json',content)
else assert.equal(read('portrait-coverage.json'),content,'Regenerate portrait coverage after reviewing changed matches')
console.log('Checked',total,'records across',timelines.size,'histories',counts)
