// Keep the scientific label and public-domain credit attached to every
// Dutch botanical print. The original scan stays in the local review cache.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

export const printGroups=[58023,3208,3195,4751,304574]
const binomial=/^[A-Z][a-z]+ [a-z][a-z-]+$/
const normalize=s=>s.replace(/,?\s+(?:1[5-9]|20)\d\d$/,'').replace(/[.,\s]/g,'')
const keyPattern=/^\d+-\d+$/
const firstName=s=>s.split(' ').slice(0,2).join(' ')
export function batavaSlug(slug){
 const match=/^([1-9]\d{4,9})-(18\d\d|1901)-([1-9]|1\d|2[01])-([1-9]\d?|1[01]\d)$/.exec(slug)
 assert.ok(match,'Invalid Flora Batava source '+slug)
 return match.slice(1).map(Number)
}

export function checkDutchProof({slug,proof,latin,display}){
 batavaSlug(slug)
 assert.ok(proof?.length===7&&proof.every(x=>typeof x==='string'&&x.length&&x.length<=180&&!/[\t<>\n\r]/.test(x)))
 const [indexed,old,family,method,key,code,caption]=proof
 assert.match(latin,binomial)
 assert.match(old,binomial)
 assert.match(family,/^[A-Z][a-z]+aceae$/)
 assert.equal(firstName(indexed),latin)
 assert.ok(indexed===latin||['var.','subsp.'].some(rank=>indexed===latin+' '+rank+' '+latin.split(' ')[1]))
 assert.equal(firstName(caption),latin)
 if(method==='authority'){
  assert.equal(code,'-')
  assert.equal(old,latin)
  assert.equal(indexed,latin)
  assert.ok(key.startsWith(latin+' ')&&normalize(key)===normalize(caption))
 }else{
  assert.match(key,keyPattern)
  assert.ok(method==='checklist'&&latin===old||method==='new-name'&&latin!==old)
  if(code!=='-')assert.ok(display!==latin&&/^[A-Z0-9]{2,14}$/.test(code))
 }
}
export function batavaURL(row){
 const url=new URL(row.url)
 const [, ,volume]=batavaSlug(row.slug)
 const stem=row.proof[1].replaceAll(' ','_')+'_—_Flora_Batava_—_Volume_v'+volume+'.jpg'
 const parts=decodeURIComponent(url.pathname).split('/')
 assert.ok(url.origin==='https://thumb.wikimedia.org'&&!url.username&&!url.password&&!url.hash&&
  parts.length===8&&parts.slice(0,4).join('/')==='/wikipedia/commons/thumb'&&
  /^[0-9a-f]$/.test(parts[4])&&/^[0-9a-f]{2}$/.test(parts[5])&&parts[4]===parts[5][0]&&
  parts[6]===stem&&parts[7]==='500px-'+stem,'Unverified Commons thumbnail for '+row.latin)
 return url.href
}

export function dutchMatches(dir,{n,ranks,label,path:ancestors,record},already){
 const read=k=>JSON.parse(fs.readFileSync(path.join(dir,k+'.json'),'utf8'))
 const data=read('metadata'),botany=read('botany')
 const wanted=new Set(data.map(p=>p.latin)),found=new Map()
 for(let id=2;id<n;id++){
  if(ranks[id]!==1)continue
  const latin=label(id)
  if(!wanted.has(latin))continue
  const branch=ancestors(id)
  if(!printGroups.some(k=>branch.includes(k)))continue
  const families=branch.filter(k=>ranks[k]===3)
  if(found.has(latin)||families.length!==1){found.set(latin,null);continue}
  found.set(latin,{id,family:label(families[0]),vascular:branch.includes(58023),common:record(id)[1]})
 }
 const rows=[],reasons={},skipped=[],pages=new Set(),seen=new Set()
 for(const sheet of data){
  const {page,volume,number,year,latin,source,title,shown,url,caption,rights}=sheet
  const reject=why=>{
   reasons[why]=(reasons[why]||0)+1
   skipped.push({name:latin,page,why})
  }
  assert.ok(rights==='PD-old-100-expired'&&Number.isSafeInteger(page)&&!pages.has(page))
  pages.add(page)
  const local=found.get(latin)
  if(!local){reject('no unique catalog match');continue}
  const {id,family,vascular}=local
  if(already.has(id)){reject('existing Eon plate');continue}
  if(seen.has(id)){reject('another print for this species');continue}
  if(latin!==shown||!caption.startsWith(latin)||!/^[A-Z][a-z]+aceae$/.test(family)||
    /[×?]|\b(?:subsp|ssp|var|f\.|forma|sensu)\b/i.test(caption)){
   reject('check caption');continue
  }
  // A synonym statement in the caption is not part of the author citation.
  const cited=caption.split(/\s*\(?\s*\bsyn\.\s*/i)[0].replace(/[,;]$/,'').trim()
  if(firstName(cited)!==latin||cited.length>180||/[\t<>]/.test(cited)){
   reject('check scientific label');continue
  }
  let method='checklist',key,common=local.common,code='-'
  if(vascular){
   const names=(botany.taxa[latin]||[]).filter(s=>s.rank==='Species')
   const eligible=names.filter(s=>s.status==='Accepted'&&s.accepted===s.id&&s.family===family&&keyPattern.test(s.key))
   if(eligible.length!==1){reject('check Kew treatment');continue}
   const item=eligible[0]
   if(names.some(s=>s.family!==item.family||s.accepted!==item.id)&&normalize(cited)!==normalize(latin+' '+item.authority)){
    reject('ambiguous name');continue
   }
   if(title!==latin){
    const links=(botany.taxa[title]||[]).filter(s=>s.rank==='Species'&&s.status==='Synonym'&&
     s.family===family&&s.homotypic&&s.accepted===item.id)
    if(links.length!==1||!caption.includes(title)){reject('unconfirmed earlier name');continue}
    method='new-name'
   }
   if(source!==latin){
    const child=botany.taxa[source]||[]
    if(child.length&&(child.length!==1||child[0].family!==family||
       !(child[0].status==='Synonym'&&child[0].accepted===item.id||
         child[0].status==='Accepted'&&child[0].parent===item.id))){reject('check autonym');continue}
   }
   key=item.key
   const matches=(botany.usda[latin]||[]).filter(s=>s.family===family)
   if(matches.length===1&&matches[0].english!==latin){
    common=matches[0].english;code=matches[0].code
   }
  }else{
   const authority=(botany.authorities[id]||[]).filter(n=>n.startsWith(latin+' '))
   if(title!==latin||source!==latin||authority.length!==1||normalize(authority[0])!==normalize(cited)){
    reject('unconfirmed naming authority');continue
   }
   method='authority';key=authority[0]
  }
  if(!common||common.length>80||/[\\<>\u0000-\u001f]/.test(common)){
   common=latin;code='-'
  }
  const row={id,latin,display:common[0].toUpperCase()+common.slice(1),file:'kb-'+page+'.jpg',
   slug:[page,year,volume,number].join('-'),proof:[source,title,family,method,key,code,cited],url}
  checkDutchProof(row)
  batavaURL(row)
  rows.push(row);seen.add(id)
 }
 return {rows,reasons,skipped}
}
