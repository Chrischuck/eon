// Lossless transport for the Pages release. Keep similar strings together
// so gzip can find repeated genera, family names, artists and URL prefixes.
// The renderer and offline search still use the same catalog structures.
import assert from 'node:assert/strict'

export function packMuseum(source){
 const {museumPortraits:items,museumBranches:branches,museumSynonyms,museumClades,mapNames}=source
 const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-')
 const compare=(a,b)=>a<b?-1:a>b?1:0
 const ordered=Object.entries(items).sort(([i,a],[j,b])=>{
  // Numeric keys are automatically ordered by the browser. Preserve the
  // original insertion order of external identifiers such as WSC numbers.
  if(!Number.isInteger(+i)||!Number.isInteger(+j))return Number.isInteger(+j)-Number.isInteger(+i)
  return compare(a[4].at(-1),b[4].at(-1))||compare(a[1],b[1])
 })
 const names=[],groups=[],lookup=new Map()
 const ids=[],latin=[],display=[],category=[],aliases=[],credits=[],notes=[],tiles={}
 for(const [id,[tile,name,common,group,terms,credit,...extra]] of ordered){
  const key=JSON.stringify(terms)
  if(!lookup.has(key))lookup.set(key,names.push(terms)-1)
  if(!groups.includes(group))groups.push(group)
  ids.push(Number.isInteger(+id)?+id:id)
  if(tile!==10000000+Number(id))tiles[id]=tile
  latin.push(name)
  display.push(common===name?null:common)
  category.push(groups.indexOf(group))
  aliases.push(lookup.get(key))
  if(credit){
   const [book,page,...refs]=credit
   assert.equal(typeof page,'string')
   // Only shorten an exact match. Keep the full identifier for exceptions.
   credits.push([book,page===slug(common)?0:page===slug(name)?1:page,...refs])
  }else credits.push(null)
  notes.push(extra.length?extra:null)
 }
 const parents=[],donors=[],ranks=[],labels=[],subgroups=[]
 for(const [key,[id,rank,title,...extra]] of Object.entries(branches)){
  const portrait=items[id],terms=portrait[4]
  const genus=portrait[1].split(' ')[0]
  assert.equal(typeof title,'string')
  parents.push(+key)
  donors.push(id)
  ranks.push(rank)
  subgroups.push(extra.length?extra:null)
  labels.push(title===genus?0:terms.includes(title)?terms.indexOf(title)+1:title)
 }
 const data=[1,[ids,latin,display,category,aliases,credits,notes],groups,names,tiles,
  [parents,donors,ranks,labels,subgroups],museumSynonyms,museumClades,mapNames]
 assert.ok(JSON.stringify(unpackMuseum(data))===JSON.stringify(source),'Museum transport changed a catalog record')
 return data
}

// Embedded verbatim in the bootstrap. Keep this function self-contained.
export function unpackMuseum(data){
 const [version,columns,groups,names,tiles,branch,museumSynonyms,museumClades,mapNames]=data
 if(version!==1||columns.length!==7||branch.length!==5||
   [columns,branch].some(table=>table.some(a=>a.length!==table[0].length)))throw Error('Invalid museum catalog')
 const [ids,latin,display,category,aliases,credits,notes]=columns
 const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-')
 const museumPortraits={},museumBranches={}
 for(let i=0;i<ids.length;i++){
  const id=ids[i],name=latin[i],common=display[i]??name
  const row=[tiles[id]??(10000000+id),name,common,groups[category[i]],names[aliases[i]].slice()]
  if(credits[i]){
   const ref=credits[i].slice()
   if(ref[1]===0)ref[1]=slug(common)
   else if(ref[1]===1)ref[1]=slug(name)
   row.push(ref)
  }else if(notes[i])row.push(null)
  if(notes[i])row.push(...notes[i])
  museumPortraits[id]=row
 }
 const [parents,donors,ranks,labels,subgroups]=branch
 for(let i=0;i<parents.length;i++){
  const id=donors[i],p=museumPortraits[id],term=labels[i]
  const title=term===0?p[1].split(' ')[0]:typeof term==='number'?p[4][term-1]:term
  const row=[id,ranks[i],title]
  if(subgroups[i])row.push(...subgroups[i])
  museumBranches[parents[i]]=row
 }
 return {museumPortraits,museumBranches,museumSynonyms,museumClades,mapNames}
}
