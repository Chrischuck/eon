// Direct file:// smoke test for local and single-file editions. No network.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'

mkdirSync('sources/museum',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 for(const [file,width,height] of [['index.html',390,844],['Eon.html',1366,850]]){
  if(process.argv[2]&&file!==process.argv[2])continue
  const context=await browser.newContext({offline:true,viewport:{width,height},isMobile:width<600,hasTouch:width<600})
  const page=await context.newPage(),errors=[]
  page.setDefaultTimeout(15000)
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)})
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
  await page.goto(pathToFileURL(process.cwd()+'/'+file).href)
  await page.waitForFunction(()=>ready&&readyMap)
  const stats=await page.evaluate(()=>({
   direct:museumList.length,expected:museumList.filter(p=>p.tile>=museumOffset).length,assets:Object.keys(museumLocal).length,
   links:document.querySelectorAll('#plateGrid').length
  }))
  assert(stats.direct>=527&&!stats.links)
  assert.equal(stats.assets,file==='Eon.html'?stats.expected:0,'Unexpected initial set of local paintings')
  await page.click('#query');await page.click('#browsePlates')
  await page.waitForFunction(()=>document.querySelector('.plateArt[data-tile]'))
  assert.equal(await page.locator('.plateChoice').count(),12)
  assert(await page.locator('#platePrev').isDisabled())
  await page.waitForTimeout(200)
  assert(await page.evaluate(()=>$('panel').scrollWidth<=$('panel').clientWidth+1))
  await page.screenshot({path:'sources/museum/gallery'+width+'.png'})
  await page.fill('#plateQuery','Asian longhorned tick')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'44386')
  await page.fill('#plateQuery','no such plate here')
  assert.equal(await page.locator('.plateChoice').count(),0)
  assert(await page.locator('#plateNext').isDisabled())
  await page.fill('#plateQuery','')
  await page.click('#plateNext')
  assert(await page.locator('#platePrev').isEnabled())
  await page.selectOption('#plateGroup',{label:'Reptiles'})
  await page.fill('#plateQuery','yellow footed')
  assert.equal(await page.locator('.plateChoice').count(),1)
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'101697')
  await page.click('.plateChoice')
  await page.waitForFunction(()=>current.id===101697&&!loadingJourney&&!panel.open)
  assert.equal(await page.evaluate(()=>form[6]?.kind),'species')
  assert.equal(await page.evaluate(()=>form[1]),10101697)
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .museumNote')
  assert.match(await page.innerText('.studioMuseum'),/Chelonoidis denticulatus/)
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  const viewport=await page.locator('.studioViewport').boundingBox()
  const x=viewport.x+viewport.width/2,y=viewport.y+viewport.height/2
  await page.mouse.move(x,y);await page.mouse.down()
  await page.mouse.move(x+60,y+12,{steps:3});await page.mouse.up()
  await page.waitForFunction(()=>!document.querySelector('.studioCanvas').hidden)
  assert.match(await page.innerText('.studioMuseum'),/Chelonoidis denticulatus/)
  await page.getByRole('button',{name:'Browse museum plates'}).click()
  await page.fill('#plateQuery','Felis catus')
  await page.click('.plateChoice[data-taxon="9685"]')
  await page.waitForFunction(()=>current.id===9685&&!loadingJourney&&!panel.open)
  const find=async(q,id)=>{
   await page.fill('#query',q)
   await page.waitForFunction(latin=>Array.from(hits.querySelectorAll('button')).some(b=>b.innerText.includes(latin)),id===94885?'Pantherophis guttatus':'Drosophila simulans')
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current.id===id&&!loadingJourney,id)
  }
  await find('corn snake',94885)
  assert.equal(await page.evaluate(()=>form[1]),10094885)
  await find('Drosophila simulans',7240)
  assert.deepEqual(await page.evaluate(()=>[form[6].kind,form[6].source,form[4]]),['genus',7227,'Genus example'])
  await page.click('#life')
  assert.match(await page.innerText('.studioMuseum'),/Drosophila melanogaster/)
  assert.match(await page.innerText('.studioMuseum'),/Drosophila simulans/)
  await page.click('#close')
  await page.evaluate(()=>jump(250))
  assert.equal(await page.getAttribute('#life','data-match'),'historical')
  assert.equal(await page.evaluate(()=>gl.getError()),0)
  await page.goto(pathToFileURL(process.cwd()+'/'+file).href+'?view=museum&filter=7552')
  await page.waitForSelector('.plateChoice[data-taxon="7552"]')
  assert.equal(await page.locator('.plateChoice').count(),1)
  await page.click('.plateChoice')
  await page.waitForFunction(()=>current.id===7552&&!loadingJourney&&!panel.open)
  assert.equal(await page.evaluate(()=>form[6].source),7552)
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  assert.deepEqual(errors,[])
  console.log(file,width,stats,'gallery, search, correct identity, tilt, offline access and historical labels passed')
  await context.close()
 }
}finally{await browser.close()}
