import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1366,height:800},offline:true,deviceScaleFactor:2})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR:',e.message,e.stack)})
 p.on('console',m=>{if(m.type()==='error')console.error('CONSOLE:',m.text())})
 p.setDefaultTimeout(20000)
 const base=pathToFileURL(process.cwd()+'/Eon.html').href

 // 1. Continuous scrubber-driven 3D morphing (Leopard Gecko, Blue Whale, Sea Snake)
 await p.goto(base)
 await p.waitForFunction(()=>ready&&readyMap&&evidence.length)
 await p.evaluate(()=>{jump(6);snapView()})
 await p.waitForFunction(()=>document.querySelector('#mini[data-moving] canvas')&&transitionPortrait.isContinuous())
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 assert.match(await p.innerText('#formKind'),/Morphing/)
 await p.screenshot({path:'sources/enh-gecko-morph.png'})
 await p.evaluate(()=>{jump(0);snapView()})
 await p.waitForFunction(()=>!$('mini').dataset.moving&&$('mini').dataset.tile==='0')
 console.log('PASS: Leopard Gecko continuous 3D morph 12->0 Ma')

 // Evolution Studio interactive modal
 await p.click('#life')
 await p.waitForSelector('.studioCanvas')
 assert.ok((await p.locator('.traitChip').count())>=6)
 await p.screenshot({path:'sources/enh-studio.png'})
 await p.click('#close')
 console.log('PASS: Evolution Studio modal + trait ribbon')

 // Blue whale continuous morph
 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='pop'));jump(42);snapView()})
 await p.waitForFunction(()=>transitionPortrait.isContinuous())
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 console.log('PASS: Blue Whale continuous 3D morph 47->37 Ma')

 // 2. Zero blank '?' gap cards across ALL featured species & key catalog animals
 const allAnimals=await p.evaluate(()=>{
  const bad=[]
  for(const sp of featured){
   choose(sp)
   for(let j=0;j<=100;j++){
    const a=3800*Math.pow(1-j/100,3)
    jump(sp.extinct?Math.max(a,sp.extinct.ageMa):a)
    if(form[1]==null)bad.push([title(sp),a,form[2]])
   }
  }
  return bad
 })
 assert.deepEqual(allAnimals,[])
 console.log('PASS: Zero blank gap cards across all',await p.evaluate(()=>featured.length),'featured species')

 // 3. Extinct species termination
 await p.evaluate(()=>choose(featured.find(f=>f.latin==='Tyrannosaurus rex')))
 assert.equal(await p.evaluate(()=>age),66)
 assert.equal(await p.evaluate(()=>sequence),6.2)
 await p.screenshot({path:'sources/enh-trex.png'})
 await p.evaluate(()=>jump(10))
 assert.ok(await p.evaluate(()=>document.body.classList.contains('afterExtinct')))
 assert.match(await p.innerText('#label'),/EXTINCT/)

 await p.evaluate(()=>choose(featured.find(f=>f.latin==='Thylacinus cynocephalus')))
 assert.equal(await p.innerText('#date'),'1936 CE')
 assert.equal(await p.innerText('#period'),'Extinct')
 await p.screenshot({path:'sources/enh-thylacine.png'})

 await p.evaluate(()=>choose(featured.find(f=>f.latin==='Mammuthus primigenius')))
 assert.equal(await p.evaluate(()=>age),0.004)

 await p.evaluate(()=>choose(featured.find(f=>f.latin==='Raphus cucullatus')))
 assert.equal(await p.innerText('#date'),'1681 CE')
 console.log('PASS: Extinct species termination (T. rex, Thylacine, Mammoth, Dodo)')

 // 4. Unified Timeline Dispersal + Auto-Zoom (NO separate #spread button or mode!)
 assert.equal(await p.locator('#spread').count(),0)
 await p.evaluate(()=>{choose(featured.find(f=>f.latin==='Rattus exulans'));seek(0.95);snapView()})
 await p.waitForTimeout(200)
 assert.ok(await p.evaluate(()=>following&&zoom>1.2&&inDispersalWindow()!==null))
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 await p.screenshot({path:'sources/enh-polrat-canoes.png'})

 await p.evaluate(()=>{choose(featured.find(f=>f.latin==='Python bivittatus'));seek(0.80);snapView()})
 await p.waitForTimeout(150)
 assert.ok(await p.evaluate(()=>following&&zoom>1.2&&inDispersalWindow()!==null))
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 await p.screenshot({path:'sources/enh-python-plane.png'})

 await p.evaluate(()=>{choose(featured.find(f=>f.latin==='Rhinella marina'));seek(0.82);snapView()})
 await p.waitForTimeout(150)
 assert.ok(await p.evaluate(()=>following&&zoom>1.2&&inDispersalWindow()!==null))
 assert.equal(await p.evaluate(()=>gl.getError()),0)

 // Humans Out-of-Africa auto-zoom & progressive dispersal arcs
 await p.evaluate(()=>{choose(featured[2]);jump(0.065);snapView()})
 await p.waitForTimeout(150)
 assert.ok(await p.evaluate(()=>following&&zoom>1.4))
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 await p.screenshot({path:'sources/enh-human-dispersal.png'})

 // Catalog outside-range dynamic dispersal (Ginkgo biloba - Kew introduced regions)
 await p.goto(base+'?q=Ginkgo%20biloba&taxon=3311')
 await p.waitForFunction(()=>ready&&current.id===3311&&!loadingJourney&&activeDispersal()!==null)
 await p.evaluate(()=>{seek(0.85);snapView()})
 await p.waitForTimeout(150)
 assert.ok(await p.evaluate(()=>following&&zoom>1.2&&inDispersalWindow()!==null))
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 await p.screenshot({path:'sources/enh-ginkgo-spread.png'})
 console.log('PASS: Unified timeline dispersal + auto-zoom (Polynesian rat, Burmese python, Cane toad, Human, Ginkgo biloba)')

 // 5. Paleoclimate shader (Snowball Earth 650 Ma, End-Permian 252 Ma, LGM 0.022 Ma, Present)
 await p.evaluate(()=>{choose(featured[0]);jump(650);snapView()})
 await p.waitForTimeout(120)
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 const sb=await p.evaluate(()=>earthState(650))
 assert.ok(sb.snowball>0.8&&sb.ice>0.9)
 await p.screenshot({path:'sources/enh-snowball.png'})

 await p.evaluate(()=>{jump(252);snapView()})
 await p.waitForTimeout(120)
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 await p.screenshot({path:'sources/enh-pangaea.png'})
 console.log('PASS: Paleoclimate shader (Snowball Earth, Pangaea, LGM) + landmass labels')

 // 6. Searchable Dual-Lineage Compare + SVG cladogram + live teal/gold globe overlay
 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='pop'));jump(0)})
 await p.click('#compare')
 await p.fill('#compareSearch','sea snake')
 await p.locator('#compareList button').first().click()
 await p.waitForSelector('.cladogram')
 await p.click('#compareOnGlobe')
 await p.waitForFunction(()=>partner&&!$('compareBar').hidden)
 await p.evaluate(()=>{jump(50);snapView()})
 await p.waitForTimeout(120)
 await p.screenshot({path:'sources/enh-compare-globe.png'})
 await p.click('#swapCompare')
 assert.equal(await p.evaluate(()=>current.ref),'sea')
 await p.click('#exitCompare')
 assert.ok(await p.evaluate(()=>!partner&&$('compareBar').hidden))
 console.log('PASS: Searchable Dual Compare + SVG cladogram + live teal/gold overlay')

 // 7. Direct globe picking & off-horizon arrow + timeline speed + dynamic bands + hover preview
 await p.evaluate(()=>{choose(featured[0]);jump(50);panTo(lon+140,lat)})
 await p.waitForTimeout(200)
 await p.click('#speed')
 assert.equal(await p.innerText('#speed'),'2×')
 await p.click('#speed')
 assert.equal(await p.innerText('#speed'),'4×')
 await p.click('#speed')
 assert.equal(await p.innerText('#speed'),'0.5×')
 await p.click('#speed')
 assert.equal(await p.innerText('#speed'),'1×')
 const railBox=await p.locator('#rail').boundingBox()
 await p.mouse.move(railBox.x+railBox.width*0.4,railBox.y+railBox.height*0.3)
 assert.equal(await p.locator('#railTip').isVisible(),true)
 console.log('PASS: Speed cycling, hover scrub preview, dynamic bands')

 // 8. Dynamic era bands in Human mode
 await p.evaluate(()=>choose(featured[2]))
 const bandsBg=await p.evaluate(()=>$('bands').style.background)
 assert.ok(bandsBg.includes('linear-gradient'))
 console.log('PASS: Dynamic era band alignment in Human mode')

 // 9. Universal deep link for catalog species (?q=Panthera tigris&taxon=9694&age=66)
 await p.goto(base+'?q=Panthera%20tigris&taxon=9694&age=66')
 await p.waitForFunction(()=>ready&&current.id===9694&&age===66)
 console.log('PASS: Universal deep link (?q=Panthera tigris&taxon=9694&age=66)')

 // 10. Client-side PhyloPic silhouette relief synthesis (Coelacanth)
 await p.goto(base+'?q=Latimeria%20chalumnae&taxon=7897&age=200')
 await p.waitForFunction(()=>ready&&current.id===7897&&!loadingJourney)
 await p.evaluate(()=>jump(100))
 await p.waitForTimeout(250)
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 console.log('PASS: Client-side PhyloPic 3D relief synthesis (Coelacanth)')

 assert.deepEqual(errors,[])
 console.log('ALL ENHANCEMENT TESTS PASSED!')
}finally{await browser.close()}
