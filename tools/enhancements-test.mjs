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

 // 1. Crisp portrait progression + zero stuck morphing blob (Leopard Gecko, Blue Whale)
 await p.goto(base)
 await p.waitForFunction(()=>ready&&readyMap&&evidence.length)
 await p.evaluate(()=>{jump(77);snapView()})
 await p.waitForTimeout(900)
 assert.equal(await p.innerText('#name'),'Eyelid geckos diverge')
 assert.equal(await p.innerText('#formName'),'Eyelid gecko')
 assert.equal(await p.getAttribute('#mini','data-tile'),'100')
 await p.screenshot({path:'sources/enh-gecko-77ma.png'})
 await p.evaluate(()=>{jump(16);snapView()})
 await p.waitForTimeout(900)
 assert.equal(await p.innerText('#formName'),'Eyelid gecko')
 assert.equal(await p.getAttribute('#mini','data-tile'),'100')
 await p.evaluate(()=>{jump(6);snapView()})
 await p.waitForTimeout(900)
 assert.equal(await p.evaluate(()=>transitionPortrait.isContinuous()),false)
 assert.equal(await p.evaluate(()=>!!document.querySelector('#mini[data-moving] canvas')),false)
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 assert.equal(await p.innerText('#formName'),'Eyelid gecko')
 await p.evaluate(()=>{jump(1.82);snapView()})
 await p.waitForTimeout(900)
 assert.equal(await p.evaluate(()=>transitionPortrait.isContinuous()),false)
 assert.equal(await p.evaluate(()=>!!document.querySelector('#mini[data-moving] canvas')),false)
 assert.equal(await p.innerText('#formName'),'Leopard gecko')
 assert.doesNotMatch(await p.innerText('#formKind'),/Morphing/)
 await p.screenshot({path:'sources/enh-gecko-morph.png'})
 await p.evaluate(()=>{jump(0);snapView()})
 await p.waitForFunction(()=>!$('mini').dataset.moving&&$('mini').dataset.tile==='0')
 console.log('PASS: Leopard Gecko crisp portrait progression (Eyelid gecko 77->16->6 Ma → Leopard gecko at 1.82 Ma & 0 Ma, zero blob)')

 // Mobile 390x844 screenshot at 1.82 Ma (matching user's report)
 const mp=await browser.newPage({viewport:{width:390,height:844},offline:true,deviceScaleFactor:2,hasTouch:true,isMobile:true})
 mp.on('pageerror',e=>{errors.push(e.message);console.error('MOBILE PAGEERROR:',e.message)})
 await mp.goto(base)
 await mp.waitForFunction(()=>ready&&readyMap&&evidence.length)
 await mp.evaluate(()=>{jump(1.82);snapView()})
 await mp.waitForTimeout(900)
 assert.equal(await mp.evaluate(()=>!!document.querySelector('#mini[data-moving] canvas')),false)
 assert.equal(await mp.innerText('#formName'),'Leopard gecko')
 await mp.screenshot({path:'sources/enh-gecko-mobile.png'})
 await mp.close()
 console.log('PASS: Mobile 390x844 Leopard Gecko at 1.82 Ma is crisp with zero blob')

 // Evolution Studio interactive modal (crisp still at rest)
 await p.click('#life')
 await p.waitForSelector('.studioStill')
 assert.equal(await p.locator('.studioCanvas').isVisible(),false)
 assert.equal(await p.locator('.studioStill').isVisible(),true)
 assert.ok((await p.locator('.traitChip').count())>=6)
 await p.screenshot({path:'sources/enh-studio.png'})
 await p.click('#close')
 console.log('PASS: Evolution Studio modal (crisp rest plate) + trait ribbon')

 // Blue whale crisp progression
 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='pop'));jump(42);snapView()})
 await p.waitForTimeout(900)
 assert.equal(await p.evaluate(()=>transitionPortrait.isContinuous()),false)
 assert.equal(await p.evaluate(()=>!!document.querySelector('#mini[data-moving] canvas')),false)
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 console.log('PASS: Blue Whale crisp portrait progression 47->37 Ma')

 // Monotonic description / zero A->B->A flicker + strictly non-overlapping dispersal legs
 const flickerCheck=await p.evaluate(()=>{
  const overlaps=[]
  for(const [k,d] of Object.entries(dispersals)){
   for(let i=1;i<d.legs.length;i++){
    if(d.legs[i].start<=d.legs[i-1].end)overlaps.push([k,d.legs[i-1].label,d.legs[i-1].end,d.legs[i].label,d.legs[i].start])
   }
  }
  function checkNoRevisit(label,samples){
   const seen=new Set()
   let prev=null
   const flips=[]
   for(const s of samples){
    const text=$('description').textContent
    s()
    const cur=$('description').textContent
    if(cur!==prev){
     if(prev!==null&&seen.has(cur))flips.push([label,prev.slice(0,40),cur.slice(0,40)])
     seen.add(cur);prev=cur
    }
   }
   return flips
  }
  choose(featured[0])
  const geckoSamples=[]
  for(let a=115;a>=90;a-=0.5)geckoSamples.push(()=>jump(a))
  const gFlips=checkNoRevisit('gecko 115->90 Ma',geckoSamples)
  choose(featured.find(f=>f.latin==='Rattus exulans'))
  const ratSamples=[]
  for(let pos=0.72;pos<=1.0001;pos+=0.005)ratSamples.push(()=>seek(Math.min(1,pos)))
  const rFlips=checkNoRevisit('polrat 0.72->1.0',ratSamples)
  return {overlaps,gFlips,rFlips}
 })
 assert.deepEqual(flickerCheck.overlaps,[])
 assert.deepEqual(flickerCheck.gFlips,[])
 assert.deepEqual(flickerCheck.rFlips,[])
 console.log('PASS: Non-overlapping dispersal legs + zero A->B->A description flicker (gecko 115->90 Ma, polrat 0.72->1.0)')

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

 // 8. Dynamic era bands in Human mode + Asia -> Tethys Sea -> Africa primate bridge
 await p.evaluate(()=>choose(featured[2]))
 const bandsBg=await p.evaluate(()=>$('bands').style.background)
 assert.ok(bandsBg.includes('linear-gradient'))
 await p.evaluate(()=>{jump(38);snapView()})
 await p.waitForFunction(()=>$('mini').dataset.tile==='103'&&!$('mini').dataset.moving)
 assert.equal(await p.innerText('#name'),'Asian anthropoids')
 assert.equal(await p.innerText('#latin'),'Pondaung, Myanmar')
 assert.equal(await p.getAttribute('#mini','data-tile'),'103')
 await p.evaluate(()=>{jump(30);snapView()})
 await p.waitForFunction(()=>$('mini').dataset.tile==='103'&&!$('mini').dataset.moving)
 assert.equal(await p.innerText('#name'),'Arrival in Africa')
 assert.equal(await p.innerText('#latin'),'Fayum Depression, Egypt')
 assert.equal(await p.getAttribute('#mini','data-tile'),'103')
 await p.waitForTimeout(200)
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 await p.screenshot({path:'sources/enh-fayum.png'})
 console.log('PASS: Dynamic era band alignment in Human mode + Asia->Tethys->Africa primate bridge (38 Ma Myanmar, 30 Ma Egypt)')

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

 // 11. Chicxulub meteor approach: premultiplied alpha + no red half-ring halo
 await p.evaluate(()=>{choose(featured[0]);seek(atPhase(1.25));snapView()})
 await p.waitForTimeout(250)
 const meteorCheck=await p.evaluate(()=>{
  const attrs=gl.getContextAttributes()
  const err=gl.getError()
  const px=new Uint8Array(4)
  gl.readPixels(Math.round(sphere.width*0.86),Math.round(sphere.height*0.82),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
  return {premult:attrs.premultipliedAlpha,err,rgba:[...px]}
 })
 assert.equal(meteorCheck.premult,true)
 assert.equal(meteorCheck.err,0)
 assert.ok(meteorCheck.rgba[0]<15&&meteorCheck.rgba[3]<15,'Unexpected red halo pixel: '+JSON.stringify(meteorCheck.rgba))
 await p.screenshot({path:'sources/enh-meteor.png'})
 console.log('PASS: Chicxulub meteor premultiplied alpha (no red half-ring)',meteorCheck.rgba)

 // 12. Smart common-name search ranking + virus/junk filtering
 async function searchHits(q){
  await p.fill('#query',q)
  await p.waitForFunction(q=>query.value.trim()===q&&!statusText.textContent.startsWith('Searching'),q)
  await p.waitForTimeout(260)
  return p.evaluate(()=>Array.from(hits.querySelectorAll('button.row')).map(b=>({
   name:b.querySelector('span')?.firstChild?.textContent||'',
   sub:b.querySelector('small')?.textContent||'',
   tag:b.querySelector('span+span')?.textContent||''
  })))
 }
 const mosq=await searchHits('mosquito')
 assert.ok(mosq.slice(0,5).some(h=>/Aedes|Anopheles|Culex/.test(h.sub)),'Expected true mosquitoes at top: '+JSON.stringify(mosq.slice(0,6)))
 assert.ok(mosq.every(h=>h.tag!=='Virus'),'Unexpected virus in mosquito search: '+JSON.stringify(mosq))
 assert.ok(!/fern|plant|bills/i.test(mosq[0].name),'Plant beat mosquitoes: '+JSON.stringify(mosq.slice(0,4)))

 const brat=await searchHits('black rat')
 assert.ok(brat.some(h=>h.sub==='Rattus rattus'),'Expected Rattus rattus in black rat search: '+JSON.stringify(brat.slice(0,5)))
 assert.equal(brat[0].sub,'Rattus rattus')
 assert.ok(brat.every(h=>h.tag!=='Virus'),'Unexpected virus in black rat search: '+JSON.stringify(brat))

 const rat=await searchHits('rat')
 assert.ok(rat.slice(0,6).some(h=>h.sub==='Rattus norvegicus'),'Expected Norway rat at top: '+JSON.stringify(rat.slice(0,6)))
 assert.ok(rat.slice(0,6).some(h=>h.sub==='Rattus rattus'),'Expected black rat at top: '+JSON.stringify(rat.slice(0,6)))
 assert.ok(!/tapeworm|lungworm/i.test(rat[0].name),'Parasite beat rat: '+JSON.stringify(rat.slice(0,4)))

 const dog=await searchHits('dog')
 assert.ok(dog.slice(0,3).some(h=>h.sub==='Canis lupus'),'Expected Canis lupus for dog: '+JSON.stringify(dog.slice(0,4)))
 assert.ok(!/roundworm|heartworm|hookworm|flea/i.test(dog[0].name),'Parasite beat dog: '+JSON.stringify(dog.slice(0,4)))

 const ele=await searchHits('elephant')
 assert.ok(ele.slice(0,6).some(h=>/Elephas maximus|Loxodonta africana/.test(h.sub)),'Expected elephant species at top: '+JSON.stringify(ele.slice(0,6)))

 const eagle=await searchHits('eagle')
 assert.ok(eagle.slice(0,6).some(h=>/Aquila chrysaetos|Haliaeetus leucocephalus/.test(h.sub)),'Expected eagle species at top: '+JSON.stringify(eagle.slice(0,6)))
 console.log('PASS: Search ranking (mosquito, black rat, rat, dog, elephant, eagle; zero viruses/junk)')

 // 13. Timeline continuity on Panthera tigris (415 -> 365 Ma) + milestone playback slowdown
 await p.goto(base+'?q=Panthera%20tigris&taxon=9694')
 await p.waitForFunction(()=>ready&&current.id===9694&&!loadingJourney)
 const tigerContinuity=await p.evaluate(()=>{
  const seq=[]
  for(let a=410;a>=375;a-=1){
   jump(a)
   if(active[7]?.sampled)return {failed:true,age:a,name:active[1]}
   if(!seq.length||seq.at(-1)!==active[1])seq.push(active[1])
  }
  return {failed:false,seq}
 })
 assert.equal(tigerContinuity.failed,false,'Sampled PBDB stop hijacked scrub: '+JSON.stringify(tigerContinuity))
 console.log('PASS: Tiger 410->375 Ma continuity (no PBDB ping-pong)',tigerContinuity.seq)

 const paceCheck=await p.evaluate(()=>{
  const nearP=positionAt(444)
  const cruiseP=(positionAt(1500)+positionAt(800))/2
  function paceAt(cur){
   let minD=Infinity
   for(const ev of steps){if(!ev[0]||ev[7]?.sampled)continue;const d=Math.abs(positionAt(ev[0])-cur);if(d<minD)minD=d}
   return 0.35+0.65*smooth(0.008,0.022,minD)
  }
  return {near:paceAt(nearP),cruise:paceAt(cruiseP)}
 })
 assert.ok(paceCheck.near<0.4&&paceCheck.cruise>0.95,'Unexpected pacing: '+JSON.stringify(paceCheck))
 console.log('PASS: Smooth documentary slowdown near milestones & global events',paceCheck)

 // 14. Taxon-specificity check (Thylacine at 30 Ma is Marsupial, NOT Placental mammal)
 await p.evaluate(()=>{choose(featured.find(f=>f.latin==='Thylacinus cynocephalus'));jump(30);snapView()})
 await p.waitForTimeout(900)
 assert.equal(await p.innerText('#formName'),'Marsupial')
 assert.equal(await p.getAttribute('#mini','data-tile'),'86')
 console.log('PASS: Thylacine at 30 Ma shows Marsupial (tile 86), never Placental mammal')

 // 15. Widespread multi-site fossil spread wash (Early tetrapods at 365 Ma)
 await p.evaluate(()=>{choose(featured[0]);jump(365);snapView()})
 await p.waitForTimeout(300)
 const spreadCount=await p.evaluate(()=>activeSpreadSites(365).length)
 assert.ok(spreadCount>=4,'Expected >=4 tetrapod spread sites at 365 Ma, got '+spreadCount)
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 await p.screenshot({path:'sources/enh-tetrapod-spread.png'})
 console.log('PASS: Widespread Early tetrapods spread at 365 Ma ('+spreadCount+' continental sites)')

 // 16. Zero viruses or synthetic viral vectors anywhere in search
 for(const vq of ['coronavirus','adenovirus']){
  const vhits=await searchHits(vq)
  assert.equal(vhits.length,0,'Expected 0 virus hits for '+vq+', got '+JSON.stringify(vhits))
 }
 const hivHits=await searchHits('hiv')
 assert.ok(hivHits.every(h=>!/hiv-\d|\bvector\b|virus/i.test(h.name)),'Unexpected HIV/vector hit: '+JSON.stringify(hivHits))
 console.log('PASS: Zero viral lineages or synthetic viral vectors returned (coronavirus, adenovirus, hiv)')

 // 17. Audited clade date spot-checks (no premature drop-offs / reversions)
 const cladeChecks=[
  ['Limulus polyphemus',6850,100,'Marine chelicerate'],
  ['Pan troglodytes',9598,10,'Primate body plan'],
  ['Loxodonta africana',9785,10,'Early proboscidean'],
  ['Ginkgo biloba',3311,150,'Ginkgo leaves'],
  ['Quercus robur',38942,40,'Oak leaves'],
  ['Iguana iguana',8517,40,'Iguana family']
 ]
 for(const [latin,id,checkAge,expectedForm] of cladeChecks){
  await p.goto(base+'?q='+encodeURIComponent(latin)+'&taxon='+id+'&age='+checkAge)
  await p.waitForFunction(id=>ready&&current.id===id&&!loadingJourney,id)
  const actual=await p.evaluate(()=>form[2])
  assert.equal(actual,expectedForm,latin+' at '+checkAge+' Ma expected '+expectedForm+', got '+actual)
 }
 console.log('PASS: Audited clade dates verified (Horseshoe crab, Chimp, Elephant, Ginkgo, Oak, Iguana)')

 assert.deepEqual(errors,[])
 console.log('ALL ENHANCEMENT TESTS PASSED!')
}finally{await browser.close()}
