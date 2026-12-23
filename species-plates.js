// Online Layer-2 species-exact museum plate resolver.
// Queries zero-key CORS endpoints that always return HTTP 200 on misses
// (iNaturalist Taxa API -> Wikipedia Action API), cross-checks NCBI clades,
// and falls back silently to Layer-1 full-color painted plates when offline.
const livePlateCache=new Map()
const livePlatePending=new Map()
const LIVE_PLATE_KEY='eonLivePlates'
let livePlateHydrated=false

function hydrateLivePlateCache(){
 if(livePlateHydrated)return
 livePlateHydrated=true
 try{
  const raw=sessionStorage.getItem(LIVE_PLATE_KEY)
  if(!raw)return
  const rows=JSON.parse(raw)
  if(!Array.isArray(rows))return
  for(const [k,v] of rows.slice(-200)){
   if(typeof k==='number'&&v&&typeof v.url==='string')livePlateCache.set(k,v)
  }
 }catch{}
}
function persistLivePlateCache(){
 try{
  const rows=[]
  for(const [k,v] of livePlateCache.entries()){
   if(v&&typeof v.url==='string')rows.push([k,v])
  }
  sessionStorage.setItem(LIVE_PLATE_KEY,JSON.stringify(rows.slice(-200)))
 }catch{}
}
function livePlateFor(species){
 hydrateLivePlateCache()
 if(!species?.id)return null
 return livePlateCache.get(species.id)||null
}
function canFetchLivePlate(species){
 return !!(species?.id&&typeof species.latin==='string'&&species.latin.trim()&&
  !isVirus(species)&&!namedArt.has(species.id)&&species!==human&&
  typeof navigator!=='undefined'&&navigator.onLine&&
  typeof location!=='undefined'&&/^https?:$/.test(location.protocol))
}
function matchesClade(iconicOrKingdom,ids){
 if(!iconicOrKingdom)return true
 const set=ids instanceof Set?ids:new Set(ids||[])
 switch(iconicOrKingdom){
  case 'Plantae':return set.has(33090)
  case 'Fungi':return set.has(4751)
  case 'Mammalia':return set.has(40674)
  case 'Aves':return set.has(8782)
  case 'Reptilia':return set.has(8504)||set.has(8459)||set.has(1294634)
  case 'Amphibia':return set.has(8292)
  case 'Actinopterygii':return set.has(7898)
  case 'Insecta':return set.has(50557)
  case 'Arachnida':return set.has(6854)
  case 'Mollusca':return set.has(6447)
  case 'Animalia':return set.has(33208)
  case 'Chromista':
  case 'Protozoa':return set.has(2759)&&!set.has(33208)&&!set.has(33090)&&!set.has(4751)
  default:return true
 }
}
function badWikiImage(url){
 if(!url||typeof url!=='string')return true
 if(/\.svg($|\?)/i.test(url))return true
 return /(map|range|distribu|status_iucn|iucn|cladogram|phylogen|chart|graph|diagram|flag_of|coat_of_arms|logo|icon|symbol|location|world_|blank_|question_book|commons-logo)/i.test(url)
}
function plateFetchSignal(ms=4500){
 if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function'){
  try{return AbortSignal.timeout(ms)}catch{}
 }
 return undefined
}
function preloadImage(url,timeoutMs=4500){
 return new Promise(resolve=>{
  let done=false
  const finish=ok=>{if(done)return;done=true;clearTimeout(timer);resolve(ok)}
  const timer=setTimeout(()=>finish(false),timeoutMs)
  const img=new Image()
  img.referrerPolicy='no-referrer'
  img.onload=()=>finish(img.naturalWidth>=80&&img.naturalHeight>=80)
  img.onerror=()=>finish(false)
  img.src=url
 })
}
function resolveSpeciesPlate(species,onReady){
 hydrateLivePlateCache()
 if(!canFetchLivePlate(species))return Promise.resolve(null)
 const id=species.id
 if(livePlateCache.has(id)){
  const cached=livePlateCache.get(id)
  if(cached&&onReady)onReady(cached)
  return Promise.resolve(cached)
 }
 if(livePlatePending.has(id))return livePlatePending.get(id)
 const latin=species.latin.trim()
 const ids=new Set(lineageIdsFor(species))
 const task=(async()=>{
  let plate=null
  // Tier 1: iNaturalist Taxa API (HTTP 200 on misses, CORS *)
  try{
   const url='https://api.inaturalist.org/v1/taxa?q='+encodeURIComponent(latin)+'&per_page=5'
   const res=await fetch(url,{signal:plateFetchSignal(4500)})
   if(res.ok){
    const data=await res.json()
    const hit=(data.results||[]).find(t=>
     typeof t.name==='string'&&t.name.toLowerCase()===latin.toLowerCase()&&
     t.default_photo?.medium_url&&matchesClade(t.iconic_taxon_name,ids)
    )
    if(hit){
     const imgUrl=hit.default_photo.medium_url
     if(await preloadImage(imgUrl,4500)){
      plate={
       url:imgUrl,
       source:'iNaturalist',
       pageUrl:'https://www.inaturalist.org/taxa/'+hit.id,
       credit:hit.default_photo.attribution||''
      }
     }
    }
   }
  }catch{}
  // Tier 2: Wikipedia Action API (HTTP 200 on misses, CORS *)
  if(!plate){
   try{
    const url='https://en.wikipedia.org/w/api.php?action=query&titles='+encodeURIComponent(latin)+
     '&prop=pageimages|info&inprop=url&piprop=thumbnail&pithumbsize=500&redirects=1&format=json&origin=*'
    const res=await fetch(url,{signal:plateFetchSignal(4500)})
    if(res.ok){
     const data=await res.json()
     const pages=Object.values(data.query?.pages||{})
     const page=pages[0]
     const thumb=page&&!page.missing&&page.thumbnail?.source
     if(thumb&&!badWikiImage(thumb)&&await preloadImage(thumb,4500)){
      plate={
       url:thumb,
       source:'Wikimedia',
       pageUrl:page.fullurl||'https://en.wikipedia.org/wiki/'+encodeURIComponent(latin.replace(/ /g,'_')),
       credit:'Wikimedia Commons · Wikipedia'
      }
     }
    }
   }catch{}
  }
  livePlateCache.set(id,plate)
  if(plate)persistLivePlateCache()
  if(plate&&onReady)onReady(plate)
  return plate
 })().finally(()=>livePlatePending.delete(id))
 livePlatePending.set(id,task)
 return task
}
function livePlateCreditHtml(plate){
 if(!plate?.url)return ''
 const credit=plate.credit?'<br>'+esc(plate.credit):''
 return '<p><a target="_blank" rel="noopener" href="'+esc(plate.pageUrl)+'">Species plate · '+esc(plate.source)+' ↗</a>'+credit+'</p>'
}
