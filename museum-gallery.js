// Browse only species with a dedicated painting. Fetch visible thumbnails
// on demand, then use the normal search worker for the full lineage.
const museumList=Object.entries(museumPortraits).map(([key,[tile,latin,display,category,aliases=[]]])=>
 ({id:+key,tile,latin,display,category,aliases}))
// A cross-section for the unfiltered shelf. Keep group and name searches alphabetical.
const museumHighlights=[481883,36245,50047,9773,44386,103715,13037,4232,61452,6645,197464,9785]
let requestedPlate=null

function finishMuseumSelection(data){
 if(!requestedPlate||requestedPlate.latin!==data.q||!panel.open||!$('plateGrid'))return
 const target=requestedPlate
 requestedPlate=null
 const selected=data.hits?.find(r=>r.id===target.id&&r.latin===target.latin)
 if(selected){choose(selected);return}
 $('plateStatus').textContent=data.error?'Connect once to load this lineage, then try again.':'The matching lineage is unavailable.'
}

function openMuseum(initial=''){
 hits.hidden=true;query.blur();pendingSearch='';clearTimeout(timer)
 const groups=[...new Set(museumList.map(p=>p.category))].sort()
 openPanel('Museum plates',
  '<p>Choose a species to explore its lineage. Plates are AI illustrations.</p>'+
  '<div class="plateFilters"><input type="search" id="plateQuery" aria-label="Search museum plates" placeholder="Common or scientific name" autocomplete="off">'+
  '<select id="plateGroup" aria-label="Filter by group"><option value="">All groups</option>'+
  groups.map(g=>'<option>'+esc(g)+'</option>').join('')+'</select></div>'+
  '<div class="platePages"><small role="status" id="plateStatus"></small><button id="platePrev" aria-label="Previous plates">←</button>'+
  '<button id="plateNext" aria-label="Next plates">→</button></div><div id="plateGrid"></div>')
 const grid=$('plateGrid'),filter=$('plateQuery'),group=$('plateGroup')
 if(typeof initial==='string')filter.value=initial
 const prev=$('platePrev'),next=$('plateNext'),status=$('plateStatus')
 const source=form?.[6]?.source
 const priority=new Map([source,...museumHighlights.filter(id=>id!==source)].map((id,i)=>[id,i]))
 const favorites=new Map(featured.map(f=>[f.id||featuredTaxon[f.ref],f]))
 const list=museumList.map(p=>{
  const display=favorites.get(p.id)?.common||p.display
  const names=[display,p.latin,p.display,...p.aliases].map(foldName)
  return {...p,display,names}
 }).sort((a,b)=>a.display.localeCompare(b.display,'en')||a.id-b.id)
 const observer=new IntersectionObserver(changes=>{
  for(const {target,isIntersecting} of changes)if(isIntersecting&&target.isConnected){
   sprite(target,Number(target.dataset.art))
   observer.unobserve(target)
  }
 },{root:panel,rootMargin:'80px'})
 let page=0
 const size=12
 function select(plate){
  const local=favorites.get(plate.id)
  if(local){choose(local);return}
  if(!ready){status.textContent='The catalog is loading. Try again shortly.';return}
  requestedPlate=plate
  status.textContent='Opening '+plate.display+'…'
  db.postMessage({q:plate.latin,channel:'museum',taxon:plate.id})
 }
 function render(n=0){
  observer.disconnect();grid.replaceChildren();requestedPlate=null
  const term=foldName(filter.value)
  const filtered=list.filter(p=>(!group.value||p.category===group.value)&&
   (!term||p.names.some(n=>n.includes(term))||String(p.id)===term))
  if(!term&&!group.value)filtered.sort((a,b)=>(priority.get(a.id)??99)-(priority.get(b.id)??99))
  page=Math.max(0,Math.min(n,Math.ceil(filtered.length/size)-1))
  const first=page*size,items=filtered.slice(first,first+size)
  prev.disabled=!page;next.disabled=first+size>=filtered.length
  status.textContent=items.length?(first+1)+'–'+(first+items.length)+' of '+filtered.length+' plates':'No matching plates'
  for(const p of items){
   const button=document.createElement('button')
   button.className='plateChoice';button.dataset.taxon=p.id
   const art=document.createElement('span')
   art.className='plateArt';art.dataset.art=p.tile
   const name=document.createElement('strong')
   name.textContent=p.display
   const detail=document.createElement('small')
   detail.textContent=p.latin===p.display?p.category:p.latin
   button.append(art,name,detail)
   button.onclick=()=>select(p)
   grid.append(button)
   observer.observe(art)
  }
  panel.scrollTop=0
 }
 filter.oninput=group.onchange=()=>render()
 prev.onclick=()=>render(page-1);next.onclick=()=>render(page+1)
 panel.addEventListener('close',()=>{observer.disconnect();requestedPlate=null},{once:true})
 render()
}
