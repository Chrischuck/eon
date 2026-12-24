// Rank missing comparison groups offline. The output has the same two
// editable columns as gaps. Nothing here approves or changes a painting.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {taxonomy} from './taxonomy.mjs'
import {readMapPacks} from './map-packs.mjs'
import {binomial,checkBranch,coveredIds,registry} from './museum-plan.mjs'

const levels={genus:2,family:3,order:4}
// Some clades in this catalog have a genus without a ranked family.
// Use the same comparison boundary as the portrait audit in that case.
export function priorityGroup(ids,ranks,rank){
 if(rank==='family-or-genus'){
  return ids.find(k=>ranks[k]===levels.family)??ids.find(k=>ranks[k]===levels.genus)
 }
 return ids.find(k=>ranks[k]===levels[rank])
}
const read=file=>readFileSync(file,'utf8')
const table=chunk=>JSON.parse(gunzipSync(Buffer.from(chunk,'base64')))
// Only use this species' evidence. A location on a related species,
// an environmental cluster or an unverified label cannot qualify a name.
export function evidenceIndex(n){
 const codes=['',...Object.keys(JSON.parse(read('map-coverage.json')).directSources)]
 const values=new Uint8Array(n),source=new Map(codes.map((name,i)=>[name,i]))
 const regions=JSON.parse(read('range-index.js').slice('const rangeIndex='.length).trim().slice(0,-1))
 for(const code of regions)for(const [key,row] of Object.entries(table(code))){
  values[key]=source.get(row[0])||0
 }
 // The map browser gives the packed records priority over range-index.
 for(const code of readMapPacks())for(const [key,row] of Object.entries(table(code))){
  if(key==='0')continue
  values[key]=row[0]==='study'&&['EX','EW','CR(PE)'].includes(row[5])?0:source.get(row[0])||0
 }
 return id=>codes[values[id]]
}

export function priorities(branch,{rank='family',limit=25,common=false}={}){
 branch=Number(branch)
 limit=Number(limit)
 assert.ok(Object.hasOwn(levels,rank)||rank==='family-or-genus','Choose genus, family or order, or use family-or-genus')
 assert.ok(Number.isSafeInteger(limit)&&limit>0,'Choose a positive limit')
 const catalog=taxonomy()
 checkBranch(catalog,branch)
 const {path,ranks,label,record,n}=catalog
 const index=registry(),{plates,synonyms}=coveredIds(index)
 const source=evidenceIndex(n)
 const counts=new Uint32Array(n),best=new Uint32Array(n),score=new Uint8Array(n)
 const groups=[]
 // Skip groups that already have a donor, including recent applications
 // waiting for the compiled registry to be refreshed.
 const pending=new Set()
 for(const id of plates)if(!index.museumPortraits[id]){
  const group=priorityGroup(path(id),ranks,rank)
  if(group)pending.add(group)
 }
 for(let id=2;id<n;id++){
  if(ranks[id]!==1||plates.has(id)||synonyms.has(id))continue
  const ids=path(id)
  if(!ids.includes(branch))continue
  const group=priorityGroup(ids,ranks,rank)
  if(!group||index.museumBranches[group]||pending.has(group))continue
  // Count every record that would gain a closer example. Only a named
  // species with its own location can be the proposed new illustration.
  counts[group]++
  const kind=source(id)
  if(!kind)continue
  const [latin,alias]=record(id)
  if(!binomial.test(latin)||common&&!alias)continue
  // Prefer names with a readily recognizable label and a geographic
  // reference beyond an archive locality. A tie goes to the lower taxon ID.
  const priority=1+(kind!=='archive'?2:0)+(alias?1:0)
  if(priority<=score[group])continue
  if(!score[group])groups.push(group)
  score[group]=priority
  best[group]=id
 }
 groups.sort((a,b)=>counts[b]-counts[a]||a-b)
 return groups.slice(0,limit).map(group=>{
  const id=best[group],[latin,alias]=record(id)
  const display=alias&&alias.length<=80&&!/[<>\t\r\n]/.test(alias)?alias[0].toUpperCase()+alias.slice(1):latin
  const actual=rank==='family-or-genus'?(ranks[group]===2?'genus':'family'):rank
  return {id,latin,display,rank:actual,group,name:label(group),records:counts[group],evidence:source(id)}
 })
}

export function priorityRows(items){
 return items.map(({id,latin,display,rank,group,name,records,evidence})=>
  '# '+[latin,rank+' '+name+' ('+group+')',records+' records',evidence].join(' · ').replace(/[\r\n\t]/g,' ')+'\n'+
  id+'\t'+display+'\n').join('')
}
