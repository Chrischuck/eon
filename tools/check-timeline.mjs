import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1440,height:900},offline:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message,e.stack)})
 p.on('console',m=>{if(m.text().includes('INVALID')||m.type()==='error')console.log(m.text().slice(0,300))})
 await p.goto(pathToFileURL(process.cwd()+'/'+(process.argv[2]||'index.html')).href+'?species=tick&age=18.25')
 await p.waitForFunction(()=>readyMap&&ready&&evidence.length,null,{timeout:10000})
 const snap=async n=>{await p.waitForTimeout(200);await p.screenshot({path:'sources/'+n+'.png'});console.log(n,await p.evaluate(()=>[age,gl.getError(),lon,lat,form[2],$('key').textContent]))}
 await snap('follow')
 for(let a of [3430,1000,315,0,66]){await p.evaluate(t=>jump(t),a);await snap('age'+a)}
 for(let a of [1,5,7.6,12]){await p.evaluate(t=>seek(atPhase(t)),a);await snap('seq'+a)}
 await p.setViewportSize({width:706,height:1230})
 await p.evaluate(()=>jump(18.25))
 await snap('mid')
 await p.setViewportSize({width:390,height:844})
 await snap('small')
 await p.evaluate(()=>jump(0));await snap('small-today')
 await p.click('#life');await snap('steps')
 await p.click('#close')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
