// Rank opportunities using only the local taxonomy. Output is a worklist,
// never a mapping from an unchecked illustration to a taxon.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {taxonomy} from './taxonomy.mjs'

const [scope='family',limit='32']=process.argv.slice(2)
const rank=['','species','genus','family','order'].indexOf(scope)
assert.ok(rank>=2&&Number.isSafeInteger(+limit)&&+limit>0,
 'Usage: node tools/museum-queue.mjs [family|genus|order] [number of groups]')
const {n,ranks,path,record,label}=taxonomy()
const {museumBranches,museumPortraits,museumSynonyms}=runInNewContext(
 readFileSync('museum-index.js','utf8')+';({museumBranches,museumPortraits,museumSynonyms})')
const genusSize=new Uint32Array(n),groups=new Map(),candidates=new Map()
const binomial=/^[A-Z][a-z-]+ [a-z][a-z-]+$/
for(let id=2;id<n;id++){
 if(ranks[id]!==1||museumPortraits[id]||museumSynonyms[id])continue
 const ids=path(id)
 if(!ids.includes(131567)||ids.includes(10239))continue
 const index=ids.findIndex(k=>ranks[k]===rank)
 if(index<0||ids.slice(1,index+1).some(k=>museumBranches[k]?.[0]))continue
 const branch=ids[index],genus=ids.find(k=>ranks[k]===2)
 if(!groups.has(branch))groups.set(branch,{count:0,choice:0})
 const group=groups.get(branch)
 group.count++
 if(!genus)continue
 genusSize[genus]++
 const [latin,common]=record(id)
 if(!binomial.test(latin))continue
 const old=candidates.get(genus)
 if(!old||(!old.common&&common))candidates.set(genus,{branch,common,id})
}
// Choose a candidate from the largest uncovered genus with a binomial.
// Common names break ties. A reviewer still has to check the organism.
for(const [genus,{branch,common,id}] of candidates){
 const group=groups.get(branch)
 const score=genusSize[genus]*2+(common?1:0)
 if(!group.choice||group.score<score)Object.assign(group,{choice:id,score,genus})
}
console.log([scope,'taxon ID','records','candidate ID','candidate','common name','genus records'].join('\t'))
for(const [branch,{count,choice,genus}] of [...groups].sort((a,b)=>b[1].count-a[1].count||a[0]-b[0]).slice(0,+limit)){
 const [latin,common]=choice?record(choice):[]
 console.log([label(branch),branch,count,choice||'',latin||'Needs review',common,genusSize[genus]].join('\t'))
}
