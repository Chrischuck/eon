// The original prints and the enhanced editions have separate credits.
// Keep each thumbnail coupled to its edition and reviewed scientific name.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const reviewed=new Map()
const name=/^[A-Z][a-z]+ [a-z][a-z-]+$/,ipni=/^\d+-\d+$/
const ledger=fs.readFileSync(new URL('./lilies-reviewed.tsv',import.meta.url),'utf8')
const pages=new Set()
for(const line of ledger.trimEnd().split(/\r?\n/)){
 const [key,slug,latin,...proof]=line.split('\t')
 const [family,accepted,printed,earlier,original,hash,width,title]=proof
 const [,page,edition]=/^([1-9]\d{4,9})-lilies-([1-8]|enhanced)$/.exec(slug)||[]
 assert.ok(page&&!pages.has(page)&&proof.length===8&&!reviewed.has(slug))
 assert.match(key,/^[1-9]\d{0,6}$/)
 assert.match(latin,name)
 assert.match(family,/^[A-Z][a-z]+aceae$/)
 assert.match(accepted,ipni)
 if(printed==='-')assert.equal(earlier,'-')
 else{
  assert.match(printed,name)
  assert.ok(printed!==latin&&earlier!==accepted)
  assert.match(earlier,ipni)
 }
 assert.match(original,/^[a-f0-9]{40}$/)
 assert.match(hash,/^[a-f0-9]{64}$/)
 assert.ok(width==='500'||width==='1280')
 assert.ok(title.length<180&&!/[<>?#\\/|\u0000-\u001f]/.test(title))
 if(edition==='enhanced'){
  assert.match(title,/^Illustration from Les liliacées by Pierre Joseph Redouté \(1759-1840\)\. Digitally enhanced by rawpixel-com [1-9]\d{0,2}\.jpg$/)
 }else assert.ok(title.startsWith(latin)&&/\.(?:jpg|png)$/.test(title))
 pages.add(page)
 reviewed.set(slug,{id:+key,latin,proof})
}

export function lilySlug(slug){
 assert.ok(reviewed.has(slug),'Unreviewed Redouté file '+slug)
}
export function checkLilyProof(row){
 lilySlug(row.slug)
 const {id,latin,proof}=reviewed.get(row.slug)
 assert.ok(row.id===id&&row.latin===latin,'Unverified species '+row.slug)
 assert.deepEqual(row.proof,proof,'Changed print or source '+row.slug)
}
export function lilyURL(row){
 checkLilyProof(row)
 const [, , , , , ,width,title]=row.proof
 const file=title.replaceAll(' ','_')
 const url=new URL(row.url),parts=decodeURIComponent(url.pathname).split('/')
 assert.ok(url.origin==='https://thumb.wikimedia.org'&&!url.username&&!url.password&&!url.search&&!url.hash)
 assert.ok(parts.length===8&&parts.slice(0,4).join('/')==='/wikipedia/commons/thumb')
 assert.ok(/^[a-f0-9]{2}$/.test(parts[5])&&parts[4]===parts[5][0])
 assert.equal(parts[6],file)
 assert.equal(parts[7],width+'px-'+file)
 return url.href
}
export function lilyMatches(dir,{ranks,label,path:ancestry,record},already){
 const entries=JSON.parse(fs.readFileSync(path.join(dir,'metadata.json'),'utf8'))
 const used=new Set(),rows=[]
 for(const {id,slug,latin,proof,url} of entries){
  const row={id,slug,latin,proof,url}
  lilyURL(row)
  const ids=ancestry(id)
  assert.ok(!used.has(id)&&!already.has(id)&&ranks[id]===1&&label(id)===latin&&ids.includes(58023))
  assert.deepEqual(ids.filter(k=>ranks[k]===2).map(label),[latin.split(' ')[0]])
  assert.deepEqual(ids.filter(k=>ranks[k]===3).map(label),[proof[0]])
  const file=slug.split('-')[0]+(proof[7].endsWith('.png')?'.png':'.jpg')
  const display=record(id)[1]||latin
  rows.push({...row,file,display:display[0].toUpperCase()+display.slice(1)})
  used.add(id)
 }
 assert.equal(rows.length,reviewed.size,'Missing Redouté metadata')
 return {rows,reasons:{},skipped:[]}
}

export function lilyCredits(){
 const lines=['# Les Liliacées in Eon','',
  'Pierre-Joseph Redouté illustrated [*Les Liliacées*](https://www.biodiversitylibrary.org/bibliography/537). Each file link below opens the original scan and its credits on Wikimedia Commons. The plant names link to Kew’s Plants of the World Online.','',
  'Eon cropped the illustrations, removed paper and captions, adjusted tones and resized the cutouts for display on the museum’s dark background.','',
  'Rawpixel digitally enhanced the files marked **Rawpixel**. These editions and Eon’s individual adaptations of them are available under [Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The other rows use public-domain scans from the numbered volumes.','',
  '| Species | Earlier name on plate | Original file | Edition and rights |','| --- | --- | --- | --- |']
 const taxon=(name,key)=>'[*'+name+'*](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'+key+')'
 for(const [slug,{latin,proof}] of [...reviewed].sort((a,b)=>a[1].latin<b[1].latin?-1:1)){
  const [page,,edition]=slug.split('-'),[,accepted,printed,earlier]=proof
  const name=printed==='-'?'—':taxon(printed,earlier)
  const source='[Commons '+page+'](https://commons.wikimedia.org/?curid='+page+')'
  const rights=edition==='enhanced'?'Rawpixel · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)':'Vol. '+edition+' · Public domain'
  lines.push('| '+[taxon(latin,accepted),name,source,rights].join(' | ')+' |')
 }
 return lines.join('\n')+'\n'
}
