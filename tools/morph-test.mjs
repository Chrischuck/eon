import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:830},deviceScaleFactor:2})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 p.setDefaultTimeout(12000)
 await p.goto(pathToFileURL(process.cwd()+'/'+(process.argv[2]||'index.html')).href+'?species=redfoot')
 await p.waitForFunction(()=>readyMap&&!loadingJourney)
 const snap=async n=>p.locator('#life').screenshot({path:'sources/morph-'+n+'.png'})
 await snap('modern')
 // Hold the animation at its exact midpoint even on a software GPU.
 await p.evaluate(()=>{
  const real=window.requestAnimationFrame,now=performance.now()
  window.requestAnimationFrame=fn=>{
   if(fn.name!=='draw')return real(fn)
   if(window.releasePortrait)return real(()=>{})
   return real(()=>{window.releasePortrait=()=>{window.requestAnimationFrame=real;real(fn)};fn(now+360)})
  }
  jump(40)
 })
 await p.waitForSelector('#mini[data-moving] canvas')
 assert.equal(await p.evaluate(()=>$('mini').querySelector('.still').style.opacity),'0')
 await snap('shell')
 await p.evaluate(()=>releasePortrait())
 await p.waitForFunction(()=>!$('mini').dataset.moving)
 await snap('adult')
 await p.evaluate(()=>jump(66))
 await p.waitForTimeout(200)
 await snap('water')
 await p.evaluate(()=>jump(210))
 await p.waitForTimeout(170)
 await p.evaluate(()=>jump(.38))
 await p.waitForFunction(()=>!$('mini').dataset.moving)
 assert.equal(await p.getAttribute('#mini','data-tile'),'59')
 assert.equal(await p.evaluate(()=>$('mini').querySelector('canvas').getContext('webgl2').getError()),0)
 await p.click('#home')
 await p.waitForTimeout(900)
 await p.evaluate(()=>jump(98))
 await p.waitForTimeout(180)
 await snap('gecko')
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.evaluate(()=>jump(365))
 assert.equal(await p.locator('#mini canvas').isVisible(),false)
 assert.equal(await p.getAttribute('#mini','data-tile'),'15')
 assert.deepEqual(errors,[])
 console.log('Portrait checks passed')
}finally{await browser.close()}
