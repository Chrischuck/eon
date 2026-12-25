// Preserve just the flagged cutouts before the importer discards its temporary
// build. Inspection is local. Nothing here can approve a pair or change a pack.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

export function savePrintComparisons(pairs,prepared,work,album){
 assert.match(album,/^[a-z]+$/)
 const byImage=new Map()
 for(const row of prepared.values())byImage.set(row.hash+' '+row.latin,row)
 fs.mkdirSync('sources',{recursive:true})
 const dir=fs.mkdtempSync('sources/'+album+'-compare-')
 const saved=new Set()
 const subject=({hash,name})=>{
  const row=byImage.get(hash+' '+name)
  assert.ok(row&&Number.isSafeInteger(row.id)&&row.id>0)
  const {id,latin,slug}=row
  if(!saved.has(id)){
   const bytes=fs.readFileSync(work+'/'+id+'.webp')
   assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,'Changed drawing '+id)
   fs.writeFileSync(dir+'/'+id+'.webp',bytes,{flag:'wx'})
   saved.add(id)
  }
  return {id,latin,slug,hash}
 }
 const reviews=pairs.map(({a,b,distance})=>({left:subject(a),right:subject(b),distance}))
 const card=({id,latin,slug,hash})=>`<figure>
  <img loading="lazy" src="${id}.webp" alt="${escape(latin)}">
  <figcaption><i>${escape(latin)}</i> · ${id}<br>${escape(slug)}<br><code>${hash}</code></figcaption>
 </figure>`
 const body=reviews.map(({left,right},i)=>`<h2>Pair ${i+1}</h2><section>${card(left)}${card(right)}</section>`).join('\n')
 const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Eon · Compare museum plates</title>
<style>
 :root{color-scheme:dark;background:#070e18;color:#e8eef5;font:16px/1.5 system-ui}
 main{margin:auto;max-width:1120px;padding:2vw}h1{font:700 2rem Georgia}h2{font-size:1rem;color:#ffca72}
 section{display:grid;grid-template-columns:1fr 1fr;gap:2vw}figure{min-width:0;margin:0}
 img{display:block;width:100%;aspect-ratio:1;object-fit:contain;border-radius:18px;background:radial-gradient(ellipse at 50% 41%,#233345 0%,#142130 43%,#09131f 80%)}
 figcaption{overflow-wrap:anywhere;color:#b8c9dd;margin:8px 0}i{color:#fff}code{font-size:.8em}
</style><main><h1>Compare museum plates</h1>
<p>Import paused. Check the original labels, markings and outlines of each pair. The numbers below each plate identify the species, source figure and exact file.</p>
${body}</main></html>`
 fs.writeFileSync(dir+'/pairs.json',JSON.stringify(reviews,null,2)+'\n')
 fs.writeFileSync(dir+'/index.html',html)
 return dir+'/index.html'
}
