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
  const names=[display,p.latin,p.display,...p.aliases,...(mapNames[p.id]||[])].map(foldName)
  return {...p,display,names}
 }).sort((a,b)=>a.display.localeCompare(b.display,'en')||a.id-b.id)
}
const sourceTerms={walcott:'walcott',maryvauxwalcott:'walcott',smithsonian:'walcott',smithsonianamericanartmuseum:'walcott',
 lesliliacees:'lilies',liliacees:'lilies',
 florabatava:'batava',floradanica:'flora',duaneraver:'raver',raver:'raver',
 florajaponica:'japonica',sieboldandzuccarini:'japonica',masclef:'masclef',amedeemasclef:'masclef',atlasdesplantesdefrance:'masclef',wallich:'wallich',plantaeasiaticaerariores:'wallich',
 atlasderalpenflora:'hartinger',hartinger:'hartinger',antonhartinger:'hartinger',floradefilipinas:'blanco',blanco:'blanco',franciscomanuelblanco:'blanco',
 theorchidalbum:'orchidalbum',orchidalbum:'orchidalbum',warnerandwilliams:'orchidalbum',
 bateman:'bateman',jamesbateman:'bateman',theorchidaceaeofmexicoandguatemala:'bateman',orchidaceaeofmexicoandguatemala:'bateman',
 lindenia:'lindenia',lindeniaiconographiedesorchidees:'lindenia',iconographiedesorchidees:'lindenia',
 plantarum:'plantarum',plantarumindigenarum:'plantarum',plantarumindigenarumetexoticarumiconesadvivumcoloratae:'plantarum',
 sylva:'sylva',northamericansylva:'sylva',thenorthamericansylva:'sylva',redoute:'sylva',pierrejosephredoute:'sylva',
 amsterdamlepidoptera:'wings',amsterdambutterflies:'wings',amsterdammoths:'wings',
 johngould:'gould',gould:'gould',themammalsofaustralia:'gould',mammalsofaustralia:'gould',
 thefishesofportorico:'porto',fishesofportorico:'porto',fishesofpuertorico:'porto',thefishesofpuertorico:'porto',evermannandmarsh:'porto',fmib:'fmib',
 shorefishesofthehawaiianislands:'hawaii',thehawaiianislands:'hawaii',jordanandevermann:'hawaii',
 thefishesofsamoa:'samoa',fishesofsamoa:'samoa',jordanandseale:'samoa',
 fischedersudsee:'godeffroy',godeffroy:'godeffroy',museumgodeffroy:'godeffroy',journaldesmuseumgodeffroy:'godeffroy',
 bleeker:'bleeker',pieterbleeker:'bleeker',atlasichthyologique:'bleeker',
 britishentomology:'insects',johncurtis:'insects',
 britishshells:'shells',illustratedindexofbritishshells:'shells',georgebrettinghamsowerbyii:'shells',gbsowerbyii:'shells',
 englishbotany:'sowerby',sowerby:'sowerby',jamessowerby:'sowerby',
 edwards:'edwards',edwardsbotanicalregister:'edwards',edwardssbotanicalregister:'edwards',botanicalregister:'edwards',
 seitz:'seitz',adalbertseitz:'seitz',macrolepidoptera:'seitz',themacrolepidopteraoftheworld:'seitz',
 jacobson:'jacobson',georgiyjacobson:'jacobson',beetlesofrussiaandwesterneurope:'jacobson',
 reitter:'reitter',edmundreitter:'reitter',faunagermanica:'reitter',kglutz:'reitter',
 bresadola:'bresadola',giacomobresadola:'bresadola',iconographiamycologica:'bresadola',
 cooke:'cooke',mordecaicubittcooke:'cooke',illustrationsofbritishfungi:'cooke',
 amsterdam:'amsterdam',universityofamsterdam:'amsterdam',iconographiazoologica:'amsterdam',
 clarke:'clarke',frankedwardclarke:'clarke',tepapa:'clarke',
 kawahara:'kawahara',kawaharakeiga:'kawahara',keiga:'kawahara',naturalis:'kawahara',
 thome:'thome',ottowilhelmthome:'thome',kohler:'kohler',nordensflora:'lindman',
 bilderurnordensflora:'lindman',lindman:'lindman',curtissbotanicalmagazine:'curtis',curtisbotanicalmagazine:'curtis',
 botanicalmagazine:'curtis',thebotanicalmagazine:'curtis',curtis:'curtis'}
