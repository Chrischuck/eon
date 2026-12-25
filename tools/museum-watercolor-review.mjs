// Private comparisons of enclosed light areas in Smithsonian watercolors.
// The crop on the left is the source JPEG. The right uses the same scale
// with the final mask on a dark mount. No live assets or approvals change.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {albumIndex,sha} from './museum-albums.mjs'
import {openingProofs} from './museum-opening-proofs.mjs'
import {cutPrint} from './museum-matte.mjs'
import {reviewedWalcott,walcottSlug} from './museum-walcott.mjs'

const [dir,out,...args]=process.argv.slice(2)
const ids=args.filter(a=>!a.startsWith('--min='))
const limits=args.filter(a=>a.startsWith('--min='))
const min=limits.length?Number(limits[0].slice(6)):90
assert.ok(dir&&out&&limits.length<=1&&Number.isSafeInteger(min)&&min>0&&
 ids.every(id=>/^[1-9]\d{0,6}$/.test(id))&&new Set(ids).size===ids.length,
 'Usage: node tools/museum-watercolor-review.mjs scan-directory output-directory [--min=90] [taxon ...]')
const index=albumIndex('walcott')
const rows=ids.length?ids.map(id=>index.get(+id)):Array.from(index.values())
assert.ok(rows.length&&rows.every(Boolean),'Expected a Walcott species ID')
fs.mkdirSync(out,{recursive:true})

const proofs=openingProofs(out)
for(const row of rows){
 const {id,slug}=row,file=path.join(dir,walcottSlug(slug).image+'.jpg')
 const bytes=fs.readFileSync(file)
 assert.equal(sha(bytes),reviewedWalcott(row),'Wrong scan for '+slug)
 const {data,info}=await sharp(bytes).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width:w,height:h}=info
 const view=proofs.scan(row,data,w,h)
 cutPrint(data,w,h,'walcott',row,{
  opening(pixels,opened){
   if(opened||pixels.length>=min)view.opening(pixels,opened)
  },
  mask:view.mask
 })
 await view.draw()
}
console.log({paintings:rows.length,...await proofs.finish()})
