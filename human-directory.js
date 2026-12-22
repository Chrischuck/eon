// The Smithsonian specimen index is a separate source from the 36 timeline stops.
// An older catalog attribution need not agree with a subsequent study.
const fossilBase=smithsonian+'evidence/human-fossils/fossils/'
const revisions={
 'irhoud-3':['A tooth in the jaw yielded a revised estimate of 286 ± 32 thousand years.','https://pubmed.ncbi.nlm.nih.gov/28593967/'],
 'omo-i':['The ash above Omo I dates to 233 ± 22 thousand years ago. The fossil is older than the ash.','https://www.nature.com/articles/s41586-021-04275-8'],
 liujiang:['A 2024 analysis places the skeleton between 33,000 and 23,000 years ago.','https://www.nature.com/articles/s41467-024-47787-3'],
 malapa:['Dating of the fossil-bearing deposits places the Malapa finds at 1.977 ± 0.002 million years ago.','https://pubmed.ncbi.nlm.nih.gov/21903808/'],
 ngandong:['A new chronology places the bone bed at 117,000 to 108,000 years ago.','https://www.nature.com/articles/s41586-019-1863-2'],
 'knm-wt-40000':['This fossil is also assigned to Kenyanthropus platyops. The classification remains disputed.',humanSpecies+'/kenyanthropus-platyops']
}
const revisionFor=s=>revisions[s.slug.startsWith('ngandong-')?'ngandong':/^mh[12]$/.test(s.slug)?'malapa':s.slug]
const knownStops={'al-288-1':3.2,'ara-vp-6500':4.4,'knm-wt-15000':1.6,d3444:1.77,d2282:1.77,'la-ferrassie':.06,'qafzeh-6':.1,'irhoud-3':.3,'knm-wt-40000':3.5}
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
const humanNames={tracks:'Australopithecus afarensis',lucy:'Australopithecus afarensis',georgia:'Early Homo',boy:'Homo erectus',france:'Homo neanderthalensis',irhoud:'Homo sapiens',qafzeh:'Homo sapiens',sahul:'Homo sapiens',gene:'Homo sapiens',sands:'Homo sapiens',farm:'Homo sapiens'}
const humanPortrait={...humanNames,primate:'Early primate',ape:'Miocene ape',tools:'Early hominin',denisova:'Archaic human'}
const humanRecords=humanFossils.map(f=>({f,match:fold([f.name,f.alias,f.site,f.taxon].join(' '))}))
const sapiensStops=humanStops.filter(e=>humanNames[e[4]]==='Homo sapiens')
function visitHuman(item){
 if(!isHuman())choose(human)
 else if(observing)setHistory(false)
 hits.hidden=true;query.value='';query.blur();panel.close()
 jump(item[0]);setFollowing(true)
}
function humanSearch(term){
 const q=fold(term)
 if(q.length<3)return
 const named=humanStops.filter(e=>fold(e[1]+' '+e[2]).includes(q)||
   (q==='ardi'&&e[0]===4.4)||(q==='turkanaboy'&&e[4]==='boy')||
   (q==='neandertal'&&e[0]===.4))
 named.sort((a,b)=>Number(b[0]===4.4&&q==='ardi')-Number(a[0]===4.4&&q==='ardi'))
 const catalog=humanRecords.filter(r=>r.match.includes(q))
 if(!named.length&&!catalog.length)return
 if(hits.children.length===1)hits.firstElementChild.textContent='Human origins'
 else hits.insertAdjacentHTML('beforeend','<div class="subhead">Human origins</div>')
 for(const e of named.slice(0,6))row(hits,e[1],e[2],()=>visitHuman(e),short(e[0]))
 for(const {f} of catalog.slice(0,4))row(hits,f.name+(f.alias?' · '+f.alias:''),f.taxon+' · '+f.site,()=>{
   query.blur();hits.hidden=true;query.value='';specimenPanel(f)
 },'Fossil')
 if(catalog.length>4)row(hits,'See all '+catalog.length+' fossil matches','Smithsonian collection',()=>{
   query.blur();hits.hidden=true;query.value='';fossilDirectory(term)
 },'→')
}
function fossilDirectoryButton(target,term=''){
 const count=term?humanFossils.filter(s=>s.taxon===term).length:humanFossils.length
 if(count)row(target,term||'Human fossil collection',count+' Smithsonian record'+(count===1?'':'s'),()=>fossilDirectory(term),'→')
}
function fossilDirectory(term=''){
 openPanel('Human fossils','<p>Search '+humanFossils.length+' Smithsonian records by specimen, nickname, species or place. Dates and classifications are catalog entries. Some have since been revised.</p><input id="fossilFilter" type="search" aria-label="Filter human fossils" placeholder="Try Selam, Java or Neanderthal"><div id="fossilRows"></div>')
 const input=$('fossilFilter'),list=$('fossilRows')
 input.value=term
 function display(){
  list.replaceChildren()
  const q=fold(input.value)
  const matches=humanRecords.filter(s=>s.match.includes(q))
  list.insertAdjacentHTML('beforeend','<div class="subhead">'+matches.length+' records</div>')
  for(const {f} of matches){
   row(list,f.name+(f.alias?' · '+f.alias:''),f.taxon+' · '+f.site,()=>specimenPanel(f,input.value),revisionFor(f)?'Revised ↗':'→')
  }
  panel.scrollTop=0
 }
 input.oninput=display;display()
}
function specimenPanel(f,filter=''){
 const update=revisionFor(f)
 const branch=branches.find(b=>b.taxon===f.taxon)
 const record=humanStops.find(e=>e[0]===knownStops[f.slug])
 openPanel(f.name,'<div class="subhead">'+esc(f.alias||'Smithsonian collection')+'</div><h3>'+esc(f.taxon)+'</h3><p>'+esc(f.site)+(f.year?' · Found in '+esc(f.year):'')+'</p>'+
  (update?'<h3>Research update</h3><p>'+esc(update[0])+' <a target="_blank" rel="noopener" href="'+update[1]+'">Study ↗</a></p>':'')+
  '<h3>Catalog age</h3><p>'+esc(f.date||'Age unavailable')+'</p><a target="_blank" rel="noopener" href="'+fossilBase+f.slug+'">Smithsonian specimen record ↗</a>')
 if(record)row(inside,'Visit this site',record[2]+' · '+short(record[0]),()=>visitHuman(record),'→')
 if(branch&&branch.item!==record)row(inside,'Explore this species',branch.taxon+' · representative stop',()=>visitHuman(branch.item),'→')
 fossilDirectoryButton(inside,f.taxon)
 row(inside,'Back to collection',filter,()=>fossilDirectory(filter),'→')
}
function dispersalPanel(){
 openPanel('Homo sapiens','<p>Choose a record to see its region. Blue rings show earlier records on this journey. Each documents a place and time. Gaps leave the path and the date of arrival uncertain.</p>')
 for(const e of sapiensStops)row(inside,e[1],e[2]+' · '+e[7].kind,()=>visitHuman(e),short(e[0]))
 fossilDirectoryButton(inside,'Homo sapiens')
 inside.insertAdjacentHTML('beforeend','<p>'+link('dispersal')+'</p>')
}
function drawDispersals(ctx,size,px){
 if(!isHuman()||age>.3)return
 ctx.save()
 ctx.shadowBlur=0;ctx.strokeStyle='#9fe4ff';ctx.lineWidth=1.5*px;ctx.fillStyle='#064361bb'
 for(const e of sapiensStops){
  if(e[0]<age||e[7]===focusSite)continue
  engine.project(...e[7].point,lon,lat)
  if(proj[2]<=0)continue
  ctx.beginPath();ctx.arc(size/2+proj[0]*size*zoom/2.32,size/2+proj[1]*size*zoom/2.32,4*px,0,Math.PI*2)
  ctx.fill();ctx.stroke()
 }
 ctx.restore()
}
