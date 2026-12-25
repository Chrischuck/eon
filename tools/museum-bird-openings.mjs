// A sticker rim can also fill the space enclosed by curled toes or
// overlapping feathers. Never make a bird transparent based on color alone.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {whiteIslands,clearOpenings} from './museum-openings.mjs'

export const regionKey=({x0,y0,x1,y1,area})=>[x0,y0,x1,y1,area].join(',')
export const birdDigest=data=>createHash('sha256').update(data).digest('hex')
export const birdCandidates=(data,info)=>whiteIslands(data,info).filter(o=>
 o.white>=o.area*.46&&o.pure>=o.area*.30&&o.pure>=7)

export function birdReviews(tsv=fs.readFileSync(new URL('./bird-openings.tsv',import.meta.url),'utf8')){
 const rows=new Map()
 let prior=0
 for(const line of tsv.trimEnd().split(/\r?\n/)){
  const [id,digest,...regions]=line.split('\t')
  assert.ok(/^[1-9]\d{0,6}$/.test(id)&&+id>prior,'Expected sorted, unique bird IDs')
  assert.match(digest,/^[a-f0-9]{64}$/)
  assert.ok(regions.length&&new Set(regions).size===regions.length,'Missing or duplicate opening for '+id)
  for(const key of regions){
   assert.match(key,/^(?:0|[1-9]\d{0,2})(?:,(?:0|[1-9]\d{0,2})){3},[1-9]\d{0,5}$/)
   const [l,t,r,b,area]=key.split(',').map(Number)
   assert.ok(l<=r&&t<=b&&r<535&&b<535&&area<=(r-l+1)*(b-t+1),'Invalid opening for '+id)
  }
  rows.set(+id,{digest,regions})
  prior=+id
 }
 return rows
}

export function clearBirdOpenings(data,info,review){
 if(!review)return 0
 // Check the actual normalized pixels, including the alpha channel, after
 // rim removal. A different source or preprocessing requires fresh review.
 assert.equal(birdDigest(data),review.digest,'Bird illustration has changed since review')
 const allowed=new Set(review.regions),found=birdCandidates(data,info).filter(o=>allowed.has(regionKey(o)))
 assert.equal(new Set(found.map(regionKey)).size,allowed.size,'Missing reviewed opening')
 assert.equal(found.length,allowed.size,'Ambiguous reviewed opening')
 return clearOpenings(data,info,found)
}
