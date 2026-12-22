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
let observing=false,year=2026,pendingSearch=''
let current=featured[0],steps=[],playing=false,lastTime=0,active,saved=[],timer
try{saved=JSON.parse(localStorage.eon||'[]')}catch{}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const title=s=>s.common?s.common[0].toUpperCase()+s.common.slice(1):s.latin
const short=a=>a>0&&a<1?+(a*1000).toFixed(1)+' ka':a>=1000?+(a/1000).toFixed(2)+' Ga':a?+a.toFixed(2)+' Ma':'Now'
function fillSteps(s){
 if(isVirus(s))return [[0,title(s),s.common?s.latin:'Virus · NCBI Taxonomy','This is a virus record. A host in its name is a separate organism. This atlas has no dated reconstruction for this viral lineage.','ictv']]
 const groups=new Set([...(s.tags||'').split(' '),...(s.line||[]).map(d=>d.latin)])
 const selected=events.filter(e=>!e[6]||e[6].split('|').some(x=>groups.has(x)))
 if(s===human)selected.push(...humanStops)
 if(s===current)selected.push(...extraSteps)
 return [...selected.sort((a,b)=>b[0]-a[0]),[0,title(s),s.latin,s.desc||'This species is indexed in NCBI Taxonomy. Explore its classification and shared milestones. A local range and population series are unavailable.',s.ref||'tree',s.art]]
}
function center(){
 ranges=true;setFollowing(true)
 // When paused between stops, the crosshair settles on the reference itself.
 if(!playing&&!observing&&sequence<0&&focusSite)[targetLon,targetLat]=coord(focusSite)
}
function choose(s){
 if(observing)setHistory(false)
 playing=false;query.value='';hits.hidden=true;query.blur();panel.close()
 pendingSearch='';extraSteps=[];regional=null;inspected=null;loadingJourney=false
 current=featured.find(f=>f.latin===s.latin&&(!s.id||s.id===featuredTaxon[f.ref]))||{...s}
 if(!isVirus(current)&&current.id){
  delete current.art
  const art=namedArt.get(current.id)
  if(art!=null)current.art=art
 }
 const viral=isVirus(current)
 document.body.classList.toggle('viral',viral)
 $('compare').disabled=viral
 $('compare').title=viral?'Viral records have no dated comparison':'Compare lineages'
 $('records').hidden=!current.id||viral
 $('records').disabled=!!current.id&&!viral
 for(const key of ['tracking','reset','life','rail','transport','timelineTools'])$(key).hidden=viral
 for(const key of ['play','prev','next','time'])$(key).disabled=viral
 steps=fillSteps(current)
 stages=buildStages(current);form=null;evidence=[];routeForSpecies();resizeTicks()
 $('family').hidden=!isHuman()
 $('save').classList.toggle('human',isHuman())
 document.body.classList.toggle('human',isHuman())
 renderMarkers()
 setFollowing(!viral);jump(0);loadSites(current)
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
 if(isVirus(current)){$('date').textContent='Viral lineage';$('period').textContent='Classification only'}
 $('prev').disabled=isVirus(current)||age>=3800;$('next').disabled=age<=0
 if($('play').dataset.state!==String(playing)){$('play').dataset.state=String(playing);$('play').innerHTML=icon(playing?'pause':'play')}
 $('play').ariaLabel=playing?'Pause timeline':'Play timeline'
 refreshSites()
 showForm()
 const nearest=(age?steps.slice(0,-1):steps).reduce((e,n)=>Math.abs(n[0]-age)<Math.abs(e[0]-age)?n:e)
 const nearby=nearest[7]?.auto?covers(nearest[7],age):(!!nearest[7]?.human&&age<=55&&age>=.006)||Math.abs(age-nearest[0])<=Math.max(.001,nearest[0]*.025)
 const site=focusSite
 const localEvent=site&&!site.human&&!site.auto&&site.a!==0&&covers(site,age)
 const background=localEvent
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
 active=p>=0?steps.find(e=>e[0]===66):inspected?recordStep(inspected):!age||nearby?nearest:background
 const here=Math.abs(age-active[0])<.0000001
 $('breadcrumb').textContent=age===0?'Selected species':title(current)
 $('name').textContent=active[1];$('latin').textContent=active[2]
 $('specimen').hidden=active[5]==null||form[1]===active[5]
 $('art').className=active[5]===0?'gecko':active[5]===6?'rock':active[5]===7?'whale':''
 sprite($('art'),active[5])
 $('art').title='Illustration · '+active[1]
 if(isVirus(current))$('label').textContent='Virus · separate lineage'
 else if(active[7]?.auto)$('label').textContent=active[7].kind+' · '+interval(active[7])
 else if(active[7])$('label').textContent=(here?active[7].kind:'Nearby record')+' · '+short(active[0])
 else if(!age)$('label').innerHTML=icon('pin')+esc(current.place||'Range unavailable')
 else if(p>=0)$('label').textContent=phaseTitle(p)+' · 66 Ma'
 else if(active===background&&current===redfoot&&age<3.7)$('label').textContent='Modern comparison · South America'
 else if(active===background)$('label').textContent=localEvent?'Related record · '+short(site.a):'Lineage view · '+short(age)
 else $('label').textContent=(extinction(active[0])?'Mass extinction':here?'Milestone':'Nearby milestone')+' · '+short(active[0])
 $('description').textContent=p<0?active[3]:p<strike?'An asteroid approaches the Yucatán from the northeast. The copper segment expands the last seconds before impact and the following 15 years.':p<6.2?active[3]:p<7.7?'Dust and aerosols block sunlight. Models suggest that photosynthesis was severely disrupted for almost two years. Outlines stay visible here for orientation.':p<9?'Sunlight recovers gradually over the first four years in this model. Fine dust still hangs in the atmosphere.':'Fine dust continues settling for about 15 years after impact. Climate and ecosystems take longer to recover.'
 $('save').classList.toggle('on',saved.some(s=>s.latin===current.latin))
 $('save').ariaLabel=$('save').title=$('save').classList.contains('on')?'Remove bookmark':'Save species'
 paint()
}
function playback(now){
 if(!playing)return
 if(observing){
  if(populationMode()){
   if(now-lastTime>1900){lastTime=now;stepPopulation(1)}
  }else if(now-lastTime>95){lastTime=now;if(year>=2025)playing=false;showYear(year+1)}
 }else{
  const elapsed=Math.min(100,now-lastTime)/1000
  lastTime=now
  const scale=isHuman()?humanScale:1
  const speed=sequence>=0?expansion*scale/phaseEnd:isHuman()&&cursor>=familyStart?(1-familyStart)/(humanStops.length*3.6):scale*(1-expansion)/106
  const next=cursor+elapsed*speed
  if(next>=1){jump(0);return}
  seek(next)
 }
 if(playing)playRequest=requestAnimationFrame(playback)
}
$('play').onclick=()=>{
 cancelAnimationFrame(playRequest)
 if(playing){playing=false;observing?showYear(year):update(age,sequence);return}
 if(!observing&&!age){if(startAge()===66)seek(atPhase(0));else jump(startAge())}
 playing=true
 if(populationMode()){
  const rows=populationData()
  showYear(year===rows.at(-1)[0]?rows[0][0]:year)
 }else if(observing)showYear(year===2026?observations[current.ref][1][0][2]:year)
 else update(age,sequence)
 lastTime=performance.now();playRequest=requestAnimationFrame(playback)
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
$('next').onclick=()=>populationMode()?stepPopulation(1):observing?showYear(year+1):jump(steps.find(s=>positionAt(s[0])>cursor+1e-7)?.[0]??0)
$('family').onclick=familyPanel
$('plus').onclick=()=>changeZoom(1.22);$('minus').onclick=()=>changeZoom(1/1.22)
$('reset').onclick=center;$('home').onclick=()=>choose(featured[0])
function row(parent,name,desc,click,right=''){
 let b=document.createElement('button');b.className='row';b.innerHTML='<span>'+esc(name)+(desc?'<small>'+esc(desc)+'</small>':'')+'</span><span>'+esc(right)+'</span>';b.onclick=click;parent.append(b);return b
}
function showHits(results=[]){
 const term=query.value.trim().toLowerCase()
 const key=foldName(term)
 let curated=featured.filter(s=>[s.common,s.latin,...(s===human?['humans','humanity','hominins']:[]),...(s===redfoot?['redfoot tortoise','Geochelone carbonaria','Chelonoidis carbonaria','Testudo carbonaria']:[])].some(n=>foldName(n).includes(key)))
 hits.innerHTML='<div class="subhead">'+(term?'Species':'Featured journeys')+'</div>'
 for(let s of curated)row(hits,title(s),s.latin,()=>choose(s),'↗')
 if(term.length>=3)humanSearch(term)
 const taxa=results.filter(r=>!curated.some(f=>f.latin===r.latin))
 if(taxa.length&&hits.children.length>1)hits.insertAdjacentHTML('beforeend','<div class="subhead">Catalog</div>')
 for(let s of taxa)row(hits,title(s),s.common?s.latin:s.line?.find(l=>l.rank==='family')?.latin,()=>choose(s),isVirus(s)?'Virus':'')
 statusText.textContent=ready?(term&&hits.children.length===1?'No results. Try a scientific name.':total.toLocaleString('en-US')+' species records · NCBI'):'Loading local index…'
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
 saved.forEach(s=>row(inside,title(s),s.latin,()=>choose(s)))
}
$('milestones').onclick=()=>{
 if(observing){setHistory(false);return}
 openPanel('Milestones','<p>'+esc(title(current))+' · Select a stop to move the globe.</p>')
 if(current.id)row(inside,'Species records','Browse distribution and fossil intervals',recordsPanel,'→')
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
 openPanel('Map layers','<p>'+(age>1800?'Ancient land, volcanoes and atmosphere are illustrative.':age?'Continental fragments use the Müller et al. rotation model. Coastlines are modern outlines rotated to past positions. Terrain and colors are illustrative.':current.area||'No range mapped for this species.')+'</p>')
 for(let [name,on,fn] of [['Ranges & fossil sites',ranges,()=>ranges=!ranges],['Cloud cover',clouds,()=>clouds=!clouds],['Latitude & longitude',grid,()=>grid=!grid]]){
  row(inside,name,'',()=>{fn();observing?showYear(year):update(age,sequence);layers()},on?'On':'Off')
 }
 if(regional)row(inside,'Reporting areas',current.place,recordsPanel,'→')
 locationDetails();populationControl(inside);if(age&&!isHuman())fossilPanel();else observationControl(inside)
}
const link=k=>'<a href="'+refs[k][1]+'" target="_blank" rel="noopener">'+refs[k][0]+' ↗</a>'
$('more').onclick=()=>{
 let [a,name,kind,desc,source,id]=active
 if(isVirus(current)){openPanel('Virus classification','<p>'+esc(desc)+'</p>'+link('ictv'));taxonomy();return}
 openPanel('Evidence','<div class="subhead">'+esc(stopDate(active)+' · '+name)+'</div>'+(id!=null?'<div class="art"></div><small>AI illustration · representative only</small>':'')+'<p>'+esc(desc)+'</p><p>'+link(source)+'</p>')
 if(id!=null)sprite(inside.querySelector('.art'),id)
 if(typeof form[1]==='string')inside.insertAdjacentHTML('beforeend','<h3>'+esc(form[4])+'</h3><p>'+esc(form[3])+'</p>'+portraitCredit(form[1]))
 if(active[7]?.auto)inside.insertAdjacentHTML('beforeend','<p>'+pbdbLink(active[7].id)+' · '+esc(active[7].group)+' · '+esc(active[7].rank)+'</p>')
 if(current===redfoot&&a===19.1)inside.insertAdjacentHTML('beforeend','<p>'+link('tortoiseDNA')+'</p>')
 impactInfo();locationDetails()
 if(a&&steps.includes(active))row(inside,'Go to this milestone',active[7]?.auto?interval(active[7]):formatAge(a),()=>{panel.close();jump(a)},'→')
 inside.insertAdjacentHTML('beforeend','<h3>Geographic evidence</h3><p>'+esc(a?'A dated fossil or event does not establish a complete ancestral range. No ancestral boundary is drawn here.':current.area||'No range layer is available.')+'</p><h3>Population history</h3>')
 if(isHuman()){
 inside.lastElementChild.remove()
 humanDetails()
 }else if(current.ref==='pop'){
 inside.insertAdjacentHTML('beforeend','<p>Antarctic blue whales south of 60°S. Survey estimates by midpoint year. Coverage varied between surveys. CV measures relative uncertainty.</p>'+populationData().map(([y,n,v])=>y+' · '+n.toLocaleString()+' whales · CV '+v+'%<div class="bar" style="width:'+n/22.8+'%"></div>').join('')+link('pop'))
 }else inside.insertAdjacentHTML('beforeend','<p>No verified abundance series in this edition. Range size and fossil counts cannot establish population size.</p>')
 populationControl(inside);observationControl(inside);if(!isHuman())fossilPanel()
 inside.insertAdjacentHTML('beforeend','<h3>Classification</h3><p>'+esc((current.line?.map(l=>l.latin).reverse()||current.tags.split(' ')).join(' › '))+' › '+esc(current.latin)+'</p><small>Classification describes related groups. It does not identify individual ancestors.</small>')
}
$('compare').onclick=()=>{
 openPanel('Compare lineages','<p>Compare '+esc(title(current))+' with another journey. Whales and sea snakes returned to the ocean independently.</p>')
 for(let s of [...new Map([...featured,...saved].map(f=>[f.latin,f])).values()].filter(f=>f.latin!==current.latin&&!isVirus(f))){
  row(inside,title(s),s.latin,()=>{
   openPanel('Shared milestones')
   const other=fillSteps(s),common=steps.filter(e=>other.includes(e))
   inside.innerHTML='<p>'+common.map(e=>e[1]).join(' · ')+'</p><small>Includes environmental events shared across branches.</small>'
   for(let [animal,ev] of [[current,steps],[s,other]]){
    inside.insertAdjacentHTML('beforeend','<h3>'+esc(title(animal))+'</h3>')
    ev.filter(e=>!common.includes(e)).forEach(e=>row(inside,e[1],e[2],()=>{choose(animal);jump(e[0])},stopDate(e)))
   }
  },'→')
 }
}
$('info').onclick=()=>openPanel('About Eon','<p>Flick the globe to spin it. Touch it again to stop. Scroll or pinch to zoom. Play a journey or select a milestone. The timeline expands recent time. Ga means billions of years ago and Ma means millions. Ka means thousands. The human timeline gives each recent record equal space. Search for Lucy, a species such as Homo erectus or a specimen number such as AL 288-1. Open Human family to compare fossil intervals, search the Smithsonian collection and visit dispersal sites.</p><h3>Reading the atlas</h3><p>Gold marks approximate regions. Ancient maps follow reconstructed continental fragments. The organism in the lower right follows the selected lineage. Select it to compare stages. A solid gold ring marks local evidence. A dashed ring follows the rock containing a record from a different time. A gold arrow points toward a site beyond the horizon. Automatic following pauses when you rotate the globe. The copper interval expands the Chicxulub impact and atmospheric recovery. Hollow diamonds identify reporting areas in plant and mammal checklists. Open Records to inspect catalog matches. Fossil age intervals are displayed at their midpoints. Shared ranks do not prove direct ancestry.</p><p>Generated illustrations show representative organisms and fossils. They are not specimen photographs.</p><h3>Local data · external references</h3>'+Object.keys(refs).map(k=>'<p>'+link(k)+'</p>').join(''))
function resizeTicks(){
 $('startAt').hidden=!!observing
 $('window66').hidden=observing
 $('window66').style.left=before*(isHuman()?humanScale:1)*100+'%'
 $('window66').style.width=expansion*(isHuman()?humanScale:1)*100+'%'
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
 $('ticks').innerHTML=(isHuman()?(innerWidth<760?[3800,540,66,6,1.7,0]:[3800,1500,540,200,66,18,4.1,2.1,.61,.1,0]):innerWidth<700?[3800,1800,540,66,0]:[3800,2500,1500,800,400,200,66,10,0]).map(a=>'<span style="left:'+pct(a)+'%">'+short(a)+'</span>').join('')
}
window.addEventListener('resize',resizeTicks)
resizeTicks();fit()
const preview=location.pathname.endsWith('/Red-footed%20tortoise.html')
const entry=new URLSearchParams(location.search||(preview?'species=redfoot&age=0.381492':''))
choose(featured.find(s=>s.ref===entry.get('species')||(s===human&&entry.get('species')==='human'))||featured[0])
if(+entry.get('age')>0)jump(+entry.get('age'))
if(entry.has('phase')&&Number.isFinite(+entry.get('phase'))){
 const phase=Math.max(0,Math.min(phaseEnd,+entry.get('phase')))
 update(66-offsetYears(phase)/1e6,phase)
}
if(isHuman()&&entry.get('view')==='family')familyPanel()
if(isHuman()&&entry.get('view')==='fossils')fossilDirectory((entry.get('filter')||'').slice(0,120))
snapView()
if(entry.get('view')==='population'&&populationData()){
 setHistory('population')
 if(populationData().some(r=>r[0]===+entry.get('year')))showYear(+entry.get('year'))
}
else if(entry.has('year')&&observations[current.ref]){setHistory(true);showYear(Number(entry.get('year'))||2026)}
