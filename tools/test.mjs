import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1440,height:940}})
 p.on('pageerror',e=>console.log('ERROR',e.message,e.stack))
 p.on('console',m=>console.log(m.text().slice(0,180)))
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
 await p.waitForTimeout(1600)
 const snap=async n=>{await p.evaluate(()=>snapView());await p.waitForTimeout(300);await p.screenshot({path:'previews/'+n+'.png'});console.log(n,await p.evaluate(()=>[document.querySelector('article').scrollHeight,document.querySelector('article').clientHeight]))}
 await snap('gecko')
 console.log(await p.evaluate(()=>[ready,readyMap,total,typeof db]));await p.waitForFunction(()=>ready&&readyMap,null,{timeout:12000})
 await p.fill('#query','panthera tigris');await p.waitForTimeout(700);console.log(await p.innerText('#hits'))
 await p.press('#query','Enter');console.log(await p.innerText('article'))
 for(let n of ['tick','gecko']){
  await p.fill('#query',n);await p.press('#query','Enter')
  await snap(n);await p.click('#key');await p.getByText('Explore records by year').click({timeout:10000});await snap(n+'-years');await p.click('#milestones')
  if(n==="tick"){await p.evaluate(()=>jump(520));await snap("arthropod")}
  await p.click('#milestones');await p.getByText(n==='tick'?'Ticks on feathers':'Gecko in amber',{exact:false}).first().click({timeout:10000})
  await snap(n+'-amber');await p.click('#more');await snap(n+'-evidence');await p.click('#close')
 }
 await p.evaluate(()=>jump(315));await snap('amniotes');await p.evaluate(()=>jump(3430));await snap('strelley')
 await p.setViewportSize({width:390,height:844})
 await p.click('#home');await p.mouse.move(0,0);await snap('mobile')
 await p.fill('#query','tick');await p.press('#query','Enter');await snap('tick-phone')
}finally{await browser.close()}
