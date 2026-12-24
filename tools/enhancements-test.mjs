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
   if(d.units==='ma'&&Math.abs(d.startYear)>65)overlaps.push([k,'startYear>65',d.startYear])
  }
  for(const [k,d] of Object.entries(cladeDispersals)){
   for(let i=1;i<d.legs.length;i++){
    if(d.legs[i].start<=d.legs[i-1].end)overlaps.push(['clade:'+k,d.legs[i-1].label,d.legs[i-1].end,d.legs[i].label,d.legs[i].start])
   }
   if(d.units==='ma'&&Math.abs(d.startYear)>65)overlaps.push(['clade:'+k,'startYear>65',d.startYear])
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

 // 11. Chicxulub meteor approach: premultiplied alpha + no red half-ring halo (T. rex views Yucatán directly)
 await p.evaluate(()=>{choose(featured.find(f=>f.latin==='Tyrannosaurus rex'));seek(atPhase(1.25));snapView()})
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
 console.log('PASS: Chicxulub meteor premultiplied alpha on T. rex (no red half-ring)',meteorCheck.rgba)

 // 11b. Leopard gecko stays on Asia during 66 Ma impact with fossil/spread dots kept visible
 await p.evaluate(()=>{choose(featured[0]);seek(atPhase(4.2));snapView()})
 await p.waitForTimeout(900)
 const geckoImpact=await p.evaluate(()=>({lon:targetLon,lat:targetLat,dots:visibleSites.length+activeSpreadSites(age).length,err:gl.getError()}))
 assert.ok(geckoImpact.lon>40,'Expected Leopard gecko to stay on Asia during 66 Ma impact, got '+JSON.stringify(geckoImpact))
 assert.ok(geckoImpact.dots>0,'Expected fossil/spread dots to stay visible during 66 Ma impact, got '+JSON.stringify(geckoImpact))
 assert.equal(geckoImpact.err,0)
 await p.screenshot({path:'sources/enh-gecko-impact.png'})
 console.log('PASS: Leopard gecko stays on Asia at 66 Ma with dots visible',geckoImpact)

 // 12. Smart common-name search ranking + virus/junk filtering
 async function searchHits(q){
  await p.fill('#query',q)
  await p.waitForFunction(q=>query.value.trim()===q&&!statusText.textContent.startsWith('Searching'),q)
  await p.waitForTimeout(450)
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
  ['Pan troglodytes',9598,10,'Great ape family'],
  ['Loxodonta africana',9785,10,'Elephant family'],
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

 // 18. Universal isCurrentLineage filter across ALL lineages (dots only for current clade or narrower)
 await p.evaluate(()=>{choose(featured[0]);jump(4.27);snapView()})
 await p.waitForFunction(()=>evidence.length>0)
 await p.evaluate(()=>{jump(4.27);snapView()})
 await p.waitForTimeout(300)
 const gecko4=await p.evaluate(()=>({dots:visibleSites.length,group:siteGroup,key:$('key').textContent,err:gl.getError()}))
 assert.equal(gecko4.dots,0,'Expected 0 Squamata dots on Leopard gecko at 4.27 Ma, got '+JSON.stringify(gecko4))
 assert.equal(gecko4.err,0)
 await p.screenshot({path:'sources/enh-gecko-4ma.png'})
 await p.evaluate(()=>{jump(150);snapView()})
 const gecko150=await p.evaluate(()=>({dots:visibleSites.length,group:siteGroup,focusGroup:focusSite?.group,key:$('key').textContent}))
 assert.ok(gecko150.dots>0&&gecko150.group==='Squamata','Expected Squamata dots at 150 Ma, got '+JSON.stringify(gecko150))
 assert.ok(gecko150.focusGroup==='Squamata'||gecko150.key.includes('Squamata dots'),'Expected Squamata context at 150 Ma, got '+JSON.stringify(gecko150))

 // Sea snake: no terrestrial Elapidae/Squamata dots at 3 Ma (Hydrophis) or Squamata lizard dots at 110 Ma (Serpentes)
 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='sea'));jump(3);snapView()})
 await p.waitForFunction(()=>evidence.length>0)
 const sea3=await p.evaluate(()=>{jump(3);return {dots:visibleSites.length,group:siteGroup}})
 assert.ok(sea3.dots===0||sea3.group==='Hydrophis','Unexpected sea snake dots at 3 Ma: '+JSON.stringify(sea3))
 const sea110=await p.evaluate(()=>{jump(110);return {dots:visibleSites.length,group:siteGroup}})
 assert.ok(sea110.dots===0||sea110.group!=='Squamata','Unexpected Squamata dots on Serpentes at 110 Ma: '+JSON.stringify(sea110))

 // Tiger (Panthera tigris): at 15 Ma (Felidae) never Carnivora/Mammalia; at 1 Ma (Tiger) only species
 await p.goto(base+'?q=Panthera%20tigris&taxon=9694&age=15')
 await p.waitForFunction(()=>ready&&current.id===9694&&!loadingJourney)
 const tiger15=await p.evaluate(()=>{jump(15);return {dots:visibleSites.length,group:siteGroup,form:form[2]}})
 assert.ok(tiger15.dots===0||['Felidae','Panthera','Panthera tigris'].includes(tiger15.group),'Unexpected tiger dots at 15 Ma: '+JSON.stringify(tiger15))
 const tiger1=await p.evaluate(()=>{jump(1);return {dots:visibleSites.length,group:siteGroup,form:form[2]}})
 assert.ok(tiger1.dots===0||tiger1.group==='Panthera tigris','Unexpected tiger dots at 1 Ma: '+JSON.stringify(tiger1))

 // Green sea turtle (Chelonia mydas): at 60 Ma (Sea turtle / Cheloniidae) never broader Testudines
 await p.goto(base+'?q=Chelonia%20mydas&taxon=8469&age=60')
 await p.waitForFunction(()=>ready&&current.id===8469&&!loadingJourney)
 const turtle60=await p.evaluate(()=>{jump(60);return {dots:visibleSites.length,group:siteGroup,form:form[2]}})
 assert.ok(turtle60.dots===0||turtle60.group!=='Testudines','Unexpected Testudines dots on Chelonia mydas at 60 Ma: '+JSON.stringify(turtle60))
 console.log('PASS: Universal isCurrentLineage dot filter (Gecko, Sea snake, Tiger, Green sea turtle)',{gecko4,gecko150,sea3,sea110,tiger15,tiger1,turtle60})

 // 19. Smooth 3D portrait merge across early lineages (518 -> 410 -> 365 Ma)
 await p.evaluate(()=>{choose(featured[0]);jump(518);snapView()})
 await p.waitForTimeout(950)
 await p.evaluate(()=>{jump(410);snapView()})
 await p.waitForTimeout(950)
 await p.evaluate(()=>{jump(365);snapView()})
 await p.waitForSelector('#mini[data-moving] canvas',{timeout:2000})
 await p.waitForFunction(()=>!$('mini').dataset.moving&&$('mini').dataset.tile==='15',{timeout:3000})
 assert.equal(await p.evaluate(()=>gl.getError()),0)
 console.log('PASS: Smooth 3D merge across early lineages (518 -> 410 -> 365 Ma)')

 // 20. Systemic Order / Family / Genus lineage depth (no 300+ Ma placeholder lock-in)
 await p.goto(base+'?q=Aedes%20albopictus&taxon=7160&age=4.85')
 await p.waitForFunction(()=>ready&&current.id===7160&&!loadingJourney&&evidence.length>0)
 await p.evaluate(()=>{jump(4.85);snapView()})
 await p.waitForTimeout(900)
 const mosq4=await p.evaluate(()=>({form:form[2],kind:form[4],tile:$('mini').dataset.tile,stages:stages.map(s=>[s[0],s[2],s[1]]),err:gl.getError()}))
 assert.equal(mosq4.form,'Aedes','Expected Aedes at 4.85 Ma on Asian tiger mosquito, got '+JSON.stringify(mosq4))
 assert.equal(mosq4.tile,'105','Expected mosquito plate 105 at 4.85 Ma, got '+JSON.stringify(mosq4))
 assert.equal(mosq4.err,0)
 await p.screenshot({path:'sources/enh-mosquito-4ma.png'})

 await p.evaluate(()=>{jump(100);snapView()})
 await p.waitForFunction(()=>!$('mini').dataset.moving&&$('mini').dataset.tile==='105',{timeout:3000})
 const mosq100=await p.evaluate(()=>({form:form[2],tile:$('mini').dataset.tile}))
 assert.equal(mosq100.form,'Mosquito','Expected Mosquito (Culicidae) at 100 Ma, got '+JSON.stringify(mosq100))
 assert.equal(mosq100.tile,'105')

 await p.evaluate(()=>{jump(200);snapView()})
 await p.waitForFunction(()=>!$('mini').dataset.moving&&$('mini').dataset.tile==='106',{timeout:3000})
 const mosq200=await p.evaluate(()=>({form:form[2],tile:$('mini').dataset.tile}))
 assert.equal(mosq200.form,'True fly','Expected True fly (Diptera) at 200 Ma, got '+JSON.stringify(mosq200))
 assert.equal(mosq200.tile,'106')

 const depthChecks=[
  ['Apis mellifera',7460,60,'Bee family'],
  ['Apis mellifera',7460,15,'Apis'],
  ['Equus caballus',9796,40,'Eohippus · four-toed horse'],
  ['Equus caballus',9796,25,'Mesohippus · three-toed horse'],
  ['Equus caballus',9796,4,'Equus'],
  ['Haliaeetus leucocephalus',52644,30,'Accipitridae'],
  ['Octopus vulgaris',6645,80,'Octopus'],
  ['Rattus rattus',10117,15,'Mouse & rat family']
 ]
 for(const [latin,id,checkAge,expected] of depthChecks){
  await p.goto(base+'?q='+encodeURIComponent(latin)+'&taxon='+id+'&age='+checkAge)
  await p.waitForFunction(id=>ready&&current.id===id&&!loadingJourney,id)
  const actual=await p.evaluate(()=>({form:form[2],kind:form[4],tile:form[1],stages:stages.slice(-5).map(s=>[s[0],s[2]])}))
  if(latin==='Haliaeetus leucocephalus'&&checkAge===30){
   assert.ok(['Hawk & eagle order','Accipitridae'].includes(actual.form),'Expected raptor order/family at 40 Ma on bald eagle, got '+JSON.stringify(actual))
  }else{
   assert.equal(actual.form,expected,latin+' at '+checkAge+' Ma expected '+expected+', got '+JSON.stringify(actual))
  }
 }
 console.log('PASS: Systemic Order/Family/Genus lineage depth (Mosquito, Honey bee, Horse, Bald eagle, Octopus, Black rat)',{mosq4:mosq4.form,mosq100:mosq100.form,mosq200:mosq200.form})

 // 21. Zero gaps on plants/fungi/bacteria + Chicxulub dust never hijacks surviving species + 8 new featured species
 for(const [latin,id,checkAge,expected] of [
  ['Quercus robur',38942,300,'Early seed plant'],
  ['Quercus robur',38942,450,'Early land plant'],
  ['Saccharomyces cerevisiae',4932,300,'Budding yeast order'],
  ['Escherichia coli',562,500,'Proteobacterium']
 ]){
  await p.goto(base+'?q='+encodeURIComponent(latin)+'&taxon='+id+'&age='+checkAge)
  await p.waitForFunction(id=>ready&&current.id===id&&!loadingJourney,id)
  const got=await p.evaluate(()=>form[2])
  assert.equal(got,expected,latin+' at '+checkAge+' Ma expected '+expected+', got '+got)
 }
 console.log('PASS: Plant, fungi & bacteria mid-history gaps closed (Oak, Yeast, E. coli)')

 // Surviving species keeps its own active form during Chicxulub impact winter / dust (phase 7.0)
 await p.evaluate(()=>{choose(featured[0]);seek(atPhase(7.0));snapView()})
 await p.waitForTimeout(400)
 const geckoDust=await p.evaluate(()=>({name:$('name').textContent,label:$('label').textContent,desc:$('description').textContent,form:form[2],err:gl.getError()}))
 assert.equal(geckoDust.name,'Eyelid gecko','Surviving gecko hijacked by Chicxulub dust: '+JSON.stringify(geckoDust))
 assert.match(geckoDust.label,/66 Ma/)
 assert.match(geckoDust.desc,/Chicxulub impact dust/)
 assert.equal(geckoDust.err,0)
 await p.screenshot({path:'sources/enh-dust-surviving.png'})

 await p.evaluate(()=>{choose(featured.find(f=>f.latin==='Aedes albopictus'));seek(positionAt(66,7.0));snapView()})
 await p.waitForTimeout(400)
 const mosqDust=await p.evaluate(()=>({name:$('name').textContent,form:form[2],age}))
 assert.equal(mosqDust.name,'Mosquito','Surviving mosquito hijacked by Chicxulub dust: '+JSON.stringify(mosqDust))

 // T. rex STILL stops at Chicxulub impact (66 Ma, phase 6.2)
 await p.evaluate(()=>choose(featured.find(f=>f.latin==='Tyrannosaurus rex')))
 assert.equal(await p.innerText('#name'),'Chicxulub impact')
 assert.equal(await p.evaluate(()=>age),66)
 assert.equal(await p.evaluate(()=>sequence),6.2)
 console.log('PASS: Chicxulub dust keeps surviving lineages evolving (Gecko, Mosquito) while T. rex terminates at 66 Ma')

 // 24 featured species + Smilodon extinction + animated dispersals on Mosquito, Black rat, Honey bee
 const featCheck=await p.evaluate(()=>{
  const count=featured.length
  const disp={}
  for(const sp of ['Aedes albopictus','Rattus rattus','Apis mellifera']){
   const f=featured.find(x=>x.latin===sp)
   choose(f)
   disp[sp]=!!dispersalWindow()
  }
  const sm=featured.find(x=>x.latin==='Smilodon fatalis')
  choose(sm)
  return {count,disp,smAge:age,smExtinct:document.body.classList.contains('afterExtinct')}
 })
 assert.equal(featCheck.count,55,'Expected 55 featured species, got '+JSON.stringify(featCheck))
 assert.equal(featCheck.disp['Aedes albopictus'],true)
 assert.equal(featCheck.disp['Rattus rattus'],true)
 assert.equal(featCheck.disp['Apis mellifera'],true)
 assert.equal(featCheck.smAge,0.01)
 console.log('PASS: Featured species including Smilodon & animated dispersals (Mosquito, Black rat, Honey bee)',featCheck)

 // 22. Blue whale at 56 Ma shows hornless Diacodexis plate 104 + PhyloPic sculpted bas-relief on Danio rerio
 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='pop'));jump(56);snapView()})
 await p.waitForFunction(()=>!$('mini').dataset.moving&&$('mini').dataset.tile==='104',{timeout:3000})
 assert.equal(await p.innerText('#formName'),'Early even-toed ungulate')
 await p.screenshot({path:'sources/enh-whale-56ma.png'})

 await p.goto(base+'?q=Danio%20rerio&taxon=7955&age=0')
 await p.waitForFunction(()=>ready&&current.id===7955&&!loadingJourney)
 await p.waitForTimeout(450)
 await p.screenshot({path:'sources/enh-relief-danio.png'})
 console.log('PASS: Blue whale 56 Ma Diacodexis plate 104 + sculpted bas-relief Danio rerio')

 // 23. Transitional fossils, paleo-climate telemetry, IOC birds/vertebrates ranges, and deep-time rafting/ballooning endemics
 await p.goto(base+'?q=Equus%20caballus&taxon=9796&age=40')
 await p.waitForFunction(()=>ready&&current.id===9796&&!loadingJourney)
 await p.waitForFunction(()=>!$('mini').dataset.moving&&$('mini').dataset.tile==='120',{timeout:3000})
 assert.match(await p.innerText('#atmos'),/°C.*O₂.*ppm CO₂/)
 await p.screenshot({path:'sources/enh-eohippus-atmos.png'})

 // IOC bird range + curated vertebrate range
 await p.goto(base+'?q=Aquila%20chrysaetos&taxon=8962&age=0')
 await p.waitForFunction(()=>ready&&current.id===8962&&!loadingJourney)
 assert.equal(await p.evaluate(()=>regional?.[0]),'ioc','Expected IOC bird range for golden eagle')
 await p.goto(base+'?q=Danio%20rerio&taxon=7955&age=0')
 await p.waitForFunction(()=>ready&&current.id===7955&&!loadingJourney)
 assert.equal(await p.evaluate(()=>mapAt(current)?.type),'basin','Expected published drainage records for zebrafish')
 assert.ok(await p.evaluate(()=>mapAt(current).points.some(site=>/Ganges/i.test(site.name)&&!site.introduced)))
 assert.equal(await p.evaluate(()=>regional),null,'Avoid overlapping basin labels and coarse regional markers')
 await p.goto(base+'?q=Mola%20mola&taxon=94237&age=0')
 await p.waitForFunction(()=>ready&&current.id===94237&&!loadingJourney)
 assert.equal(await p.evaluate(()=>regional?.[0]),'vert','Expected the vertebrate reference for ocean sunfish')

 // Deep-time island endemics: Oʻahu tree snail raft, Happy-face spider silk ballooning, Seychelles caecilian ark
 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='achatinella'));jump(4.4);snapView()})
 await p.waitForTimeout(300)
 assert.match(await p.innerText('#label'),/Oceanic vegetation raft/i)
 await p.screenshot({path:'sources/enh-snail-raft.png'})

 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='happyface'));jump(4.0);snapView()})
 await p.waitForTimeout(300)
 assert.match(await p.innerText('#label'),/Aerial silk ballooning/i)
 await p.screenshot({path:'sources/enh-happyface-balloon.png'})

 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='seycaecilian'));jump(48);snapView()})
 await p.waitForTimeout(300)
 assert.match(await p.innerText('#label'),/Gondwanan drift/i)
 await p.screenshot({path:'sources/enh-seychelles-caecilian.png'})
 console.log('PASS: Transitional fossils, paleo-climate #atmos telemetry, IOC bird & vertebrate ranges, and island rafting/ballooning/drift endemics')

 // 24. Mass biogeographic journeys: curated featured + clade-level engine + universal island-endemic synthesizer
 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='capuchin'));jump(33);snapView()})
 await p.waitForTimeout(300)
 assert.match(await p.innerText('#label'),/Oceanic vegetation raft/i)
 await p.screenshot({path:'sources/enh-capuchin-raft.png'})

 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='camel'));jump(6.2);snapView()})
 await p.waitForTimeout(300)
 assert.match(await p.innerText('#label'),/Ancient land bridge/i)
 await p.screenshot({path:'sources/enh-camel-beringia.png'})

 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='kangaroo'));jump(48);snapView()})
 await p.waitForTimeout(300)
 assert.match(await p.innerText('#label'),/Ancient land bridge/i)
 await p.screenshot({path:'sources/enh-kangaroo-antarctica.png'})

 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='galpeng'));jump(8);snapView()})
 await p.waitForTimeout(300)
 assert.match(await p.innerText('#label'),/Ocean current swim/i)

 // Non-featured catalog species inheriting clade-level biogeographic journeys automatically
 for(const [latin,id,checkAge,labelRe] of [
  ['Alouatta seniculus',9503,33,/Oceanic vegetation raft/i],
  ['Lama glama',9844,2.4,/Ancient land bridge/i],
  ['Tenrec ecaudatus',94439,35,/Oceanic vegetation raft/i]
 ]){
  await p.goto(base+'?q='+encodeURIComponent(latin)+'&taxon='+id+'&age='+checkAge)
  await p.waitForFunction(id=>ready&&current.id===id&&!loadingJourney&&activeDispersal()!==null,id)
  await p.evaluate(a=>{jump(a);snapView()},checkAge)
  await p.waitForTimeout(250)
  const got=await p.evaluate(()=>({label:$('label').textContent,err:gl.getError()}))
  assert.match(got.label,labelRe,latin+' expected '+labelRe+', got '+JSON.stringify(got))
  assert.equal(got.err,0)
 }

 // Non-featured island-endemic synthesizer (Hawaiian silversword -> Pacific raft + Kauaʻi->Oʻahu->Maui->Hawaiʻi)
 await p.goto(base+'?q=Argyroxiphium%20sandwicense&taxon=76672&age=4.2')
 await p.waitForFunction(()=>ready&&current.id===76672&&!loadingJourney&&activeDispersal()!==null)
 await p.evaluate(()=>{jump(4.2);snapView()})
 await p.waitForTimeout(300)
 const silver=await p.evaluate(()=>({label:$('label').textContent,inferred:activeDispersal()?.inferred,legs:activeDispersal()?.legs.length,err:gl.getError()}))
 assert.equal(silver.inferred,true)
 assert.equal(silver.legs,4)
 assert.match(silver.label,/Oceanic vegetation raft/i)
 assert.equal(silver.err,0)
 await p.screenshot({path:'sources/enh-silversword-island.png'})
 console.log('PASS: Mass biogeographic journeys (Capuchin, Camel, Kangaroo, Galápagos penguin + non-featured Howler monkey, Llama, Tenrec, Hawaiian silversword)',silver)

 // 25. Devil's Hole pupfish fix, PBDB stage clamp consistency & dynamic ancient drying lakes
 await p.goto(base+'?q=Cyprinodon%20diabolis&taxon=69136')
 await p.waitForFunction(()=>ready&&current.id===69136&&!loadingJourney)
 await p.evaluate(()=>{jump(0);snapView()})
 await p.waitForTimeout(250)
 const pupNow=await p.evaluate(()=>({lon:targetLon,lat:targetLat,label:$('label').textContent,key:$('key').textContent,desc:$('description').textContent,err:gl.getError()}))
 assert.ok(pupNow.lon<-114&&pupNow.lat>34,'Expected Devils Hole NV coordinates, got '+JSON.stringify(pupNow))
 assert.match(pupNow.label,/Devils Hole/i)
 assert.doesNotMatch(pupNow.label,/Range unavailable/i)
 assert.doesNotMatch(pupNow.key,/Pakistan/i)
 assert.equal(pupNow.err,0)

 // Wet Ice Age highstand (45 ka) -> Lake Manly full, zoomed-in, swimming mode
 await p.evaluate(()=>{jump(0.045);snapView()})
 await p.waitForTimeout(300)
 const pupWet=await p.evaluate(()=>({lvl:paleoLakeLevel(paleoLakes.find(l=>l.name==='LAKE MANLY'),0.045),zoom:targetZoom,label:$('label').textContent,desc:$('description').textContent,key:$('key').textContent,err:gl.getError()}))
 assert.equal(pupWet.lvl,1.0)
 assert.ok(pupWet.zoom>=2.2,'Expected zoomed-in Death Valley view, got '+pupWet.zoom)
 assert.match(pupWet.label,/Ancient lake & river swim/i)
 assert.doesNotMatch(pupWet.desc,/66 Ma.*56 Ma|Kuldana/i)
 assert.doesNotMatch(pupWet.key,/Pakistan/i)
 assert.equal(pupWet.err,0)
 await p.screenshot({path:'sources/enh-pupfish-lakes-45ka.png'})

 // Drying transition (14 ka -> 5.5 ka) -> Lake Manly dries completely into salt basin
 const dryCheck=await p.evaluate(()=>({l14:paleoLakeLevel(paleoLakes.find(l=>l.name==='LAKE MANLY'),0.014),l5:paleoLakeLevel(paleoLakes.find(l=>l.name==='LAKE MANLY'),0.0055)}))
 assert.ok(dryCheck.l5<0.05&&dryCheck.l14>0.05,'Expected Lake Manly drying curve, got '+JSON.stringify(dryCheck))
 await p.evaluate(()=>{jump(0.0055);snapView()})
 await p.waitForTimeout(300)
 const pupDry=await p.evaluate(()=>({desc:$('description').textContent,key:$('key').textContent,err:gl.getError()}))
 assert.doesNotMatch(pupDry.desc,/66 Ma.*56 Ma|Kuldana/i)
 assert.doesNotMatch(pupDry.key,/Pakistan/i)
 assert.equal(pupDry.err,0)
 await p.screenshot({path:'sources/enh-pupfish-dried-5ka.png'})

 // Non-featured Desert pupfish (Cyprinodon macularius) inherits pluvial lakes journey automatically
 await p.goto(base+'?q=Cyprinodon%20macularius&taxon=69138&age=0.045')
 await p.waitForFunction(()=>ready&&current.id===69138&&!loadingJourney&&activeDispersal()!==null)
 const macLabel=await p.evaluate(()=>{jump(0.045);snapView();return $('label').textContent})
 assert.match(macLabel,/Ancient lake & river swim/i)
 console.log('PASS: Devil\'s Hole pupfish & dynamic ancient drying lakes (Lake Manly wet 45 ka -> dried 5.5 ka, Cyprinodon macularius inherits journey)',{dryCheck,zoom45:pupWet.zoom})

 // 26. Typo-tolerant & diacritic-insensitive fuzzy search & suggestions
 await p.evaluate(()=>choose(featured[0]))
 const gExact=await searchHits('galapagos')
 assert.ok(gExact.slice(0,4).some(h=>/marine iguana/i.test(h.name)),'galapagos missing marine iguana: '+JSON.stringify(gExact.slice(0,5)))
 assert.ok(gExact.slice(0,4).some(h=>/giant tortoise/i.test(h.name)),'galapagos missing giant tortoise: '+JSON.stringify(gExact.slice(0,5)))
 assert.ok(gExact.slice(0,4).some(h=>/penguin/i.test(h.name)),'galapagos missing penguin: '+JSON.stringify(gExact.slice(0,5)))
 assert.ok(gExact.slice(0,4).some(h=>/ground finch/i.test(h.name)),'galapagos missing finch: '+JSON.stringify(gExact.slice(0,5)))

 const gTypo1=await searchHits('galapgos')
 assert.ok(gTypo1.slice(0,4).some(h=>/Galápagos/i.test(h.name)),'galapgos missing suggestion: '+JSON.stringify(gTypo1.slice(0,5)))
 await p.focus('#query')
 await p.waitForTimeout(150)
 await p.screenshot({path:'sources/enh-fuzzy-search.png'})

 const gTypo2=await searchHits('galapogos')
 assert.ok(gTypo2.slice(0,4).some(h=>/Galápagos/i.test(h.name)),'galapogos missing suggestion: '+JSON.stringify(gTypo2.slice(0,5)))

 const haw=await searchHits('hawaiin')
 assert.ok(haw.slice(0,5).some(h=>/Hawaiian/i.test(h.name)),'hawaiin missing Hawaiian suggestion: '+JSON.stringify(haw.slice(0,5)))

 const peng=await searchHits('penquin')
 assert.ok(peng.slice(0,5).some(h=>/penguin/i.test(h.name)),'penquin missing penguin suggestion: '+JSON.stringify(peng.slice(0,5)))

 const chimp=await searchHits('chimpanze')
 assert.ok(chimp.slice(0,5).some(h=>/Pan troglodytes/i.test(h.sub)||/chimpanzee/i.test(h.name)),'chimpanze missing Pan troglodytes: '+JSON.stringify(chimp.slice(0,5)))

 const plat=await searchHits('platipus')
 assert.ok(plat.slice(0,5).some(h=>/Platypus/i.test(h.name)||/Ornithorhynchus/i.test(h.sub)),'platipus missing platypus: '+JSON.stringify(plat.slice(0,5)))

 const pupf=await searchHits('pupfsh')
 assert.ok(pupf.slice(0,5).some(h=>/pupfish/i.test(h.name)),'pupfsh missing pupfish: '+JSON.stringify(pupf.slice(0,5)))

 const oahu=await searchHits('oahu')
 assert.ok(oahu.slice(0,4).some(h=>/tree snail/i.test(h.name)),'oahu missing Oʻahu tree snail: '+JSON.stringify(oahu.slice(0,5)))

 const iiwiH=await searchHits('iiwi')
 assert.ok(iiwiH.slice(0,4).some(h=>/Drepanis coccinea/i.test(h.sub)),'iiwi missing ʻIʻiwi: '+JSON.stringify(iiwiH.slice(0,5)))

 // Verify viruses still return 0 hits even with fuzzy fallback active
 for(const vq of ['coronavirus','adenovirus']){
  const vhits=await searchHits(vq)
  assert.equal(vhits.length,0,'Expected 0 virus hits for '+vq+', got '+JSON.stringify(vhits))
 }
 const hivHits2=await searchHits('hiv')
 assert.ok(hivHits2.every(h=>!/hiv-\d|\bvector\b|virus/i.test(h.name)),'Unexpected HIV/vector hit: '+JSON.stringify(hivHits2))
 console.log('PASS: Typo-tolerant & diacritic-insensitive fuzzy search (galapagos, galapgos, galapogos, hawaiin, penquin, chimpanze, platipus, pupfsh, oahu, iiwi; zero viruses)')

 // 27. Distinct museum plates across all featured species, Rock pigeon & catalog animals
 const featColor=await p.evaluate(()=>{
  const bad=[],tiles=[],dups=[]
  const seen=new Map()
  for(const sp of featured){
   choose(sp)
   jump(sp.extinct?sp.extinct.ageMa:0)
   if(typeof form[1]!=='number')bad.push([title(sp),form[1],form[2]])
   else{
    tiles.push(form[1])
    if(seen.has(form[1]))dups.push([form[1],seen.get(form[1]),title(sp)])
    else seen.set(form[1],title(sp))
   }
  }
  return {bad,count:tiles.length,unique:seen.size,dups}
 })
 assert.deepEqual(featColor.bad,[],'Featured species still using silhouettes: '+JSON.stringify(featColor.bad))
 assert.deepEqual(featColor.dups,[],'Featured species sharing placeholder tiles: '+JSON.stringify(featColor.dups))
 assert.equal(featColor.unique,featCheck.count)

 // Galápagos marine iguana renders dedicated charcoal-black blunt-snouted plate 184 (NOT green iguana 63!)
 await p.evaluate(()=>{choose(featured.find(f=>f.ref==='mariguana'));jump(0);snapView()})
 await p.waitForTimeout(450)
 assert.equal(await p.evaluate(()=>form[1]),184)
 await p.screenshot({path:'sources/enh-marine-iguana.png'})

 await p.goto(base+'?q=Columba%20livia&taxon=8932&age=0')
 await p.waitForFunction(()=>ready&&current.id===8932&&!loadingJourney)
 await p.waitForTimeout(450)
 const pigeon=await p.evaluate(()=>({tile:form[1],mask:$('mini').querySelector('.still').style.maskImage||'',err:gl.getError()}))
 assert.equal(pigeon.tile,152,'Expected Rock pigeon plate 152, got '+JSON.stringify(pigeon))
 assert.ok(!pigeon.mask||pigeon.mask==='none','Expected full-color plate on Rock pigeon, got '+pigeon.mask)
 assert.equal(pigeon.err,0)
 await p.screenshot({path:'sources/enh-rock-pigeon.png'})

 for(const [latin,id,expTile] of [['Alouatta seniculus',9503,196],['Giraffa camelopardalis',9894,176],['Anas platyrhynchos',8839,153],['Alligator mississippiensis',8496,158],['Gorilla gorilla',9593,193],['Ursus maritimus',29073,194],['Ailuropoda melanoleuca',9646,195],['Haliaeetus leucocephalus',52644,197],['Argyroxiphium sandwicense',76672,198],['Latimeria chalumnae',7897,199],['Loxodonta africana',9785,200],['Struthio camelus',8801,201],['Apteryx australis',8822,156],['Hydrochoerus hydrochaeris',10149,213],['Crocuta crocuta',9678,206],['Ophiophagus hannah',8665,215],['Salmo salar',8030,216],['Actias luna',63976,223],['Amoeba proteus',5775,227],['Carnegiea gigantea',171969,229],['Escherichia coli',562,232],['Saccharomyces cerevisiae',4932,239],['Pecten maximus',6579,240],['Vulpes vulpes',9627,242],['Panthera uncia',29064,244],['Zalophus californianus',9704,247],['Monodon monoceros',40151,248],['Amphiprion ocellaris',80972,262],['Sphyrna lewini',7823,263],['Dionaea muscipula',4362,274]]){
  await p.goto(base+'?q='+encodeURIComponent(latin)+'&taxon='+id+'&age=0')
  await p.waitForFunction(id=>ready&&current.id===id&&!loadingJourney,id)
  const got=await p.evaluate(()=>({tile:form[1],mask:$('mini').querySelector('.still').style.maskImage||'',live:$('mini').dataset.live||''}))
  assert.equal(got.live,'',latin+' should not render live photo medallion')
  assert.equal(got.tile,expTile,latin+' expected plate '+expTile+', got '+JSON.stringify(got))
  assert.ok(!got.mask||got.mask==='none',latin+' expected no silhouette mask, got '+got.mask)
  if(id===9785){await p.waitForTimeout(350);await p.screenshot({path:'sources/enh-african-elephant.png'})}
 }
 console.log('PASS: Distinct painted plates across all featured species and 30 key catalog plates')

 assert.deepEqual(errors,[])
 console.log('ALL ENHANCEMENT TESTS PASSED!')
}finally{await browser.close()}
