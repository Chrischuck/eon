// Follow dated localities, never a line connecting them as a migration route.
// During a gap a dashed marker follows the rock bearing the nearest record.
Object.assign(refs,{
 hard:['Dunlop et al. · Baltic and Dominican ticks','https://link.springer.com/article/10.1186/s12862-016-0777-y'],
 island:['Sphaerodactylus · Dominican amber','https://cpb-us-e1.wpmucdn.com/conferences.k-state.edu/dist/1/33/files/2016/08/2016-JMIH-Abstract-Book-180n2l2.pdf#page=145'],
 baltic:['Bauer et al. · Baltic gecko','https://gwern.net/doc/biology/2005-bauer.pdf'],
 reef:['South Australia · Ediacara','https://www.parks.sa.gov.au/parks/nilpena-ediacara-national-park'],
 burgess:['Royal Ontario Museum · Marine chelicerates','https://www.rom.on.ca/news-releases/half-billion-year-old-tiny-predator-unveils-rise-of-scorpions-and-spiders'],
 origin:['ASU · Vertebrate evolution','https://askanexpert.asu.edu/anthropology/vertebrates'],
 reptile:['Simões et al. · Triassic squamates','https://doi.org/10.1038/s41586-018-0093-3'],
 morgie:['Museum Wales · Early mammals','https://museum.wales/blog/1895/Meet-Morgie/'],
 valley:['UNESCO · Whale Valley','https://whc.unesco.org/document/168874#page=24'],
 micro:['Somerset Island · Fossil red algae','https://research-information.bris.ac.uk/ws/portalfiles/portal/446574024/main_manuscript_file_adp1853.pdf#page=89'],
 rhynie:['Smithsonian · Early arachnids','https://repository.si.edu/server/api/core/bitstreams/4ea1a025-8df6-4e93-90c8-0bd19d351a6b/content#page=2'],
 pbdb:['Paleobiology Database · VertNet','https://ipt.vertnet.org/resource?r=pbdb_paleo']
})
// Widespread ancient fossil spreads shown as soft multi-site area washes
// instead of isolating a single jumping dot. Every entry uses verified
// plate IDs from motion.js so sites drift accurately with the continents.
const widespreadSpreads=[
 {tags:['Animalia','Metazoa'],lo:540,hi:570,group:'Ediacaran animals',sites:[
  ['Nilpena','Ediacaran seafloor · Australia',138.1,-30.84,801],
  ['Mistaken Point','Ediacaran deep sea · Newfoundland',-53.2,46.6,101],
  ['White Sea','Ediacaran mats · Russia',39.9,65.5,302],
  ['Nama Group','Ediacaran reefs · Namibia',17.0,-26.5,701]
 ]},
 {tags:['Vertebrata'],lo:505,hi:525,group:'Early vertebrates',sites:[
  ['Chengjiang','Cambrian chordates · China',102.98,24.67,6024],
  ['Burgess Shale','Metaspriggina · Canada',-116.48,51.43,154],
  ['Sirius Passet','Early chordates · Greenland',-44.8,82.8,102]
 ]},
 {tags:['Tetrapoda'],lo:358,hi:380,group:'Early tetrapods',sites:[
  ['Ellesmere Island','Tiktaalik · Arctic Canada',-86.25,77.17,122],
  ['East Greenland','Acanthostega & Ichthyostega',-23.5,73.2,102],
  ['Latvia','Ventastega · Baltica',22.2,56.5,302],
  ['Pennsylvania','Hynerpeton · Appalachia',-77.7,41.3,101],
  ['New South Wales','Metaxygnathus · Gondwana',149.2,-33.4,801]
 ]},
 {tags:['Amniota','Reptilia','Mammalia','Aves'],lo:300,hi:324,group:'Early amniotes',sites:[
  ['Joggins','Hylonomus · Nova Scotia',-64.45,45.7,108],
  ['Ohio','Early amniotes · Linton',-80.7,40.6,101],
  ['Czechia','Nýřany · Variscan Europe',13.2,49.7,307]
 ]},
 {tags:['Mammalia'],lo:190,hi:215,group:'Early mammals',sites:[
  ['South Wales','Morganucodon · UK',-3.4,51.45,315],
  ['Yunnan','Hadrocodium · China',102.1,25.2,6024],
  ['Lesotho','Megazostrodon · Southern Africa',27.9,-29.6,701],
  ['Arizona','Kayenta · North America',-110.9,36.1,101]
 ]},
 {tags:['Eublepharidae'],lo:50,hi:77,group:'Eyelid geckos · Eublepharidae',sites:[
  ['Western North America','Coleonyx branch · Laurasia',-112,34,101],
  ['Central & East Asia','Goniurosaurus & Eublepharis branch',96,35,601],
  ['West Africa','Hemitheconyx branch',-2,10,714]
 ]}
]
function activeSpreadSites(a=age){
 if(observing||!a||focusSite?.human||isVirus(current))return []
 const has=list=>list.some(n=>groups.has(n))
 const out=[]
 for(const sp of widespreadSpreads){
  if(a<sp.lo||a>sp.hi||!has(sp.tags))continue
  for(const [name,sub,x,y,plateId] of sp.sites){
   const pt=continents.locate([x,y,plateId,0,x,y],Math.min(1800,a))
   out.push([pt[0],pt[1],name,sub,sp.group])
  }
 }
 return out
}
let following=true,route=[],focusSite=null,panGoal=null
function panTo(x,y){stopSpin();panGoal=[x,y];viewTime=0;paint()}
function routeForSpecies(){
 const has=(...names)=>names.some(n=>groups.has(n))
 const path=[]
 if(isVirus(current)){route=[];stops=[];focusSite=null;return}
 function site(name,group,source,lo,hi){
  const loc=localities[name],a=loc[3]
  path.push({loc,name,a,group,source,lo:lo??a-.5,hi:hi??a+.5})
 }
 site('Somerset Island','Fossil algae · early life context','micro',1030,1060)
 if(has('Animalia','Metazoa'))site('Nilpena','Ediacaran animals','reef',550,560)
 if(has('Arthropoda')){
  site('Burgess Shale','Cambrian arthropods','burgess',505,510)
  if(has('Arachnida'))site('Rhynie','Land arachnids','rhynie',405,413)
  if(has('Ixodida')){
   site('Myanmar amber','Hard ticks','amb',98,100)
   site('Baltic amber','Hard ticks','hard',44,49)
   site('Dominican amber','Hard ticks','hard',15,17)
  }
 }
 if(has('Vertebrata')){
  site('Chengjiang','Early vertebrates','origin',516,520)
  if(has('Tetrapoda'))site('Ellesmere Island','Finned relatives','origin',374,376)
  if(has('Amniota','Reptilia','Mammalia','Aves'))site('Joggins','Early amniotes','fossil',313,317)
  if(has('Gekkota','Serpentes','Squamata'))site('Dolomites','Lizard relatives','reptile',239,243)
  if(has('Gekkota')){
   site('Myanmar amber','Gecko relative','gek',97,110)
   if(has('Eublepharidae')){
    path.push({a:77,lo:72,hi:82,name:'Central Asia · Eublepharidae',group:'Eyelid geckos',point:[88,42],source:'eublepharid'})
   }else{
    site('Baltic amber','Gecko relative','baltic',44,54)
    site('Dominican amber','Gecko relative','island',15,20)
   }
  }
  if(has('Serpentes'))site('Patagonia','Hind-limbed snake','snake',93,97)
  if(has('Mammalia'))site('South Wales','Mammal relatives','morgie',198,202)
  if(has('Cetacea')){
   site('Northern Pakistan','Early whales','whale',47,52)
   site('Wadi Al-Hitan','Marine whales','valley',37,40)
  }
 }
 for(const event of steps)if(event[7]?.auto)path.push(event[7])
 if(isHuman())path.push(...humanStops.map(e=>e[7]))
 if(current.aim)path.push({a:0,lo:0,hi:0,name:current.place,group:title(current),point:current.aim,source:current.ref,map:mapAt(current)})
 // Space out PBDB reference sites, preferring time precision + geographic coherence.
 const homeAim=current.aim||[25,15]
 const distDeg=(a,b)=>typeof greatCircleDeg==='function'?greatCircleDeg(a,b):Math.hypot(deltaAngle(a[0],b[0]),a[1]-b[1])
 if(!hasRecords(current))for(const g of evidence){
  const rows=[...g.sites].sort((a,b)=>((a[3]-a[2])+0.16*distDeg(a,homeAim))-((b[3]-b[2])+0.16*distDeg(b,homeAim)))
  for(const [x,y,lo,hi,id] of rows){
   const a=(lo+hi)/2
   if(!a||path.some(s=>Math.abs(s.a-a)<Math.max(8,a*.17)))continue
   if(typeof isCurrentLineage==='function'&&!isCurrentLineage(g.id,a))continue
   path.push({a,lo,hi,id,group:g.name,name:'Fossil '+id,point:[x,y],source:'pbdb',sampled:true})
  }
 }
 const sorted=path.sort((a,b)=>a.a-b.a)
 const ptOf=s=>s.point||continents.locate(s.loc,Math.min(1800,s.a))
 // Filter sampled PBDB stops that cause severe geographic hairpin detours for the camera.
 route=sorted.filter((s,i)=>{
  if(!s.sampled||i===0||i===sorted.length-1)return true
  const prev=sorted[i-1],next=sorted[i+1]
  const pPrev=ptOf(prev),pCur=ptOf(s),pNext=ptOf(next)
  const detour=distDeg(pPrev,pCur)+distDeg(pCur,pNext)-distDeg(pPrev,pNext)
  return detour<=75
 })
 buildRoute()
}
const earlyHabitat=a=>smooth(1800,1950,a)
const deltaAngle=(x,y)=>((y-x+540)%360+360)%360-180
const coord=s=>s.point||continents.locate(s.loc,age)
let stops=[],targetLon=71,targetLat=30,targetZoom=1,manualZoom=false,viewTime=0
function viewAt(stop,date){
 return stop.site?.loc?continents.locate(stop.site.loc,Math.min(1800,date)):stop.aim
}
function buildRoute(){
 // Interpolate viewpoint, never a made-up organism position. Anchor on the
 // actual viewing date at each stop and ease between sites in slider space.
 const aim=s=>s.point||continents.locate(s.loc,s.a)
 stops=route.map(s=>({at:positionAt(s.a),date:s.a,aim:aim(s),site:s}))
 const first=stops.at(-1)
 stops.push({at:positionAt(1800),date:1800,aim:first?viewAt(first,1800):[72,15],site:first?.site})
 const dWin=typeof dispersalWindow==='function'?dispersalWindow():null
 if(dWin)stops.push({at:dWin.startPos,date:dWin.startAge,aim:dWin.d.native.slice(0,2)})
 if(!current.aim)stops.push({at:1,date:0,aim:stops[0]?.aim||[25,15]})
 stops.sort((a,b)=>a.at-b.at)
 // Choose the turn direction once per leg. Recomputing the shortest turn
 // every frame can flip it as the two plates drift across opposite meridians.
 for(let i=0;i<stops.length-1;i++){
  const a=stops[i],b=stops[i+1]
  const pivot=(a.date+b.date)/2
  a.mid=a.date===b.date?(a.at+b.at)/2:positionAt(pivot)
  const left=viewAt(a,pivot)[0],right=viewAt(b,pivot)[0]
  a.from=left;a.to=left+deltaAngle(left,right)
 }
}
function cameraAt(x){
 const i=stops.findLastIndex(s=>s.at<=x)
 if(i<0)return stops[0].aim
 const a=stops[i],b=stops[i+1]
 if(!b)return a.aim
 const f=(x-a.at)/(b.at-a.at),m=(a.mid-a.at)/(b.at-a.at)
 // Reparameterize so the halfway turn coincides with the nearest-record
 // change, even where recent years occupy more pixels than older ones.
 const t=smooth(.10,.90,f*(1-m)/(m+f*(1-2*m)))
 const from=viewAt(a,age),to=viewAt(b,age)
 return [interpolate(a.from+deltaAngle(a.from,from[0]),a.to+deltaAngle(a.to,to[0]),t),
         interpolate(from[1],to[1],t)]
}
function historyAim(){
 const data=observations[current.ref]?.[1]
 if(!data)return current.aim
 // Follow the newest cohort of observations and choose an actual cell
 // closest to its spherical mean. Keep separate introductions separate.
 const latest=data.findLast(row=>row[2]<=year)?.[2]
 const recent=data.filter(row=>row[2]===latest)
 if(!recent.length)return current.aim
 let sum=[0,0,0]
 const vectors=recent.map(([x,y])=>{
  x*=Math.PI/180;y*=Math.PI/180
  const v=[Math.cos(x)*Math.cos(y),Math.sin(x)*Math.cos(y),Math.sin(y)]
  for(let j=0;j<3;j++)sum[j]+=v[j]
  return v
 })
 let best=0,score=-Infinity
 vectors.forEach((v,i)=>{
   const dot=v[0]*sum[0]+v[1]*sum[1]+v[2]*sum[2]
   if(dot>score){score=dot;best=i}
 })
 return recent[best].slice(0,2)
}
function snapView(){
 if(following){
  lon=targetLon;lat=targetLat
  if(!manualZoom)zoom=targetZoom
 }
 paint()
}
function easeView(now){
 const goal=following?[targetLon,targetLat]:panGoal
 if(!goal){viewTime=0;return}
 const dx=deltaAngle(lon,goal[0]),dy=goal[1]-lat
 const dz=following&&!manualZoom?targetZoom-zoom:0
 const dist=Math.hypot(dx,dy)
 if(dist<.035&&Math.abs(dz)<.004||reduced.matches){
  lon=goal[0];lat=goal[1]
  if(following&&!manualZoom)zoom=targetZoom
  viewTime=0;if(!following)panGoal=null;return
 }
 const dt=viewTime?Math.min(now-viewTime,50):16
 viewTime=now
 const f=Math.min(1-Math.exp(-dt/138),.142*dt/Math.max(dist,.001))
 lon+=dx*f;lat+=dy*f
 if(following&&!manualZoom)zoom+=dz*Math.min(1,1-Math.exp(-dt/260))
 paint()
}
function setFollowing(enabled){
 if(enabled||!pointers.size)stopSpin()
 following=enabled
 $('tracking').setAttribute('aria-pressed',String(enabled))
 $('tracking').querySelector('span').textContent=enabled?'Following':'Follow'
 if(enabled){ranges=true;manualZoom=false;track();paint()}
}
$('tracking').onclick=()=>setFollowing(!following)
function track(){
 focusSite=null
 const map=!age&&!observing&&mapAt(current)
 const mark=map?.historical?'past':map?.related?'related':map?.points?.every(p=>p.region)||!map&&!age&&!observing&&regional?'area':''
 if($('key').dataset.location!==mark)$('key').dataset.location=mark
 const pair=mappedPair()
 $('key').classList.toggle('pairMapped',!!pair)
 if(!pair&&overlay.hasAttribute('aria-description'))overlay.removeAttribute('aria-description')
 if(isVirus(current)){$('key').textContent='Classification only';targetZoom=1;return}
 if(pair){
  const other=otherMember(pair)
  overlay.setAttribute('aria-description','Gold circle for '+current.latin+' in '+current.region+'. Blue diamond for '+other.latin+' in '+other.region+'. The two regional markers are about '+pair.distance+' apart. Use the species switch below to select the other relative.')
  if(following){[targetLon,targetLat]=pair.center;targetZoom=pair.zoom}
  $('key').textContent='≈ '+pair.distance+' between markers'
  return
 }
 const dCam=typeof dispersalCamera==='function'?dispersalCamera(age):null
 if(dCam){
  focusSite={a:age,lo:age,hi:age,point:dCam.aim,name:dCam.leg?dCam.leg.label:dCam.win.d.native[2],group:title(current),source:dCam.win.d.source,dispersal:true}
  if(following){[targetLon,targetLat]=dCam.aim;targetZoom=dCam.zoom}
  const modeName=dCam.leg?({canoe:'Canoe',plane:'Air cargo',ship:'Ship',wing:'Flight',land:'Spread'}[dCam.leg.mode]||'Dispersal'):'Origin'
  if(!observing)$('key').textContent=ranges?modeName+' · '+formatDispersalYear(dCam.win.d,dCam.year)+' · '+focusSite.name:'Map layers'
  return
 }
 if(age>0&&age<1800&&route.length){
   const distance=s=>Math.abs(s.a-age)
   focusSite=route.reduce((best,s)=>distance(s)<distance(best)?s:best)
   if(inspected&&inspected.a===age)focusSite=inspected
   if(isHuman()&&age<=55)focusSite=humanAt(age)[7]
   if(focusSite.a>0&&distance(focusSite)>Math.max(240,focusSite.a*.81))focusSite=null
 }
 if(following&&!(age===0&&current.id&&!current.aim&&!current.mapError)){
  const aim=populationMode()?current.aim:observing?historyAim():cameraAt(cursor)
  ;[targetLon,targetLat]=aim||[25,15]
  targetZoom=isHuman()&&!observing&&age>0&&age<=0.3?1.52+0.34*smooth(0.3,0.022,age):1
 }
 const s=focusSite
 let label
 if(age>=1800)label='Early seas · illustrative habitat'
 else if(s){
  if(s.map?.related)$('key').dataset.location='related'
  const when=s.a===0?(s.map?.related?'Related species':s.map?.key||'Modern reference'):age<s.lo-1e-9||age>s.hi+1e-9?'Nearest record':s.kind||'Fossil evidence'
  label=when+' · '+(s.a?(s.auto?interval(s):short(s.a))+' · ':'')+s.name
  if(visibleSites.length&&siteGroup&&siteGroup!==s.group&&siteGroup!==current.latin)label+=' · '+siteGroup+' dots'
 }else if(age>0)label=visibleSites.length?siteGroup+' · fossil sites':'Habitat context · location uncertain'
 else label=relativesByRef.has(current.ref)&&!regional?'Representative region':mapCaption(current,regional)
 if(!observing)$('key').textContent=ranges?label:'Map layers'
}
function locationDetails(){
 if(isHuman()&&age<=.3&&!observing)row(inside,'Homo sapiens sites','Blue rings mark earlier records',dispersalPanel,'→')
 if(!age)return
 const s=focusSite
 let text='The early seas are illustrative. Gold shallows show a possible environment for microbial life. Ancient coordinates are unknown.'
 if(s){
  text='<b>'+esc(s.group)+'</b> · '+esc(s.name)+' · '+(s.auto?interval(s):short(s.a))+'. '
  if(s.human)text+='The marker shows a study region in modern coordinates. Consecutive stops can represent different human branches. The changing view follows evidence, not a single migration route.'
  else if(s.a===0)text+=esc(s.map?.area||'The location is a modern reference only.')
  else text+=(age<s.lo||age>s.hi?'The dashed ring marks a record from a different time. ':'The solid ring marks a reference within its age interval. ')+(s.loc?'The marker follows the fossil-bearing rock as the plate moves. ':'The point is plotted at the recorded interval’s midpoint. ')+'This shows where related evidence was found. It cannot establish a direct ancestor or a migration route.'
  text+='<br>'+link(s.source)+(s.auto?' · '+pbdbLink(s.id):'')
 }else if(age<1800)text='No close match is available for this date. The map provides context for the nearest known group.'
 inside.insertAdjacentHTML('beforeend','<h3>Following the lineage</h3><p>'+text+'</p>')
}
function drawFocus(ctx,size,px){
 const s=focusSite
 if(!s)return
 if(s.human){
  ctx.save()
  for(const entry of humanStops){
   const mark=entry[7]
   if(mark===s||Math.abs(mark.a-s.a)>Math.max(.01,s.a*.11)||age<=.3)continue
   engine.project(...mark.point,lon,lat)
   if(proj[2]<=0)continue
   const mx=size/2+proj[0]*size*zoom/2.32,my=size/2+proj[1]*size*zoom/2.32
   ctx.beginPath();ctx.arc(mx,my,3*px,0,7)
   ctx.fillStyle='#ffe0a4';ctx.fill()
   if(typeof registerHit==='function')registerHit({x:mx,y:my,r:10*px,kind:'human',title:entry[1],sub:entry[2]+' · '+short(entry[0]),action:()=>visitHuman(entry)})
  }
  ctx.restore()
 }
 const [x,y]=coord(s)
 engine.project(x,y,lon,lat)
 const radius=size*zoom/2.32,limit=size*.41
 let dx=proj[0]*radius,dy=proj[1]*radius
 const d=Math.hypot(dx,dy)
 const hidden=proj[2]<0||d>limit
 const angle=Math.atan2(dy,dx)
 if(hidden){dx=Math.cos(angle)*limit;dy=Math.sin(angle)*limit}
 const gap=age<s.lo-1e-9||age>s.hi+1e-9
 const sx=size/2+dx,sy=size/2+dy
 ctx.save();ctx.translate(sx,sy);ctx.scale(px,px)
 ctx.shadowBlur=0
 const halo=ctx.createRadialGradient(0,0,0,0,0,37)
 const related=s.map?.related
 halo.addColorStop(0,related?'#b793fc30':'#ffb33999');halo.addColorStop(1,related?'#b793fc00':'#ffa01c00')
 ctx.fillStyle=halo;ctx.fillRect(-37,-37,74,74)
 ctx.strokeStyle=related?'#d7b9ff':'#ffdf91';ctx.lineWidth=1.8;ctx.fillStyle=related?'#d7b9ff':'#fff0c1'
 if(hidden){
  ctx.rotate(angle);ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-5,-6);ctx.lineTo(-5,6);ctx.closePath();ctx.fill()
 }else{
  ctx.setLineDash(gap?[4,3]:[]);ctx.beginPath();ctx.arc(0,0,15,0,7);ctx.stroke()
  ctx.setLineDash([]);ctx.beginPath();ctx.arc(0,0,5,0,7)
  if(!related){ctx.fill();ctx.strokeStyle='#a46222'}
  ctx.stroke()
 }
 ctx.restore()
 if(typeof registerHit==='function'){
  registerHit({x:sx,y:sy,r:18*px,kind:hidden?'arrow':'focus',title:hidden?'Fly to '+s.name:s.name,sub:(s.group?s.group+' · ':'')+(s.a?(s.auto?interval(s):short(s.a)):s.map?.key||'Modern reference'),action:()=>center()})
 }
}
