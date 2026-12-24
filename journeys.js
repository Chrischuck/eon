// Index keys are NCBI identifiers, never a substring of a host's name.
const isVirus=s=>!!(s.viral||s.line?.some(a=>a.id===10239))
const foldName=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^redfoottortoise/,'redfootedtortoise')
const foldWords=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
function damerau(a,b,maxD=3){
 const la=a.length,lb=b.length
 if(Math.abs(la-lb)>maxD)return maxD+1
 if(a===b)return 0
 const prev2=new Int32Array(lb+1),prev=new Int32Array(lb+1),cur=new Int32Array(lb+1)
 for(let j=0;j<=lb;j++)prev[j]=j
 for(let i=1;i<=la;i++){
  cur[0]=i
  let rowMin=i
  for(let j=1;j<=lb;j++){
   const cost=a.charCodeAt(i-1)===b.charCodeAt(j-1)?0:1
   let v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+cost)
   if(i>1&&j>1&&a.charCodeAt(i-1)===b.charCodeAt(j-2)&&a.charCodeAt(i-2)===b.charCodeAt(j-1)){
    v=Math.min(v,prev2[j-2]+cost)
   }
   cur[j]=v
   if(v<rowMin)rowMin=v
  }
  if(rowMin>maxD)return maxD+1
  prev2.set(prev);prev.set(cur)
 }
 return prev[lb]
}
function fuzzyScore(rawQuery,targets){
 const qKey=foldName(rawQuery),qWords=foldWords(rawQuery)
 if(!qKey)return {score:1,exact:true}
 let bestScore=0,bestExact=false
 for(const raw of targets){
  if(!raw)continue
  const tKey=foldName(raw)
  if(!tKey)continue
  const tWords=foldWords(raw)
  let s=0,exact=false
  if(tKey===qKey){s=1000;exact=true}
  else if(tKey.startsWith(qKey)){s=860;exact=true}
  else if(tWords.some(w=>w.startsWith(qKey))){s=780;exact=true}
  else if(tKey.includes(qKey)){s=700;exact=true}
  else if(qWords.length>1&&qWords.every(qw=>tKey.includes(qw)||tWords.some(tw=>tw.startsWith(qw)))){s=680;exact=true}
  else if(qKey.length>=4){
   let matched=true,edits=0
   for(const qw of qWords){
    if(qw.length<3){if(!tWords.some(tw=>tw.startsWith(qw))){matched=false;break};continue}
    const maxD=qw.length<=4?1:qw.length<=8?2:3
    let bd=maxD+1
    for(const tw of tWords){
     if(tw.startsWith(qw)||tw.includes(qw)){bd=0;break}
     const d1=damerau(qw,tw,maxD)
     const d2=tw.length>qw.length?damerau(qw,tw.slice(0,Math.min(tw.length,qw.length+1)),maxD):d1
     const d=Math.min(d1,d2)
     if(d<bd)bd=d
    }
    if(bd>maxD){matched=false;break}
    edits+=bd
   }
   if(matched)s=Math.max(s,600-edits*75)
   {
    const maxD=qKey.length<=5?1:qKey.length<=9?2:3
    let bd=damerau(qKey,tKey,maxD)
    if(tKey.length>qKey.length)bd=Math.min(bd,damerau(qKey,tKey.slice(0,qKey.length+1),maxD))
    for(const tw of tWords){
     if(tw.length>=3){
      bd=Math.min(bd,damerau(qKey,tw,maxD))
      if(tw.length>qKey.length)bd=Math.min(bd,damerau(qKey,tw.slice(0,qKey.length+1),maxD))
     }
    }
    if(bd<=maxD)s=Math.max(s,540-bd*80)
   }
  }
  if(s>bestScore||(s===bestScore&&exact&&!bestExact)){bestScore=s;bestExact=exact}
 }
 return {score:bestScore,exact:bestExact}
}
Object.assign(refs,{
 nasaMap:['NASA Earth Observatory · Blue Marble Next Generation','https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/'],
 andes:['Red-footed tortoises in Colombia · Molecular Ecology','https://pubmed.ncbi.nlm.nih.gov/37340598/'],
 ictv:['ICTV · Virus taxonomy','https://ictv.global/taxonomy'],
 cambrian:['Smithsonian · Animal origins','https://naturalhistory.si.edu/education/teaching-resources/life-science/early-life-earth-animal-origins'],
 chart:['International Commission on Stratigraphy · Time scale','https://stratigraphy.org/ICSchart/ChronostratChart2024-12.pdf'],
 redfoot:['Toronto Zoo · Red-footed tortoise','https://www.torontozoo.com/animals/Red-footed%20Tortoise'],
 tortoiseDNA:['Kehlmaier et al. · South American tortoises','https://pmc.ncbi.nlm.nih.gov/articles/PMC5247498/'],
 redDNA:['Kehlmaier et al. · Tortoise mitochondrial lineages','https://www.nature.com/articles/s41598-021-82299-w'],
 kew:['Kew · World Checklist of Vascular Plants','https://doi.org/10.34885/egs6-cp24'],
 mdd:['Mammal Diversity Database','https://doi.org/10.5281/zenodo.21654811'],
 ioc:['IOC World Bird List v15.2','https://www.worldbirdnames.org/'],
 vert:['Curated biogeographic reference','https://www.iucnredlist.org/'],
 tdwg:['TDWG · Botanical regions','https://github.com/tdwg/wgsrpd'],
 earthAreas:['Natural Earth · Countries','https://www.naturalearthdata.com/']
})
const redfoot={
 id:50047,common:'Red-footed tortoise',latin:'Chelonoidis carbonarius',ref:'redfoot',art:59,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Testudines Testudinidae Chelonoidis redfoot',
 line:[[904181,'genus','Chelonoidis'],[8487,'family','Testudinidae'],[8459,'order','Testudines'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']].map(([id,rank,latin])=>({id,rank,latin})),
 place:'South America',aim:[-56,-6],zones:[[-62,5,7,5],[-52,-6,7,7],[-58,-16,6,4]],
 area:'Selected parts of tropical South America. Gold areas are broad modern references. Open the dated records to see individual reporting cells.',
 desc:'Red, orange or yellow scales stand out on the limbs of this South American land tortoise. It feeds on fallen fruit and other foods in forests and savannas.'
}
featured.push(redfoot)
function fossilSite(rank,group,record){
 const [x,y,lo,hi,id,taxon,country,formation]=record
 return {a:(lo+hi)/2,point:[x,y],lo,hi,id,group,rank,taxon,country,formation,
  name:[formation,country].filter(Boolean).join(' · ')||'PBDB '+id,
  kind:rank==='species'?'Name match':rank+' fossil',source:'pbdb',auto:true}
}
function datedRecord(rank,group,record,name,subtitle,desc){
 const site=fossilSite(rank,group,record)
 return [site.a,name,subtitle,desc,'pbdb',null,group,site]
}
events.push(
 [538.8,'Cambrian radiation','A burst of animal diversity','Animals already lived in the Ediacaran seas. Over the next tens of millions of years, the fossil record reveals an extraordinary variety of shells, limbs and ways to feed.','cambrian',null,'Animalia|Metazoa'],
 datedRecord('order','Testudines',[17.4,21,205.7,227.3,220083,'Proganochelys','Germany',''],'An armored turtle','Proganochelys · Germany','This Triassic turtle relative had a complete shell and a long, armored tail. It illustrates an early stage in turtle evolution.'),
 datedRecord('family','Testudinidae',[70.5,43.5,48.07,56,1330335,'Hadrianus vialovi','Kyrgyzstan','Alai Beds'],'Early land tortoises','Hadrianus vialovi · Alai Beds','Eocene rocks in Kyrgyzstan preserve a member of the land tortoise family. Its occurrence documents a relative. The route to South America is still uncertain.'),
 [22.5,'An African connection','Chelonoidis · molecular clock','One genetic model places the split from an African relative near the Oligocene–Miocene boundary. Rafting across the Atlantic is a hypothesis. The route and arrival date are unknown.','tortoiseDNA',null,'Chelonoidis'],
 [19.1,'Two forest tortoises','Red-footed and yellow-footed branches','A mitochondrial study estimates a split around 19 million years ago. An earlier model put it closer to 12 million. Neither dates the appearance of red scales.','redDNA',null,'redfoot'],
 datedRecord('genus','Chelonoidis',[-66.3,-10.6,7.246,11.63,624980,'Chelonoidis','Brazil','Solimões'],'Tortoises in Brazil','Chelonoidis · Solimões Formation','A fossil in western Brazil places this genus in South America by the late Miocene. Its identification stops at the genus. It could belong to another species.'),
 [3.7,'Two maternal lines','Chelonoidis carbonarius · DNA','The mitochondrial lineages of two sampled red-footed tortoises may have separated about 3.7 million years ago. This estimate measures genetic divergence within the species.','redDNA',null,'redfoot']
)
let extraSteps=[],regional=null,inspected=null,loadingJourney=false
const bucketCache=new Map()
const mapScripts=new Map()
function localMapPart(part){
 const inline=document.getElementById('eon-map-'+part)
 if(inline)return inline.textContent
 if(!mapScripts.has(part)){
  const pending=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='assets/geography/maps/'+part+'.js'
   script.onload=script.onerror=()=>{
    script.remove()
    mapScripts.delete(part)
    const encoded=mapIndex[part]
    delete mapIndex[part]
    if(encoded)resolve(encoded)
    else reject(Error('Missing local map file '+part))
   }
   document.head.append(script)
  })
  mapScripts.set(part,pending)
 }
 return mapScripts.get(part)
}
function bucket(index,id){
 const part=id%index.length,key=(index===rangeIndex?'r':index===mapIndex?'m':'f')+part
 if(!window.eonWeb&&index!==mapIndex&&!index[part])return Promise.resolve()
 if(!bucketCache.has(key)){
  if(bucketCache.size>=24)bucketCache.delete(bucketCache.keys().next().value)
  const read=async()=>{
   let body
   if(window.eonWeb){
    const response=await eonWeb.read(eonWeb.base+'records/'+key+'.bin')
    if(!response.ok)throw Error('Record download failed')
    body=response.body
   }else{
    const chunk=index===mapIndex?await localMapPart(part):index[part]
    const raw=Uint8Array.fromBase64?Uint8Array.fromBase64(chunk):Uint8Array.from(atob(chunk),c=>c.charCodeAt(0))
    body=new Blob([raw]).stream()
   }
   return new Response(body.pipeThrough(new DecompressionStream('gzip'))).json()
  }
  const pending=read()
  bucketCache.set(key,pending)
  pending.catch(()=>{if(bucketCache.get(key)===pending)bucketCache.delete(key)})
 }
 return bucketCache.get(key).then(table=>table[id])
}
const interval=s=>{
 const unit=a=>a===0?'present':a<1?+(a*1000).toFixed(3)+' ka':+a.toFixed(4)+' Ma'
 return s.lo===s.hi?unit(s.lo):unit(s.hi)+' – '+unit(s.lo)
}
const stopDate=e=>e[7]?.auto?interval(e[7]):short(e[0])
const covers=(s,a)=>a>=s.lo-1e-9&&a<=s.hi+1e-9
function recordStep(s){
 const label=s.rank==='species'?'The catalog name matches this fossil identification. Revisions to fossil names can change the match.':'This fossil shares the '+s.rank+' '+s.group+' with '+current.latin+'. It can belong to a different branch.'
 return [s.a,s.taxon||s.group,s.name,label,'pbdb',null,null,s]
}
// Give priority to the narrowest available lineage and spread samples over time.
// A midpoint is a slider address only. Display and cite the original interval.
function sampleStops(){
 const picks=[],used=new Set(steps.filter(e=>e[7]?.auto).map(e=>e[7].id))
 const homeAim=current.aim||[25,15]
 const distDeg=(a,b)=>typeof greatCircleDeg==='function'?greatCircleDeg(a,b):Math.hypot(deltaAngle(a[0],b[0]),a[1]-b[1])
 for(const g of evidence){
  const samples=g.sites.map(r=>fossilSite(g.rank,g.name,r))
    .sort((a,b)=>((a.hi-a.lo)+0.18*distDeg(a.point,homeAim))-((b.hi-b.lo)+0.18*distDeg(b.point,homeAim)))
  let n=0
  for(const s of samples){
   if(n>=3||picks.length>=8)break
   if(!s.a||used.has(s.id)||s.a>=1800||s.a>=57&&s.a<=85)continue
   if(current===redfoot&&(s.a<=22.5||g.rank==='order'&&s.a<56))continue
   if(typeof isCurrentLineage==='function'&&!isCurrentLineage(g.id,s.a))continue
   if(g.rank==='class'&&evidence.some(h=>h.rank!=='class'&&h.sites.some(r=>r[3]>=s.lo)))continue
   if(steps.some(e=>e[0]&&Math.abs(e[0]-s.a)<Math.max(.001,s.a*.045)))continue
   if(picks.some(e=>Math.abs(e[0]-s.a)<Math.max(.01,s.a*.25)||covers(e[7],s.a)||covers(s,e[0])))continue
   s.sampled=true
   picks.push(recordStep(s));used.add(s.id);n++
  }
 }
 return picks
}
function regionalInfo(s,record){
 const [source,,home,away,type,climate]=record
 const ids=home.concat(away),first=regions[ids[0]]
 const plant=source==='kew',bird=source==='ioc'
 const place=ids.length===1?first[0]:ids.length+(plant?' botanical regions':bird?' breeding regions':' reporting areas')
 const lead=plant?[type,climate].filter(Boolean).join(' · '):type
 Object.assign(s,{place,ref:source,aim:first.slice(1,3),
   desc:[lead,ids.slice(0,3).map(i=>regions[i][0]).join(', ')+(ids.length>3?' and '+(ids.length-3)+' more':'')].filter(Boolean).join(' · ')+'. Open Records for the regional list.',
   area:regionNote(record)})
}
function regionNote([source,,,,,detail]){
 if(source==='ioc')return 'IOC breeding range · '+detail+'. Diamonds represent selected geographic areas. A regional marker can be far from any sighting.'
 return 'Hollow diamonds mark '+(source==='kew'?'botanical regions':'reporting areas')+'. Their positions do not identify sightings or the extent of the species’ range.'
}
function activeRegion(species,record,locations){
 if(relativesByRef.has(species.ref))return record
 if(hasJourneyMap(species))return null
 if(!locations||record?.[0]==='ioc'&&locations.type==='grid')return record
 return null
}
const hasRecords=s=>!!(s.id||s.plateKey)
async function journeyRecords(species,version){
 const ranks=['species','genus','family','order','class']
 const lineage=[{id:species.id,rank:'species',latin:species.latin},...species.line||[]].filter(t=>t.id&&ranks.includes(t.rank))
 const available=async request=>{
  try{return await request}catch(error){
   if(version===loadNumber)$('records').title='Some records could not load. Reconnect and retry.'
   return null
  }
 }
 const existing=available(species.id?bucket(rangeIndex,species.id):null)
 const [region,locations,...matches]=await Promise.all([existing,
  available(existing.then(r=>speciesMap(species,r))),...lineage.map(t=>available(bucket(fossilIndex,t.id)))])
 const groups=matches.flatMap((hit,i)=>hit?[{id:lineage[i].id,rank:lineage[i].rank,name:lineage[i].latin,total:hit[0],sites:hit[1]}]:[])
 return [region,groups,locations]
}
async function loadJourney(species,version){
 loadingJourney=true
 $('records').title=''
 try{
  const [region,groups,locations]=await journeyRecords(species,version)
  if(version!==loadNumber||current!==species)return
  regional=activeRegion(species,region,locations)
  if(locations)applyMap(species,locations)
  else if(regional&&!hasJourneyMap(species))regionalInfo(species,regional)
  else if(!species.aim)species.mapError=true
  if(species.art!=null&&species!==redfoot)stages.at(-1)[3]=species.desc||'A modern comparison.'
  evidence=groups
  if(typeof enrichStagesFromEvidence==='function')enrichStagesFromEvidence(species)
  extraSteps=sampleStops()
  if(!region&&!locations&&!hasJourneyMap(species)&&evidence.length){
   const group=evidence[0]
   species.desc='Closest fossil match · '+group.name+' ('+group.rank+'). Explore '+extraSteps.length+' sampled records on the timeline. Broader relatives can represent other branches.'
  }
  steps=fillSteps(species);routeForSpecies();resizeTicks();renderMarkers()
  if(partner)renderPartnerMarkers()
  if(!observing)update(age,sequence)
 }catch(error){
  if(version===loadNumber)$('records').title='Some records could not load. Reconnect and retry.'
  console.warn(error)
 }finally{
  if(version===loadNumber){loadingJourney=false;$('records').disabled=false}
 }
}
function drawRegions(ctx,px,dot){
 ctx.save();ctx.lineWidth=1.9*px
 for(const j of [2,3]){
  ctx.strokeStyle=j===2?'#ffd37b':'#9ae4ff'
  ctx.shadowColor='#141820';ctx.shadowBlur=3*px
  for(const ix of regional[j]){
   const [,x,y]=regions[ix],[u,v,z]=dot(x,y)
   if(z<0)continue
   const d=5*px
   ctx.beginPath();ctx.moveTo(u,v-d);ctx.lineTo(u+d,v);ctx.lineTo(u,v+d);ctx.lineTo(u-d,v);ctx.closePath();ctx.stroke()
  }
 }
 ctx.restore()
}
const pbdbLink=id=>'<a target="_blank" rel="noopener" href="https://paleobiodb.org/classic/basicCollectionSearch?occurrence_no='+id+'">PBDB '+id+' ↗</a>'
function clickableTaxonomyHTML(s){
 const raw=s.line?.map(l=>l.latin).reverse()||(s.tags||'').split(' ').filter(Boolean)
 const chips=raw.map(name=>'<button class="taxChip" data-tax="'+esc(name)+'">'+esc(name)+'</button>').join(' › ')
 return '<div class="taxTrail">'+chips+' › <strong>'+esc(s.latin)+'</strong></div>'
}
function bindTaxonomyChips(root){
 root.querySelectorAll('.taxChip').forEach(btn=>{
  btn.onclick=()=>{
   panel.close()
   query.value=btn.dataset.tax
   query.focus()
   hits.hidden=false
   lookup()
  }
 })
}
function taxonomy(){
 const key=current.plateKey||current.id
 const source=current.plateKey?'World Spider Catalog · '+current.latin:'NCBI Taxonomy · '+key
 inside.insertAdjacentHTML('beforeend','<h3>Classification</h3>'+clickableTaxonomyHTML(current)+'<p><a target="_blank" rel="noopener" href="'+taxonURL(key)+'">'+esc(source)+' ↗</a></p>')
 if(current.plateKey)inside.insertAdjacentHTML('beforeend','<small>Species from the World Spider Catalog. The NCBI lineage and fossil search start at the genus.</small>')
 if(current.line?.[0]?.latin==='Microhexura')inside.insertAdjacentHTML('beforeend','<small>The NCBI snapshot retains Dipluridae. The '+link('mossList')+' places these spiders in Microhexuridae.</small>')
 bindTaxonomyChips(inside)
}
function recordsPanel(){
 const name=title(current)
 const detail=name===current.latin?current.line?.find(t=>t.rank==='family')?.latin:current.latin
 openPanel('Species records','<p>'+esc(name)+(detail?' · '+esc(detail):'')+'</p>')
 pairGuideRow()
 if($('records').title){
  row(inside,'Retry loading records',$('records').title,()=>{panel.close();choose(current)})
 }
 if(current===redfoot)inside.insertAdjacentHTML('beforeend','<h3>Separated by the Andes</h3><p>In Colombia, populations on opposite sides of the Andes live in different environments. Researchers found evidence of genetic isolation and local adaptation. The timing of that separation remains uncertain.</p>'+link('andes'))
 observationControl(inside)
 if(mapAt(current))mapRecords(inside,mapAt(current))
 if(!hasRecords(current))return
 if(regional){
  const [source,,home,away]=regional
  const bird=source==='ioc'
  inside.insertAdjacentHTML('beforeend','<h3>'+(bird?'Breeding distribution':'Modern distribution')+'</h3><p>'+esc(regionNote(regional))+'</p><p>'+link(source)+' · '+link(source==='kew'?'tdwg':'earthAreas')+'</p>')
  for(const list of [home,away]){
   if(!list.length)continue
   const pane=document.createElement('details')
   pane.innerHTML='<summary>'+(list===away?'Introduced · blue':source==='kew'?'Native · gold':bird?'Breeding regions · gold':'Reporting areas · gold')+' · '+list.length+'</summary>'
   for(const i of list){
    const [name,x,y]=regions[i]
    row(pane,name,'',()=>{panel.close();setFollowing(false);ranges=true;pairMode=false;jump(0);panTo(x,y);$('key').textContent=name+' · reporting area'},'↗')
   }
   inside.append(pane)
  }
 }
 inside.insertAdjacentHTML('beforeend','<h3>Fossil evidence</h3><p>'+(evidence.length?'Sampled records are grouped by the rank they share with this species. A relative can be on a separate branch. Select a record to view its interval at the midpoint.':'No matching fossils in this local sample.')+'</p>')
 if(evidence.length){
  const search=document.createElement('input');search.type='search';search.className='recordQuery';search.placeholder='Filter by name, place, formation or record ID';search.ariaLabel=search.placeholder
  const box=document.createElement('div')
  inside.append(search,box)
  search.oninput=()=>{
   box.replaceChildren()
   const q=foldName(search.value)
   for(const g of evidence){
    const found=g.sites.filter(r=>foldName([g.name,...r.slice(4)].join(' ')).includes(q))
    if(!found.length)continue
    const pane=document.createElement('details')
    pane.open=!!q||!box.children.length
    pane.innerHTML='<summary>'+esc(g.name)+' · '+g.rank+' · '+found.length+' of '+g.total.toLocaleString()+'</summary>'
    for(const r of found){
     const s=fossilSite(g.rank,g.name,r),div=document.createElement('div')
     div.className='site'
     row(div,s.taxon||s.group,s.name+' · '+interval(s),()=>{
      panel.close();if(observing)setHistory(false)
      inspected=s;setFollowing(false);ranges=true;zoom=1;[lon,lat]=s.point;jump(s.a)
     })
     div.insertAdjacentHTML('beforeend',pbdbLink(s.id));pane.append(div)
    }
    box.append(pane)
   }
   if(!box.children.length)box.textContent='No sampled records match this filter.'
  }
  search.oninput()
  inside.insertAdjacentHTML('beforeend','<p>'+link('pbdb')+' · CC BY-NC 4.0 · Sampled and projected at interval midpoints.</p>')
 }
 taxonomy()
}
$('records').onclick=recordsPanel

