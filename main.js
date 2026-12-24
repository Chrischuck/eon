const paths={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 compare:'M12 3v18M8 6H3v12h5M16 6h5v12h-5',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',
 book:'M5 4q0-2 2-2h10q2 0 2 2v18l-7-5-7 5Z',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 layers:'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5M12 18v5M1 12h5M18 12h5M12 12h.1',
 prev:'M5 5v14M19 5L9 12l10 7Z',next:'M19 5v14M5 5l10 7-10 7Z',
 play:'M6 3v18l15-9Z',pause:'M5 4h4v16H5ZM15 4h4v16h-4Z',
 list:'M4 4v16M9 5h12M9 12h8M9 19h12M3 5h2M3 12h2M3 19h2',
 close:'M5 5l14 14M19 5 5 19',pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
}
function icon(k){return '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="'+(['play','pause','prev','next'].includes(k)?'currentColor':'none')+'"><path d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))
for(let j=0;j<20;j++)$('logo').innerHTML+='<path transform="rotate('+j*18+')" d="M4 0Q7 11 18 2" stroke-width="1.7" stroke-linecap="round"/>'
const query=$('query'),hits=$('hits'),panel=$('panel'),inside=$('inside'),statusText=document.createElement('small')
let observing=false,year=2026,pendingSearch='',playSpeed=1
let current=featured[0],steps=[],playing=false,lastTime=0,active,saved=[],timer
const speedCycle=[0.5,1,2,4]
function updateSpeedUI(){const b=$('speed');if(b)b.textContent=playSpeed+'×'}
function copyShareLink(compareTarget,btn){
 const u=new URL(location.href);u.search=''
 if(current.ref&&(relativesByRef.has(current.ref)||featured.some(f=>f.ref===current.ref&&!f.id)))u.searchParams.set('species',current.ref)
 else if(current.id){u.searchParams.set('q',current.latin);u.searchParams.set('taxon',String(current.id))}
 else if(current.ref)u.searchParams.set('species',current.ref)
 if(age>0)u.searchParams.set('age',String(+age.toFixed(6)))
 if(compareTarget)u.searchParams.set('compare',compareTarget.id?String(compareTarget.id):compareTarget.ref||compareTarget.latin)
 const url=u.toString()
 const done=()=>{if(btn){const old=btn.textContent;btn.textContent='Copied ✓';setTimeout(()=>btn.textContent=old,1600)}}
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url).then(done).catch(()=>{prompt('Share link:',url);done()})
 else{prompt('Share link:',url);done()}
}
try{saved=JSON.parse(localStorage.eon||'[]')}catch{}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const title=s=>s.common?s.common[0].toUpperCase()+s.common.slice(1):s.latin
const speciesSubtitle=s=>title(s)===s.latin&&s.place?s.place:s.latin
const short=a=>a>0&&a<1?+(a*1000).toFixed(1)+' ka':a>=1000?+(a/1000).toFixed(2)+' Ga':a?+a.toFixed(2)+' Ma':'Now'
function fillSteps(s){
 if(isVirus(s))return [[0,title(s),s.common?s.latin:'Virus · NCBI Taxonomy','This is a virus record. A host in its name is a separate organism. This atlas has no dated reconstruction for this viral lineage.','ictv']]
 const groups=new Set([...(s.tags||'').split(' '),...(s.line||[]).map(d=>d.latin)])
 const selected=events.filter(e=>!e[6]||e[6].split('|').some(x=>groups.has(x)))
 if(s===human)selected.push(...humanStops)
 if(s===current)selected.push(...extraSteps)
 return [...selected.sort((a,b)=>b[0]-a[0]),[0,title(s),s.latin,s.desc||(s.mapError?'Reconnect and open Records to retry the map.':'Explore this lineage and its geographic evidence in Records.'),s.ref||'tree',s.art]]
}
function center(){
 ranges=true;pairMode=true;setFollowing(true)
 showRelative()
 // When paused between stops, the crosshair settles on the reference itself.
 if(!playing&&!observing&&sequence<0&&focusSite)[targetLon,targetLat]=coord(focusSite)
}
function choose(s){
 if(isVirus(s))return
 if(observing)setHistory(false)
 playing=false;query.value='';hits.hidden=true;query.blur();panel.close()
 pairMode=true;hoveredHit=null;updateGlobeTip(null,0,0)
 document.querySelector('article').scrollTop=0
 pendingSearch='';extraSteps=[];regional=null;inspected=null;loadingJourney=false
 current=featured.find(f=>f.latin===s.latin&&(!s.id||s.id===f.id||s.id===featuredTaxon[f.ref]))||{...s}
 if(!featured.includes(current)&&current.id){
  // Re-resolve maps for bookmarks and for the other side of a comparison.
  for(const k of ['place','area','aim','mapError','ref','desc'])delete current[k]
 }
 if(!isVirus(current)&&current.id){
  delete current.art
  const art=namedArt.get(current.id)
  if(art!=null)current.art=art
 }
 const viral=isVirus(current)
 document.body.classList.toggle('viral',viral)
 $('compare').disabled=viral
 $('compare').title=viral?'Viral records have no dated comparison':'Compare lineages'
 $('records').hidden=!(hasRecords(current)||mapAt(current))||viral
 $('records').disabled=hasRecords(current)&&!viral
 for(const key of ['tracking','reset','life','rail','transport','timelineTools'])$(key).hidden=viral
 for(const key of ['play','prev','next','time'])$(key).disabled=viral
 steps=fillSteps(current)
 if(typeof transitionPortrait?.reset==='function')transitionPortrait.reset()
 stages=buildStages(current);form=null;evidence=[];routeForSpecies();resizeTicks()
 $('family').hidden=!isHuman()
 $('save').classList.toggle('human',isHuman())
 document.body.classList.toggle('human',isHuman())
 if(typeof partner!=='undefined'&&partner&&partner.latin===current.latin)clearPartner(false)
 if(partner)renderCompareBar()
 renderMarkers()
 if(typeof renderPartnerMarkers==='function')renderPartnerMarkers()
 setFollowing(!viral)
 if(current.extinct){
  if(current.extinct.phase!=null)update(current.extinct.ageMa,current.extinct.phase)
  else jump(current.extinct.ageMa)
 }else jump(0)
 loadSites(current)
}
function renderMarkers(){
 const markers=$('markers');markers.replaceChildren()
 if(isVirus(current))return
 for(let event of steps){
  let btn=document.createElement('button');btn.style.left=pct(event[0])+'%'
  if(extinction(event[0]))btn.className='crisis'
  btn.title=event[1]+' · '+stopDate(event)
  btn.ariaLabel=btn.title
  bindMarker(btn,event[0]);markers.append(btn)
  if(event[7])btn.classList.add('recent')
  if(event[7]?.sampled)btn.classList.add('sampled')
 }
 const dWin=typeof dispersalWindow==='function'?dispersalWindow():null
 if(dWin)for(const leg of dWin.d.legs){
  const tAge=Math.max(dWin.endAge,(2026-leg.end)/1e6)
  const btn=document.createElement('button')
  btn.className='dispersalMark'
  btn.style.left=pct(tAge)+'%'
  btn.title=leg.label+' · '+formatDispersalYear(dWin.d,leg.end)
  btn.ariaLabel=btn.title
  bindMarker(btn,tAge);markers.append(btn)
 }

}
let cursor=1,playRequest=0
// A drag that begins on a milestone must scrub just like the rest of the rail.
function bindMarker(btn,date){
 let start=null,moved=false
 btn.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  start=e.clientX;moved=false
  btn.setPointerCapture(e.pointerId)
 }
 btn.onpointermove=e=>{
  if(start===null||!btn.hasPointerCapture(e.pointerId))return
  if(!moved&&Math.abs(e.clientX-start)<3)return
  moved=true;playing=false
  const rail=$('rail').getBoundingClientRect()
  seek((e.clientX-rail.left)/rail.width)
 }
 btn.onlostpointercapture=()=>{start=null}
 btn.onclick=e=>{if(!moved||!e.detail)jump(date)}
}
function jump(a){
 playing=false
 update(a)
}
function update(a,p=phaseAtAge(a)){
 if(isVirus(current)){a=0;p=-1}
 if(inspected?.a!==a)inspected=null
 age=Math.max(0,Math.min(3800,a))
 sequence=p
 cursor=positionAt(age,p)
 $('time').value=cursor*10000;$('pointer').style.left=cursor*100+'%'
 $('date').textContent=p<0?formatAge(age):'66 Ma · '+phaseDate(p)
 $('period').textContent=p<0?era(age):phaseTitle(p)
 $('time').setAttribute('aria-valuetext',$('date').textContent+' · '+$('period').textContent)
 const dCam=typeof dispersalCamera==='function'?dispersalCamera(age):null
 const atmosEl=$('atmos')
 if(atmosEl){
  if(age>0&&p<0&&!observing&&!dCam&&!isVirus(current)&&typeof earthState==='function'){
   const st=earthState(age)
   atmosEl.textContent=st.tempC.toFixed(0)+'°C · '+(st.o2<0.1?'<0.1%':st.o2.toFixed(1)+'%')+' O₂ · '+Math.round(st.co2Ppm).toLocaleString()+' ppm CO₂'
   atmosEl.hidden=false
  }else atmosEl.hidden=true
 }
 if(isVirus(current)){$('date').textContent='Viral lineage';$('period').textContent='Classification only'}
 else if(current.extinct&&Math.abs(age-current.extinct.ageMa)<1e-6&&current.extinct.year){$('date').textContent=current.extinct.year+' CE';$('period').textContent='Extinct'}
 else if(dCam&&(age>0||dCam.win.d.endYear<2026)){$('date').textContent=formatDispersalYear(dCam.win.d,dCam.year);$('period').textContent=dCam.win.d.title}
 $('prev').disabled=isVirus(current)||age>=3800;$('next').disabled=age<=0
 if($('play').dataset.state!==String(playing)){$('play').dataset.state=String(playing);$('play').innerHTML=icon(playing?'pause':'play')}
 $('play').ariaLabel=playing?'Pause timeline':'Play timeline'
 refreshSites()
 showForm()
 const curatedSteps=(age?steps.slice(0,-1):steps).filter(e=>!e[7]?.sampled)
 const exactSampled=age?steps.find(e=>e[7]?.sampled&&Math.abs(e[0]-age)<1e-5):null
 const nearest=exactSampled||(curatedSteps.length?curatedSteps:steps).reduce((e,n)=>Math.abs(n[0]-age)<Math.abs(e[0]-age)?n:e)
 const nearby=exactSampled?true:nearest[7]?.auto?covers(nearest[7],age):nearest[7]?.human?(age<=55&&age>=.006)||Math.abs(age-nearest[0])<=Math.max(.001,nearest[0]*.025):Math.abs(age-nearest[0])<=Math.max(.001,nearest[0]*.025)||Math.abs(positionAt(nearest[0])-cursor)<=0.010
 const site=focusSite
 const localEvent=site&&!site.human&&!site.auto&&site.a!==0&&covers(site,age)
 const milestoneAtSite=localEvent?steps.find(e=>e[0]>0&&e[0]>=site.lo-1&&e[0]<=site.hi+1):null
 const background=milestoneAtSite
   ?milestoneAtSite
   :localEvent
     ?[site.a,site.group,site.name,'A record of '+site.group.toLowerCase()+' dates to about '+formatAge(site.a)+'. This is evidence for a related group.',site.source]
     :[form[0],form[2],form[4]||'Representative body plan',form[3],site?.source||'life']
 if(age>0&&form[1]==null&&!localEvent){
  background[0]=age;background[1]=title(current)
  background[2]='Gap in the illustrated record'
  background[3]='No supported portrait covers this branch at the selected date. Open the portrait to see which stages are illustrated.'
  background[4]='tree'
 }
 if(current===redfoot&&age>0&&age<3.7){
  background[0]=age;background[1]='Red-footed tortoise';background[2]='Chelonoidis carbonarius'
  background[3]='The portrait and map show the living tortoise. Its markings and range at this date are unknown.'
  background[4]='redDNA'
 }
 const isKpgPeak=p>=0&&(current.extinct?.ageMa===66||(p>=2.6&&p<=4.2))
 const isKpgSurvive=p>=0&&!isKpgPeak
 active=isKpgPeak?steps.find(e=>e[0]===66):isKpgSurvive?background:inspected?recordStep(inspected):!age||nearby?nearest:background
 const here=Math.abs(age-active[0])<.0000001
 $('breadcrumb').textContent=age===0?'Selected species':title(current)
 $('name').textContent=active[1]
 const repeated=!age&&active[1]===active[2]&&active[1]===current.latin
 const family=repeated&&current.line?.find(t=>t.rank==='family')
 $('latin').textContent=repeated?(family?'Family · '+(current.family||family.latin):'NCBI Taxonomy'):active[2]
 $('specimen').hidden=active[5]==null||form[1]===active[5]
 $('art').className=active[5]===0?'gecko':active[5]===6?'rock':active[5]===7?'whale':''
 sprite($('art'),active[5])
 $('art').title='Illustration · '+active[1]
 if(isVirus(current))$('label').textContent='Virus · separate lineage'
 else if(current.extinct&&age<current.extinct.ageMa-1e-7)$('label').textContent='EXTINCT · Last recorded '+current.extinct.yearLabel
 else if(active[7]?.auto)$('label').textContent=active[7].kind+' · '+interval(active[7])
 else if(active[7])$('label').textContent=(here?active[7].kind:'Nearby record')+' · '+short(active[0])
 else if(!age)$('label').innerHTML=icon('pin')+esc(mapAt(current)?.related?mapAt(current).key+' · '+current.place:mapAt(current)?.historical?'Historical · '+current.place:current.place||mapCaption(current,regional))
 else if(p>=0)$('label').textContent=phaseTitle(p)+' · 66 Ma'
 else if(active===background&&current===redfoot&&age<3.7)$('label').textContent='Modern comparison · South America'
 else if(active===background&&!milestoneAtSite)$('label').textContent=localEvent?'Related record · '+short(site.a):'Lineage view · '+short(age)
 else $('label').textContent=(extinction(active[0])?'Mass extinction':here?'Milestone':'Nearby milestone')+' · '+short(active[0])
 const afterExt=current.extinct&&age<current.extinct.ageMa-1e-7
 if(dCam&&!afterExt&&age>0){
  const modeName=dCam.leg?({canoe:'Polynesian canoe',plane:'Airplane transport',ship:'Ship transport',wing:'Flight corridor',land:'Overland spread',raft:'Oceanic vegetation raft',balloon:'Aerial silk ballooning',drift:'Gondwanan drift · continental ark',swim:'Ocean current swim',bridge:'Ancient land bridge',lake:'Ancient lake & river swim',ancestor:'Last continental ancestor'}[dCam.leg.mode]||'Dispersal'):'Native origin'
  $('name').textContent=title(current)
  $('latin').textContent=dCam.leg?dCam.leg.label:current.latin
  $('specimen').hidden=true
  $('label').textContent=dCam.leg?modeName+' · '+formatDispersalYear(dCam.win.d,dCam.leg.start)+'–'+formatDispersalYear(dCam.win.d,dCam.leg.end):'Native origin · '+dCam.win.d.native[2]
  $('description').textContent=dCam.leg?dCam.leg.note:dCam.win.d.subtitle+'. Scrub forward or press Play to follow the path.'
 }else if(afterExt){
  $('description').textContent='This species went extinct at '+current.extinct.yearLabel+'. '+current.extinct.cause
 }else if(isKpgSurvive){
  $('description').textContent=active[3]+' Chicxulub impact dust briefly dims Earth’s skies at 66 Ma while this lineage persists and continues evolving.'
 }else{
  $('description').textContent=p<0?active[3]:p<strike?'An asteroid approaches the Yucatán from the northeast. The copper segment expands the last seconds before impact and the following 15 years.':p<6.2?active[3]:p<7.7?'Dust and aerosols block sunlight. Models suggest that photosynthesis was severely disrupted for almost two years. Outlines stay visible here for orientation.':p<9?'Sunlight recovers gradually over the first four years in this model. Fine dust still hangs in the atmosphere.':'Fine dust continues settling for about 15 years after impact. Climate and ecosystems take longer to recover.'
 }
 $('save').classList.toggle('on',saved.some(s=>s.latin===current.latin))
 $('save').ariaLabel=$('save').title=$('save').classList.contains('on')?'Remove bookmark':'Save species'
 showRelative()
 paint()
}
function playback(now){
 if(!playing)return
 if(observing){
  if(populationMode()){
   if(now-lastTime>1900/playSpeed){lastTime=now;stepPopulation(1)}
  }else if(now-lastTime>95/playSpeed){lastTime=now;if(year>=2025)playing=false;showYear(year+1)}
 }else{
  const elapsed=Math.min(100,now-lastTime)/1000
  lastTime=now
  const dWin=typeof dispersalWindow==='function'?dispersalWindow():null
  const scale=dWin?dWin.deepScale:isHuman()?humanScale:1
  const inD=dWin&&cursor>=dWin.startPos-1e-7&&cursor<=dWin.endPos
  let pace=1
  if(!inD&&sequence<0&&!(isHuman()&&cursor>=familyStart)){
   let minD=Infinity
   for(const ev of steps){
    if(!ev[0]||ev[7]?.sampled)continue
    const d=Math.abs(positionAt(ev[0])-cursor)
    if(d<minD)minD=d
   }
   pace=0.35+0.65*smooth(0.008,0.022,minD)
  }
  const speed=(inD?(dWin.endPos-dWin.startPos)/14:sequence>=0?expansion*scale/4.0:isHuman()&&cursor>=familyStart?(1-familyStart)/(humanStops.length*3.6):scale*(1-expansion)/106)*playSpeed*pace
  const next=cursor+elapsed*speed
  // Stop automatically at an extinct species' final year — never play past extinction!
  if(current.extinct){
   const stopAt=positionAt(current.extinct.ageMa,current.extinct.phase??-1)
   if(next>=stopAt){
    playing=false
    if(current.extinct.phase!=null)update(current.extinct.ageMa,current.extinct.phase)
    else jump(current.extinct.ageMa)
    return
   }
  }
  if(next>=1){jump(0);return}
  seek(next)
 }
 if(playing)playRequest=requestAnimationFrame(playback)
}
$('play').onclick=()=>{
 cancelAnimationFrame(playRequest)
 if(playing){playing=false;observing?showYear(year):update(age,sequence);return}
 const atEnd=!observing&&(current.extinct?age<=current.extinct.ageMa+1e-7:!age)
 if(atEnd){if(startAge()===66&&!current.extinct)seek(positionAt(66,0));else jump(startAge())}
 playing=true
 if(populationMode()){
  const rows=populationData()
  showYear(year===rows.at(-1)[0]?rows[0][0]:year)
 }else if(observing)showYear(year===2026?observations[current.ref][1][0][2]:year)
 else update(age,sequence)
 lastTime=performance.now();playRequest=requestAnimationFrame(playback)
}
if($('speed'))$('speed').onclick=()=>{
 playSpeed=speedCycle[(speedCycle.indexOf(playSpeed)+1)%speedCycle.length]
 updateSpeedUI()
}
$('time').oninput=e=>{
 const ratio=+e.target.value/10000
 playing=false
 if(populationMode()){
  const rows=populationData()
  showYear(rows[Math.round(ratio*(rows.length-1))][0])
 }else if(observing){
  const start=observations[current.ref][1][0][2]
  showYear(start+Math.round((2026-start)*ratio))
 }else seek(ratio)
}
$('time').onkeydown=e=>{
 const step=['ArrowRight','ArrowUp'].includes(e.key)?1:['ArrowLeft','ArrowDown'].includes(e.key)?-1:0
 if(!step)return
 e.preventDefault();playing=false
 if(populationMode())stepPopulation(step)
 else if(observing)showYear(year+step)
 else seek(cursor+step*(e.shiftKey ? .01 : .001))
}
$('prev').onclick=()=>populationMode()?stepPopulation(-1):observing?showYear(year-1):jump(steps.findLast(s=>positionAt(s[0])<cursor-1e-7)?.[0]??3800)
$('next').onclick=()=>populationMode()?stepPopulation(1):observing?showYear(year+1):jump(steps.find(s=>positionAt(s[0])>cursor+1e-7)?.[0]??(current.extinct?current.extinct.ageMa:0))
// Hover scrub preview tooltip above #rail
$('rail').onpointermove=e=>{
 const tip=$('railTip')
 if(!tip||e.pointerType!=='mouse'||isVirus(current))return
 const rect=$('rail').getBoundingClientRect()
 const ratio=clamp01((e.clientX-rect.left)/rect.width)
 let text=''
 if(populationMode()){
  const rows=populationData()
  const r=rows[Math.round(ratio*(rows.length-1))]
  text=r[0]+' · '+r[1].toLocaleString()+(isHuman()?' billion':' whales')
 }else if(observing){
  const start=observations[current.ref][1][0][2]
  text=Math.round(start+(2026-start)*ratio)+' · GBIF records'
 }else{
  const dWin=typeof dispersalWindow==='function'?dispersalWindow():null
  if(dWin&&ratio>=dWin.startPos&&ratio<=dWin.endPos){
   const f=(ratio-dWin.startPos)/Math.max(1e-9,dWin.endPos-dWin.startPos)
   const yr=interpolate(dWin.d.startYear,dWin.d.endYear,f)
   const leg=dWin.d.legs.find(l=>yr>=l.start&&yr<=l.end)
   text=formatDispersalYear(dWin.d,yr)+' · '+(leg?leg.label:dWin.d.title)
  }else{
   let hAge=0,hPhase=-1
   if(isHuman()&&ratio>=familyStart)hAge=humanAge(ratio)
   else{
    const rx=isHuman()?ratio/humanScale:dWin?ratio/dWin.deepScale:ratio
    if(rx<before)hAge=engine.ageAt(rx/(1-expansion))
    else if(rx<=after){hPhase=(rx-before)/expansion*phaseEnd;hAge=66-offsetYears(hPhase)/1e6}
    else hAge=recoveryAge*Math.pow((1-Math.min(1,rx))/(1-after),3)
   }
   const near=steps.reduce((best,ev)=>Math.abs(ev[0]-hAge)<Math.abs(best[0]-hAge)?ev:best,steps[0])
   const close=near&&Math.abs(positionAt(near[0])-ratio)<0.03
   text=hPhase>=0?'66 Ma · '+phaseDate(hPhase)+' · '+phaseTitle(hPhase):short(hAge)+' · '+era(hAge)+(close?' · '+near[1]:'')
  }
 }
 tip.textContent=text
 tip.style.left=Math.max(48,Math.min(rect.width-48,e.clientX-rect.left))+'px'
 tip.hidden=false
}
$('rail').onpointerleave=()=>{const tip=$('railTip');if(tip)tip.hidden=true}
$('family').onclick=familyPanel
$('plus').onclick=()=>changeZoom(1.22);$('minus').onclick=()=>changeZoom(1/1.22)
$('reset').onclick=center;$('home').onclick=()=>choose(featured[0])
function row(parent,name,desc,click,right=''){
 let b=document.createElement('button');b.className='row';b.innerHTML='<span>'+esc(name)+(desc?'<small>'+esc(desc)+'</small>':'')+'</span><span>'+esc(right)+'</span>';b.onclick=click;parent.append(b);return b
}
function featuredSynonyms(s){
 if(s.aliases)return s.aliases
 if(s===human)return ['humans','humanity','hominins']
 if(s===redfoot)return ['redfoot tortoise','Geochelone carbonaria','Chelonoidis carbonaria','Testudo carbonaria']
 if(s.ref==='trex')return ['t-rex','trex','tyrannosaur']
 if(s.ref==='darwinsfinch')return ["darwin's finch",'galapagos finch']
 if(s.ref==='smilodon')return ['sabertooth','sabretooth','saber tooth tiger']
 if(s.ref==='orca')return ['killer whale']
 if(s.ref==='pupfish')return ['devils hole','pupfish','death valley pupfish']
 if(s.ref==='happyface')return ['hawaiian spider','happy face spider']
 return []
}
function showSuggestions(){
 hits.innerHTML='<div class="searchLinks"><button id="browsePlates">Museum plates</button><button id="browsePairs">Disjunct distribution</button></div>'+
  '<div class="subhead">Featured journeys</div>'
 $('browsePlates').title=museumList.length.toLocaleString('en-US')+' illustrated species'
 $('browsePlates').onclick=()=>openMuseum()
 $('browsePairs').title='Close relatives far apart · '+relativePairs.length+' pairs'
 $('browsePairs').onclick=()=>openDisjunction()
 const choices=featured.filter(s=>s.latin!==current.latin)
 for(const s of choices.slice(0,3))row(hits,title(s),speciesSubtitle(s),()=>choose(s),'↗')
 row(hits,'Surprise me','Jump to a curated species or lineage',()=>{
  choose(choices[Math.floor(Math.random()*choices.length)])
 },'🎲')
}
function showHits(results=[]){
 const term=query.value.trim().toLowerCase()
 if(!term)return showSuggestions()
 const exactCurated=[],fuzzyCurated=[]
 for(const s of featured){
  const direct=fuzzyScore(term,[s.common,s.latin,...featuredSynonyms(s)])
  const place=foldName(term).length>=5?fuzzyScore(term,[s.place||'']):{score:0,exact:false}
  const pScore=place.score?Math.max(1,place.score-120):0
  const bestScore=Math.max(direct.score,pScore)
  const isExact=direct.score>=pScore?direct.exact:place.exact
  if(bestScore>0){
   if(isExact)exactCurated.push({s,score:bestScore})
   else fuzzyCurated.push({s,score:bestScore})
  }
 }
 exactCurated.sort((a,b)=>b.score-a.score)
 fuzzyCurated.sort((a,b)=>b.score-a.score)
 const curatedExact=exactCurated.map(x=>x.s)
 const taxa=results.filter(r=>!isVirus(r)&&!curatedExact.some(f=>f.latin===r.latin))
 const exactTaxa=taxa.filter(r=>!r.fuzzy)
 const fuzzyTaxa=taxa.filter(r=>r.fuzzy)
 const hasStrongExact=(curatedExact.length+exactTaxa.length)>=3
 const showFuzzyFeatured=fuzzyCurated.length
  ?(hasStrongExact?[]:(curatedExact.length?fuzzyCurated.filter(x=>x.score>=460).slice(0,3):fuzzyCurated.slice(0,6)))
  :[]
 const shownSet=new Set([...curatedExact,...showFuzzyFeatured.map(x=>x.s)].map(x=>x.latin))
 hits.innerHTML=''
 const keyword=foldName(term)
 if(keyword.length>=4&&['disjunctdistribution','disjunctdistributions','disjunction','distantrelatives','closerelatives','biogeography'].some(k=>k.startsWith(keyword)))
  row(hits,'Disjunct distribution','Close relatives far apart · '+relativePairs.length+' pairs',()=>openDisjunction(),'↗').id='browsePairs'
 const humanFirst=exactHumanNames.has(keyword)&&(!exactCurated.length||exactCurated[0].score<1000)
 if(humanFirst)humanSearch(term)
 if(curatedExact.length){
  hits.insertAdjacentHTML('beforeend','<div class="subhead">Species</div>')
  for(const s of curatedExact)row(hits,title(s),speciesSubtitle(s),()=>choose(s),'↗')
 }
 if(!humanFirst&&term.length>=3)humanSearch(term)
 if(exactTaxa.length){
  if(hits.children.length>0)hits.insertAdjacentHTML('beforeend','<div class="subhead">Catalog</div>')
  for(const s of exactTaxa)row(hits,title(s),s.common?s.latin:s.line?.find(l=>l.rank==='family')?.latin,()=>choose(s),museumPortraits[s.id]?'Plate':museumSynonyms[s.id]?'Shared plate':'')
 }
 // Preserve keyboard ordering for all featured results. A group such as
 // pufferfish can have more illustrations than fit into 20 suggestions.
 if(results.length&&!humanFirst&&term.length>=3&&hits.querySelector('button.row')){
  const word=foldName(term)
  const matches=word?paintedCatalog().filter(p=>matchesPlate(p,word)).length:0
  if(matches>=4){
   const browse=row(hits,'Browse '+matches.toLocaleString('en-US')+' museum plates','',()=>openMuseum(term),'↗')
   browse.id='matchingPlates'
   hits.querySelectorAll('button.row')[Math.max(curatedExact.length-1,0)].after(browse)
  }
 }
 if(showFuzzyFeatured.length){
  hits.insertAdjacentHTML('beforeend','<div class="subhead">'+(curatedExact.length||exactTaxa.length?'Suggested':'Did you mean')+'</div>')
  for(const {s} of showFuzzyFeatured)row(hits,title(s),speciesSubtitle(s),()=>choose(s),'↗')
 }
 const shownFuzzyTaxa=fuzzyTaxa.filter(r=>!shownSet.has(r.latin))
 if(shownFuzzyTaxa.length){
  hits.insertAdjacentHTML('beforeend','<div class="subhead">'+(showFuzzyFeatured.length||curatedExact.length||exactTaxa.length?'Suggested from catalog':'Did you mean')+'</div>')
  for(const s of shownFuzzyTaxa)row(hits,title(s),s.common?s.latin:s.line?.find(l=>l.rank==='family')?.latin,()=>choose(s),'')
 }
 if(term.length>=4&&!hasStrongExact&&typeof catalogDiscover!=='undefined'){
  const discMatches=catalogDiscover
   .filter(item=>!shownSet.has(item.latin)&&!taxa.some(t=>t.latin===item.latin))
   .map(item=>({item,...fuzzyScore(term,[item.common,item.latin])}))
   .filter(x=>x.score>=(curatedExact.length||exactTaxa.length?680:400))
   .sort((a,b)=>b.score-a.score).slice(0,4)
  if(discMatches.length){
   hits.insertAdjacentHTML('beforeend','<div class="subhead">Suggested</div>')
   for(const {item} of discMatches)row(hits,item.common,item.latin,()=>{query.value=item.latin;lookup();pendingSearch=item.latin},'→')
  }
 }
 statusText.textContent=ready?(!hits.querySelector('button')?'No results. Try another spelling or scientific name.':total.toLocaleString('en-US')+' species records · NCBI'):'Loading local index…'
 statusText.style.padding='8px';hits.append(statusText)
}
function lookup(keep=false){
 if(!keep)pendingSearch=''
 clearTimeout(timer)
 const q=query.value.trim()
 showHits()
 if(q&&ready){
  if(window.eonWeb)statusText.textContent='Searching the catalog…'
  timer=setTimeout(()=>db.postMessage(q),window.eonWeb?200:90)
 }
}
query.onfocus=query.oninput=()=>{hits.hidden=false;lookup()}
query.onkeydown=e=>{
 if(e.key==='Enter'||e.key==='ArrowDown'){
  e.preventDefault()
  const match=hits.querySelector('button')
  if(e.key==='Enter'){if(match)match.click();else pendingSearch=query.value.trim()}
  else match?.focus()
 }
}
document.onpointerdown=e=>{if(!$('finder').contains(e.target)){pendingSearch='';hits.hidden=true}}
document.onkeydown=e=>{
 if(e.key==='Escape'){pendingSearch='';hits.hidden=true;query.blur()}
 if(panel.open||e.target===query)return
 if(e.key==='/'){e.preventDefault();query.focus()}
 if(e.target===document.body){
 if(e.key===' ')$('play').click()
 if(e.key==='ArrowLeft')$('prev').click()
 if(e.key==='ArrowRight')$('next').click()
 if(e.key==='['){playSpeed=speedCycle[Math.max(0,speedCycle.indexOf(playSpeed)-1)];updateSpeedUI()}
 if(e.key===']'){playSpeed=speedCycle[Math.min(speedCycle.length-1,speedCycle.indexOf(playSpeed)+1)];updateSpeedUI()}
 if(e.key==='f')$('tracking').click()
 if(e.key==='m')$('milestones').click()
 if(e.key==='c'&&!$('compare').disabled)$('compare').click()
 }
}
function openPanel(name,html=''){
 if(playing){playing=false;observing?showYear(year):update(age,sequence)}
 panel.querySelector('h2').textContent=name;inside.innerHTML=html
 if(!panel.open)panel.showModal();panel.scrollTop=0
}
$('close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel&&document.elementFromPoint(e.clientX,e.clientY)===panel){let r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}}
$('save').onclick=()=>{
 saved=saved.some(s=>s.latin===current.latin)?saved.filter(s=>s.latin!==current.latin):[...saved,current]
 try{localStorage.eon=JSON.stringify(saved)}catch{}
 observing?showYear(year):update(age,sequence)
}
$('book').onclick=()=>{
 openPanel('Saved species',saved.length?'':'<p>Use the bookmark beside View evidence to save a species on this device.</p>')
 saved.forEach(s=>row(inside,title(s),speciesSubtitle(s),()=>choose(s)))
}
$('milestones').onclick=()=>{
 if(observing){setHistory(false);return}
 openPanel('Milestones','<p>'+esc(title(current))+' · Select a stop to move the globe.</p>')
 if(hasRecords(current))row(inside,'Species records','Browse distribution and fossil intervals',recordsPanel,'→')
 else if(mapAt(current))row(inside,'Map records',mapAt(current).key,recordsPanel,'→')
 pairGuideRow()
 if(isHuman()){
  row(inside,'Human family','Compare overlapping branches',familyPanel,'→')
  fossilDirectoryButton(inside)
  row(inside,'Human dispersals','Explore dated evidence for Homo sapiens',dispersalPanel,'→')
 }
 populationControl(inside)
 const list=()=>{
  inside.querySelectorAll('.stop').forEach(x=>x.remove())
  for(let e of steps){
   const crisis=extinction(e[0])
   if(filter&&!crisis)continue
   const el=row(inside,e[1],e[2],()=>{panel.close();jump(e[0])},stopDate(e))
   el.classList.add('stop');el.classList.toggle('active',e===active)
   if(crisis)el.classList.add('extinction')
  }
 }
 let filter=false
 const toggle=row(inside,'Big Five extinctions','Coral diamonds on the timeline',()=>{filter=!filter;toggle.lastChild.textContent=filter?'Show all':'Filter';list()},'Filter')
 list()
}
$('layers').onclick=$('key').onclick=function layers(){
 const pair=activePair()
 const area=relativesByRef.has(current.ref)&&(!pair||!pairMode)
  ?regional?'Hollow diamonds mark checklist regions for the selected species. A region can contain many individual sites.':'The gold circle marks an example region for the selected species.'
  :mapAt(current)?.area||current.area
 openPanel('Map layers','<p>'+(age>1800?'Ancient land, volcanoes and atmosphere are illustrative.':age?'Continental fragments use the Müller et al. rotation model. Coastlines are modern outlines rotated to past positions. Terrain and colors are illustrative.':esc(area||mapCaption(current,regional)))+'</p>')
 if(pair&&!partner){
  row(inside,'Show both relatives',pair.genus+' · '+pair.distance+' between markers',()=>{
   pairMode=!mappedPair()
   setFollowing(true)
   update(age,sequence)
   layers()
  },mappedPair()?'On':'Off').id='togglePair'
 }
 for(let [name,on,fn] of [['Ranges & fossil sites',ranges,()=>ranges=!ranges],['Cloud cover',clouds,()=>clouds=!clouds],['Latitude & longitude',grid,()=>grid=!grid],['Ancient landmass labels',typeof landLabels==='undefined'?true:landLabels,()=>{if(typeof landLabels!=='undefined')landLabels=!landLabels}]]){
  row(inside,name,'',()=>{fn();observing?showYear(year):update(age,sequence);layers()},on?'On':'Off')
 }
 if(typeof climateCardHTML==='function')inside.insertAdjacentHTML('beforeend',climateCardHTML(age))
 pairGuideRow()
 layerSwitch(inside,mapAt(current))
 if(mapAt(current))row(inside,mapAt(current).key,current.place,recordsPanel,'→')
 else if(current.mapError)row(inside,'Retry map records','Reconnect and load the atlas data',()=>choose(current),'→')
 else if(regional)row(inside,'Reporting areas',current.place,recordsPanel,'→')
 locationDetails();populationControl(inside);if(age&&!isHuman())fossilPanel();else observationControl(inside)
}
const link=k=>'<a href="'+refs[k][1]+'" target="_blank" rel="noopener">'+refs[k][0]+' ↗</a>'
$('more').onclick=()=>{
 let [a,name,kind,desc,source,id]=active
 if(isVirus(current)){openPanel('Virus classification','<p>'+esc(desc)+'</p>'+link('ictv'));taxonomy();return}
 openPanel('Evidence','<div class="subhead">'+esc(stopDate(active)+' · '+name)+'</div>'+(id!=null?'<div class="art"></div><small>'+museumMedium(museumSources.get(id))+' · representative only</small>':'')+'<p>'+esc(desc)+'</p><p>'+link(source)+'</p>')
 if(id!=null)sprite(inside.querySelector('.art'),id)
 if(!age)pairGuideRow()
 if(form[6])inside.insertAdjacentHTML('beforeend',museumNote(form))
 if(!age&&mapAt(current))row(inside,'Explore map records',mapAt(current).key,recordsPanel,'→')
 if(typeof form[1]==='string')inside.insertAdjacentHTML('beforeend','<h3>'+esc(form[4])+'</h3><p>'+esc(form[3])+'</p>'+portraitCredit(form[1]))
 if(active[7]?.auto)inside.insertAdjacentHTML('beforeend','<p>'+pbdbLink(active[7].id)+' · '+esc(active[7].group)+' · '+esc(active[7].rank)+'</p>')
 if(current===redfoot&&a===19.1)inside.insertAdjacentHTML('beforeend','<p>'+link('tortoiseDNA')+'</p>')
 impactInfo();locationDetails()
 if(a&&steps.includes(active))row(inside,'Go to this milestone',active[7]?.auto?interval(active[7]):formatAge(a),()=>{panel.close();jump(a)},'→')
 inside.insertAdjacentHTML('beforeend','<h3>Geographic evidence</h3><p>'+esc(a?'A dated fossil or event does not establish a complete ancestral range. No ancestral boundary is drawn here.':current.area||mapCaption(current,regional))+'</p><h3>Population history</h3>')
 if(isHuman()){
 inside.lastElementChild.remove()
 humanDetails()
 }else if(current.ref==='pop'){
 inside.insertAdjacentHTML('beforeend','<p>Antarctic blue whales south of 60°S. Survey estimates by midpoint year. Coverage varied between surveys. CV measures relative uncertainty.</p>'+populationData().map(([y,n,v])=>y+' · '+n.toLocaleString()+' whales · CV '+v+'%<div class="bar" style="width:'+n/22.8+'%"></div>').join('')+link('pop'))
 }else inside.insertAdjacentHTML('beforeend','<p>No verified abundance series in this edition. Range size and fossil counts cannot establish population size.</p>')
 if(typeof climateCardHTML==='function')inside.insertAdjacentHTML('beforeend',climateCardHTML(age))
 row(inside,'Copy shareable link','Open this exact species and date anywhere',()=>copyShareLink(typeof partner!=='undefined'?partner:null,inside.lastElementChild.querySelector('span:last-child')),'Copy')
 populationControl(inside);observationControl(inside);if(!isHuman())fossilPanel()
 if(current.plateKey||relativesByRef.has(current.ref)){
  taxonomy()
 }else if(typeof clickableTaxonomyHTML==='function'){
  inside.insertAdjacentHTML('beforeend','<h3>Classification</h3>'+clickableTaxonomyHTML(current)+'<small>Click any clade to search related species. Classification describes related groups, not individual ancestors.</small>')
  bindTaxonomyChips(inside)
 }else{
  inside.insertAdjacentHTML('beforeend','<h3>Classification</h3><p>'+esc((current.line?.map(l=>l.latin).reverse()||current.tags.split(' ')).join(' › '))+' › '+esc(current.latin)+'</p><small>Classification describes related groups. It does not identify individual ancestors.</small>')
 }
}
$('compare').onclick=()=>typeof openComparePicker==='function'?openComparePicker():null
$('info').onclick=()=>{
 openPanel('About Eon','<p>Flick the globe to spin it. Touch it again to stop. Scroll or pinch to zoom. Play a journey or select a milestone. The timeline expands recent time. Ga means billions of years ago and Ma means millions. Ka means thousands. The human timeline gives each recent record equal space. Search for Lucy, a species such as Homo erectus or a specimen number such as AL 288-1. Open Human family to compare fossil intervals, search the Smithsonian collection and visit dispersal sites.</p><h3>Reading the atlas</h3><p>Gold marks approximate regions. Ancient maps follow reconstructed continental fragments. The organism in the lower right follows the selected lineage. Select it to compare stages. A solid gold ring marks local evidence. A dashed ring follows the rock containing a record from a different time. A gold arrow points toward a site beyond the horizon. Automatic following pauses when you rotate the globe. The copper interval expands the Chicxulub impact and atmospheric recovery. Hollow diamonds identify reporting areas in plant and mammal checklists. Open Records to inspect catalog matches. Fossil age intervals are displayed at their midpoints. Shared ranks do not prove direct ancestry.</p><p>Generated illustrations show representative organisms and fossils. They are not specimen photographs.</p><h3>Local data · external references</h3>'+Object.keys(refs).map(k=>'<p>'+link(k)+'</p>').join(''))
 const guide=row(inside,'Disjunct distribution','Compare close relatives across distant parts of the world',()=>openDisjunction(),'→')
 inside.querySelector('h3').after(guide)
}
function resizeTicks(){
 const dWin=typeof dispersalWindow==='function'?dispersalWindow():null
 const tScale=dWin?dWin.deepScale:isHuman()?humanScale:1
 $('startAt').hidden=!!observing
 $('window66').hidden=!!observing
 $('window66').style.left=before*tScale*100+'%'
 $('window66').style.width=expansion*tScale*100+'%'
 // Dynamic geological era band alignment (fixes Human & Dispersal modes!)
 if(!observing){
  const p25=pct(2500).toFixed(2),p54=pct(538.8).toFixed(2),p252=pct(252).toFixed(2),p66=pct(66).toFixed(2)
  $('bands').style.background='linear-gradient(to right,#976d53 0 '+p25+'%,#7b778c '+p25+'% '+p54+'%,#4a9a93 '+p54+'% '+p252+'%,#7798b5 '+p252+'% '+p66+'%,#c3b279 '+p66+'%)'
 }else $('bands').style.background=''
 // Highlight expanded recent dispersal / outside-range stretch
 const dz=$('dispersalZone')
 if(dz){
  const showDz=!observing&&(!!dWin||isHuman())
  dz.hidden=!showDz
  if(showDz){
   const dLeft=dWin?dWin.startPos*100:pct(0.3)
   const dRight=dWin?dWin.endPos*100:100
   dz.style.left=dLeft.toFixed(2)+'%'
   dz.style.width=Math.max(1,dRight-dLeft).toFixed(2)+'%'
  }
 }
 // Extinct post-extinction hatched zone on timeline
 const ez=$('extinctZone')
 if(ez){
  const showEz=!observing&&!!current.extinct
  ez.hidden=!showEz
  if(showEz){
   const left=pct(current.extinct.ageMa)
   ez.style.left=Math.max(0,Math.min(99.2,left))+'%'
   ez.style.width=Math.max(0.8,100-left)+'%'
  }
 }
 if(populationMode()){
  const rows=populationData()
  $('ticks').innerHTML=rows.map(([y],i)=>'<span style="left:'+i*100/(rows.length-1)+'%">'+y+'</span>').join('')
  return
 }
 if(observing){
  let start=observations[current.ref][1][0][2]
  $('ticks').innerHTML=[0,25,50,75,100].map(x=>'<span style="left:'+x+'%">'+Math.round(start+(2026-start)*x/100)+'</span>').join('')
  return
 }
 if(dWin){
  const deepTicks=(innerWidth<700?[3800,540,66]:[3800,1500,540,200,66]).map(a=>'<span style="left:'+pct(a)+'%">'+short(a)+'</span>')
  const midY=(dWin.d.startYear+dWin.d.endYear)/2
  const dTicks=[[dWin.startPos,formatDispersalYear(dWin.d,dWin.d.startYear)],[((dWin.startPos+dWin.endPos)/2),formatDispersalYear(dWin.d,midY)],[dWin.endPos,current.extinct?formatDispersalYear(dWin.d,dWin.d.endYear):'Now']].map(([pos,lbl])=>'<span style="left:'+pos*100+'%">'+lbl+'</span>')
  $('ticks').innerHTML=deepTicks.concat(dTicks).join('')
  return
 }
 $('ticks').innerHTML=(isHuman()?(innerWidth<760?[3800,540,66,6,1.7,0]:[3800,1500,540,200,66,18,4.1,2.1,.61,.1,0]):innerWidth<700?[3800,1800,540,66,0]:[3800,2500,1500,800,400,200,66,10,0]).map(a=>'<span style="left:'+pct(a)+'%">'+short(a)+'</span>').join('')
}
window.addEventListener('resize',resizeTicks)
resizeTicks();fit()
const previewEntries=new Map([
 ['Red-footed%20tortoise.html','species=redfoot&age=0.381492'],
 ['Dolloff%20cave%20spider.html','species=dolloff'],
 ['Disjunct%20distribution.html','view=disjunction']
])
const entry=new URLSearchParams(location.search||previewEntries.get(location.pathname.split('/').at(-1)))
const requested=foldName(entry.get('species')||(!entry.has('taxon')?entry.get('q'):''))
const initialSpecies=requested&&featured.find(s=>[s.ref,s.common,s.latin,...featuredSynonyms(s)].some(n=>n&&foldName(n)===requested))
choose(initialSpecies||(entry.get('view')==='disjunction'?relativesByRef.get('dolloff').members[0]:featured[0]))
if(+entry.get('age')>0)jump(+entry.get('age'))
if(entry.has('phase')&&Number.isFinite(+entry.get('phase'))){
 const phase=Math.max(0,Math.min(phaseEnd,+entry.get('phase')))
 update(66-offsetYears(phase)/1e6,phase)
}
if(isHuman()&&entry.get('view')==='family')familyPanel()
if(isHuman()&&entry.get('view')==='fossils')fossilDirectory((entry.get('filter')||'').slice(0,120))
if(entry.get('view')==='disjunction')openDisjunction(initialSpecies&&relativesByRef.get(current.ref))
snapView()
if(entry.get('view')==='population'&&populationData()){
 setHistory('population')
 if(populationData().some(r=>r[0]===+entry.get('year')))showYear(+entry.get('year'))
}
else if(entry.has('year')&&observations[current.ref]){setHistory(true);showYear(Number(entry.get('year'))||2026)}
// Universal deep link support for all 2.84M catalog species (?q=...&taxon=...&age=...&compare=...)
function onDeepLinkReady(){
 const q=entry.get('q'),taxId=entry.get('taxon')
 if(entry.get('view')==='museum'){
  openMuseum((entry.get('filter')||'').slice(0,120))
 }else if(q&&taxId){
  db.postMessage({q,channel:'deeplink',taxon:Number(taxId)})
 }else if(entry.get('compare')){
  const cmp=entry.get('compare')
  const f=featured.find(x=>x.ref===cmp||String(x.id)===cmp||x.latin.toLowerCase()===cmp.toLowerCase())
  if(f&&typeof activatePartner==='function')activatePartner(f)
 }
}
window.onDeepLinkHits=list=>{
 const taxId=Number(entry.get('taxon'))
 const hit=list.find(h=>h.id===taxId)
 if(!hit)return
 choose(hit)
 if(+entry.get('age')>0)jump(+entry.get('age'))
 const cmp=entry.get('compare')
 if(cmp&&typeof activatePartner==='function'){
  const f=featured.find(x=>x.ref===cmp||String(x.id)===cmp||x.latin.toLowerCase()===cmp.toLowerCase())
  if(f)activatePartner(f)
 }
}
