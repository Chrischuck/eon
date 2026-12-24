// Run offline on the folder or standalone edition. Repeated studio visits
// should never exhaust the browser's context budget and blank the globe.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--max-active-webgl-contexts=4']})
try{
 const file=process.argv[2]||'index.html'
 const page=await browser.newPage({offline:true,viewport:{width:390,height:844},isMobile:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  window.studioStats={contexts:0,lost:0}
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   if(type==='webgl2'&&this.classList.contains('studioCanvas'))studioStats.contexts++
   return get.call(this,type,...args)
  }
  document.addEventListener('webglcontextlost',e=>{
   if(e.target.id==='planet')studioStats.lost++
  },true)
 })
 await page.goto(pathToFileURL(process.cwd()+'/'+file).href+'?species=gecko')
 await page.waitForFunction(()=>ready&&readyMap&&!loadingJourney)
 const visits=async(count,moving)=>page.evaluate(async([count,moving])=>{
  const frame=()=>new Promise(requestAnimationFrame)
  for(let i=0;i<count;i++){
   $('life').click()
   if(!inside.querySelector('.studioRange'))throw Error('Missing controls')
   if(moving){
    const info=await studioCtrl.renderAt(i%2 ? .2 : .8)
    if(!info)throw Error('No 3D surface for visit '+i)
   }
   $('close').click()
   await frame()
   if(gl.isContextLost())throw Error('Globe lost on visit '+i)
  }
  return {...studioStats,error:gl.getError()}
 },[count,moving])
 assert.deepEqual(await visits(24,false),{contexts:0,lost:0,error:0})
 assert.deepEqual(await visits(24,true),{contexts:1,lost:0,error:0})
 await page.click('#life')
 await page.locator('.studioRange').evaluate(s=>{s.value='450';s.dispatchEvent(new Event('input'))})
 await page.waitForFunction(()=>!studioCanvas.hidden)
 // Exercise restoration while a specimen is visible. A lost GPU context
 // must leave the painting available and recover without a reload.
 await page.evaluate(()=>{
  window.resetStudio=studioDevice.gpu.getExtension('WEBGL_lose_context')
  resetStudio.loseContext()
 })
 await page.waitForFunction(()=>studioCanvas.hidden&&!inside.querySelector('.studioStill').hidden)
 await page.evaluate(()=>resetStudio.restoreContext())
 await page.waitForFunction(()=>!studioCanvas.hidden&&studioDevice&&!studioDevice.gpu.isContextLost())
 assert.deepEqual(await page.evaluate(()=>[studioStats.lost,gl.getError(),studioDevice.gpu.getError()]),[0,0,0])
 assert.deepEqual(errors,[])
 console.log(file,'24 still visits, 24 interactive visits, context reuse, still fallback and 3D recovery passed')
}finally{await browser.close()}