// Use the same artist or AI marking in the card and the full-size viewer.
function plateOrigin(credit){
 const collection=plateSource(credit)
 if(collection==='eon')return 'Eon · AI'
 if(collection==='lilies')return enhancedLily(credit)?'Redouté · Rawpixel · CC BY-SA 4.0':museumAlbums.lilies
 if(collection==='walcott')return museumAlbums[collection]
 if(credit[0]==='commons')return printSources[collection]
 if(collection==='flora'||collection==='batava')return museumAlbums[collection]+' · '+credit[1].split('-')[1]
 return museumAlbums[collection]+(collection==='arcadia'?' · CC0':' · AI')
}
function matchesPlate(p,term){
 if(term==='rawpixel')return !!enhancedLily(p.credit)
 if((term==='redoute'||term==='pierrejosephredoute')&&plateSource(p.credit)==='lilies')return true
 if(Object.hasOwn(sourceTerms,term)){
  const source=sourceTerms[term],collection=plateSource(p.credit)
  if(source==='fmib')return ['porto','hawaii','samoa'].includes(collection)
  return collection===source||source==='amsterdam'&&(collection==='wings'||collection==='bleeker')
 }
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
  '<p>Choose a species to follow its lineage. AI marks generated artwork.</p>'+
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
  const credits=new Map()
  for(const {credit} of items){
   if(credit)credits.set(enhancedLily(credit)?'rawpixel':credit[0],credit)
  }
  $('plateCredits').innerHTML=[...credits.values()].map(c=>museumCredit(c[0]==='lilies'?c:[c[0]],true)).join('')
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
   const source=document.createElement('span')
   source.className='plateOrigin'
   const status=museumPortraits[p.id][7]
   source.textContent=(status?status+' · ':'')+plateOrigin(p.credit)
   button.append(art,name,detail,source)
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
 // A dialog's close event is queued. It may arrive after another
 // collection has already opened in this same dialog.
 function leaveMuseum(){
  if(panel.open&&grid.isConnected)return
  observer.disconnect()
  if(!panel.open)requestedPlate=null
  panel.removeEventListener('close',leaveMuseum)
 }
 panel.addEventListener('close',leaveMuseum)
 render()
}
// Local legacy tiles are cells of a shared PNG. Draw only the requested
// cell into a canvas without reading its pixels. This works under file://.
async function viewerArt(tile,media,alt){
 const img=media.firstChild
 img.alt=alt
 const cell=tile<museumOffset&&atlasCell(tile)
 const src=cell?cell.src:await museumURL(tile)
 if(!src)throw Error('Missing museum image')
 img.src=src
 await img.decode()
 if(!cell||window.eonWeb){img.hidden=false;return img}
 const {n,i}=cell
 const x=i%n,y=Math.floor(i/n),w=img.naturalWidth/n,h=img.naturalHeight/n
 const crop=document.createElement('canvas')
 const left=Math.round(x*w),top=Math.round(y*h)
 crop.width=Math.round((x+1)*w)-left
 crop.height=Math.round((y+1)*h)-top
 crop.setAttribute('role','img');crop.setAttribute('aria-label',alt)
 crop.getContext('2d').drawImage(img,left,top,crop.width,crop.height,0,0,crop.width,crop.height)
 img.replaceWith(crop)
 return crop
}

