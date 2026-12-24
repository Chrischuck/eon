// Exercise whole checklists in both viewport sizes. Compare each frame's
// record membership against a simple reference implementation on the CPU.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const file=process.argv[2]||'index.html'
const web=file.startsWith('https://')
const url=web?file:pathToFileURL(resolve(file)).href
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 for(const [width,height] of [[390,844],[1366,860]]){
  const ctx=await browser.newContext({offline:!web,viewport:{width,height},
   isMobile:width<800,hasTouch:width<800,reducedMotion:'reduce'})
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/i.test(r.url())&&(!web||!r.url().startsWith(url)))errors.push(r.url())})
  await page.goto(url+'?q=Planococcus%20citri&taxon=170843')
  for(const [id,name,min,term] of [
   [170843,'Planococcus citri',224,/checklist/i],
   [249532,'Icerya purchasi',188,/checklist/i],
   [32264,'Tetranychus urticae',105,/United Kingdom/],
   [1871888,'Protaphorura changbaiensis',1,/Sino-Japanese region/],
   [3341323,'Kararehius tricuspidatum',1,/Antarctica and the Southern Ocean/]
  ]){
   if(id!==170843){
    await page.fill('#query',name)
    await page.press('#query','Enter')
   }
   await page.waitForFunction(id=>typeof readyMap!=='undefined'&&readyMap&&current?.id===id&&!loadingJourney&&mapAt(current),id)
   if(await page.evaluate(()=>mapAt(current).type!=='catalogue')){
    await page.click('#records')
    await page.locator('.switchMap').filter({hasText:/checklist distribution/i}).click()
    await page.waitForFunction(()=>!panel.open&&mapAt(current).type==='catalogue')
   }
   const length=await page.evaluate(()=>{
    snapView()
    const {points}=mapAt(current)
    const first=points[0]
    if(!following||targetLon!==first.x||targetLat!==first.y)throw Error('Lost follow target')
    return points.length
   })
   assert(length>=min,name+' lost reporting areas')
   await page.waitForFunction(()=>hitTargets.some(h=>h.kind==='location'))
   if(id===170843){
    const sample=await page.evaluate(()=>{
     const {points}=mapAt(current)
     const size=overlay.width,px=size/overlay.clientWidth
     const projections=[]
     for(let i=0;i<72;i++){
      const z=[1,2,5][i%3]
      const dot=(x,y)=>{
       engine.project(x,y,i*5-180,Math.sin(i*.37)*75)
       return [size/2+proj[0]*size*z/2.32,size/2+proj[1]*size*z/2.32,proj[2]]
      }
      const expected=[]
      for(const point of points){
       const [x,y,visible]=dot(point.x,point.y)
       if(visible<0)continue
       const found=expected.find(c=>Math.hypot(c.x-x,c.y-y)<16*px)
       if(found)found.points.push(point)
       else expected.push({x,y,points:[point]})
      }
      const groups=locationClusters(points,dot,px)
      if(JSON.stringify(groups)!==JSON.stringify(expected))throw Error('Cluster changed in view '+i)
      projections.push(dot)
     }
     const samples=[]
     for(const dot of projections){
      const start=performance.now()
      for(let i=0;i<20;i++)locationClusters(points,dot,px)
      samples.push((performance.now()-start)/20)
     }
     samples.sort((a,b)=>a-b)
     return {views:samples.length,medianMs:+samples[36].toFixed(3),p95Ms:+samples[68].toFixed(3)}
    })
    console.log(width,length,'regions, projection and grouping',sample)
   }
   await page.click('#records')
   const records=page.locator('.locationRecords')
   await records.waitFor()
   assert.equal(await records.locator('.row').count(),length)
   assert.match(await records.innerText(),term)
   if(id===170843){
    // A distant entry at the end of the list is still actionable.
    await records.locator('.row').last().click()
    await page.waitForFunction(()=>{
     const {x,y}=mapAt(current).points.at(-1)
     return !panel.open&&!following&&!panGoal&&Math.abs(deltaAngle(lon,x))<1e-6&&Math.abs(lat-y)<1e-6
    })
    await page.click('#reset')
   }else await page.click('#close')
  }
  assert.deepEqual(errors,[])
  console.log(width,'complete checklists, camera, source regions and controls passed')
  await ctx.close()
 }
}finally{await browser.close()}
