// Produce the Pages artifact from the same checked-in indexes used offline.
// Only the generated folder is published. No raw inputs or server are needed.
import fs from 'node:fs'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {readMapPacks} from './map-packs.mjs'
import {readPaintings} from './museum-art.mjs'
import {albums,root as albumRoot,readPacks} from './museum-albums.mjs'
import {splitCatalog} from './pages-catalog.mjs'
import {packMotion,unpackMotion} from './motion-codec.mjs'
import {packMuseum,unpackMuseum} from './museum-codec.mjs'

import {sheets,gridSize,tileBox} from './museum-sheets.mjs'
const read=name=>fs.readFileSync(name,'utf8')
const json=JSON.stringify
const input=read('index.html')
const scripts=[...input.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1])
const fonts=['manrope.woff2','display.woff2','manrope.LICENSE','display.LICENSE']
const assets=[...fonts,'cloud.png','blue-marble.jpg','core.wasm',...sheets.map(s=>s+'.png')]
const paintings=readPaintings()
const hash=createHash('sha256')
// Only a retired build needs the small release locator. Match species keys
// to the taxonomy and search format that produced the tab's own WASM tables.
const taxonomy=createHash('sha256')
const catalogInputs=new Set(['catalog.js','catalog-names-0.js','catalog-names-1.js',
 'assets/core.wasm','database.js','tools/pages-catalog.mjs'])
hash.update(json(paintings))
for(const album of albums){
 const manifest=albumRoot+'/'+album+'/manifest.tsv'
 if(fs.existsSync(manifest))hash.update(fs.readFileSync(manifest))
}
for(const path of ['index.html','style.css',...scripts,...assets.map(f=>'assets/'+f),
 'tools/pages.mjs','tools/museum-sheets.mjs','tools/motion-codec.mjs','tools/museum-codec.mjs','tools/map-packs.mjs','tools/pages-catalog.mjs','tools/pages-sw.js','tools/pages-request.js']){
 const data=fs.readFileSync(path)
 hash.update(data)
 if(catalogInputs.delete(path))taxonomy.update(data)
}
assert.equal(catalogInputs.size,0,'Missing input in catalog compatibility check')
const base='v'+hash.digest('hex').slice(0,16)+'/'
const root='sources/pages/'
const out=root+base
for(const dir of ['assets','assets/museum','tiles','records','art','relief','masks','search'])fs.mkdirSync(out+dir,{recursive:true})
const dataGroups=new Map()
const write=(file,data)=>{
 fs.writeFileSync(out+file,data)
 const group=file.split('/')[0]
 if(!['art','masks','tiles','relief','records'].includes(group))return
 if(!dataGroups.has(group))dataGroups.set(group,createHash('sha256'))
 dataGroups.get(group).update(file+' '+data.length+':').update(data)
}
const unpack=(names,value)=>vm.runInNewContext(names.map(read).join('\n')+'\n;'+value)
const bytes=code=>Buffer.from(code,'base64')

const museum=unpack(['museum-index.js'],'({museumPortraits,museumBranches,museumSynonyms,museumClades})')
museum.mapNames=unpack(['map-names.js'],'mapNames')
write('museum.bin',gzipSync(json(packMuseum(museum)),{level:9}))
const artNames=unpack(['database.js'],'museumSearchNames')(museum.museumPortraits)
const catalog=splitCatalog(write,artNames,museum.mapNames)
for(const {images} of readPacks()){
 for(const [id,encoded] of Object.entries(images))write('assets/museum/'+id+'.webp',bytes(encoded))
}
const request=read('tools/pages-request.js')
write('worker.js',request+read('database.js')+'\ndatabase(fetchAtlasFile)\n')
for(const [id,encoded] of Object.entries(paintings))write('assets/museum/'+id+'.webp',bytes(encoded))
for(const name of fonts)write('assets/'+name,fs.readFileSync('assets/'+name))
write('style.css',read('style.css'))
write('assets/cloud.png',fs.readFileSync('assets/cloud.png'))
// Preserve the full 4096px base globe and the original zoom tiles.
await sharp('assets/blue-marble.jpg').webp({quality:90}).toFile(out+'earth.webp')
const tiles=unpack(['terrain-tiles.js','terrain-south.js'],'detailTiles')
assert.equal(tiles.length,512)
tiles.forEach((url,i)=>write('tiles/'+i+'.jpg',bytes(url.split(',')[1])))