// Every collection uses the same viewer. Only an explicit source link
// leaves the app. Keep the illustrated taxon for comparisons and synonyms.
document.getElementById('inside').addEventListener('click',async event=>{
 const trigger=event.target.closest('button.inspectPrint')
 if(!trigger)return
 const tile=Number(trigger.dataset.print)
 if(!museumSources.has(tile))return
 const id=museumSources.get(tile)
 const [,latin,display,,,credit,field,status]=museumPortraits[id]
 const album=credit?.[0],origin=museumAlbums[album]||'Eon'
 const scan=isMuseumSheet(tile)&&engravingInfo(credit)
 const name=scan?album==='commons'?scan.name:origin+' · '+scan.name:plateOrigin(credit)
 // Keep short printed references with their numbers at narrow widths.
 const identity=[latin===display?'':latin,status].filter(Boolean).join(' · ')
 const source=esc(name).replace(/\b(?:Vol\. \d+(?:, plate \d+[ab]?)?|[Pp]late \d+(?:, fig\. (?:\d+|[A-D]))?|Volume \d+|FMIB \d+)\b/g,'<span class="printLocator">$&</span>')
 const caption=identity?'<span class="printIdentity">'+esc(identity)+'</span><span class="printDivider"> · </span>'+source:source
 const url=scan?scan.url:field?.[1]||taxonURL(id)
 const link=scan?(album==='flora'?'Library scan':album==='walcott'?'Smithsonian':'Original scan'):field?.[1]?'Species reference':'Taxonomy'
 const notes=scan?.account?' · <a target="_blank" rel="noopener noreferrer" href="'+esc(scan.account)+
  '" aria-label="Read Walcott’s notes for plate '+scan.plate+'">Plate '+scan.plate+' notes ↗</a>':''
 const dialog=document.createElement('dialog')
 dialog.className='printViewer'
 dialog.setAttribute('aria-labelledby','printHeading')
 dialog.innerHTML='<div class="printHeading"><div><h2 id="printHeading">'+esc(display)+'</h2>'+
  '<small>'+caption+notes+'</small></div>'+
  '<button class="pillBtn" autofocus>Close</button></div>'+
  '<div class="printMedia" tabindex="0" aria-label="Plate image"><img hidden draggable="false" alt=""></div>'+
  '<div class="printTools"><button class="pillBtn" aria-pressed="false">Zoom in</button>'+
  '<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+link+' ↗</a></div>'
 document.body.append(dialog)
 const close=dialog.querySelector('.printHeading button'),zoom=dialog.querySelector('.printTools button')
 const media=dialog.querySelector('.printMedia')
 media.classList.toggle('atlasFigure',tile<museumOffset)
 zoom.disabled=true
 let observer,img
 dialog.onclose=()=>{observer?.disconnect();dialog.remove()}
 close.onclick=()=>dialog.close()
 dialog.showModal()
 try{
  img=await viewerArt(tile,media,[latin,origin,scan&&name].filter(Boolean).join(', '))
 }catch{
  media.textContent='The illustration is unavailable on this device. Reconnect to load it.'
  return
 }
 if(!dialog.open)return
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height
 function layout(){
  // Small original engravings lose their line work when stretched to fill
  // a large screen. Keep them legible at rest and retain full zoom on tap.
  const fit=Math.min(media.clientWidth/w,media.clientHeight/h)
  const legible=.66*Math.min(media.clientWidth,media.clientHeight)/Math.max(w,h)
  const initial=scan&&Math.max(w,h)<480?Math.min(fit,Math.max(1.4,legible)):fit
  const scale=media.classList.contains('expanded')?fit*2:initial
  img.style.width=Math.floor(w*scale)+'px'
  img.style.height=Math.floor(h*scale)+'px'
 }
 observer=new ResizeObserver(layout)
 observer.observe(media)
 layout()
 zoom.disabled=false
 function expand(x=.5,y=.5){
  const on=!media.classList.contains('expanded')
  media.classList.toggle('expanded',on)
  layout()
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
