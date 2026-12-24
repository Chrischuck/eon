// Smithsonian American Art Museum, gift of Mary Vaux Walcott. Keep the
// printed label, current accepted name and the exact image version together.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

export function walcottSlug(slug){
 const m=/^(1970\.355\.[1-9]\d{0,3})-([1-3])-([1-9]\d{3,6})$/.exec(slug)
 assert.ok(m,'Invalid SAAM accession or image version')
 return {accession:m[1],image:'SAAM-'+m[1]+'_'+m[2],artwork:m[3]}
}

export function checkWalcottProof({slug,latin,proof}){
 const {image}=walcottSlug(slug)
 const [printed,title,family,basis,key,code,rights,media,printedKey]=proof
 assert.equal(proof.length,9)
 assert.match(printed,/^[A-Z][a-z]+ [a-z][a-z-]+$/)
 assert.match(latin,/^[A-Z][a-z]+ [a-z][a-z-]+$/)
 assert.ok(title.length<=160&&(title===printed||(
  /^[A-Za-z '’-]+ \([A-Z][a-z]+ [a-z][a-z-]+\)$/.test(title)&&title.endsWith(' ('+printed+')')
  ))&&!/\b(?:hybrid|mixed|group|and|detail|species)\b/i.test(title),'Uncertain plant label')
 assert.match(family,/^[A-Z][a-z]+aceae$/)
 assert.match(key,/^\d+-\d+$/)
 assert.match(printedKey,/^\d+-\d+$/)
 assert.ok(basis==='accepted'&&printed===latin&&key===printedKey||
  basis==='homotypic'&&printed!==latin&&key!==printedKey,'Inconsistent Kew name link')
 assert.match(code,/^(?:-|[A-Z]{2,8}[0-9]{0,3})$/)
 assert.equal(rights,'CC0')
 assert.equal(image,media)
}

// A full botanical name can identify the intended homonym. Keep both
// the numbered plate and the zero-based scan of its written account.
let accounts
export function walcottAccount({slug,proof}){
 if(!accounts){
  accounts=new Map()
  const pages=new Set()
  const file=new URL('./walcott-labels.tsv',import.meta.url)
  for(const line of fs.readFileSync(file,'utf8').trimEnd().split(/\r?\n/)){
   const [object,plate,leaf,name,author,short,key,...extra]=line.split('\t')
   assert.match(object,/^1970\.355\.[1-9]\d{0,3}$/)
   assert.ok(Number.isInteger(+plate)&&+plate>=1&&+plate<=400)
   assert.ok(Number.isInteger(+leaf)&&+leaf>=1&&+leaf<=279)
   assert.ok(!accounts.has(object)&&!pages.has(+plate)&&author&&short&&!extra.length,
    'Repeated or incomplete Walcott account '+plate)
   pages.add(+plate)
   accounts.set(object,{name,key,page:[+plate,+leaf]})
  }
 }
 const record=accounts.get(walcottSlug(slug).accession)
 if(!record)return null
 assert.ok(record.name===proof[0]&&record.key===proof[8],'Different plant in Walcott account '+slug)
 return record.page
}

export function walcottURL(row){
 checkWalcottProof(row)
 return 'https://ids.si.edu/ids/deliveryService?id='+walcottSlug(row.slug).image+'&max=800'
}


// A catalog match alone cannot distinguish a clean specimen from a scan
// with a mount, signature or another plant. Only import the inspected file.
let reviews
export function reviewedWalcott(row){
 if(!reviews){
  reviews=new Map()
  const file=new URL('./walcott-reviewed.tsv',import.meta.url)
  for(const line of fs.readFileSync(file,'utf8').trimEnd().split(/\r?\n/)){
   const [id,slug,hash,...tail]=line.split('\t')
   assert.match(id,/^[1-9]\d{0,6}$/)
   walcottSlug(slug)
   assert.match(hash,/^[0-9a-f]{64}$/)
   assert.ok(!tail.length&&!reviews.has(slug),'Repeated reviewed painting '+slug)
   reviews.set(slug,[+id,hash])
  }
 }
 const review=reviews.get(row.slug)
 if(!review)return null
 assert.equal(row.id,review[0],'Reassigned watercolor '+row.slug)
 return review[1]
}

const held=new Map([
 ['1970.355.9',"dark shading behind the orchid"],
 ['1970.355.109',"uneven wash obscures the bells"],
 ['1970.355.211',"violets on the sheet with the Dutchman’s breeches"],
 ['1970.355.321',"round leaflets inconsistent with herbarium species descriptions"],
 ['1970.355.601',"second plant and fold across the stems"]
])

export function walcottMatches(dir,{ranks,label,path:ancestors,record},already,previous){
 const metadata=JSON.parse(fs.readFileSync(path.join(dir,'metadata.json'),'utf8'))
 const rows=[],reasons={},skipped=[],seen=new Set(),sources=new Set()
 for(const item of metadata){
  const {id,latin,accession,media,artwork,title,name,family,basis,key,code,printedKey}=item
  const slug=accession+'-'+media.slice(-1)+'-'+artwork
  assert.ok(!sources.has(accession)&&Number.isSafeInteger(id)&&walcottSlug(slug).image===media)
  sources.add(accession)
  const reason=already.has(id)?'existing Eon plate':held.get(accession)||
   (seen.has(id)||previous.has(id)&&previous.get(id).slug!==slug?'another painting of this species':'')
  if(reason){
   reasons[reason]=(reasons[reason]||0)+1
   skipped.push({name:latin,accession,why:reason})
   continue
  }
  const line=ancestors(id)
  assert.ok(ranks[id]===1&&latin===label(id)&&line.includes(58023)&&
   line.some(i=>ranks[i]===3&&label(i)===family)&&
   line.some(i=>ranks[i]===2&&label(i)===latin.split(' ')[0]),'Unexpected lineage for '+latin)
  const common=item.common||record(id)[1]||latin
  assert.ok(common.length<=80&&!/[\\<>\u0000-\u001f]/.test(common))
  const row={id,latin,display:common[0].toUpperCase()+common.slice(1),slug,file:media+'.jpg',
   proof:[name,title,family,basis,key,code,'CC0',media,printedKey]}
  checkWalcottProof(row)
  rows.push(row)
  seen.add(id)
 }
 return {rows,reasons,skipped}
}