const areas=unpack(['portrait-geometry.js'],'bodySurfaces').map(([area,points],id)=>{
 write('relief/'+id+'.bin',bytes(points))
 return area
})
let tile=0
for(const [i,sheet] of sheets.entries()){
 const image=sharp('assets/'+sheet+'.png'),n=gridSize(i)
 const {width,height}=await image.metadata()
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const frame=await image.clone().extract(tileBox(x,y,n,width,height))
   .webp({quality:90,alphaQuality:100}).toBuffer()
  write('art/'+(tile++)+'.webp',frame)
 }
}
assert.equal(tile,areas.length)
// The full offline archive retains PhyloPic and its legacy comparison
// table. The current gallery resolves living species to paintings. Only
// include masks actually referenced by a historical rule on Pages.
const archive=unpack(['silhouettes.js'],'silhouettes')
const featuredAncestors=unpack(['form-index.js'],'featuredAncestors')
const silhouettes={}
const historical=unpack(['form-rules.js'],'formRules.map(rule=>rule[3])')
for(const tile of new Set(historical)){
 if(typeof tile!=='string'||tile==='member')continue
 assert.match(tile,/^p\d+$/)
 const id=tile.slice(1),entry=archive[id]
 assert.ok(entry,'Missing dated silhouette '+tile)
 write('masks/'+id+'.png',bytes(entry[3]))
 entry[3]=null
 silhouettes[id]=entry
}
const indexes={}
for(const [file,index,key] of [['map-index.js','mapIndex','m'],['range-index.js','rangeIndex','r'],['fossil-index.js','fossilIndex','f']]){
 const parts=index==='mapIndex'?readMapPacks():unpack([file],index)
 indexes[index]={length:parts.length}
 if(index==='mapIndex'){
  // Include just the opening gecko outline, without loading a records
  // shard or a second request on the home screen.
  const id=481883,gecko=JSON.parse(gunzipSync(bytes(parts[id%parts.length])))[id]
  assert.equal(gecko[0],'gard')
  indexes[index].gecko=gecko.slice(0,4)
 }
 parts.forEach((part,i)=>write('records/'+key+i+'.bin',part?bytes(part):gzipSync('{}')))
}
// Only featured journeys use the legacy name-based fossil table. Everything
// selected from the catalog uses the taxon-ID record files above.
const fossils=unpack(['sites.js'],'fossils')
const groups=unpack(['evidence.js'],'siteGroups')
const needed=new Set(Object.values(groups).flat().map(e=>Array.isArray(e)?e[0]:e))
const selected={}
for(const key of new Set([...needed].map(s=>s.slice(0,2)))){
 if(!fossils[key])continue
 const rows=JSON.parse(gunzipSync(bytes(fossils[key])))
 const kept=Object.fromEntries(Object.entries(rows).filter(([name])=>needed.has(name)))
 selected[key]=gzipSync(json(kept)).toString('base64')
}

// Cache small relief buffers by ID. A failed request can be retried.
function webAssets(base,areas){
 const pending=new Map()
 function relief(id){
  if(bodySurfaces[id])return Promise.resolve(true)
  if(!pending.has(id)){
   pending.set(id,fetchAtlasFile(base+'relief/'+id+'.bin').then(async r=>{
    if(!r.ok)throw Error('Missing surface')
    const points=new Uint8Array(await r.arrayBuffer())
    if(points.length!==8192*6)throw Error('Incomplete surface')
    bodySurfaces[id]=[areas[id],points]
    return true
   }).catch(()=>false).finally(()=>pending.delete(id)))
  }
  return pending.get(id)
 }
 return {base,relief,read:fetchAtlasFile}
}
const runtime=[
 'const bodySurfaces=[]',
 'const {'+Object.keys(museum).join(',')+'}=window.eonMuseum',
 'window.eonWeb=('+webAssets.toString()+')('+json(base)+','+json(areas)+')',
 'const textures='+json([base+'earth.webp',base+'assets/cloud.png']),
 'const wasm=Uint8Array.from(atob("'+fs.readFileSync('assets/core.wasm').toString('base64')+'"),c=>c.charCodeAt(0))',
 'const detailTiles=Array.from({length:512},(_,id)=>eonWeb.base+"tiles/"+id+".jpg")',
 'const fossils='+json(selected),
 'const silhouettes='+json(silhouettes),
 'const featuredAncestors='+json(featuredAncestors),
 ...Object.entries(indexes).map(([name,meta])=>'const '+name+'='+json(meta))
]
const replaced=new Set(['museum-index.js','form-index.js','bundle.js','terrain-tiles.js','terrain-south.js','motion.js','sites.js','silhouettes.js',
 'portrait-geometry.js','map-index.js','map-names.js','fossil-index.js','range-index.js','catalog.js','catalog-names-0.js','catalog-names-1.js'])
