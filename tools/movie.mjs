import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:800},offline:true})
p.on('pageerror',e=>console.log(e.message))
const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','-','-vcodec','libx264','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','previews/Chicxulub.mp4'],{stdio:['pipe','inherit','inherit']})
try{
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
 await p.waitForFunction(()=>ready&&readyMap)
 await p.evaluate(()=>{seek(atPhase(0));snapView()})
 for(let i=0;i<300;i++){
  await p.evaluate(async t=>{seek(atPhase(Math.min(t,phaseEnd)));snapView();await new Promise(requestAnimationFrame)},i/24)
  const buf=await p.screenshot({type:'jpeg',quality:95})
  if(!encoder.stdin.write(buf))await once(encoder.stdin,'drain')
  if([33,76,180,288].includes(i))await p.screenshot({path:'previews/'+({33:'approach',76:'impact',180:'winter',288:'clear'})[i]+'.png'})
  if(!(i%48))console.log(i)
 }
}finally{encoder.stdin.end();await browser.close()}
