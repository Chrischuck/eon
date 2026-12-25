// Reproduce a deployment while a visitor still has the previous tab open.
// The unversioned HTML can come from a different CDN edge than sw.js.
// A worker must only cache the document for the assets it just installed.
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {chromium} from 'playwright'

const worker=(await readFile('tools/pages-request.js','utf8'))+await readFile('tools/pages-sw.js','utf8')
const versions=['v0000000000000001/','v0000000000000002/','v0000000000000003/']
const scope='/eon/'
let current=versions[0]
const compat=v=>({catalog:v===versions[2]?'different':'shared',art:'unmodified',records:v})
const paths=[]
// Use real same-origin image requests as well as the search worker format.
const picture=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+ImKbOQAAAABJRU5ErkJggg==','base64')
const shell=v=>'<title>Atlas</title><script src="'+v+'app.js"></script>'
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0].slice(scope.length)
 const send=(type,body,code=200)=>{
  res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store'})
  res.end(body)
 }
 if(!req.url.startsWith(scope))return send('text/plain','',404)
 paths.push(path)
 if(path==='release.json')return send('application/json',JSON.stringify({base:current,compatibility:compat(current)}))
 if(path===current+'search/q-ge.bin')return send('text/plain','gecko')
 if(path===current+'search/q-ki.bin')return send('text/plain','kiwa')
 if(path===current+'art/231.webp'||path===current+'assets/museum/6883.webp')return send('image/png',picture)
 if(path===current+'records/m23.bin'||path===current+'unused.js')return send('text/plain','wrong release')
 if(!path)return send('text/html',shell(current))
 if(path==='index.html')return send('text/html',shell(versions[0]))
 if(path==='sw.js')return send('text/javascript','const base='+JSON.stringify(current)+
  ',core=["app.js"],compatibility='+JSON.stringify(compat(current))+'\n'+worker)
 for(const v of versions){
  if(path===v+'app.js')return send('text/javascript','window.loaded='+JSON.stringify(v))
  if(path===v+'offline.html'&&v!==versions[2])return send('text/html',shell(v))
 }
 send('text/plain','missing',404)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+scope
const browser=await chromium.launch()
try{
 const ctx=await browser.newContext()
 ctx.setDefaultTimeout(8000)
 const page=await ctx.newPage()
 await page.goto(url)
 await page.evaluate(async()=>{
  await caches.open('separate-site')
  await navigator.serviceWorker.register('sw.js')
  await navigator.serviceWorker.ready
 })
 await page.waitForFunction(()=>navigator.serviceWorker.controller)
 assert.equal(await page.evaluate(()=>window.loaded),versions[0])
 async function update(p){
  return p.evaluate(async()=>{
   const registration=await navigator.serviceWorker.getRegistration()
   await registration.update()
   const worker=registration.installing||registration.waiting
   if(!worker)throw Error('Expected an update')
   return new Promise(resolve=>{
    const finished=()=>{if(['installed','redundant'].includes(worker.state))resolve(worker.state)}
    worker.addEventListener('statechange',finished)
    finished()
   })
  })
 }
 assert(!paths.includes('release.json'),'Cold load must not require the release locator')
 current=versions[1]
 assert.equal(await update(page),'installed')
 assert.equal(await page.evaluate(()=>window.loaded),versions[0])
 const readAsset=file=>page.evaluate(async file=>{
  const r=await fetch(window.loaded+file)
  return [r.status,await r.text()]
 },file)
 const image=file=>page.evaluate(async file=>{
  const img=new Image()
  img.src=window.loaded+file
  await img.decode()
  return img.naturalWidth
 },file)
 assert.deepEqual(await readAsset('search/q-ge.bin'),[200,'gecko'])
 assert.equal(await image('art/231.webp'),1)
 assert.equal(await image('assets/museum/6883.webp'),1)
 assert.equal(paths.filter(p=>p==='release.json').length,1)
 assert(!paths.includes(versions[0]+'art/231.webp'),'Avoid repeating the stale request')
 assert.equal((await readAsset('records/m23.bin'))[0],404)
 assert.equal((await readAsset('unused.js'))[0],404)
 assert(!paths.includes(current+'records/m23.bin')&&!paths.includes(current+'unused.js'))
 // A third deployment can remove the second one's files. The new catalog
 // must not leak into a tab running an incompatible taxonomy.
 current=versions[2]
 assert.equal((await readAsset('search/q-ki.bin'))[0],404)
 assert(!paths.includes(current+'search/q-ki.bin'))
 current=versions[1]
 await ctx.setOffline(true)
 await page.goto(url+'?view=museum')
 assert.equal(await page.evaluate(()=>window.loaded),versions[0])
 assert.deepEqual(await readAsset('search/q-ge.bin'),[200,'gecko'])
 assert.equal(await image('art/231.webp'),1)
 const fresh=await ctx.newPage()
 await page.close()
 // Wait on the new worker's activation instead of a fixed timeout.
 await ctx.setOffline(false)
 await fresh.goto(url)
 await fresh.evaluate(async()=>{await navigator.serviceWorker.ready})
 await fresh.waitForFunction(async()=>{
  const r=await navigator.serviceWorker.getRegistration()
  return !!r?.active&&!r.waiting&&r.active.state==='activated'
 })
 await ctx.setOffline(true)
 await fresh.goto(url+'?view=museum&filter=6883')
 assert.equal(await fresh.evaluate(()=>window.loaded),versions[1],'Stale document points at the wrong release')
 await ctx.setOffline(false)
 current=versions[2]
 assert.equal(await update(fresh),'redundant','A partial download must keep the working release')
 await ctx.setOffline(true)
 await fresh.goto(url+'index.html?species=gecko')
 assert.equal(await fresh.evaluate(()=>window.loaded),versions[1])
 assert(await fresh.evaluate(()=>caches.has('separate-site')))
 console.log('Compatible search and art in existing tabs, offline museum reload, stale HTML and incomplete update passed')
}finally{
 await browser.close()
 server.close()
}
