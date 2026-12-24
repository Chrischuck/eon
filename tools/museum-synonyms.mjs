// Build a small, inspectable crosswalk from a public NCBI names.dmp.
// No guesses from related names. Accept a documented synonym only when it
// identifies a single stable taxon in this snapshot. Changed epithets need
// individual review in addition to the NCBI name record.
import fs from 'node:fs'
import path from 'node:path'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
import {matches} from './museum-match.mjs'
import {albums,albumIndex} from './museum-albums.mjs'
import {taxonomy} from './taxonomy.mjs'

const [, ,names,base]=process.argv
assert.ok(names&&base,'Usage: node tools/museum-synonyms.mjs names.dmp input-directory > links.tsv')
const {ranks,path:chain,label}=taxonomy()
const candidates=new Map(),albumsById=new Map()
const routes={bird:'huashu',sea:fs.existsSync(path.join(base,'sea-detail','catalog.json'))?'sea-detail':'sea',arcadia:'arcadia'}
const birdData=JSON.parse(fs.readFileSync(path.join(base,routes.bird,'data/species.json'),'utf8'))
const birds=new Map(birdData.species.map(r=>[r.scientificName,r]))
for(const album of albums){
 for(const row of albumIndex(album).values())albumsById.set(row.id,album)
 if(!routes[album])continue
 const result=matches(album,path.join(base,routes[album]),{useLinks:false})
 for(const {name,why} of result.skipped){
  if(why==='no species in branch'&&!candidates.has(name))candidates.set(name,{album,synonyms:[],conflict:false})
 }
}
const lines=createInterface({input:fs.createReadStream(names),crlfDelay:Infinity})
for await(const line of lines){
 const [key,name,,type]=line.split('\t|\t')
 const target=candidates.get(name)
 if(!target)continue
 if(type==='synonym\t|')target.synonyms.push(Number(key))
 if(type==='scientific name\t|'||type==='includes\t|')target.conflict=true
}
const sameRoot=name=>name.split(' ')[1].replace(/(us|um|a|is|e)$/,'')
// The synonym, species ID and indexed name must all still agree. Never
// generalize these reviewed spelling changes to a genus-wide match.
const reviewedNames=new Set([
 '94948|Pomatomus saltator|Pomatomus saltatrix',
 '161932|Otaria flavescens|Otaria byronia',
 '3361694|Trachyrhamphus bicoractatus|Trachyrhamphus bicoarctatus',
 '303726|Nelusetta ayraudi|Nelusetta ayraud',
 '82763|Idotea baltica|Idotea balthica',
 '5741|Giardia duodenalis|Giardia intestinalis'
])
// The NCBI synonym table puts Wilson's two Kauaʻi names under one
// ID. The 1890 bird instead has the replacement name given by Pratt.
// https://americanornithology.org/wp-content/uploads/2020/02/2015-C.pdf#page=7
const choices=new Map()
for(const [alternate,{album,synonyms,conflict}] of candidates){
 if(conflict||synonyms.length!==1)continue
 const amakihi=album==='bird'&&alternate==='Chlorodrepanis stejnegeri'
 if(amakihi){
  assert.equal(synonyms[0],3036909)
  assert.equal(birds.get(alternate).ids.avibase,'avibase-5305B509')
  assert.equal(label(570635),'Hemignathus kauaiensis')
 }
 const id=amakihi?570635:synonyms[0]
 if(ranks[id]!==1||albumsById.has(id)&&albumsById.get(id)!==album)continue
 const local=label(id)
 if(!/^[A-Z][a-z]+ [a-z]+$/.test(local)||local===alternate)continue
 if(!amakihi&&sameRoot(local)!==sameRoot(alternate)&&!reviewedNames.has([id,local,alternate].join('|')))continue
 const ids=chain(id)
 if(!ids.includes(131567)||ids.includes(10239))continue
 if(album==='bird'){
  const bird=birds.get(alternate)
  if(!bird||bird.taxonConcept!=='same'||!ids.includes(8782)||!ids.map(label).includes(bird.taxonomy.family))continue
 }else if(album==='sea'){
  if(ids.includes(8782)||![33208,2763,2870,33090].some(k=>ids.includes(k)))continue
 }else if(!ids.includes(2759))continue
 // Hold collisions within a collection. Prefer Arcadia over Sea Album for
 // a shared species only when both are still unpublished.
 const old=choices.get(id)
 if(!old)choices.set(id,{album,local,alternate})
 else if(old.album===album)old.ambiguous=true
}
const direct=new Map()
for(const [album,folder] of Object.entries(routes))for(const row of matches(album,path.join(base,folder),{useLinks:false}).rows)direct.set(row.id,album)
for(const [id,{album,local,alternate,ambiguous}] of [...choices].sort((a,b)=>a[0]-b[0])){
 if(ambiguous||direct.has(id))continue
 console.log([album,id,local,alternate].join('\t'))
}
