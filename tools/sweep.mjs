import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const base=pathToFileURL(process.cwd()+'/').href
 await p.goto(base+'Eon.html?species=human&age=3.2&view=family')
 await p.waitForFunction(()=>ready&&readyMap)
 assert.equal(await p.locator('.branch').count(),21)
 await p.click('#close')
 for(let i=0;i<5;i++){
  const result=await p.evaluate(async i=>{
    choose(featured[i]);await loadSites(current)
    let missing=0,offscreen=0,hidden={},discontinuities=[],max=0,prev
    for(let j=0;j<=1600;j++){
      const x=j/1600
      seek(x)
      if(!form||!active||!Number.isFinite(targetLon+targetLat)||Math.abs(cursor-x)>1e-7)throw Error('Invalid frame '+i+' '+age+' '+x+' '+cursor)
      if(age>0&&age<1800&&!focusSite)missing++
      if(focusSite){
       engine.project(...coord(focusSite),targetLon,targetLat)
       if(proj[2]<0){
        offscreen++
        const pair=hidden[focusSite.name]??=[age.toFixed(1),0]
        pair[1]=age.toFixed(1)
       }
      }
      if(prev){
       const travel=Math.hypot(deltaAngle(prev[0],targetLon),prev[1]-targetLat)
       max=Math.max(max,travel)
       if(travel>25)discontinuities.push([age,travel])
      }
      prev=[targetLon,targetLat]
    }
    return [title(current),route.length,missing,offscreen,max,hidden,discontinuities.slice(0,3)]
  },i)
  assert.equal(result[2],0);assert.equal(result[3],0);assert.deepEqual(result[6],[])
  console.log('Stops, missing, beyond horizon, largest view step, sharp moves',result)
 }
 await p.evaluate(()=>{choose(human);jump(4.1);snapView()})
 for(const [width,height] of [[568,320],[667,375],[844,390],[932,430],[320,568],[375,667],[390,844],[706,720],[768,1024],[1024,640],[1280,720],[1366,768],[1440,940]]){
  await p.setViewportSize({width,height})
  const trouble=await p.evaluate(()=>{
   const controls=['life','reset','key','clock','milestones','tracking','transport']
   const bad=[]
   for(const id of controls){
    const r=$(id).getBoundingClientRect()
    const center=document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)
    if(!$(id).contains(center))bad.push([id,center?.id])
    if(r.left<0||r.right>innerWidth||r.bottom>innerHeight)bad.push(id+' clipped')
    for(const other of controls.slice(controls.indexOf(id)+1)){
      const b=$(other).getBoundingClientRect()
      if(r.left<b.right&&b.left<r.right&&r.top<b.bottom&&b.top<r.bottom)bad.push([id,other])
    }
   }
   return bad
  })
  console.log(width,height,trouble)
  if([320,568,667,844,932,706,768,1024,1366].includes(width))await p.screenshot({path:'sources/size-'+width+'.png'})
 }
 await p.goto(base+'walkthrough.html')
 for(const b of await p.locator('nav button').all()){
  await b.click();await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
  console.log(await b.innerText(),await p.locator('img').count())
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
