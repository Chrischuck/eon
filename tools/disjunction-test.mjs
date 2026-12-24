// Exercise the complete comparison, including file:// selection without a
// network, an external species key, the globe hit areas and time scrubbing.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {taxonomy} from './taxonomy.mjs'

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const catalog=taxonomy()
const files=process.argv.length>2?process.argv.slice(2):['index.html','Eon.html']
const screens=[[320,568],[360,640],[375,667],[375,812],[390,844],[393,852],[412,915],[430,932],[540,760],
 [568,320],[667,375],[844,390],[915,412],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080]]
function distance([a,b],[c,d]){
 const rad=Math.PI/180
 const h=Math.sin((d-b)*rad/2)**2+Math.cos(b*rad)*Math.cos(d*rad)*Math.sin((c-a)*rad/2)**2
 return (Math.round(12742*Math.asin(Math.sqrt(h))/100)*100).toLocaleString('en-US')+' km'
}

async function checkData(page){
 const cases=await page.evaluate(()=>relativePairs.map(p=>({
  genus:p.genus,count:p.count,distance:p.distance,sources:p.sources.map(k=>refs[k]?.[1]),
  members:p.members.map(s=>({
   id:s.id,key:s.plateKey||s.id,name:s.latin,ref:s.ref,line:s.line,aim:s.aim,desc:s.desc,
   source:refs[s.ref]?.[1],tile:pairPlate(s),plate:museumPortraits[s.plateKey||s.id][1],
   registered:featured.includes(s)&&relativesByRef.get(s.ref)===p
  }))
 })))
 assert.deepEqual(cases.filter(p=>p.count===2).map(p=>p.genus),['Microhexura','Datisca','Liriodendron','Alligator','Latimeria'])
 assert.equal(cases.find(p=>p.genus==='Meta').count,33)
 assert.equal(cases.find(p=>p.genus==='Moggridgea').count,32)
 const tiles=new Set(),keys=new Set()
 for(const p of cases){
  assert.equal(p.members.length,2)
  assert.equal(p.distance,distance(...p.members.map(s=>s.aim)))
  assert.ok(p.sources.length>=2)
  for(const s of p.members){
   assert.ok(s.registered&&p.sources.includes(s.source))
   assert.ok(p.sources.every(url=>url?.startsWith('https://')))
   assert.equal(s.line[0].latin,p.genus)
   assert.equal(s.plate,s.name)
   assert.ok(!tiles.has(s.tile)&&!keys.has(s.key))
   tiles.add(s.tile);keys.add(s.key)
   const path=s.id?catalog.path(s.id).slice(1):catalog.path(94025)
   if(s.id)assert.equal(catalog.label(s.id),s.name)
   else assert.equal(s.key,'wsc13872')
   assert.deepEqual(s.line.map(t=>t.id),path,s.name+' ancestry')
   assert.deepEqual(s.line.map(t=>t.latin),path.map(catalog.label),s.name+' clades')
  }
 }
 return cases
}

async function checkLayouts(page){
 for(const [width,height] of screens){
  await page.setViewportSize({width,height})
  const issues=await page.evaluate(async()=>{
   await document.fonts.ready
   await new Promise(resolve=>requestAnimationFrame(resolve))
   const issues=[]
   for(const pair of relativePairs)for(const s of pair.members){
    choose(s);snapView();drawRange()
    const check=(ok,msg)=>{if(!ok)issues.push(s.ref+' '+msg)}
    check(form[6]?.kind==='species'&&form[1]===pairPlate(s),'wrong painting')
    check(mappedPair()===pair&&hitTargets.length===2,'both markers required')
    const rect=overlay.getBoundingClientRect(),px=overlay.width/rect.width
    for(const hit of hitTargets){
     check(hit.box&&hit.kind==='relative','missing globe label')
     if(!hit.box)continue
     const [x0,y0,x1,y1]=hit.box
     for(const [x,y] of [[hit.x,hit.y],[(x0+x1)/2,(y0+y1)/2]]){
      const u=rect.left+x/px,v=rect.top+y/px
      check(document.elementFromPoint(u,v)===overlay&&findHit(u,v)===hit,'covered marker or label')
     }
    }
    const article=document.querySelector('article')
    check(article.scrollWidth<=article.clientWidth+1,'horizontal overflow')
    for(const id of ['pairGuide','visitRelative','whyApart','more','records']){
     const control=$(id),r=control.getBoundingClientRect()
     check(r.height>0&&r.bottom<=article.getBoundingClientRect().bottom+1&&
      control.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),'covered '+id)
    }
   }
   return issues
  })
  assert.deepEqual(issues,[],width+'×'+height+' '+issues.join(', '))
 }
 // As the globe turns, a label may move or drop away from the limb. It
 // must never hide the other marker or make another label unclickable.
 await page.setViewportSize({width:390,height:844})
 const conflicts=await page.evaluate(()=>{
  const issues=[]
  for(const pair of relativePairs){
   choose(pair.members[0]);setFollowing(false)
   for(const x of [-90,-45,0,45,90])for(const y of [-75,-30,0,30,75])for(const z of [.7,1,2.3]){
    lon=pair.center[0]+x;lat=y;zoom=z;drawRange()
    if(hitTargets.length!==2)continue
    for(const pin of hitTargets){
     if(!pin.box)continue
     const [l,t,r,b]=pin.box,other=hitTargets.find(h=>h!==pin)
     if(other.x>=l&&other.x<=r&&other.y>=t&&other.y<=b)issues.push([pair.genus,x,y,z,'pin'])
     if(other.box&&r>other.box[0]&&l<other.box[2]&&b>other.box[1]&&t<other.box[3])issues.push([pair.genus,x,y,z,'label'])
    }
   }
  }
  return issues
 })
 assert.deepEqual(conflicts,[])
}

