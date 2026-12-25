// In a dense engraving, stems can surround hundreds of small islands of
// blank paper. Keep this opt-in. Pale petals and unpainted areas can have
// identical colors even within one print.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {checkSlug,sha} from './museum-albums.mjs'
import {commonsSlug,magazinePrint} from './museum-commons.mjs'

export const collections=['flora','batava','lilies','commons']

// Only full botanical pages use these coordinates. A shell, insect or
// fish on a shared sheet has a separately checked crop and origin.
function checkBotanical(slug){
 const book=commonsSlug(slug).split('-')[0]
 assert.ok(['curtis','bateman','blanco','kohler','hartinger','thome','edwards','plantarum',
  'japonica','lindman','lindenia','sowerby','masclef','wallich','sylva'].includes(book),
  'Expected a botanical engraving, received '+slug)
}

export function engravingSource(album,row){
 const {slug,proof}=row,plate=slug.split('-')[0]
 if(album==='commons'){
  checkBotanical(slug)
  const scan=magazinePrint(row)
  const ext=/\.png$/i.test(proof[1])?'.png':'.jpg'
  return {file:(scan?'magazine-':'page-')+plate+ext,scan}
 }
 if(album==='flora')return {file:'floradanica_'+plate.toUpperCase()+'.jpg'}
 if(album==='batava')return {file:'kb-'+plate+'.jpg'}
 assert.equal(album,'lilies')
 return {file:plate+(proof[7].endsWith('.png')?'.png':'.jpg')}
}

export function protectedBox(field){
 const coords=field.split(',').map(Number)
 const [l,t,r,b]=coords
 assert.ok(coords.length===4&&coords.every(Number.isInteger)&&field===coords.join(',')&&
  l>=0&&l<r&&r<=100&&t>=0&&t<b&&b<=100,'Invalid engraving bounds '+field)
 return coords
}

// Pin one piece of paper by its first pixel in scan order and area.
export function openingPin(field){
 assert.ok(/^(?:0|[1-9]\d{0,3}),(?:0|[1-9]\d{0,3}),[1-9]\d{0,6}$/.test(field),
  'Invalid engraving pin '+field)
 return field
}

export function openingKey(pixels,w){
 return [pixels[0]%w,Math.floor(pixels[0]/w),pixels.length].join(',')
}

export function readEngravings(text=fs.readFileSync(new URL('./engraving-gaps.tsv',import.meta.url),'utf8')){
 const result=new Map()
 let prior=0
 for(const line of text.trimEnd().split(/\r?\n/)){
  const [id,album,slug,source,min,count,area,digest,...fields]=line.split('\t')
  assert.ok(collections.includes(album),'Unknown engraving collection')
  checkSlug(album,slug)
  if(album==='commons')checkBotanical(slug)
  assert.ok([id,min,count,area].every(v=>/^[1-9]\d{0,6}$/.test(v))&&+min*+count<=+area,
   'Invalid engraving dimensions for '+slug)
  assert.ok(+id>prior&&!result.has(slug),'Duplicate or unsorted engraving '+slug)
  assert.ok([source,digest].every(v=>/^[0-9a-f]{64}$/.test(v)),'Invalid engraving digest for '+slug)
  const boxes=[],pins=[]
  for(const field of fields){
   if(field.startsWith('+'))pins.push(openingPin(field.slice(1)))
   else boxes.push(protectedBox(field))
  }
  assert.ok(!pins.length||boxes.length&&pins.length<=+count,'Expected protected engraving for pins')
  assert.equal(new Set(boxes.map(String)).size,boxes.length,'Repeated engraving bounds for '+slug)
  assert.equal(new Set(pins).size,pins.length,'Repeated engraving pin for '+slug)
  result.set(slug,{id:+id,album,slug,source,min:+min,count:+count,area:+area,digest,boxes,pins})
  prior=+id
 }
 return result
}

export const engravingGaps=readEngravings()

export function checkedEngraving(album,row,source){
 const entry=engravingGaps.get(row.slug)
 if(entry){
  assert.ok(row.id===entry.id&&album===entry.album,'Reassigned engraving '+row.slug)
  if(source!==undefined)assert.equal(source,entry.source,'Changed engraving source '+row.slug)
 }
 return entry
}

// Protected areas win on overlap unless an exact pin matches the opening.
// Its first pixel and area give each opening a reproducible signature. A shift
// of one pixel or a change in the importer's segmentation stops the build.
export function engravingPass({min,boxes,pins=[]},w,h){
 const gaps=[],pending=new Set(pins)
 assert.equal(pending.size,pins.length,'Repeated engraving pin')
 let area=0
 const keep=boxes.map(([l,t,r,b])=>[l*.01*w,t*.01*h,r*.01*w,b*.01*h])
 return {
  open(pixels){
   if(pixels.length<min)return false
   if(keep.length){
    let l=w,r=0,t=h,b=0
    for(const p of pixels){
     const x=p%w,y=(p-x)/w
     if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
    }
    if(keep.some(([x0,y0,x1,y1])=>r>=x0&&l<=x1&&b>=y0&&t<=y1)&&
       !pending.delete(openingKey(pixels,w)))return false
   }
   gaps.push(openingKey(pixels,w))
   area+=pixels.length
   return true
  },
  summary(){
   if(pending.size)assert.fail('Unmatched engraving pin '+pending.values().next().value)
   return {count:gaps.length,area,digest:sha(gaps.join(';'))}
  },
  verify({count,area,digest,slug}){
   assert.deepEqual(this.summary(),{count,area,digest},'Changed engraving openings in '+slug)
  }
 }
}