for(const name of scripts)if(!replaced.has(name))runtime.push(read(name))
runtime.push('indexSpecies('+catalog.count+',0,0,null,'+json({worker:base+'worker.js',prefixes:catalog.prefixes})+')')
const app=runtime.join('\n;\n')
new vm.Script(app)
write('app.js',app)
write('plates.bin',gzipSync(packMotion(unpack(['motion.js'],'plateData')),{level:9}))

const core=['app.js','style.css','plates.bin','museum.bin','worker.js','earth.webp','assets/cloud.png',
 'assets/manrope.woff2','assets/display.woff2','art/0.webp','relief/0.bin']
// Keep preview URLs stable across atlas builds. Messaging clients read the
// initial HTML without running the app or downloading its versioned assets.
const site='https://chrischuck.github.io/eon/'
const cover='eon-whale.jpg',icon='eon-icon.png'
for(const file of [cover,icon])fs.copyFileSync('assets/'+file,root+file)
const title='Eon · An atlas of evolution'
const description='Pick a species and rewind Earth’s history. Follow fossil discoveries across shifting continents on an interactive globe.'
const alt='Eon in ivory lettering beside a humpback whale gliding across a sunlit Earth.'
const preview=`<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Eon">
<meta property="og:url" content="${site}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${site}${cover}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${site}${cover}">
<meta name="twitter:image:alt" content="${alt}">
<link rel="icon" type="image/png" sizes="180x180" href="${icon}">
<link rel="apple-touch-icon" sizes="180x180" href="${icon}">`
const html=input.slice(0,input.indexOf('<script src=')).replace('href="style.css"','href="'+base+'style.css"')
 .replace('</title>','</title>\n'+preview)
 .replace('</head>',`<link rel="preload" as="script" href="${base}app.js">
<link rel="preload" as="image" href="${base}earth.webp">
<link rel="preload" as="image" href="${base}assets/cloud.png">
</head>`)+`<script>
const base=${json(base)}
${request}
${unpackMotion.toString()}
${unpackMuseum.toString()}
async function table(file){
 const res=await fetchAtlasFile(base+file)
 if(!res.ok)throw Error('Unable to load '+file)
 const body=new Response(res.body.pipeThrough(new DecompressionStream('gzip')))
 return file==='plates.bin'?unpackMotion(new Uint8Array(await body.arrayBuffer())):unpackMuseum(await body.json())
}
async function start(){
 const [motion,museum]=await Promise.all([table('plates.bin'),table('museum.bin')])
 window.plateData=motion
 window.eonMuseum=museum
 const script=document.createElement('script')
 script.src=base+'app.js'
 script.onerror=failed
 script.onload=()=>{
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
 }
 document.body.append(script)
}
function failed(){
 document.getElementById('name').textContent='Unable to load the atlas'
 document.getElementById('description').textContent='Check your connection and reload to try again.'
}
start().catch(failed)
</script>
</body></html>`
write('offline.html',html)
fs.writeFileSync(root+'index.html',html)
const compatibility={catalog:taxonomy.digest('hex')}
for(const [group,digest] of dataGroups)compatibility[group]=digest.digest('hex')
fs.writeFileSync(root+'release.json',json({base,compatibility}))
fs.writeFileSync(root+'sw.js','const base='+json(base)+',core='+json(core)+',compatibility='+json(compatibility)+'\n'+request+read('tools/pages-sw.js'))
const size=core.reduce((sum,name)=>sum+fs.statSync(out+name).size,Buffer.byteLength(html))
console.log('Cold load before HTTP compression:',size,'bytes at',out)
assert.ok(size<5000000,'Check the initial download budget')
