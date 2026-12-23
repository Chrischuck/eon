// Test the static release under its project subpath. Pass the live HTTPS URL
// to run the same checks after deployment.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {gzipSync} from 'node:zlib'

const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname
  if(!path.startsWith('/eon/'))throw Error()
  const file=path.slice(5)||'index.html'
  const data=await readFile('sources/pages/'+file)
  const type=mime[extname(file)]||'application/octet-stream'
  const gzip=type.startsWith('text/')
  res.setHeader('Content-Type',type)
  res.setHeader('Cache-Control','max-age=600')
  if(gzip)res.setHeader('Content-Encoding','gzip')
  res.end(gzip?gzipSync(data):data)
 }catch{res.writeHead(404);res.end()}
})
if(!process.argv[2])await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/eon/'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const page=await context.newPage(),errors=[],resources=[]
 context.on('request',r=>resources.push(r.url()))
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 page.setDefaultTimeout(20000)
 const opened=async()=>{
  await page.waitForFunction(()=>window.eonWeb&&ready&&readyMap&&evidence.length)
  assert.equal(await page.evaluate(()=>gl.getError()),0)
  assert.equal(await page.evaluate(()=>total),2715247)
 }
 await page.goto(url)
 await opened()
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 const sizes=await page.evaluate(()=>performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource')).map(r=>[r.name,r.encodedBodySize]))
 const bytes=sizes.reduce((sum,[,size])=>sum+size,0)
 console.log('Cold document and resources',bytes,'bytes',sizes.map(([path,len])=>[path.split('/').at(-1),len]))
 assert(bytes<5000000)
 assert(!resources.some(path=>/\/(search|masks|tiles|records|museum)\//.test(path)))
 assert(await page.evaluate(()=>Object.keys(museumLocal).length===0),'Offline paintings leaked into the page bundle')
 await page.click('#plus');await page.click('#plus');await page.click('#plus')
 await page.waitForFunction(()=>surfaceTiles.status()[1]>0&&surfaceTiles.settled())
 assert.equal(await page.evaluate(()=>surfaceTiles.status()[3]),0)
 await page.evaluate(()=>jump(100))
 await page.waitForFunction(()=>typeof form[1]==='number'&&bodySurfaces[form[1]])
 assert.equal(await page.evaluate(()=>gl.getError()),0)
 const find=async(q,id)=>{
  await page.fill('#query',q);await page.press('#query','Enter')
  try{await page.waitForFunction(id=>current.id===id&&!loadingJourney,id)}catch(e){
   console.log(await page.evaluate(()=>[query.value,current.latin,pendingSearch,hits.innerText,loadingJourney]),resources.slice(-8))
   throw e
  }
  console.log(q,await page.evaluate(()=>[current.id,current.latin,form[2],regional?.[0],evidence.length]))
 }
 const beforeVirus=await page.evaluate(()=>current.id)
 await page.fill('#query','Red footed tortoise adenovirus 1')
 await page.waitForTimeout(350)
 assert.equal(await page.locator('#hits button.row').count(),0)
 await page.press('#query','Enter')
 await page.waitForTimeout(200)
 assert.equal(await page.evaluate(()=>current.id),beforeVirus)
 await find('redfoot tortoise',50047)
 await page.evaluate(()=>jump(.381492))
 assert.equal(await page.innerText('#formName'),'Red-footed tortoise')
 await find('Panthera tigris',9694)
 assert.equal(await page.evaluate(()=>regional[0]),'mdd')
 assert(await page.evaluate(()=>current.line.some(a=>a.latin==='Felidae')))
 await find('Ginkgo biloba',3311)
 assert.equal(await page.evaluate(()=>regional[0]),'kew')
 const sample=await page.evaluate(()=>Object.entries(silhouettes).find(([id,s])=>!namedArt.has(+id)&&s[0]==='Dictyoglomus thermophilum'))
 await find(sample[1][0],Number(sample[0]))
 const bact=await page.evaluate(()=>({tile:form[1],mask:document.querySelector('#mini .still').style.maskImage||''}))
 assert.equal(bact.tile,232,'Expected full-color Bacterium plate 232 for Dictyoglomus thermophilum, got '+JSON.stringify(bact))
 assert.ok(!bact.mask||bact.mask==='none','Expected no silhouette mask for Dictyoglomus thermophilum, got '+bact.mask)
 assert.ok(!resources.some(path=>path.includes('/masks/')),'Should not fetch monochrome masks when full-color plate exists')
 // Painted Narwhal plate 248 (zero external photo requests, zero data-live)
 await find('Monodon monoceros',40151)
 await page.waitForTimeout(350)
 const narwhal=await page.evaluate(()=>({live:document.getElementById('mini').dataset.live||'',tile:form[1],mask:document.querySelector('#mini .still').style.maskImage||''}))
 assert.equal(narwhal.live,'','Expected zero live-photo medallion on Narwhal')
 assert.equal(narwhal.tile,248,'Expected painted Narwhal museum plate 248, got '+JSON.stringify(narwhal))
 assert.ok(!narwhal.mask||narwhal.mask==='none','Expected full-color Narwhal plate, got mask '+narwhal.mask)
 assert.ok(!resources.some(path=>/inaturalist|wikipedia\.org|wikimedia\.org/.test(path)),'Should not request external wildlife photos')
 await page.screenshot({path:'sources/enh-narwhal-plate.png'})
 await page.evaluate(()=>jump(50))
 await page.waitForTimeout(250)
 const narwhal50=await page.evaluate(()=>({tile:form[1]}))
 assert.equal(narwhal50.tile,25,'Expected Walking whale plate 25 at 50 Ma')
 await find('corn snake',94885)
 await page.waitForFunction(()=>$('mini').dataset.tile==='10094885')
 assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
 await find('Drosophila simulans',7240)
 await page.waitForFunction(()=>$('mini').dataset.tile==='10007227')
 assert.deepEqual(await page.evaluate(()=>[form[6]?.kind,form[6]?.source]),['genus',7227])
 assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
 assert(resources.some(path=>path.endsWith('/museum/7227.webp')))
 await page.click('#query')
 await page.click('#browsePlates')
 await page.fill('#plateQuery','yellow-footed tortoise')
 await page.click('.plateChoice[data-taxon="101697"]')
 await page.waitForFunction(()=>current.id===101697&&!loadingJourney)
 assert.equal(await page.evaluate(()=>form[6].kind),'species')
 assert(new Set(resources.filter(path=>path.includes('/museum/'))).size<20,'Gallery eagerly fetched off-screen plates')
 await context.setOffline(true)
 await page.goto(url+'?species=gecko&age=66')
 await opened()
 assert.equal(await page.evaluate(()=>age),66)
 await find('Panthera tigris',9694)
 assert.equal(await page.evaluate(()=>regional?.[0]),'mdd')
 await find('Drosophila simulans',7240)
 assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
 assert.deepEqual(errors,[])
 console.log('Mobile, zoom, timeline, taxonomy, portraits and offline revisit passed')
}finally{await browser.close();server.close()}
