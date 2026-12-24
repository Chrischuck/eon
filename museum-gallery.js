// Browse only species with a dedicated painting. Fetch visible thumbnails
// on demand, then use the normal search worker for the full lineage.
const museumList=Object.entries(museumPortraits).map(([key,[tile,latin,display,category,aliases=[],credit]])=>
 ({id:key.startsWith('wsc')?key:+key,tile,latin,display,category,aliases,credit}))
// A cross-section for the unfiltered shelf. Exact matches come first in searches.
const museumHighlights=[481883,6883,1220767,50047,44386,8832,13037,4232,9773,61452,6645,103715]
let museumSorted
let requestedPlate=null

function paintedCatalog(){
 if(museumSorted)return museumSorted
 const favorites=new Map(featured.map(f=>[f.plateKey||f.id||featuredTaxon[f.ref],f]))
 return museumSorted=museumList.map(p=>{
  const display=favorites.get(p.id)?.common||p.display
  const names=[display,p.latin,p.display,...p.aliases].map(foldName)
  return {...p,display,names}
 }).sort((a,b)=>a.display.localeCompare(b.display,'en')||a.id-b.id)
}
const sourceTerms={florabatava:'batava',floradanica:'flora',duaneraver:'raver',raver:'raver',
 thome:'thome',ottowilhelmthome:'thome',kohler:'kohler',nordensflora:'lindman',
 bilderurnordensflora:'lindman',lindman:'lindman',curtissbotanicalmagazine:'curtis'}