async function test(file){
 const mobile=file==='index.html'
 const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
 const context=await browser.newContext({offline:true,viewport,isMobile:mobile,hasTouch:mobile,
  deviceScaleFactor:mobile?2:1,reducedMotion:'reduce'})
 try{
  const page=await context.newPage(),errors=[]
  page.setDefaultTimeout(25000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const base=pathToFileURL(process.cwd()+'/'+file).href
  const wait=async ref=>{
   await page.waitForFunction(ref=>current.ref===ref&&!loadingJourney&&readyMap&&ready,ref)
   await page.evaluate(()=>{snapView();drawRange()})
  }
  const search=async(term,ref)=>{
   await page.fill('#query',term)
   await page.press('#query','Enter')
   await wait(ref)
  }
  const visitFossil=async(ref,id)=>{
   await page.click('.visitFossil')
   await wait(ref)
   assert.ok(await page.evaluate(id=>{
    const [,,,,,,,site]=active
    const g=evidence.find(g=>g.rank==='genus')
    const record=g?.sites.find(r=>r[4]===id)
    return site?.id===id&&focusSite?.id===id&&age===(site.lo+site.hi)/2&&
     g.name===site.group&&record[0]===site.point[0]&&record[1]===site.point[1]&&
     record[2]===site.lo&&record[3]===site.hi&&record[5]===site.taxon&&
     !mappedPair()&&$('relative').hidden&&hitTargets.some(h=>h.kind==='focus')
   },id),'Wrong fossil at '+ref)
   await page.click('#more')
   assert.match(await page.innerText('#inside'),new RegExp('PBDB '+id))
   await page.click('#close')
   await page.click('#pairGuide')
   await wait(ref)
   assert.ok(await page.evaluate(()=>age===0&&!!mappedPair()&&hitTargets.length===2))
  }
  const clickHit=async(index,onLabel)=>{
   const xy=await page.evaluate(([index,onLabel])=>{
    const {x,y,box}=hitTargets[index]
    const r=overlay.getBoundingClientRect(),k=r.width/overlay.width
    return [r.left+k*(onLabel?(box[0]+box[2])/2:x),r.top+k*(onLabel?(box[1]+box[3])/2:y)]
   },[index,onLabel])
   if(mobile)await page.touchscreen.tap(...xy)
   else await page.mouse.click(...xy)
  }
  await page.goto(base+'?species=dollof')
  await wait('dolloff')
  const cases=await checkData(page)
  assert.deepEqual(await page.evaluate(()=>[current.latin,current.id,form[6].source,active[4],mappedPair().distance]),
   ['Meta dolloff',undefined,'wsc13872','dolloff','9,600 km'])
  assert.ok(await page.evaluate(()=>evidence.every(g=>g.rank!=='species')&&evidence.length>0))
  assert.match(await page.getAttribute('#pins','aria-description'),/Meta dolloff in California.+Meta menardi in Italian Alps.+9,600 km/)
  await page.click('#records')
  assert.match(await page.innerText('#inside'),/World Spider Catalog/)
  assert.ok(await page.locator('a[href$="spidersp:013872"]').count())
  assert.doesNotMatch(await page.innerText('#inside'),/NaN|undefined/)
  await page.click('#close')
  await page.click('#more')
  assert.match(await page.innerText('.museumNote'),/Meta dolloff/)
  await page.click('#close')
  await page.click('#life')
  assert.match(await page.innerText('.studioMuseum'),/Meta dolloff/)
  await page.click('#close')
  await page.click('#save')
  await clickHit(0,true)
  await wait('menardi')
  await clickHit(1,false)
  assert.equal(await page.innerText('.pairMembers button:first-child em'),'Meta menardi')
  assert.match(await page.innerText('.pairStudy'),/2 of 33/i)
  await page.click('.pairMembers button:last-child')
  await wait('dolloff')
  await clickHit(0,false)
  await wait('menardi')
  await page.click('#book')
  await page.locator('#inside .row').filter({hasText:'Dolloff'}).click()
  await wait('dolloff')
  await page.click('#save')
  await page.click('#whyApart')
  await visitFossil('dolloff',1153619)
  await page.click('#whyApart')
  await page.locator('#inside .row').filter({hasText:'moss spiders'}).click()
  await wait('moss')
  await page.click('#visitRelative')
  await wait('idahoana')
  assert.match(await page.innerText('#latin'),/Microhexuridae/)
  await page.click('#pairGuide')
  assert.match(await page.innerText('#inside'),/range fragmentation/)
  assert.equal(await page.locator('.gapRow').count(),cases.length)
  const before=await page.locator('.gapDiagram').getAttribute('aria-label')
  await page.locator('.gapChoices button').last().click()
  assert.notEqual(await page.locator('.gapDiagram').getAttribute('aria-label'),before)
  assert.match(await page.innerText('.gapExample'),/long-distance dispersal/)
  await page.click('.visitLiving')
  await wait('rainbowi')
  await page.click('#whyApart')
  assert.match(await page.innerText('#inside'),/2 to 16 million/)
  await page.click('#close')
  await page.click('#query')
  await page.click('#browsePairs')
  await page.locator('.gapChoices button').first().click()
  await visitFossil('tulip',230232)
  await page.click('#pairGuide')
  await page.click('.visitLiving')
  await wait('tulip')
  await page.click('#key')
  await page.click('#togglePair')
  assert.equal(await page.evaluate(()=>mappedPair()),null)
  await page.click('#close')
  await page.click('#reset')
  assert.equal(await page.evaluate(()=>mappedPair().genus),'Liriodendron')
  await page.click('#records')
  const native=page.locator('#inside summary').filter({hasText:'Native'}).first()
  await native.click()
  await native.locator('..').locator('button.row').first().click()
  assert.equal(await page.evaluate(()=>pairMode||!!mappedPair()),false)
  await page.click('#reset')
  await page.click('#layers')
  await page.locator('#inside .row').filter({hasText:'Ranges & fossil'}).click()
  await page.click('#close')
  assert.equal(await page.evaluate(()=>{drawRange();return hitTargets.length}),0)
  await page.click('#reset')
  await search('Dollof cave spider','dolloff')
  await page.click('#compare')
  await page.locator('#compareList button').first().click()
  assert.match(await page.innerText('#inside'),/Meta menardi/)
  await page.click('#compareOnGlobe')
  assert.equal(await page.evaluate(()=>mappedPair().genus),'Meta')
  await page.click('#swapCompare')
  await wait('menardi')
  await page.click('#exitCompare')
  await page.evaluate(async()=>activatePartner(featured[0]))
  assert.ok(await page.isHidden('#relative'))
  await page.click('#exitCompare')
  await page.click('#query')
  await page.click('#browsePlates')
  await page.fill('#plateQuery','Meta dollof')
  await page.click('.plateChoice[data-taxon="wsc13872"]')
  await wait('dolloff')
  await page.fill('#query','disjunct distribution')
  await page.press('#query','Enter')
  await page.waitForSelector('.gapDiagram')
  await page.click('#close')
  for(const p of cases){
   for(const s of p.members){
    await search(s.name,s.ref)
    assert.ok(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])),s.name)
    assert.deepEqual(await page.evaluate(()=>{
     const pair=mappedPair()
     return [hitTargets.length,form[6].latin,active[3],pair.distance,$('records').title]
    }),[2,s.name,s.desc,p.distance,''])
    await page.click('#whyApart')
    assert.equal(await page.locator('.gapSources a').count(),p.sources.length)
    assert.ok(await page.evaluate(()=>panel.scrollWidth<=panel.clientWidth+1))
    await page.click('#close')
    assert.ok(await page.evaluate(()=>{
     for(const t of [.01,1,66,230,538,3800]){
      jump(t);snapView();drawRange()
      if(mappedPair()||!$('relative').hidden||hitTargets.some(h=>h.kind==='relative')||form[6]?.kind==='species'||!Number.isFinite(targetLon+targetLat))return false
     }
     jump(0);snapView();drawRange()
     return mappedPair()&&hitTargets.length===2&&form[6]?.kind==='species'
    }),s.name+' timeline')
   }
  }
  assert.ok(await page.evaluate(()=>{
   const [x,y]=mappedPair().center
   setFollowing(false);lon=x+180;lat=-y;drawRange()
   return !hitTargets.length
  }),'far-side markers')
  if(!mobile)await checkLayouts(page)
  await page.evaluate(()=>choose(featured[0]))
  assert.ok(await page.isHidden('#relative')&&await page.isVisible('#breadcrumb'))
  assert.equal(await page.getAttribute('#pins','aria-description'),null)
  assert.equal(await page.evaluate(()=>gl.getError()),0)
  assert.deepEqual(errors,[])
  console.log(file, cases.length+' comparisons, both lessons, search, sources, bookmarks, globe, timeline and layers passed'+(mobile?' with touch':', '+screens.length+' layouts checked'))
 }finally{await context.close()}
}
try{
 for(const file of files)await test(file)
}finally{await browser.close()}
