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
   [170843,'Planococcus citri',242,/checklist/i],
   [249532,'Icerya purchasi',207,/checklist/i],
   [32264,'Tetranychus urticae',105,/United Kingdom/],
   [1871888,'Protaphorura changbaiensis',1,/Sino-Japanese region/],
   [3341323,'Kararehius tricuspidatum',1,/Antarctica and the Southern Ocean/],
   [3238412,'Graphium meeki',2,/Solomon Is\./],
   [1336456,'Eminoculus laevigatus',1,/Northern Cape, South Africa/]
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
  // The type locality belongs to the same name but has its own place
  // and citation. Switching back should restore the distribution.
  for(const [id,name,country,kind,code,alias] of [
   [130033,'Waterstoniella brevigena','Indonesia','Holotype','5BV6X'],
   [6999,'Gryllus bimaculatus','Mali','Neotype','3HGL5'],
   [7491,'Trichogramma cordubensis','Spain','Holotype','CCDT6','Trichogramma cordubense']
  ]){
   await page.fill('#query',name)
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current?.id===id&&!loadingJourney&&mapAt(current),id)
   await page.click('#records')
   await page.locator('.switchMap').filter({hasText:/type specimen country/i}).click()
   await page.waitForFunction(()=>!panel.open&&mapAt(current)?.type==='type')
   const result=await page.evaluate(()=>{
    snapView()
    const m=mapAt(current),[p]=m.points
    return [current.id,m.points.length,p.name,following,p.x===targetLon&&p.y===targetLat,m.alias]
   })
   assert.deepEqual(result,[id,1,country,true,true,alias])
   await page.click('#records')
   const section=page.locator('.locationRecords')
   const text=await section.innerText()
   assert(text.includes(kind)&&text.includes('reported country'),text)
   if(alias)assert(text.includes(alias))
   assert.equal(await section.locator('a[href$="/taxon/'+code+'"]').count(),1)
   await page.locator('.switchMap').filter({hasText:/checklist distribution/i}).click()
   await page.waitForFunction(()=>!panel.open&&mapAt(current)?.type==='catalogue')
   const check=await page.evaluate(()=>{
    const m=mapAt(current)
    return [current.id,m.points.length,m.points[0].name,m.alternatives.at(-1).type]
   })
   assert.equal(check[0],id)
   assert.equal(check[3],'type')
   if(id===130033)assert.deepEqual(check.slice(1,3),[1,'Kalimantan Timur, Indonesia'])
  }
  // Dates, country names, public identifiers and the museum location
  // can all differ. Navigate using only the area on the specimen label.
  for(const [id,name,areas,code,gbif,doi,identity] of [
   [645021,'Zoosphaerium neptunus',['Madagascar'],'NHMD000051009',857822439,'nnobcm',
    ['5D7HL','Sphaerotheriidae','Arthrosphaeridae','Butler, 1872','class Diplopoda','MilliBase']],
   [3283664,'Lobophytum lighti',['Philippines · 1914'],'NHMD000075207',2012895974,'wodhis',
    ['72LXY','Alcyoniidae','Sarcophytidae','Moser, 1919','order Malacalcyonacea','World List of Octocorallia']],
   [3219190,'Sonorella sitiens',['Arizona · 1969'],'158562',2451527014,'lfwzak',
    ['7T6TY','Helminthoglyptidae','Xanthonychidae','Pilsbry & Ferriss, 1915','class Gastropoda','MolluscaBase']],
   [104012,'Aclitus obscuripennis',['Netherlands · 1998'],'RMNH.INS.1531514',6550178339,'jgywgc'],
   [37799,'Albinaria hohorsti',['Greece · 2011'],'RMNH.MOL.333746',2444200738,'yefvnk'],
   [3169234,'Amastra biplicata',['Hawaii · 1940'],'153972',2451492005,'lfwzak'],
   [3182187,'Cyclophorus pearsoni',['India','Bhutan'],'RMNH.MOL.452079',5291584807,'yefvnk']
  ]){
   await page.fill('#query',name)
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current?.id===id&&!loadingJourney&&mapAt(current)?.type==='museum',id)
   const summary=await page.evaluate(()=>{
    snapView()
    const m=mapAt(current)
    return [m.key,m.points.map(p=>p.name+(p.year?' · '+p.year:'')),m.points.every(p=>p.region)]
   })
   assert.deepEqual(summary,['Collection areas',areas,true])
   await page.click('#records')
   const section=page.locator('.locationRecords')
   const content=await section.innerText()
   assert(content.includes(code)&&content.includes('present range'),content)
   if(identity){
    assert(identity.every(field=>content.includes(field)),content)
    assert.equal(await section.locator('a[href="https://www.catalogueoflife.org/data/taxon/'+identity[0]+'"]').count(),1)
    assert.equal(await section.locator('a[href$="wwwtax.cgi?id='+id+'"]').count(),1)
   }
   assert.equal(await section.locator('a[href="https://www.gbif.org/occurrence/'+gbif+'"]').count(),1)
   assert.equal(await section.locator('a[href="https://doi.org/10.15468/'+doi+'"]').count(),1)
   assert.equal(await section.locator('.row').count(),areas.length)
   await section.locator('.row').last().click()
   await page.waitForFunction(()=>{
    const {x,y}=mapAt(current).points.at(-1)
    return !panel.open&&!following&&!panGoal&&Math.abs(deltaAngle(lon,x))<1e-6&&Math.abs(lat-y)<1e-6
   })
   await page.click('#reset')
  }
  await page.fill('#query','Philalanka pirrieana')
  await page.press('#query','Enter')
  await page.waitForFunction(()=>current?.id===3210233&&!loadingJourney&&mapAt(current))
  assert.deepEqual(await page.evaluate(()=>{
   const m=mapAt(current)
   return [m.key,m.points.map(p=>p.name),m.points.every(p=>p.region)]
  }),['Published regions',['Western Ghats · India'],true])
  await page.fill('#query','Amastra albolabris')
  await page.press('#query','Enter')
  await page.waitForFunction(()=>current?.id===3169227&&!loadingJourney&&mapAt(current))
  assert.deepEqual(await page.evaluate(()=>{
   const record=mapAt(current)
   return [record.historical,record.points[0].name,record.points.length]
  }),['Historical records','Oʻahu · Hawaiian Islands',1])
  assert.deepEqual(errors,[])
  console.log(width,'complete checklists, camera, source regions and controls passed')
  await ctx.close()
 }
}finally{await browser.close()}
