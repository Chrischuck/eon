import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:749,height:752},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 p.setDefaultTimeout(14000)
 await p.goto(pathToFileURL(process.cwd()+'/'+(process.argv[2]||'index.html')).href)
 await p.waitForFunction(()=>ready&&readyMap)
 const r=await p.locator('#pins').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
 const flick=async(hold=false)=>{
  await p.mouse.move(x-50,y);await p.mouse.down()
  await p.mouse.move(x+60,y,{steps:4})
  if(hold)await p.waitForTimeout(200)
  await p.mouse.up()
 }
 const speed=()=>p.evaluate(()=>Math.abs(spin.x))
 await flick()
 const start=await p.evaluate(()=>[lon,spin.x])
 assert.ok(start[1]<0,'Flick has velocity')
 await p.waitForTimeout(220)
 assert.ok(await p.evaluate(a=>lon<a,start[0]))
 assert.ok(await speed() < -start[1])
 await p.mouse.down();await p.mouse.up()
 assert.equal(await speed(),0)
 await flick(true)
 assert.equal(await speed(),0)
 const dev=await p.context().newCDPSession(p)
 const touch=(type,points)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 await touch('touchStart',[{x,y}])
 for(const dx of [15,38,70])await touch('touchMove',[{x:x-dx,y}])
 await touch('touchEnd',[])
 assert.ok(await p.evaluate(()=>spin.x>0))
 await p.click('#reset')
 assert.ok(await p.evaluate(()=>following&&spin.at===null))
 await p.emulateMedia({reducedMotion:'reduce'})
 await flick()
 assert.equal(await speed(),0)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await touch('touchStart',[{x:x-22,y,id:1},{x:x+22,y,id:2}])
 await touch('touchMove',[{x:x-35,y,id:1},{x:x+35,y,id:2}])
 await touch('touchMove',[{x:x-46,y,id:1},{x:x+46,y,id:2}])
 await touch('touchEnd',[])
 assert.ok(await p.evaluate(()=>spin.at===null&&zoom>1))
 console.log('Drag, decay, hold, touch, follow, pinch and reduced-motion checks passed')
 for(const [term,expectColor,scope] of [
  ['Columba livia',true,'Selected species'],
  ['Danio rerio',true,'Order comparison'],
  ['Saccharomyces cerevisiae',false,'Species silhouette'],
  ['Drosophila melanogaster',true,'Family comparison'],
  ['Gallus gallus',true,'Order comparison'],
  ['Chelonia mydas',true,'Group comparison'],
  ['Chelonoidis carbonarius',true,'Selected species']
 ]){
  await p.fill('#query',term);await p.press('#query','Enter')
  await p.waitForFunction(term=>current.latin===term&&!loadingJourney,term)
  console.log(term,await p.evaluate(()=>[form[1],form[2],form[4],steps.length]))
  const mask=await p.evaluate(()=>$('mini').querySelector('.still').style.maskImage||'')
  if(!expectColor){
   assert.equal(await p.innerText('#formKind'),scope)
   assert.match(mask.slice(0,40),/image\/png/)
   await p.click('#life');assert.match(await p.innerText('#inside'),/PhyloPic/)
   await p.click('#close')
  }else{
   assert.ok(!mask||mask==='none','Expected full-color plate for '+term+', got silhouette mask '+mask)
   assert.equal(await p.evaluate(()=>typeof form[1]),'number','Expected numeric full-color tile for '+term)
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
