import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:749,height:752},deviceScaleFactor:2})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message,e.stack)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 p.setDefaultTimeout(14000)
 const before=process.argv[2]==='before'
 await p.goto(pathToFileURL(process.cwd()+'/'+(process.argv[3]||'index.html')).href+'?species=redfoot&age=0.381492')
 await p.waitForFunction(()=>readyMap&&!loadingJourney)
 for(const [x,y,a,n] of [[-77.1,26.5,.381492,'florida'],[83,28,0,'himalaya'],[-65,-5,9.438,'amazon'],[178,66,0,'dateline'],[4,87,0,'pole']]){
  await p.evaluate(([x,y,a])=>{setFollowing(false);ranges=false;lon=x;lat=y;zoom=4;jump(a)},[x,y,a])
  if(!before)await p.waitForFunction(()=>surfaceTiles.settled()&&!raf)
  await p.waitForTimeout(150)
  const result=await p.evaluate(()=>[gl.getError(),sphere.width,typeof surfaceTiles==='undefined'?null:surfaceTiles.status()])
  console.log(n,result)
  assert.equal(result[0],0)
  await p.locator('#globe').screenshot({path:'sources/'+n+'-'+(before?'before':'after')+'.png'})
 }
 if(!before){
  await p.evaluate(()=>{for(let i=0;i<50;i++){lon+=16;surfaceTiles.update()}})
  await p.waitForFunction(()=>surfaceTiles.settled())
  assert.equal(await p.evaluate(()=>gl.getError()),0)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
