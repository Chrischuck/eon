// Checked, independently loadable packs for open illustration collections.
// No network or image dependencies in the integrity audit. A pack is inert
// JSON with one canonical script wrapper for direct file:// use.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {checkLilyProof,lilySlug} from './museum-lilies.mjs'
import {checkWalcottProof,walcottSlug} from './museum-walcott.mjs'
import {checkCommonsProof,commonsSlug,commonsFigureKey} from './museum-commons.mjs'
import {checkDutchProof,batavaSlug} from './museum-batava.mjs'
import {checkPlantProof} from './museum-flora.mjs'

export const albums=['bird','arcadia','sea','flora','batava','commons','walcott','lilies']
export const onPaper=album=>album==='lilies'||album==='walcott'||album==='flora'||album==='batava'||album==='commons'
export const checkPrint=(album,row)=>album==='lilies'?checkLilyProof(row):
 album==='walcott'?checkWalcottProof(row):
 album==='commons'?checkCommonsProof(row):
 album==='batava'?checkDutchProof(row):checkPlantProof(row)
export function checkSlug(album,slug){
 if(album==='lilies'){lilySlug(slug);return}
 if(album==='walcott'){walcottSlug(slug);return}
 if(album==='commons'){commonsSlug(slug);return}
 if(album==='batava'){batavaSlug(slug);return}
 if(album==='flora'){
  assert.match(slug,/^s?\d{4}-(?:17[6-9]\d|18[0-8]\d)$/)
  const [plate,year]=slug.split('-'),n=Number(plate.slice(-4))
  assert.ok(n&&n<=(plate.startsWith('s')?180:3060)&&+year>=1761&&+year<=1883)
  return
 }
 // Sea Album preserves an optional parenthesized subgenus in its URLs.
 if(album==='sea'&&/^[a-z]+-\([a-z]+\)-[a-z][a-z-]*$/.test(slug))return
 assert.match(slug,/^(?:[a-z0-9]+(?:-[a-z0-9]+)*|-)$/)
}
// Supplemental bird links carry the original name and authority or the
// identifiers that resolve both binomials to one GBIF species.
export function birdEvidence(){
 const file='assets/museum/bird-names.tsv',links=new Map()
 if(!fs.existsSync(file))return links
 const sources=new Set(),acceptedIds=new Set(),concepts=new Set()
 for(const line of fs.readFileSync(file,'utf8').trim().split(/\r?\n/)){
  const [id,latin,alternate,avibase,authority,protonym,reason,left,right,accepted,...extra]=line.split('\t')
  assert.ok(!extra.length&&!links.has(+id)&&!sources.has(alternate)&&!concepts.has(avibase),'Duplicate bird link '+id)
  assert.match(id,/^[1-9]\d{0,6}$/)
  assert.match(avibase,/^avibase-[0-9A-F]{8}$/)
  for(const name of [latin,alternate])assert.match(name,/^[A-Z][a-z-]+ [a-z-]+$/)
  assert.ok(authority.length<=160&&/\d{4}/.test(authority)&&!/[<>]/.test(authority),'Bad authority '+id)
  if(protonym!=='-')assert.match(protonym,/^[A-Z][a-z-]+ [a-z-]+$/)
  if(reason==='protonym'){
   assert.ok(protonym!=='-'&&left==='-'&&right==='-'&&accepted==='-','Missing original name '+id)
  }else{
   assert.ok(['name+gbif','authority+gbif'].includes(reason)&&!acceptedIds.has(accepted),'Invalid name evidence '+id)
   for(const key of [left,right,accepted])assert.match(key,/^[1-9]\d{0,11}$/)
   assert.ok(accepted===left||accepted===right,'Unconfirmed accepted species '+id)
   acceptedIds.add(accepted)
  }
  concepts.add(avibase);sources.add(alternate)
  links.set(+id,{album:'bird',latin,alternate,avibase,authority,protonym,reason,accepted})
 }
 return links
}
export function nameLinks(){
 const file='assets/museum/album-names.tsv'
 const rows=birdEvidence()
 if(!fs.existsSync(file))return rows
 for(const line of fs.readFileSync(file,'utf8').trim().split(/\r?\n/)){
  const [album,id,latin,alternate,...more]=line.split('\t')
  assert.ok(!more.length&&albums.includes(album)&&!rows.has(+id)&&latin!==alternate,'Invalid synonym '+id)
  assert.match(id,/^[1-9]\d{0,6}$/)
  for(const name of [latin,alternate])assert.match(name,/^[A-Z][a-z]+ [a-z]+$/)
  rows.set(+id,{album,latin,alternate})
 }
 return rows
}
export const root='assets/museum/albums'
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const part=id=>Number(id)%128
export const serialize=images=>'Object.assign(museumLocal,'+JSON.stringify(images)+');\n'
export function albumIndex(album){
 assert.ok(albums.includes(album))
 const file=root+'/'+album+'/manifest.tsv'
 const rows=new Map()
 if(!fs.existsSync(file))return rows
 for(const line of fs.readFileSync(file,'utf8').trimEnd().split(/\r?\n/)){
  const [id,latin,display,slug,hash,...extra]=line.split('\t')
  assert.match(id,/^[1-9]\d{0,6}$/)
  assert.ok(!extra.length&&!rows.has(+id)&&display&&display.length<=80&&!/[\\<>\u0000-\u001f]/.test(display),'Invalid album entry '+id)
  assert.match(latin,/^[A-Z][a-z]+ [a-z][a-z-]+$/)
  checkSlug(album,slug)
  assert.match(hash,/^[a-f0-9]{64}$/)
  rows.set(+id,{album,id:+id,latin,display,slug,hash})
 }
 if(onPaper(album)){
  const checked=new Set(),plates=new Set()
  for(const line of fs.readFileSync(root+'/'+album+'/records.tsv','utf8').trimEnd().split(/\r?\n/)){
   const [id,slug,...proof]=line.split('\t')
   const row=rows.get(+id),plate=album==='commons'?commonsFigureKey(slug):slug.split('-')[0]
   assert.ok(row&&row.slug===slug&&String(row.id)===id&&!checked.has(row.id)&&!plates.has(plate),'Mismatched print '+id)
   row.proof=proof
   checkPrint(album,row)
   checked.add(row.id);plates.add(plate)
  }
  assert.equal(checked.size,rows.size,'Missing print identifications')
 }
 return rows
}
// Proofs load one collection at a time. Full builds also check for repeated
// identifiers and images across collections.
export function *readPacks(only){
 assert.ok(only===undefined||albums.includes(only),'Unknown album '+only)
 const seen=new Set(),ids=new Set()
 for(const album of only?[only]:albums){
  const dir=root+'/'+album
  if(!fs.existsSync(dir))continue
  const pending=albumIndex(album)
  const files=fs.readdirSync(dir).filter(f=>!f.startsWith('.')&&f!=='manifest.tsv'&&!(onPaper(album)&&f==='records.tsv')).sort()
  for(const file of files){
   const bucket=parseInt(file,10)
   assert.ok(bucket>=0&&bucket<128&&file===bucket+'.js','Unexpected pack '+file)
   const text=fs.readFileSync(dir+'/'+file,'utf8')
   const images=JSON.parse(text.slice('Object.assign(museumLocal,'.length,-3))
   assert.ok(Object.keys(images).length&&text===serialize(images),'Invalid pack '+file)
   for(const [key,value] of Object.entries(images)){
    const row=pending.get(+key)
    assert.ok(row&&key===String(row.id)&&bucket===part(key)&&!ids.has(+key),'Wrong image in pack '+key)
    const bytes=Buffer.from(value,'base64')
    assert.ok(value===bytes.toString('base64')&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.readUInt32LE(4)===bytes.length-8&&bytes.toString('ascii',8,12)==='WEBP'&&sha(bytes)===row.hash,'Corrupt image '+key)
    assert.ok(!seen.has(row.hash),'Repeated illustration '+key)
    seen.add(row.hash);ids.add(row.id);pending.delete(row.id)
   }
   yield {album,bucket,images}
  }
  assert.equal(pending.size,0,'Missing '+pending.size+' images from '+album)
 }
}
