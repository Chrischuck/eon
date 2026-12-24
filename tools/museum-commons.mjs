// Each item retains its original file identifier and the name evidence
// used for the taxonomic join. No remote code or image URLs enter the app.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const plantRights=['PD-old-100-expired','PD-old-95-expired','PD-old-90-expired','PD-old-80-expired',
 'PD-old-70-expired','PD-scan (PD-old-auto-expired)','PD-Art (PD-old-auto-expired)','PD Old']
const fishRights=['PD US FWS','PD US Government','PD US NOAA','PD-author']
// The split of Florida bass and largemouth bass changed the application
// of the name. The older illustration does not distinguish those concepts.
// https://myfwc.com/news/all-news/florida-bass-224/
// The Rubus plate also shows a second species with its own designation.
const unresolved=new Set(['Micropterus salmoides','Rubus fruticosus'])
// The same Curtis engraving of Pleurothallis picta was assigned to two
// different Acianthera species. Both source pages remain outside the atlas.
// Other ambiguous historical determinations need independent confirmation.
const heldPages=new Map([
 [2957944,'conflicting orchid identification'],[8751840,'conflicting orchid identification'],
 [43020826,'fruit sections without the parent plant'],
 [8782112,'caption reports a historical misidentification'],
 [37526332,'historical homonym needs review'],
 [10866938,'verify the corrected determination in volume 110'],
 [9444961,'verify the corrected determination in volume 104']
])
const binomial=/^[A-Z][a-z]+ [a-z][a-z-]+$/
export function commonsSlug(slug){
 const match=/^([1-9]\d{2,9})-(raver|thome|kohler|lindman|curtis-([1-9]|[1-9]\d|1[0-3]\d|14[0-6]))$/.exec(slug)
 assert.ok(match,'Unrecognized collection record '+slug)
 assert.ok(!heldPages.has(+match[1]),'Held for review '+slug)
 return match[2]
}
export function checkCommonsProof(row){
 const fish=commonsSlug(row.slug)==='raver'
 assert.ok(row.proof?.length===8&&row.proof.every(k=>typeof k==='string'&&k.length&&k.length<=190&&!/[\t<>\n\r]/.test(k)))
 const [name,title,family,basis,key,code,rights,original]=row.proof
 assert.ok(name===row.latin&&binomial.test(name)&&!unresolved.has(name))
 assert.ok(/\.(jpg|jpeg|png)$/i.test(title)&&!/[\\/#|]/.test(title),'Unexpected Commons file title '+title)
 assert.ok(['title','caption','both'].includes(basis))
 if(basis!=='caption')assert.ok(new RegExp('(?<![a-z-])'+name+'(?![a-z-])','i').test(title))
 assert.match(original,/^[a-f0-9]{40}$/)
 if(fish){
  assert.match(family,/^[A-Z][a-z]+idae$/)
  assert.match(key,/^[1-9]\d{0,6}$/)
  assert.ok(code==='-'&&fishRights.includes(rights))
 }else{
  assert.match(family,/^[A-Z][a-z]+aceae$/)
  assert.match(key,/^\d+-\d+$/)
  assert.ok(code==='-'||/^[A-Z0-9]{2,14}$/.test(code))
  assert.ok(plantRights.includes(rights))
 }
}
export function commonsURL(row){
 const url=new URL(row.url)
 const thumb=url.origin==='https://thumb.wikimedia.org'
 const name=row.proof[1].replaceAll(' ','_')
 const seq=decodeURIComponent(url.pathname).split('/')
 const head=thumb?'/wikipedia/commons/thumb':'/wikipedia/commons'
 const offset=thumb?4:3
 assert.ok((thumb||url.origin==='https://upload.wikimedia.org')&&!url.username&&!url.password&&!url.hash&&
  seq.length===(thumb?8:6)&&seq.slice(0,offset).join('/')===head&&
  /^[0-9a-f]$/.test(seq[offset])&&/^[0-9a-f]{2}$/.test(seq[offset+1])&&
  seq[offset]===seq[offset+1][0]&&seq[offset+2]===name&&(!thumb||seq[7]==='500px-'+name),
  'Unverified public file '+row.slug+' '+name)
 return url.href
}

export function printMatches(dir,{ranks,label,path:ancestors,record},already,previous){
 const data=JSON.parse(fs.readFileSync(path.join(dir,'metadata.json'),'utf8'))
 const rows=[],seen=new Set(),reasons={},skipped=[],pages=new Set()
 const reject=(item,why)=>{
  reasons[why]=(reasons[why]||0)+1
  skipped.push({name:item.latin,page:item.page,why})
 }
 // Prefer the first verified print. Preserve an existing review when
 // additional sources contain another illustration of the same subject.
 for(const item of data){
  const {id,book,page,latin,title,basis,family,key,code,rights,original,url,kind}=item
  assert.ok(Number.isSafeInteger(page)&&!pages.has(page))
  pages.add(page)
  const slug=page+'-'+book
  if(heldPages.has(page)){reject(item,heldPages.get(page));continue}
  if(already.has(id)){reject(item,'existing Eon plate');continue}
  if(unresolved.has(latin)){reject(item,'historical species concept needs review');continue}
  if(seen.has(id)||previous.has(id)&&previous.get(id).slug!==slug){
   reject(item,'another scan for this species');continue
  }
  const line=ancestors(id)
  assert.ok(ranks[id]===1&&latin===label(id)&&line.some(k=>ranks[k]===3&&label(k)===family))
  assert.ok(book==='raver'?[7898,7777,7878,7745].some(k=>line.includes(k)):line.includes(58023))
  assert.ok(kind==='jpg'||kind==='png')
  const common=(book==='raver'&&record(id)[1])||item.common||record(id)[1]||latin
  assert.ok(common.length<=80&&!/[\\<>\u0000-\u001f]/.test(common))
  const row={id,latin,display:common[0].toUpperCase()+common.slice(1),file:'page-'+page+'.'+kind,
   slug,proof:[latin,title,family,basis,key,code,rights,original],url}
  checkCommonsProof(row)
  commonsURL(row)
  rows.push(row)
  seen.add(id)
 }
 return {rows,reasons,skipped}
}
