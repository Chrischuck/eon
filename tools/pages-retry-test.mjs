// Exercise failures on the actual static build, including the first load
// before there is a service worker to serve files.
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {extname} from 'node:path'
import {chromium} from 'playwright'

const paths=new Map(),errors=[]
const count=file=>paths.get(file)||0
const types={'.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.html':'text/html'}
let search=''
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 if(!path.startsWith('/eon/')){res.writeHead(404);res.end();return}
 const file=path.slice(5)||'index.html'
 const key=file.replace(/^v[0-9a-f]{16}\//,'')
 const attempt=count(key)+1
 paths.set(key,attempt)
 res.setHeader('Cache-Control','no-store')
 const fail=code=>{res.writeHead(code);res.end('temporary failure')}
 if(!search&&key.startsWith('search/'))search=key
 if(key==='pause'){res.setHeader('Retry-After','60');return fail(503)}
 if(key==='unavailable')return fail(502)
 if(key==='missing')return fail(404)
 if(attempt===1){
  if(key==='museum.bin'||key==='records/f300.bin')return fail(503)
  if(key===search)return fail(504)
  if(key==='assets/museum/390418.webp')return fail(502)
 }
 try{
  const data=await readFile('sources/pages/'+file)
  res.setHeader('Content-Type',types[extname(key)]||'application/octet-stream')
  res.end(data)
 }catch{return fail(404)}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true})
 const page=await ctx.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(20000)
 const base='http://127.0.0.1:'+server.address().port+'/eon/'
 await page.goto(base)
 await page.waitForFunction(()=>window.eonWeb&&ready&&readyMap&&navigator.serviceWorker.controller)
 assert.equal(await page.evaluate(async()=>{
  const [first,second]=await Promise.all([bucket(fossilIndex,9004),bucket(fossilIndex,9516)])
  return !!first&&!!second
 }),true)
 assert.equal(count('records/f300.bin'),2,'Concurrent consumers must share the retry')
 await page.fill('#query','Yssichromis fusiformis')
 await page.press('#query','Enter')
 await page.waitForFunction(()=>current.id===51182&&!loadingJourney)
 assert.equal(count(search),2)
 await page.click('#records')
 assert.match(await page.innerText('.locationRecords'),/Haplochromis fusiformis/)
 await page.click('#close')
 const painting='assets/museum/390418.webp'
 const view=()=>page.evaluate(async path=>{
  const image=new Image()
  image.src=eonWeb.base+path
  await image.decode()
  return image.naturalWidth
 },painting)
 assert((await view())>100)
 assert.equal(count(painting),2)
 for(const [key,status,tries] of [['missing',404,1],['pause',503,1],['unavailable',502,2]]){
  assert.equal(await page.evaluate(async k=>(await eonWeb.read(eonWeb.base+k)).status,key),status)
  assert.equal(count(key),tries,key)
 }
 // museum.bin also appears once in the service worker install.
 assert.equal(count('museum.bin'),3)
 await ctx.setOffline(true)
 await page.reload()
 await page.waitForFunction(()=>window.eonWeb&&ready&&readyMap)
 assert((await view())>100)
 assert(await page.evaluate(async()=>!!await bucket(fossilIndex,9004)))
 assert.deepEqual(errors,[])
 console.log('Recovered the museum, image, search and shared fossil file. Offline reuse and retry limits passed.')
}finally{
 await browser.close()
 server.close()
}
