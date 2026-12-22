import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1440,height:940},offline:true})
 p.setDefaultTimeout(9000)
 let errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack)})
 await p.goto(pathToFileURL(process.cwd()+'/Eon.html').href+'?species=human&age=3.2')
 await p.waitForFunction(()=>ready&&readyMap,null,{timeout:10000})
 async function snap(n){
  await p.waitForFunction(()=>!viewTime)
  await p.screenshot({path:'previews/'+n+'.png'})
  console.log(n,await p.evaluate(()=>[current.latin,form[2],$('key').textContent,lon,lat,age,sequence,gl.getError()]))
 }
 await snap('lucy')
 await p.click('#family')
 assert.equal(await p.locator('.branch').count(),21)
 await snap('family')
 await p.click('#close')
 assert.deepEqual(await p.evaluate(()=>humanStops.filter(e=>{
  seek(positionAt(e[0]))
  return Math.abs(age-e[0])>1e-8||active!==e||focusSite!==e[7]||form[1]!==e[5]||
   Math.abs(deltaAngle(targetLon,e[7].point[0]))>.01||Math.abs(targetLat-e[7].point[1])>.01
 }).map(e=>e[1])),[])
 for(const [term,expected] of [['Homo erectus',1.85],['Lucy',3.2],['Ardi',4.4],['Turkana Boy',1.6],['Neanderthal',.4],['Denisovan',.16]]){
  await p.fill('#query',term);await p.press('#query','Enter')
  assert.equal(await p.evaluate(()=>age),expected,term)
 }
 await p.click('#family');await p.getByText('Human fossil collection').click()
 assert.equal(await p.locator('#fossilRows button').count(),101)
 await p.fill('#fossilFilter','Homo erectus')
 assert.ok(await p.locator('#fossilRows button').count()>15)
 await p.fill('#fossilFilter','Irhoud 3')
 await p.locator('#fossilRows button').click()
 assert.match(await p.innerText('#inside'),/286 ± 32/)
 await p.getByText('Visit this site').click()
 assert.equal(await p.evaluate(()=>age),.3)
 await p.click('#family');await p.getByText('Human dispersals').click()
 await p.getByText('Steps in the Americas').click()
 assert.equal(await p.innerText('#formName'),'Homo sapiens')
 await p.fill('#query','AL 288-1');await p.press('#query','Enter')
 console.log('Specimen opens',await p.evaluate(()=>[panel.open,panel.querySelector('h2').textContent,document.activeElement.id]))
 await p.getByText('Visit this site').click()
 assert.equal(await p.evaluate(()=>age),3.2)
 await p.click('#family');await p.getByText('Human fossil collection').click()
 await p.fill('#fossilFilter','Homo neanderthalensis')
 await snap('collection')
 await p.click('#close')
 await p.evaluate(()=>{jump(.3);snapView()})
 await snap('sapiens')
 await p.evaluate(()=>{jump(.022);snapView()})
 await snap('sands')
 await p.evaluate(()=>{setHistory('population');showYear(2022);snapView()})
 await snap('population')
 await p.click('#milestones')
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>{jump(4.4);snapView()})
 await snap('ardi')
 await p.evaluate(()=>{jump(0);snapView()})
 await snap('human-phone')
 await p.evaluate(()=>{choose(featured[1]);jump(18.25);snapView()})
 await snap('tick-follow')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
