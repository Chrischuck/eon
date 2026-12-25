// The web build gives each name prefix a small, standalone copy of the WASM
// table. Keep the full lineage locally in each shard so a hit needs no joins.
import {readFileSync} from 'node:fs'
import {gunzipSync, gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

export function splitCatalog(write,artNames={},mapNames={}){
 const read=file=>readFileSync(file,'utf8')
 const unzip=code=>gunzipSync(Buffer.from(code,'base64'))
 const [count,n,size,chunks]=JSON.parse(read('catalog.js').slice('const speciesData='.length).trim().slice(0,-1))
 const [parents,ranks,offsets]=chunks.map(unzip)
 const names=Buffer.concat([0,1].map(i=>unzip(read('catalog-names-'+i+'.js').split('"')[1])))
 assert.equal(names.length,size)
 const start=id=>offsets.readUInt32LE(id*4)
 const record=id=>names.subarray(start(id),names.indexOf(0,start(id))+1)
 const extraAliases={
  50047:['chelonoidiscarbonaria','geochelonecarbonaria','testudocarbonaria'],
  9612:['dog','dogs','domesticdog','puppy'],
  9733:['orca','killerwhale'],
  9598:['chimp','chimpanzee'],
  9593:['gorilla'],
  9646:['panda','giantpanda'],
  29073:['polarbear'],
  9644:['grizzly','grizzlybear'],
  7460:['honeybee'],
  52644:['baldeagle'],
  8962:['goldeneagle'],
  233488:['happyfacespider'],
  356330:['seychellesfrog'],
  8450:['seychellescaecilian'],
  51208:['marineiguana'],
  9447:['ringtailedlemur'],
  115943:['oahutreesnail'],
  9516:['capuchin'],
  48883:['darwinsfinch'],
  3149790:['iiwi'],
  9837:['camel','bactriancamel'],
  9321:['kangaroo','redkangaroo'],
  8822:['kiwi'],
  66189:['galapagostortoise'],
  8508:['tuatara'],
  69109:['baobab'],
  156760:['galapagospenguin'],
  76672:['silversword'],
  69136:['devilsholepupfish','pupfish','devilshole']
 }
 const isJunk=/\bsp\.|\bmetagenome\b|\buncultured\b|\bunclassified\b|\benvironmental\b|\bendosymbiont\b|\bsymbiont\b|\bsynthetic\b/i
 const cellCache=new Map()
 function isCellular(id){
  if(cellCache.has(id))return cellCache.get(id)
  let cur=id,ok=false,depth=0
  while(cur>1&&depth++<100){
   if(cur===10239){ok=false;break}
   if(cur===131567)ok=true
   cur=parents.readUInt32LE(cur*4)
  }
  cellCache.set(id,ok);return ok
 }
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
 // Index accepted names, reviewed museum labels and mapped synonyms together.
 for(const index of [artNames,mapNames])for(const [id,names] of Object.entries(index)){
  const keys=new Set(extraAliases[id]||[])
  for(const name of names){
   const words=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
   for(let i=0;i<words.length;i++)if(!i||words[i].length>=3)keys.add(words.slice(i).join(''))
  }
  if(keys.size)extraAliases[id]=[...keys]
 }
 const rawParts=id=>record(id).subarray(0,-1).toString('utf8').split('|')
 const aliases=id=>{
  const parts=rawParts(id)
  const out=[]
  for(let i=0;i<parts.length;i++){
   const p=norm(parts[i])
   if(p)out.push(p)
   if(i>0){
    const words=parts[i].normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
    for(let w=1;w<words.length;w++){
     if(words[w].length>=3)out.push(words.slice(w).join(''))
    }
   }
  }
  const extra=extraAliases[id]
  if(extra)for(const e of extra)out.push(e)
  return out
 }
 function rankScore(id){
  const parts=rawParts(id)
  let score=0
  if(parts.length>1)score+=400
  if(isCellular(id))score+=200
  if(!isJunk.test(parts[0]))score+=120
  if(id<100000)score+=60
  else if(id<500000)score+=25
  if(extraAliases[id])score+=300
  return score
 }
 const prefixes=[]
 let largest=0
 function pack(prefix,ids){
  // IDs are shard-local. The final column maps them back to NCBI taxon IDs.
  const rows=[0,1,...ids],local=new Map(rows.map((id,i)=>[id,i]))
  for(let i=2;i<rows.length;i++){
   const parent=parents.readUInt32LE(rows[i]*4)
   if(!local.has(parent)){local.set(parent,rows.length);rows.push(parent)}
  }
  // The WASM offsets view starts after 5 * n bytes, aligned to 32 bits.
  const len=Math.ceil(rows.length/4)*4,meta=Buffer.alloc(4+len*9),original=Buffer.alloc(len*4)
  const labels=[Buffer.alloc(1)]
  let pos=1
  meta.writeUInt32LE(len)
  for(let i=2;i<rows.length;i++){
   const id=rows[i],label=record(id)
   original.writeUInt32LE(id,i*4)
   meta.writeUInt32LE(local.get(parents.readUInt32LE(id*4)),4+i*4)
   meta[4+len*4+i]=ranks[id]
   meta.writeUInt32LE(pos,4+len*5+i*4)
   labels.push(label);pos+=label.length
  }
  const data=gzipSync(Buffer.concat([meta,...labels,original]))
  // A new alias can split a table and shift thousands of file numbers.
  // Name the file after its actual prefix so older tabs ask for the right one.
  assert.match(prefix,/^[a-z0-9]+$/)
  prefixes.push(prefix)
  write('search/q-'+prefix+'.bin',data)
  largest=Math.max(largest,data.length)
 }
 function split(prefix,ids){
  if(prefix&&ids.length<=12000){pack(prefix,ids);return}
  const children=new Map(),exact=[]
  for(const id of ids){
   const keys=new Set()
   for(const name of aliases(id))if(name.startsWith(prefix)&&name.length)keys.add(name.slice(0,prefix.length+1))
   for(const key of keys){
    if(key===prefix){exact.push(id);continue}
    if(!children.has(key))children.set(key,[])
    children.get(key).push(id)
   }
  }
  // A short prefix gets its own top-ranked suggestions. Include every exact match.
  if(prefix){
   const top=[...ids].sort((a,b)=>rankScore(b)-rankScore(a)||a-b).slice(0,200)
   pack(prefix,[...new Set([...exact,...top])])
  }
  for(const [key,list] of children)split(key,list)
 }
 const species=[]
 let totalAll=0
 for(let id=2;id<n;id++)if(ranks[id]===1&&start(id)){
  totalAll++
  if(isCellular(id))species.push(id)
 }
 assert.equal(totalAll,count)
 const cellularCount=species.length
 split('',species)
 console.log(cellularCount,'cellular species in',prefixes.length,'search files, largest',largest,'bytes (excluded',totalAll-cellularCount,'non-cellular/viral)')
 return {count:cellularCount,prefixes}
}
