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
 assert(!resources.some(path=>/\/(search|masks|tiles|records)\//.test(path)))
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
 await page.waitForFunction(()=>document.querySelector('#mini .still').style.maskImage.includes('masks/')||document.getElementById('mini').dataset.live==='yes')
 await page.waitForLoadState('networkidle')
 assert(resources.some(path=>path.includes('/masks/')),'Expected monochrome mask fallback request for Dictyoglomus thermophilum')
 // Online Layer-2 check: non-namedArt species (Narwhal) resolves live medallion OR cleanly falls back to painted whale plate with zero HTTP 400+ errors
 await find('Monodon monoceros',40151)
 await page.waitForTimeout(4000)
 const narwhal=await page.evaluate(()=>({live:document.getElementById('mini').dataset.live||'',tile:form[1],label:document.getElementById('formKind').textContent}))
 console.log('Narwhal online plate:',narwhal)
 await page.screenshot({path:'sources/enh-live-narwhal.png'})
 await page.evaluate(()=>jump(50))
 await page.waitForTimeout(250)
 const narwhal50=await page.evaluate(()=>({live:document.getElementById('mini').dataset.live||'',tile:form[1]}))
 assert.equal(narwhal50.live,'','Expected live medallion to clear when scrubbing to 50 Ma')
 assert.equal(narwhal50.tile,25,'Expected Walking whale plate 25 at 50 Ma')
 await context.setOffline(true)
 await page.goto(url+'?species=gecko&age=66')
 await opened()
 assert.equal(await page.evaluate(()=>age),66)
 await find('Panthera tigris',9694)
 assert.equal(await page.evaluate(()=>regional?.[0]),'mdd')
 assert.deepEqual(errors,[])
 console.log('Mobile, zoom, timeline, taxonomy, portraits and offline revisit passed')
}finally{await browser.close();server.close()}
