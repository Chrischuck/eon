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
const shell=v=>'<title>Atlas</title><script src="'+v+'app.js"></script>'
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0].slice(scope.length)
 const send=(type,body,code=200)=>{
  res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store'})
  res.end(body)
 }
 if(!req.url.startsWith(scope))return send('text/plain','',404)
 if(!path)return send('text/html',shell(current))
 if(path==='index.html')return send('text/html',shell(versions[0]))
 if(path==='sw.js')return send('text/javascript','const base='+JSON.stringify(current)+
  ',core=["app.js"]\n'+worker)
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
 current=versions[1]
 assert.equal(await update(page),'installed')
 assert.equal(await page.evaluate(()=>window.loaded),versions[0])
 await ctx.setOffline(true)
 await page.goto(url+'?view=museum')
 assert.equal(await page.evaluate(()=>window.loaded),versions[0])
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
 console.log('Existing tab, offline museum reload, stale HTML and incomplete update passed')
}finally{
 await browser.close()
 server.close()
}
