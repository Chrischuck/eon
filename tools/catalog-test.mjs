import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:749,height:752}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack)})
 p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
 p.setDefaultTimeout(10000)
 await p.goto(pathToFileURL(process.cwd()+'/'+(process.argv[2]||'Eon.html')).href+(process.argv[2]?.includes('tortoise.html')?'':'?species=redfoot&age=0.381492'))
 await p.waitForFunction(()=>ready&&readyMap&&!loadingJourney)
 const shot=async n=>p.screenshot({path:'sources/'+n+'.png'})
 console.log('initial',await p.evaluate(()=>[form,active,focusSite,current.ref,extraSteps.map(e=>[e[0],e[1]])]))
 assert.equal(await p.innerText('#formName'),'Red-footed tortoise')
 assert.equal(await p.evaluate(()=>age),.381492)
 assert.equal(await p.evaluate(()=>visibleSites.length),0)
 assert.equal(await p.evaluate(()=>focusSite.a),0)
 await shot('tort-check')
 const state=await p.evaluate(()=>{
  const results=[]
  for(const x of [220,210,66,53,36,22.5,19.1,9.438,3.7,.381492,.00585,0]){
    jump(x);results.push([age,form[1],active[1],focusSite?.name,$('label').textContent])
    if(!Number.isFinite(targetLon+targetLat))throw Error('bad angle')
  }
  return results
 })
 console.log(state)
 assert.ok(state.slice(2).every(r=>[58,59,61].includes(r[1])))
 assert.ok(state.filter(r=>r[0]<66&&r[0]>0).length>4)
 await p.click('#records')
 await p.fill('.recordQuery','1135676')
 await p.locator('#inside .site button').first().click()
 assert.equal(await p.evaluate(()=>focusSite.id),1135676)
 assert.match(await p.innerText('#label'),/11.7.*present/i)
 await p.click('#more');await p.click('#close')
 await p.click('#startAt');await p.getByText('Automatic',{exact:false}).first().click()
 assert.equal(await p.evaluate(()=>age),538.8)
 assert.equal(await p.innerText('#period'),'Cambrian')
 await p.click('#startAt');await p.getByText('Full history',{exact:false}).first().click()
 assert.equal(await p.evaluate(()=>age),3800)
 await p.click('#startAt');await p.getByText('Automatic',{exact:false}).first().click()
 const find=async (q,id)=>{
  await p.fill('#query',q);await p.press('#query','Enter')
  await p.waitForFunction(id=>current.id===id&&!loadingJourney,id)
  console.log(q,await p.evaluate(()=>[title(current),regional?.[0],evidence.map(g=>g.rank),steps.length,form[2],startAge()]))
 }
 const beforeVirus=await p.evaluate(()=>current.id)
 await p.fill('#query','Red footed tortoise adenovirus 1')
 await p.waitForTimeout(300)
 assert.equal(await p.locator('#hits button.row').count(),0)
 await p.press('#query','Enter')
 await p.waitForTimeout(200)
 assert.equal(await p.evaluate(()=>current.id),beforeVirus)
 await p.fill('#query','coronavirus')
 await p.waitForTimeout(300)
 assert.equal(await p.locator('#hits button.row').count(),0)
 console.log('Viruses excluded from catalog search')
 await find('redfoot tortoise',50047)
 // The regional name "brown hare" can also find the Cape hare. Prefer
 // the displayed name and retain the right map and art for each query.
 for(const [term,id,mdd] of [['brown hare',9983,'1001090'],['Cape hare',9981,'1001085'],['European brown hare',9983,'1001090']]){
  await find(term,id)
  assert.deepEqual(await p.evaluate(()=>[form[6].source,regional[0],regional[1]]),[id,'mdd',mdd])
 }
 await find('bat anole',1562751)
 await find('Nicaraguan worm lizard',795474)
 assert.equal(await p.evaluate(()=>form[2]),'Jinotega worm salamander')
 await find('roughskin catshark',1053695)
 await find('Ctenodrilus serratus',40316)
 assert.equal(await p.evaluate(()=>form[2]),'Ctenodrilus serratus')
 await find('Panthera tigris',9694)
 assert.equal(await p.evaluate(()=>regional[0]),'mdd')
 assert.equal(await p.evaluate(()=>evidence[0].rank),'species')
 await p.click('#records')
 await p.locator('#inside details').first().locator('summary').click()
 await p.locator('#inside details').first().locator('button').first().click()
 await find('Ginkgo biloba',3311)
 assert.equal(await p.evaluate(()=>regional[0]),'kew')
 assert.equal(await p.evaluate(()=>startAge()),3800)
 await find('Red footed tortoise',50047)
 await p.click('#play');await p.waitForFunction(()=>age<538.8&&age>500);await p.click('#play')
 await p.evaluate(()=>{jump(0);snapView()})
 await p.click('#records');await p.getByText('Explore records by year').click()
 assert.equal(await p.evaluate(()=>observations[current.ref][1].length),499)
 await p.click('#milestones')
 await p.fill('#query','Chelonoidis carbonarius');await p.press('#query','Enter')
 await p.evaluate(()=>{jump(.381492);snapView()})
 await p.waitForTimeout(1000)
 for(const [width,height] of [[390,844],[320,568],[749,752],[1024,640],[1366,768]]){
  await p.setViewportSize({width,height})
  const layout=await p.evaluate(()=>{
   const bad=[],controls=['clock','transport','timelineTools','key','life','reset','tracking','records','more']
   for(const [i,id] of controls.entries()){
    const a=$(id).getBoundingClientRect()
    for(const other of controls.slice(i+1)){
     const b=$(other).getBoundingClientRect()
     if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)bad.push([id,other])
    }
    if(!$(id).contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2)))bad.push(id+' covered')
   }
   return bad
  })
  console.log(width,layout);assert.deepEqual(layout,[])
  await shot('red-'+width)
 }
 assert.deepEqual(errors,[])
 console.log('catalog checks passed')
}finally{await browser.close()}
