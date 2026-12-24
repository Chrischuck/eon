let evidence=[],visibleSites=[],siteGroup='',loadNumber=0
const siteGroups={
 gecko:[['Eublepharis','genus',96736],['Eublepharidae','family',1329930],['Squamata','order',8509]],
 tick:[['Haemaphysalis','genus',34622],['Ixodidae','family',6939]],
 pop:[['Balaenoptera','genus',9766],['Balaenopteridae','family',9765],['Cetacea','order',9721]],
 sea:[['Hydrophis','genus',8683],['Elapidae','family',8602],['Squamata','order',8509]]
}
async function loadSites(species){
 const id=++loadNumber
 evidence=[]
 if(isVirus(species))return
 $('records').title=''
 if(hasRecords(species))return loadJourney(species,id)
 if(species.ref==='gecko'&&!mapAt(species)){
  // Fetch just this shard. The authored route, camera and observations
  // stay usable even when the optional range layer is still downloading.
  speciesMap(species).then(record=>{
   if(id!==loadNumber||current!==species||!record)return
   applyMap(species,record);$('records').hidden=false;routeForSpecies();track();paint()
  }).catch(()=>{})
 }
 const entries=siteGroups[species.ref]||species.line?.filter(t=>['genus','family','order'].includes(t.rank)).map(t=>[t.latin,t.rank,t.id])||[]
 const loaded=await Promise.all(entries.map(async ([name,rank,taxId])=>{
    let chunk=fossils[name.slice(0,2)]
    if(!chunk)return
    const raw=Uint8Array.fromBase64?Uint8Array.fromBase64(chunk):Uint8Array.from(atob(chunk),c=>c.charCodeAt(0))
    const data=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
    if(data[name])return {id:taxId,name,rank,sites:data[name]}
 }))
 if(id!==loadNumber)return
 evidence=loaded.filter(Boolean)
 routeForSpecies()
 if(!observing)update(age,sequence)
}
function refreshSites(){
 visibleSites=[];siteGroup=''
 if(age>0)for(const g of evidence){
   // Universal phylogenetic rule: only show fossil dots for the currently active
   // lineage (or a narrower descendant), never broader ancestors after divergence.
   if(!inspected&&typeof isCurrentLineage==='function'&&!isCurrentLineage(g.id,age))continue
   const list=g.sites.filter(s=>s[2]<=age&&s[3]>=age)
   if(list.length){visibleSites=list;siteGroup=g.name;break}
 }
 track()
 if(inspected)visibleSites=[]
 if(hasRecords(current)&&focusSite?.auto&&covers(focusSite,age)&&siteGroup!==focusSite.group)visibleSites=[]
}
function fossilPanel(){
 if(hasRecords(current)){
  if(!isVirus(current))row(inside,'Species records','Browse fossils, distribution and classification',recordsPanel,'→')
  return
 }
 const box=document.createElement('div')
 inside.append(box)
 box.innerHTML='<h3>Fossil sites</h3><p>Dots mark sampled occurrences of related groups, placed at the midpoint of each age interval. Select a record to center the globe. These groups may include other branches.</p>'
 if(!evidence.length){box.innerHTML='<h3>Fossil sites</h3><p>No matching fossil layer loaded.</p>';return}
 for(const g of evidence){
  const pane=document.createElement('details')
  pane.open=g.name===siteGroup||(!siteGroup&&g===evidence[0])
  pane.innerHTML='<summary>'+esc(g.name)+' · '+g.sites.length+' samples</summary>'
  box.append(pane)
  const distance=r=>Math.max(r[2]-age,age-r[3],0)
  let list=[...g.sites].sort((a,b)=>distance(a)-distance(b))
  function more(){
   for(let [x,y,lo,hi,id] of list.splice(0,10)){
     const div=document.createElement('div');div.className='site'
     const b=row(div,lo+'–'+hi+' Ma',Math.abs(y)+'° '+(y>0?'N':'S')+' · '+Math.abs(x)+'° '+(x>0?'E':'W'),()=>{
       panel.close();if(observing)setHistory(false);setFollowing(false);lon=x;lat=y;zoom=1;ranges=true
       jump(lo<=age&&age<=hi&&age>0?age:(lo+hi)/2)
     })
     div.insertAdjacentHTML('beforeend','<a target="_blank" rel="noopener" href="https://paleobiodb.org/classic/basicCollectionSearch?occurrence_no='+id+'">PBDB '+id+' ↗</a>')
     pane.append(div)
   }
   if(list.length){const btn=row(pane,'More sites','',()=>{btn.remove();more()})}
  }
  more()
 }
 box.insertAdjacentHTML('beforeend','<p><a href="https://ipt.vertnet.org/resource?r=pbdb_paleo" target="_blank" rel="noopener">Paleobiology Database via VertNet ↗</a> · CC BY-NC 4.0 · Age bins and coordinates adapted for this atlas.</p>')
}
const abundance={
 people:[[1804,1],[1927,2],[1960,3],[1974,4],[1987,5],[1999,6],[2011,7],[2022,8]],
 pop:[[1981,453,40],[1988,559,47],[1998,2280,36]]
}
const populationMode=()=>observing==='population'
const populationData=()=>abundance[current.ref]
function populationControl(parent){
 const data=populationData()
 if(!data)return
 row(parent,populationMode()?'Return to deep time':'Explore population estimates',
    (isHuman()?'World population':'Antarctic survey')+' · '+data[0][0]+'–'+data.at(-1)[0],
    ()=>{panel.close();setHistory(populationMode()?false:'population')},'→')
}
function stepPopulation(step){
 const data=populationData(),i=data.findIndex(r=>r[0]===year)+step
 if(i>=data.length-1)playing=false
 showYear(data[Math.min(data.length-1,Math.max(0,i))][0])
}
function showPopulation(y){
 const data=populationData(),i=Math.max(0,data.findIndex(r=>r[0]===y))
 const [date,n,cv]=data[i]
 year=date
 update(0)
 const ratio=i/(data.length-1)
 const count=n.toLocaleString('en-US')+(isHuman()?' billion people':' whales')
 $('time').value=10000*ratio;$('pointer').style.left=100*ratio+'%'
 $('time').setAttribute('aria-valuetext',year+' · '+count)
 $('date').textContent=year;$('period').textContent=count
 $('prev').disabled=i===0;$('next').disabled=i===data.length-1
 $('key').textContent=ranges?(isHuman()?'World · modern reference map':'Antarctic survey region'):'Map layers'
 $('label').textContent=isHuman()?'Estimated world population':'Survey midpoint · CV '+cv+'%'
 $('description').textContent=isHuman()?'The world population reached an estimated '+n+' billion in '+year+'. Each step represents a UN milestone. Early dates have greater uncertainty. Shading shows modern reference regions.':
   'An estimated '+count+' lived south of 60°S in this survey. Coverage varied between surveys. The coefficient of variation (CV) indicates uncertainty relative to the estimate.'
}
function observationControl(parent){
 const data=observations[current.ref]
 if(!data)return
 const [id,points]=data
 const box=document.createElement('div')
 box.innerHTML='<h3>Recorded locations</h3><p>Explore the first dated record in each map cell from '+points[0][2]+' onward. Records may include specimens outside the native range, captive animals or uncertain identifications. A first record is not an arrival date.</p><p><a target="_blank" rel="noopener" href="https://www.gbif.org/species/'+id+'">GBIF · occurrence map ↗</a></p>'
 row(box,observing===true?'Return to deep time':'Explore records by year','',()=>{panel.close();setHistory(observing!==true)},'→')
 parent.append(box)
}
function setHistory(enabled){
 observing=enabled;playing=false;center();resizeTicks()
 $('markers').hidden=!!enabled
 $('bands').classList.toggle('modern',!!enabled)
 $('milestones').innerHTML=enabled?icon('list')+'Deep time':icon('list')+'Milestones'
 if(enabled){ranges=true;showYear(populationMode()?populationData()[0][0]:2026)}else jump(current.extinct?current.extinct.ageMa:0)
}
function showYear(y){
 if(populationMode()){showPopulation(y);return}
 const pts=observations[current.ref][1],start=pts[0][2]
 year=Math.max(start,Math.min(2026,y))
 update(0)
 const ratio=(year-start)/(2026-start)
 $('time').value=10000*ratio;$('pointer').style.left=100*ratio+'%'
 $('time').setAttribute('aria-valuetext',year+' · GBIF records');$('date').textContent=year;$('period').textContent='GBIF records'
 $('prev').disabled=year===start;$('next').disabled=year===2026
 $('key').textContent=pts.filter(p=>p[2]<=year).length+' recorded cells · cumulative'
 $('label').textContent='Recorded locations'
 $('description').textContent='Each dot marks a map cell with a dated record by '+year+'. Records can include captive animals. A new dot does not establish an arrival date or a population increase.'
}
