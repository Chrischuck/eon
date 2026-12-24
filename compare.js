// Dual-lineage comparison: searchable catalog picker, NCBI taxonomic LCA
// cladogram SVG, and live teal-vs-gold globe comparison overlay.
let partner=null,partnerEvidence=[],partnerRegional=null,partnerSteps=[],partnerLoadId=0
let compareSearchHits=[],compareTimer=0

// Fallback taxon ID/name chains for the original featured species that omit `line`.
const featuredChains={
 gecko:[[96736,'genus','Eublepharis'],[385255,'family','Eublepharidae'],[8560,'group','Gekkota'],[8509,'order','Squamata'],[8504,'class','Lepidosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[8287,'group','Sarcopterygii'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']],
 tick:[[34622,'genus','Haemaphysalis'],[6939,'family','Ixodidae'],[6933,'group','Acari'],[6854,'class','Arachnida'],[6843,'group','Chelicerata'],[6656,'phylum','Arthropoda'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']],
 people:[[9605,'genus','Homo'],[9604,'family','Hominidae'],[9443,'order','Primates'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[8287,'group','Sarcopterygii'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']],
 pop:[[9766,'genus','Balaenoptera'],[9765,'family','Balaenopteridae'],[9721,'order','Cetacea'],[91561,'order','Artiodactyla'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[8287,'group','Sarcopterygii'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']],
 sea:[[8683,'genus','Hydrophis'],[8602,'family','Elapidae'],[8570,'group','Serpentes'],[8509,'order','Squamata'],[8504,'class','Lepidosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[8287,'group','Sarcopterygii'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]
}

function lineageOf(s){
 if(s.line?.length)return s.line.map(t=>({id:t.id,rank:t.rank,latin:t.latin}))
 if(featuredChains[s.ref])return featuredChains[s.ref].map(([id,rank,latin])=>({id,rank,latin}))
 return (s.tags||'').split(' ').filter(Boolean).reverse().map((latin,i)=>({id:null,rank:i?'clade':'group',latin}))
}

function sharedClade(a,b){
 const la=lineageOf(a),lb=lineageOf(b)
 const setB=new Map(lb.map(t=>[t.id?('id:'+t.id):('n:'+t.latin),t]))
 const nameB=new Map(lb.map(t=>[t.latin.toLowerCase(),t]))
 for(const t of la){
  const byId=t.id?setB.get('id:'+t.id):null
  const hit=byId||nameB.get(t.latin.toLowerCase())
  if(hit)return hit
 }
 return {id:131567,rank:'root',latin:'Cellular organisms'}
}

function cladogramSVG(a,b,lca){
 const la=lineageOf(a),lb=lineageOf(b)
 const ia=la.findIndex(t=>t.latin.toLowerCase()===lca.latin.toLowerCase())
 const ib=lb.findIndex(t=>t.latin.toLowerCase()===lca.latin.toLowerCase())
 const nextA=ia>0?la[ia-1].latin:title(a)
 const nextB=ib>0?lb[ib-1].latin:title(b)
 const w=440,h=150
 return '<svg class="cladogram" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Shared taxonomic branch between '+esc(title(a))+' and '+esc(title(b))+'">'+
  '<line x1="220" y1="132" x2="220" y2="86" stroke="#a6b5c4" stroke-width="2.5" stroke-linecap="round"/>'+
  '<path d="M220 86 Q220 52 108 38" fill="none" stroke="#ffca72" stroke-width="2.6" stroke-linecap="round"/>'+
  '<path d="M220 86 Q220 52 332 38" fill="none" stroke="#6ee7ff" stroke-width="2.6" stroke-linecap="round"/>'+
  '<circle cx="220" cy="86" r="6" fill="#0e1824" stroke="#f6f2e8" stroke-width="2.2"/>'+
  '<circle cx="108" cy="38" r="5.5" fill="#ffca72"/>'+
  '<circle cx="332" cy="38" r="5.5" fill="#6ee7ff"/>'+
  '<text x="220" y="106" text-anchor="middle" fill="#f6f2e8" font-size="12" font-weight="700">'+esc(lca.latin)+'</text>'+
  '<text x="220" y="121" text-anchor="middle" fill="#8ea0b2" font-size="9.5">Closest shared '+esc(lca.rank||'group')+'</text>'+
  '<text x="108" y="20" text-anchor="middle" fill="#ffca72" font-size="12" font-weight="700">'+esc(title(a).slice(0,22))+'</text>'+
  '<text x="108" y="60" text-anchor="middle" fill="#bfa87e" font-size="9.5">'+esc(nextA.slice(0,20))+'</text>'+
  '<text x="332" y="20" text-anchor="middle" fill="#6ee7ff" font-size="12" font-weight="700">'+esc(title(b).slice(0,22))+'</text>'+
  '<text x="332" y="60" text-anchor="middle" fill="#7eb4c2" font-size="9.5">'+esc(nextB.slice(0,20))+'</text>'+
  '</svg>'
}

function renderCompareBar(){
 const bar=$('compareBar')
 if(!bar)return
 bar.hidden=!partner
 if(!partner)return
 bar.innerHTML='<span class="dot gold"></span><strong>'+esc(title(current))+'</strong><span class="vs">vs</span><span class="dot teal"></span><strong>'+esc(title(partner))+'</strong>'+
  '<button id="swapCompare" title="Swap primary and partner species" aria-label="Swap lineages">⇄</button>'+
  '<button id="exitCompare" title="Exit globe comparison" aria-label="Exit comparison">✕</button>'
 $('swapCompare').onclick=()=>{
  const next=partner,prev=current
  clearPartner(false)
  choose(next)
  activatePartner(prev)
 }
 $('exitCompare').onclick=()=>clearPartner(true)
}

function renderPartnerMarkers(){
 const rail=$('markers')
 rail.querySelectorAll('.partnerMark').forEach(el=>el.remove())
 if(!partner||isVirus(current))return
 for(const ev of partnerSteps){
  const btn=document.createElement('button')
  btn.className='partnerMark'
  btn.style.left=pct(ev[0])+'%'
  btn.title=title(partner)+' · '+ev[1]+' · '+stopDate(ev)
  btn.ariaLabel=btn.title
  bindMarker(btn,ev[0])
  rail.append(btn)
 }
}

async function activatePartner(s){
 if(!s||isVirus(s))return
 const id=++partnerLoadId
 partner=featured.find(f=>f.latin===s.latin&&(!s.id||s.id===f.id||s.id===featuredTaxon[f.ref]))||{...s}
 if(!age&&relativesByRef.get(current.ref)?.members.includes(partner)){
  pairMode=true
  setFollowing(true)
 }
 partnerEvidence=[];partnerRegional=null
 const groupsP=new Set([...(partner.tags||'').split(' '),...(partner.line||[]).map(d=>d.latin)])
 partnerSteps=[...events.filter(e=>!e[6]||e[6].split('|').some(x=>groupsP.has(x))),...(partner===human?humanStops:[])].sort((a,b)=>b[0]-a[0])
 renderCompareBar();renderPartnerMarkers();track();showRelative();paint()
 if(hasRecords(partner)){
  try{
   const selected=partner
   const [region,matches,locations]=await journeyRecords(selected)
   if(id!==partnerLoadId)return
   if(locations)localMaps.set(selected,locations)
   partnerRegional=activeRegion(selected,region,locations)
   partnerEvidence=matches
  }catch{}
 }else{
  if(partner.ref==='gecko'&&!mapAt(partner)){
   const shape=await speciesMap(partner).catch(()=>null)
   if(id!==partnerLoadId)return
   if(shape)localMaps.set(partner,shape)
  }
  const names=siteGroups[partner.ref]||[]
  const loaded=await Promise.all(names.map(async name=>{
   const chunk=fossils[name.slice(0,2)]
   if(!chunk)return
   const raw=Uint8Array.fromBase64?Uint8Array.fromBase64(chunk):Uint8Array.from(atob(chunk),c=>c.charCodeAt(0))
   const data=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
   if(data[name])return {name,sites:data[name]}
  }))
  if(id!==partnerLoadId)return
  partnerEvidence=loaded.filter(Boolean)
 }
 paint()
}

function clearPartner(redraw=true){
 partnerLoadId++;partner=null;partnerEvidence=[];partnerRegional=null;partnerSteps=[]
 $('markers').querySelectorAll('.partnerMark').forEach(el=>el.remove())
 renderCompareBar()
 if(redraw){track();showRelative();paint()}
}

function drawPartnerLayer(ctx,size,px,dot){
 if(!partner||observing)return
 ctx.save()
 if(age===0){
  if(mapAt(partner))drawLocationRecords(ctx,px,dot,mapAt(partner),true)
  else if(!partnerRegional&&relativesByRef.has(partner.ref))drawRelativePin(ctx,px,dot,partner,false)
  if(partnerRegional){
   ctx.lineWidth=1.8*px;ctx.strokeStyle='#6ee7ff'
   for(const j of [2,3]){
    for(const ix of partnerRegional[j]){
     const [,x,y]=regions[ix],[u,v,z]=dot(x,y)
     if(z<0)continue
     const d=5*px
     ctx.beginPath();ctx.moveTo(u,v-d);ctx.lineTo(u+d,v);ctx.lineTo(u,v+d);ctx.lineTo(u-d,v);ctx.closePath();ctx.stroke()
    }
   }
  }
  if(!mapAt(partner))for(const [x,y,w,h] of partner.zones||[]){
   const [cx,cy,vis]=dot(x,y);if(vis<.05)continue
   ctx.strokeStyle='#6ee7ff';ctx.lineWidth=px*1.3;ctx.fillStyle='#24b8d644';ctx.shadowColor='#38d0f0';ctx.shadowBlur=px*8
   ctx.beginPath()
   for(let i=0;i<=48;i++){
    const a=i*Math.PI/24,d=1+.1*Math.sin(5*a+x)+.12*Math.cos(3*a+y)
    const [u,v]=dot(x+w*d*Math.cos(a),y+h*d*Math.sin(a))
    ctx.lineTo(u,v)
   }
   ctx.closePath();ctx.fill();ctx.stroke()
   ctx.beginPath();ctx.arc(cx,cy,4*px,0,7);ctx.fillStyle='#c9f8ff';ctx.fill()
   registerHit({x:cx,y:cy,r:14*px,kind:'partner',title:title(partner),sub:partner.place||'Partner range',action:()=>{setFollowing(false);panTo(x,y)}})
  }
  ctx.restore();return
 }
 // Deep-time partner fossil dots in teal
 ctx.fillStyle='#6ee7ff';ctx.strokeStyle='#073342';ctx.lineWidth=px;ctx.shadowColor='#38d0f0';ctx.shadowBlur=6*px
 for(const g of partnerEvidence){
  const list=g.sites.filter(s=>s[2]<=age&&s[3]>=age)
  if(!list.length)continue
  for(const r of list.slice(0,24)){
   const [x,y,lo,hi,id]=r
   const [cx,cy,z]=dot(x,y)
   if(z<0)continue
   ctx.beginPath();ctx.arc(cx,cy,4.2*px,0,7);ctx.stroke();ctx.fill()
   registerHit({x:cx,y:cy,r:11*px,kind:'partner',title:title(partner)+' · '+(r[5]||g.name),sub:(lo===hi?short(lo):short(hi)+'–'+short(lo)),action:()=>{
    setFollowing(false);panTo(x,y)
   }})
  }
  break
 }
 ctx.restore()
}

function showComparison(s){
 const lca=sharedClade(current,s)
 openPanel('Shared lineage')
 const other=fillSteps(s),common=steps.filter(e=>other.some(o=>o[0]===e[0]&&o[1]===e[1]))
 inside.innerHTML=cladogramSVG(current,s,lca)+
  '<p><small>This diagram shows the closest shared taxonomic rank in the atlas. It cannot establish the date of a split or direct ancestry.</small></p>'+
  '<div class="compareActions"><button class="pillBtn primary" id="compareOnGlobe">Compare on globe</button><button class="pillBtn" id="copyCompareLink">Copy share link</button></div>'+
  '<h3>Shared milestones</h3><p>'+esc(common.map(e=>e[1]).join(' · ')||'Deep cellular origins')+'</p>'
 $('compareOnGlobe').onclick=()=>{panel.close();activatePartner(s)}
 $('copyCompareLink').onclick=()=>copyShareLink(s,$('copyCompareLink'))
 if(relativesByRef.get(current.ref)?.members.some(m=>m.latin===s.latin))pairGuideRow()
 for(const [animal,ev] of [[current,steps],[s,other]]){
  inside.insertAdjacentHTML('beforeend','<h3>'+esc(title(animal))+'</h3>')
  const unique=ev.filter(e=>!common.some(c=>c[0]===e[0]&&c[1]===e[1]))
  unique.forEach(e=>row(inside,e[1],e[2],()=>{panel.close();if(animal!==current)choose(animal);jump(e[0])},stopDate(e)))
 }
}

function openComparePicker(){
 openPanel('Compare lineages','<p>Compare '+esc(title(current))+' with any species in the catalog or featured journeys.</p><input id="compareSearch" type="search" class="recordQuery" placeholder="Search any of 2.84M species to compare" aria-label="Search species to compare"><div id="compareList"></div>')
 const input=$('compareSearch'),list=$('compareList')
 const guide=row(inside,'Disjunct distribution','Explore close relatives far apart',()=>openDisjunction(relativesByRef.get(current.ref)),'→')
 list.before(guide)
 function render(catalogHits=[]){
  list.replaceChildren()
  const rawQ=input.value.trim()
  guide.hidden=!!rawQ
  const suggested=relativesByRef.get(current.ref)?.members.find(s=>s!==current)
  const local=[...new Map([...featured,...saved].map(f=>[f.latin,f])).values()]
   .filter(f=>f.latin!==current.latin&&!isVirus(f))
   .map(f=>({f,...(rawQ?fuzzyScore(rawQ,[title(f),f.latin,f.place||'',...featuredSynonyms(f)]):{score:f.latin===suggested?.latin?1100:1000,exact:true})}))
   .filter(x=>x.score>0)
   .sort((a,b)=>b.score-a.score)
   .map(x=>x.f)
  for(const s of local)row(list,title(s),speciesSubtitle(s),()=>showComparison(s),'→')
  const extra=catalogHits.filter(r=>!isVirus(r)&&r.latin!==current.latin&&!local.some(f=>f.latin===r.latin))
  if(extra.length){
   list.insertAdjacentHTML('beforeend','<div class="subhead">Catalog</div>')
   for(const s of extra)row(list,title(s),s.common?s.latin:(s.line?.find(l=>l.rank==='family')?.latin||''),()=>showComparison(s),'→')
  }
  if(!list.querySelector('button'))list.insertAdjacentHTML('beforeend','<small style="padding:8px">No matching species.</small>')
 }
 input.oninput=()=>{
  clearTimeout(compareTimer)
  render([])
  const term=input.value.trim()
  if(term.length>=2&&ready){
   compareTimer=setTimeout(()=>db.postMessage({q:term,channel:'compare'}),window.eonWeb?180:80)
  }
 }
 window.onCompareHits=hits=>{if($('compareList')&&panel.open)render(hits)}
 render([])
}