// A playback preference never clips the rail or changes event dates.
let startPreference='auto'
try{startPreference=localStorage.eonStart||'auto'}catch{}
function suggestedStart(){
 return groups.has('Metazoa')||groups.has('Animalia')?538.8:3800
}
function startAge(){
 return [3800,635,538.8,66].includes(+startPreference)?+startPreference:suggestedStart()
}
$('startAt').onclick=()=>{
 openPanel('Start playback','<p>Choose where Play begins from the present. You can always scrub further back.</p>')
 const animal=suggestedStart()===538.8
 const dWin=typeof dispersalWindow==='function'?dispersalWindow():null
 const startChoices=[
  ['auto','Automatic',animal?'Cambrian radiation for animals · 538.8 Ma':'Full history for this lineage · 3.8 Ga'],
  ...(dWin?[['dispersal','Recent dispersal & spread',dWin.d.subtitle]]:[]),
  ...(isHuman()?[[0.3,'Human dispersals','Homo sapiens expansion out of Africa · 300 ka']]:[]),
  [3800,'Full history','Early seas and microbial life · 3.8 Ga'],
  [635,'Ediacaran','Before the Cambrian radiation · 635 Ma'],
  [538.8,'Cambrian radiation','Many animal body plans appear in the fossil record · 538.8 Ma'],
  [66,'Chicxulub and recovery','From the incoming asteroid · 66 Ma']
 ]
 for(const [value,name,description] of startChoices){
  const selected=String(value)===startPreference
  row(inside,name,description,()=>{
   panel.close()
   if(value==='dispersal'&&dWin){jump(dWin.startAge);return}
   startPreference=String(value)
   try{localStorage.eonStart=startPreference}catch{}
   if(startAge()===66){playing=false;seek(positionAt(66,0))}else jump(startAge())
  },selected?'✓':'').classList.toggle('active',selected)
 }
 inside.insertAdjacentHTML('beforeend','<h3>Playback speed</h3><div class="speedRow"></div>')
 const srow=inside.querySelector('.speedRow')
 for(const sp of [0.5,1,2,4]){
  const b=document.createElement('button')
  b.className='pillBtn'+(playSpeed===sp?' primary':'')
  b.textContent=sp+'×'
  b.onclick=()=>{playSpeed=sp;updateSpeedUI();panel.close()}
  srow.append(b)
 }
 inside.insertAdjacentHTML('beforeend','<p>Animals diversified over millions of years. Multicellular life is older, and different groups diversified at different times.</p>'+link('chart')+' · '+link('cambrian'))
}