function matchesPlate(p,term){
 if(Object.hasOwn(sourceTerms,term))return plateSource(p.credit)===sourceTerms[term]
 if(Object.hasOwn(museumClades,term))return p.names.includes(museumClades[term])
 if(Object.hasOwn(museumSynonyms,term))return museumSynonyms[term][0]===p.id
 return !term||p.names.some(n=>n.includes(term))||String(p.id)===term
}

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
 const available=new Set(museumList.map(p=>plateSource(p.credit)))
 const sources={eon:'Eon',...museumAlbums,...printSources}
 const collections=Object.entries(sources).filter(([key])=>available.has(key))
 openPanel('Museum plates',
  '<p>Browse by group or collection. Choose a plate to follow its lineage. Most plates are AI illustrations.</p>'+
  '<div class="plateFilters"><input type="search" id="plateQuery" aria-label="Search museum plates" placeholder="Common or scientific name" autocomplete="off">'+
  '<select id="plateGroup" aria-label="Filter by group or collection"><option value="">All groups</option>'+
  '<optgroup label="Collections">'+collections.map(([key,name])=>'<option value="collection:'+key+'">'+esc(name)+'</option>').join('')+
  '</optgroup><optgroup label="Groups">'+groups.map(g=>'<option>'+esc(g)+'</option>').join('')+'</optgroup></select></div>'+
  '<div class="platePages"><small role="status" id="plateStatus"></small><button id="platePrev" aria-label="Previous plates">←</button>'+
  '<button id="plateNext" aria-label="Next plates">→</button></div><div id="plateGrid"></div>'+
  '<form id="plateJump" hidden><label>Page <input type="number" min="1" step="1" required inputmode="numeric" aria-label="Museum page"></label><span></span><button>Go →</button></form>'+
  '<div id="plateCredits"></div><div id="plateMissing" hidden><p>No plate matches these filters. In the full catalog, species without their own plate show a labeled relative.</p>'+
  '<button id="plateSearchAll">Search all species →</button></div>')
 $('inside').append($('museumLicenses').content.cloneNode(true))
 const grid=$('plateGrid'),filter=$('plateQuery'),group=$('plateGroup')
 if(typeof initial==='string')filter.value=initial
 const prev=$('platePrev'),next=$('plateNext'),status=$('plateStatus')
 const source=form?.[6]?.source
 const priority=new Map([source,...museumHighlights.filter(id=>id!==source)].map((id,i)=>[id,i]))
 const favorites=new Map(featured.map(f=>[f.plateKey||f.id||featuredTaxon[f.ref],f]))
 const list=paintedCatalog()
 // An exact alternate name or ID should keep the requested catalog record,
 // even when it shares its illustration with another name.
 const links=new Map()
 for(const [key,[source,,,latin]] of Object.entries(museumSynonyms)){
  const target={id:+key,source,latin,display:latin}
  links.set(key,target)
  links.set(foldName(latin),target)
 }
 const observer=new IntersectionObserver(changes=>{
  for(const {target,isIntersecting} of changes)if(isIntersecting&&target.isConnected){
   sprite(target,Number(target.dataset.art))
   observer.unobserve(target)
  }
 },{root:panel,rootMargin:'80px'})
 const jump=$('plateJump'),number=jump.querySelector('input')
 jump.onsubmit=e=>{e.preventDefault();render(number.valueAsNumber-1);(prev.disabled?next:prev).focus({preventScroll:true})}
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
  const term=foldName(filter.value),linked=links.get(term)
  const value=group.value,album=value.startsWith('collection:')&&value.slice(11)
  const filtered=list.filter(p=>(!value||(album?plateSource(p.credit)===album:p.category===value))&&matchesPlate(p,term))
  // Put exact common or scientific names before partial matches. For
  // example, offer the deathstalker itself before other Leiurus species.
  if(term&&filtered.length>1){
   const score=p=>p.names[0]===term||p.names[1]===term?2:p.names.includes(term)?1:0
   filtered.sort((a,b)=>score(b)-score(a))
  }
  if(!term&&!group.value)filtered.sort((a,b)=>(priority.get(a.id)??99)-(priority.get(b.id)??99))
  page=Math.max(0,Math.min(n,Math.ceil(filtered.length/size)-1))
  const first=page*size,items=filtered.slice(first,first+size)
  prev.disabled=!page;next.disabled=first+size>=filtered.length
  const pages=Math.ceil(filtered.length/size)
  jump.hidden=pages<3
  number.max=String(pages||1);number.value=String(page+1)
  jump.querySelector('span').textContent='of '+pages.toLocaleString('en-US')
  const count=filtered.length
  status.textContent=!count?'No matching plates':count===1?'1 plate':
   (first+1).toLocaleString('en-US')+'–'+(first+items.length).toLocaleString('en-US')+' of '+count.toLocaleString('en-US')+' plates'
  $('plateMissing').hidden=!!items.length||!term
  $('plateCredits').innerHTML=[...new Set(items.filter(p=>p.credit).map(p=>p.credit[0]))].map(a=>museumCredit([a],true)).join('')
  for(const p of items){
   const button=document.createElement('button')
   button.className='plateChoice';button.dataset.taxon=p.id
   const art=document.createElement('span')
   art.className='plateArt';art.dataset.art=p.tile
   const name=document.createElement('strong')
   const alias=linked?.source===p.id?linked:null
   name.textContent=alias?alias.latin:p.display
   const detail=document.createElement('small')
   detail.textContent=alias?'Shares plate with '+p.latin:p.latin===p.display?p.category:p.latin
   button.append(art,name,detail)
   if(p.credit){
    const source=document.createElement('span')
    source.className='plateOrigin'
    source.textContent=p.credit[0]==='commons'?printSources[plateSource(p.credit)]:
     isMuseumSheet(p.tile)?museumAlbums[p.credit[0]]+' · '+p.credit[1].split('-')[1]:
     museumAlbums[p.credit[0]]+(p.credit[0]==='arcadia'?' · CC0':' · CC BY')
    button.append(source)
   }
   button.onclick=()=>select(alias||p)
   grid.append(button)
   observer.observe(art)
  }
  panel.scrollTop=0
 }
 $('plateSearchAll').onclick=()=>{
  const text=filter.value.trim()
  panel.close()
  query.value=text;query.focus();hits.hidden=false;lookup()
 }
 filter.onkeydown=e=>{
  if(e.key==='Enter'&&grid.childElementCount===1){e.preventDefault();grid.firstElementChild.click()}
 }
 filter.oninput=group.onchange=()=>render()
 prev.onclick=()=>render(page-1);next.onclick=()=>render(page+1)
 panel.addEventListener('close',()=>{observer.disconnect();requestedPlate=null},{once:true})
 render()
}
// Magnify the same transparent plate used on the timeline. Only the
// explicit source link opens the complete page at its original archive.
document.getElementById('inside').addEventListener('click',async event=>{
 const trigger=event.target.closest('button.inspectPrint')
 if(!trigger)return
 const tile=Number(trigger.dataset.print)
 if(!isMuseumSheet(tile))return
 const [,latin,display,,,credit]=museumPortraits[museumSources.get(tile)]
 const {name,url}=engravingInfo(credit)
 const dialog=document.createElement('dialog')
 dialog.className='printViewer'
 dialog.setAttribute('aria-labelledby','printHeading')
 dialog.innerHTML='<div class="printHeading"><div><h2 id="printHeading">'+esc(display)+'</h2>'+
  '<small>'+esc(latin===display?museumAlbums[credit[0]]:latin)+' · '+esc(name)+'</small></div>'+
  '<button class="pillBtn" autofocus>Close</button></div>'+
  '<div class="printMedia" tabindex="0" aria-label="Plate image"><img draggable="false" alt=""></div>'+
  '<div class="printTools"><button class="pillBtn" aria-pressed="false">Zoom in</button>'+
  '<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+(credit[0]==='flora'?'Library scan':'Original scan')+' ↗</a></div>'
 document.body.append(dialog)
 const close=dialog.querySelector('.printHeading button'),zoom=dialog.querySelector('.printTools button')
 const media=dialog.querySelector('.printMedia'),img=media.firstChild
 zoom.disabled=true
 img.alt=latin+', '+museumAlbums[credit[0]]+', '+name
 dialog.onclose=()=>dialog.remove()
 close.onclick=()=>dialog.close()
 dialog.showModal()
 try{
  img.src=await museumURL(tile)
  await img.decode()
 }catch{
  media.textContent='The illustration is unavailable on this device. Reconnect to load it.'
  return
 }
 if(!dialog.open)return
 media.classList.toggle('widePrint',img.naturalWidth>img.naturalHeight)
 zoom.disabled=false
 function expand(x=.5,y=.5){
  const on=!media.classList.contains('expanded')
  media.classList.toggle('expanded',on)
  zoom.textContent=on?'Fit plate':'Zoom in'
  zoom.setAttribute('aria-pressed',String(on))
  if(on){
   media.scrollLeft=media.scrollWidth*x-media.clientWidth/2
   media.scrollTop=media.scrollHeight*y-media.clientHeight/2
  }
 }
 zoom.onclick=()=>expand()
 img.onclick=e=>{
  const r=img.getBoundingClientRect()
  expand((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
 }
})
