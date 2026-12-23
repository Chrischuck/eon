const $=id=>document.getElementById(id)
// Yucatán crater center, reconstructed from plate 205 by tools/crater.py.
const crater=[-75.562605,24.057869]
let sequence=-1
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const extinction=a=>[444,372,252,201,66].includes(a)
const clamp01=n=>Math.max(0,Math.min(1,n))
const interpolate=(a,b,t)=>a+(b-a)*t
const smooth=(lo,hi,x)=>{const t=clamp01((x-lo)/(hi-lo));return t*t*(3-2*t)}

// Reserve a continuous part of the same scrubber for seconds through years.
// Keeping phase separate from rounded Ma avoids losing sub-second precision.
const strike=2.8, phaseEnd=12, expansion=.136
const geo=a=>1-Math.cbrt(a/3800)
const before=geo(66)*(1-expansion),after=before+expansion
const secondsPerYear=365.25*86400
const recoveryAge=66-15/1e6
const phaseKnots=[[0,-16/secondsPerYear],[strike,0],[3.6,60/secondsPerYear],[4.5,1/365.25],[6.2,14/365.25],[7.7,2],[9,4],[phaseEnd,15]]
function sampleKnots(x,col){
 const i=Math.max(0,Math.min(phaseKnots.length-2,phaseKnots.findLastIndex(p=>x>=p[col])))
 const a=phaseKnots[i],b=phaseKnots[i+1]
 return interpolate(a[1-col],b[1-col],clamp01((x-a[col])/(b[col]-a[col])))
}
const offsetYears=p=>sampleKnots(p,0)
const atPhase=p=>before+expansion*p/phaseEnd
const phaseAtAge=a=>a>=recoveryAge&&a<=66+16/secondsPerYear/1e6?sampleKnots((66-a)*1e6,1):-1
function positionAt(a,p=phaseAtAge(a)){
 if(isHuman()&&a<=55)return humanPosition(a)
 const win=typeof dispersalWindow==='function'?dispersalWindow():null
 if(win){
  if(p<0&&a<=win.startAge&&a>=win.endAge){
   const f=(win.startAge-a)/Math.max(1e-9,win.startAge-win.endAge)
   return interpolate(win.startPos,win.endPos,clamp01(f))
  }
  if(p<0&&a<win.endAge){
   return interpolate(win.endPos,1,clamp01((win.endAge-a)/Math.max(1e-9,win.endAge)))
  }
  const s=win.deepScale
  if(p>=0)return s*atPhase(p)
  return s*(a>66?geo(a)*(1-expansion):after+(1-after)*(1-Math.cbrt(a/recoveryAge)))
 }
 const scale=isHuman()?humanScale:1
 if(p>=0)return scale*atPhase(p)
 return scale*(a>66?geo(a)*(1-expansion):after+(1-after)*(1-Math.cbrt(a/recoveryAge)))
}
const pct=a=>100*positionAt(a)
function seek(x){
 x=clamp01(x)
 if(isHuman()){
  if(x>=familyStart){update(humanAge(x),-1);return}
  x/=humanScale
 }else{
  const win=typeof dispersalWindow==='function'?dispersalWindow():null
  if(win){
   if(x>=win.startPos&&x<=win.endPos){
    const f=(x-win.startPos)/Math.max(1e-9,win.endPos-win.startPos)
    update(interpolate(win.startAge,win.endAge,f),-1);return
   }
   if(x>win.endPos){
    const f=(x-win.endPos)/Math.max(1e-9,1-win.endPos)
    update(interpolate(win.endAge,0,f),-1);return
   }
   x/=win.deepScale
  }
 }
 if(x<before)update(engine.ageAt(x/(1-expansion)),-1)
 else if(x<=after){
  const p=(x-before)/expansion*phaseEnd
  update(66-offsetYears(p)/1e6,p)
 }else update(recoveryAge*Math.pow((1-x)/(1-after),3),-1)
}
function atmosphere(p){
 if(p<strike)return {veil:0,darkness:0}
 const y=offsetYears(p)
 // Dust persistence differs from the time for usable sunlight to recover.
 return {veil:smooth(3,6,p)*(1-smooth(1.2,15,y)),
         darkness:smooth(4,6.2,p)*(1-smooth(1.85,4,y))}
}
function phaseTitle(p){
 if(p<strike)return 'Asteroid approach'
 if(p<3.6)return 'Chicxulub impact'
 if(p<6.2)return 'Dust spreads'
 if(p<7.7)return 'Impact winter'
 if(p<9)return 'Light returns'
 return p<11.99?'Dust settles':'Skies clear'
}
function phaseDate(p){
 const y=offsetYears(p),seconds=Math.abs(y)*secondsPerYear
 if(seconds<.08)return 'Impact'
 if(y<0)return '−'+seconds.toFixed(1)+' sec'
 if(seconds<60)return '+'+Math.ceil(seconds)+' sec'
 if(seconds<3600)return '+'+Math.floor(seconds/60)+' min'
 if(seconds<86400)return '+'+Math.floor(seconds/3600)+' hr'
 if(y<1)return '+'+Math.floor(y*365.25)+' days'
 return '+'+y.toFixed(1)+' yr'
}
function impactInfo(){
 if(active[0]!==66&&sequence<0)return
 inside.insertAdjacentHTML('beforeend','<h3>Inside the 66 Ma interval</h3><p>Drag across the copper stretch of the timeline to move from final approach through 15 years of dust settling. The interval expands seconds, days and years at different rates.</p><p>In one climate model, light levels severely limited photosynthesis for nearly two years, usable sunlight recovered after about four years and fine dust lingered for about 15 years. Atmospheric clearing does not mark full climate or ecosystem recovery. The shading illustrates those estimates and keeps coastlines visible.</p><p>The crater center in the Yucatán rotates to approximately 24.1° N, 75.6° W at 66 Ma. The approach from the northeast is one proposed trajectory. Sizes and effects are illustrative.</p><p>'+link('crater')+' · '+link('angle')+' · '+link('dust')+'</p>')
}
// Project a deterministic fan of ballistic arcs in the crater's tangent frame.
// Flight times and heights are exaggerated to remain legible at globe scale.
function debris(ctx,size,px){
 const t=sequence-2.8
 if(t<=0||t>3.4)return
 const deg=Math.PI/180,L=crater[0]*deg,B=crater[1]*deg
 ctx.save()
 ctx.globalCompositeOperation='lighter'
 const frac=n=>n-Math.floor(n)
 for(let i=0;i<190;i++){
  const u=t-frac(i*.381966)*.35
  const duration=.55+frac(i*.7393)*2.4
  if(u<=0||u>=duration)continue
  const angle=i*2.399963,range=.035+.32*Math.pow(frac(i*.62831),2)
  function vertex(t){
   const dist=t*range/duration,height=.12*t*(duration-t)
   const b=Math.asin(Math.sin(B)*Math.cos(dist)+Math.cos(B)*Math.sin(dist)*Math.cos(angle))
   const l=L+Math.atan2(Math.sin(angle)*Math.sin(dist)*Math.cos(B),Math.cos(dist)-Math.sin(B)*Math.sin(b))
   engine.project(l/deg,b/deg,lon,lat)
   const scale=size*zoom*(1+height)/2.32
   return [size/2+proj[0]*scale,size/2+proj[1]*scale,proj[2]]
  }
  const [x,y,z]=vertex(u),[a,b]=vertex(Math.max(0,u-.052))
  if(z<0)continue
  ctx.strokeStyle='rgba(255,161,65,'+Math.pow(1-u/duration,.75)+')'
  ctx.lineWidth=px*(1+frac(i*.33))
  ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.stroke()
 }
 ctx.restore()
}
