// Join an explicitly supplied, openly licensed collection to the packaged
// taxonomy. No fuzzy matching, vernacular names or borrowed pictures.
import fs from 'node:fs'
import path from 'node:path'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {lilyMatches} from './museum-lilies.mjs'
import {walcottMatches} from './museum-walcott.mjs'
import {printMatches} from './museum-commons.mjs'
import {dutchMatches} from './museum-batava.mjs'
import {plantMatches} from './museum-flora.mjs'
import {taxonomy} from './taxonomy.mjs'
import {albums,albumIndex,nameLinks,checkSlug} from './museum-albums.mjs'

export function matches(album,dir,{useLinks=true}={}){
 assert.ok(albums.includes(album))
 const {n,ranks,label,record,path:lineage}=taxonomy()
 const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))
 const already=new Set(runInNewContext(fs.readFileSync('form-rules.js','utf8')+';Array.from(namedArt.keys())'))
 for(const line of fs.readFileSync('assets/museum/plates.tsv','utf8').trim().split(/\r?\n/))already.add(parseInt(line,10))
 // Linked names deliberately share a reviewed plate. A second collection
 // must not silently replace the link or count the same species twice.
 for(const line of fs.readFileSync('assets/museum/synonyms.tsv','utf8').trim().split(/\r?\n/))already.add(parseInt(line,10))
 for(const other of albums)if(other!==album)for(const id of albumIndex(other).keys())already.add(id)
 if(album==='lilies')return lilyMatches(dir,{ranks,label,path:lineage,record},already)
 if(album==='walcott')return walcottMatches(dir,{ranks,label,path:lineage,record},already,albumIndex(album))
 if(album==='commons')return printMatches(dir,{ranks,label,path:lineage,record},already,albumIndex(album))
 if(album==='batava')return dutchMatches(dir,{n,ranks,label,path:lineage,record},already)
 if(album==='flora')return plantMatches(dir,{n,ranks,label,path:lineage,record},already)
 const input=new Map(),reasons={},skipped=[]
 function skip(name,why){
  skipped.push({name,why})
  reasons[why]=(reasons[why]||0)+1
 }
 function add(row){
  const {latin,display,slug}=row
  assert.ok(!input.has(latin),'Ambiguous source name '+latin)
  assert.match(latin,/^[A-Z][a-z]+ [a-z][a-z-]+$/)
  checkSlug(album,slug)
  assert.ok(display&&display.length<=80&&!/[\\<>\u0000-\u001f]/.test(display),'Bad common name '+latin)
  input.set(latin,row)
 }
 if(album==='bird'){
  const pages=read('data/stickers.json'),dataset=read('data/species.json')
  assert.equal(dataset.version,pages.version)
  const links=new Map(pages.stickers.map(r=>[r.scientificName,r]))
  assert.equal(links.size,dataset.species.length)
  for(const r of dataset.species){
   const latin=r.scientificName,a=links.get(latin)
   const {order,family,genus}=r.taxonomy
   const file='stickers/'+order+'/'+family+'/'+latin.replace(' ','_')+'.webp'
   assert.ok(a&&a.file===file&&r.sticker.file===file&&a.en===r.names.en&&genus===latin.split(' ')[0]&&/^[A-Za-z]+$/.test(order+family),'Invalid source taxonomy '+latin)
   assert.equal(r.sticker.license,'CC-BY-4.0')
   if(!r.sticker.meetsQualityBar||/EX|\(PE/.test(r.conservation?.iucn)){skip(latin,'review conservation or artwork');continue}
   if(a.page)assert.match(a.page,/^https:\/\/birdalbum\.com\/birds\/[a-z0-9-]+\/$/)
   add({latin,display:a.en,slug:a.page?a.page.split('/')[4]:'-',file,family,order,genus,
    avibase:r.ids?.avibase,authority:r.authority,concept:r.taxonConcept,extinction:r.extinctionStatus})
  }
 }else if(album==='arcadia'){
  const page=fs.readFileSync(path.join(dir,'index.html'),'utf8')
  const block=page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
  assert.ok(block,'Missing Arcadia illustration metadata')
  for(const entry of JSON.parse(block[1])){
   const parsed=entry.caption.match(/^(.+) \(([A-Z][a-z]+ [a-z]+)\)$/)
   if(!parsed){skip(entry.caption,'no binomial');continue}
   const [,name,latin]=parsed
   const file=latin.replace(' ','-')+'-raster.webp'
   assert.equal(entry.license,'https://creativecommons.org/publicdomain/zero/1.0/')
   assert.equal(entry.creditText,'Arcadia Science')
   assert.equal(entry.contentUrl,'https://arcadia-science.github.io/organism-illustration-library/previews/'+file)
   const general=/^(Alga|Ciliate|Protist|Picoplankton|Flagellate|Choanoflagellate|Hydrozoan|Fungus|Nematode|Green alga|Intestinal parasite)$/
   add({slug:'-',display:general.test(name)?latin:name,latin,file})
  }
 }else{
  for(const [slug,key,,display,full] of read('catalog.json')){
   // A parenthesized subgenus is optional in a binomial. Never truncate
   // a subspecies, unidentified specimen or an unrecognized name.
   const latin=full.replace(/^([A-Z][a-z]+) \([A-Z][a-z]+\) ([a-z][a-z-]+)$/,'$1 $2')
   if(!/^[A-Z][a-z]+ [a-z][a-z-]+$/.test(latin)){skip(latin,'no binomial');continue}
   assert.equal(key,full.replaceAll(' ','_'))
   add({slug,display:display||latin,latin,file:key+'.webp'})
  }
 }
 const ids=new Map()
 for(let id=2;id<n;id++){
  if(ranks[id]!==1)continue
  const latin=label(id)
  if(!input.has(latin))continue
  const chain=lineage(id)
  if(!chain.includes(131567)||chain.includes(10239))continue
  if(album==='bird'&&!chain.includes(8782))continue
  if(album==='sea'&&(chain.includes(8782)||![33208,2763,2870,33090].some(k=>chain.includes(k))))continue
  if(album==='arcadia'&&!chain.includes(2759))continue
  ids.set(latin,ids.has(latin)?0:id)
 }
 const mapped=new Map()
 if(useLinks)for(const [id,entry] of nameLinks()){
  if(entry.album!==album)continue
  const direct=entry.alternate===entry.latin
  const clear=direct?entry.avibase&&ids.get(entry.latin)===id:!ids.has(entry.alternate)&&!ids.has(entry.latin)
  assert.ok(clear&&label(id)===entry.latin&&ranks[id]===1&&input.has(entry.alternate),'Stale name link '+entry.alternate)
  assert.ok(!mapped.has(entry.alternate),'Ambiguous alternate name '+entry.alternate)
  if(entry.avibase){
   const row=input.get(entry.alternate)
   assert.ok(row.avibase===entry.avibase&&row.authority===entry.authority&&row.concept==='same'&&!row.extinction,
    'Review changed bird name or taxon concept '+entry.alternate)
   assert.ok(lineage(id).includes(8782),'Outside the bird lineage '+entry.latin)
  }
  mapped.set(entry.alternate,entry)
  ids.set(entry.alternate,id)
 }
 const rows=[]
 for(const [latin,row] of input){
  const id=ids.get(latin)
  if(!id){skip(latin,id===0?'ambiguous':'no species in branch');continue}
  if(already.has(id)){skip(latin,'existing Eon plate');continue}
  if(album==='bird'){
   const path=lineage(id).slice(1).map(label)
   const proof=mapped.get(latin)
   const confirmed=proof?.avibase&&proof.accepted!=='-'
   if(!confirmed&&!path.includes(row.family)&&!(path.includes(row.order)&&path.includes(row.genus))){
    skip(latin,'check classification');continue
   }
  }
  rows.push({id,...row,latin:label(id),display:row.display===latin&&album==='arcadia'?label(id):row.display})
 }
 return {rows,skipped,reasons}
}
