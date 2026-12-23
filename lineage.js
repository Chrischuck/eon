// Checkpoints are a visual guide to body plans, not divergence dates.
// Columns: viewing age (Ma), atlas tile, form, distinguishing trait.
const illustrations=['specimens','amber','forms','branches','hominins','wildlife','lineages','journeys','clades','transitions','botany-fauna','wildlife-extra','mammals-extra','species-accurate','clades-accurate','diversity-plates'].map(name=>'assets/'+name+'.png')
let stages=[],form=null,groups=new Set()
const reliefCardCache=new Map()
const reliefCardPending=new Map()
function shadedRelief(key,maskUrl){
 if(reliefCardCache.has(key))return Promise.resolve(reliefCardCache.get(key))
 if(reliefCardPending.has(key))return reliefCardPending.get(key)
 const task=(async()=>{
  try{
   const img=new Image()
   img.crossOrigin='anonymous'
   img.src=maskUrl
   await img.decode()
   const w=192,h=192
   const off=document.createElement('canvas');off.width=w;off.height=h
   const ctx=off.getContext('2d',{willReadFrequently:true})
   ctx.drawImage(img,0,0,w,h)
   const idata=ctx.getImageData(0,0,w,h),px=idata.data
   const field=new Float32Array(w*h),maskOn=new Uint8Array(w*h)
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const j=y*w+x
    if(px[j*4+3]<120)continue
    maskOn[j]=1
    field[j]=Math.min(field[j-w]+1,field[j-1]+1,field[j-w-1]+1.414,field[j-w+1]+1.414)
   }
   for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){
    const j=y*w+x
    if(!maskOn[j])continue
    field[j]=Math.min(field[j],field[j+w]+1,field[j+1]+1,field[j+w+1]+1.414,field[j+w-1]+1.414)
   }
   const height=new Float32Array(w*h)
   for(let j=0;j<w*h;j++){
    if(!maskOn[j])continue
    const d=Math.min(1,field[j]/14)
    height[j]=Math.sqrt(d*(2-d))
   }
   // Directional studio key light + subtle rim + warm bronze-ivory cast shading
   const lx=-0.48,ly=-0.56,lz=0.67
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const j=y*w+x,p=j*4
    if(!maskOn[j]){px[p+3]=0;continue}
    const gx=(height[j+1]-height[j-1])*2.2
    const gy=(height[j+w]-height[j-w])*2.2
    const invLen=1/Math.hypot(-gx,-gy,1)
    const nx=-gx*invLen,ny=-gy*invLen,nz=invLen
    const diff=Math.max(0,nx*lx+ny*ly+nz*lz)
    const spec=Math.pow(Math.max(0,nx*-0.32+ny*-0.42+nz*0.85),16)*0.34
    const rim=Math.pow(1-Math.max(0,nz),2.1)*0.22
    const ao=0.52+0.48*height[j]
    const t=Math.min(1,0.16+diff*0.86)
    const r=Math.round((52+(248-52)*t)*ao+255*(spec+rim*0.85))
    const g=Math.round((36+(222-36)*t)*ao+242*(spec+rim*0.72))
    const b=Math.round((20+(175-20)*t)*ao+205*(spec+rim*0.48))
    px[p]=Math.min(255,r);px[p+1]=Math.min(255,g);px[p+2]=Math.min(255,b)
   }
   ctx.putImageData(idata,0,0)
   const url=off.toDataURL('image/png')
   if(reliefCardCache.size>=48)reliefCardCache.delete(reliefCardCache.keys().next().value)
   reliefCardCache.set(key,url)
   return url
  }catch{return null}
 })().finally(()=>reliefCardPending.delete(key))
 reliefCardPending.set(key,task)
 return task
}
function sprite(el,id){
 if(el.dataset.tile===String(id))return
 el.dataset.tile=String(id)
 el.style.maskImage='none';el.style.backgroundColor='transparent';el.style.backgroundImage='none'
 el.dataset.wide='no'
 el.classList.toggle('gap',id==null)
 if(id==null)return
 if(typeof id==='string'){
  const key=id.slice(1)
  const [left,top,right,bottom]=silhouettes[key][4]
  const scaling=.94*192/(Math.max(right-left,bottom-top)+1)
  const mask=window.eonWeb?eonWeb.base+'masks/'+key+'.png':'data:image/png;base64,'+silhouettes[key][3]
  const center=(x,y)=>(.5-scaling*(x+y+1)/384)/(1-scaling)*100+'%'
  const sizeStr=scaling*100+'%',posStr=center(left,right)+' '+center(top,bottom)
  el.style.maskImage='url("'+mask+'")'
  el.style.maskSize=sizeStr;el.style.maskRepeat='no-repeat'
  el.style.maskPosition=posStr
  // Immediate sculpted directional gradient while normal-mapped bas-relief decodes
  el.style.backgroundColor='transparent'
  el.style.backgroundImage='linear-gradient(142deg,#fce4b4 0%,#d3a263 48%,#6d4a26 100%)'
  el.style.backgroundSize='100% 100%'
  el.style.backgroundPosition='center'
  shadedRelief(key,mask).then(url=>{
   if(!url||el.dataset.tile!==String(id))return
   el.style.backgroundImage='url("'+url+'")'
   el.style.backgroundSize=sizeStr
   el.style.backgroundPosition=posStr
   el.style.backgroundRepeat='no-repeat'
  })
  return
 }
 const n=id<8?2:4,i=id<8?id%4:(id-8)%16
 const sheet=id<8?Math.floor(id/4):2+Math.floor((id-8)/16)
 const src=window.eonWeb?eonWeb.base+'art/'+id+'.webp':illustrations[sheet]
 el.style.backgroundImage='url("'+src+'")'
 el.style.backgroundSize=window.eonWeb?'100% 100%':(n*100)+'% '+(n*100)+'%'
 el.style.backgroundPosition=(i%n/(n-1)*100)+'% '+(Math.floor(i/n)/(n-1)*100)+'%'
 el.dataset.wide=[5,6,7,8,9,10,15].includes(i)&&sheet===2||sheet===3&&i<8||id===7?'yes':'no'
}
const featuredTaxon={gecko:481883,tick:44386,people:9606,pop:9771,sea:8688,redfoot:50047}
function buildStages(s){
 groups=new Set([...(s.tags||'').split(' '),...(s.line||[]).map(d=>d.latin)])
 if(isVirus(s))return [[0,null,'Viral classification','No dated viral reconstruction is available.','Taxonomy only']]
 const id=s.id||featuredTaxon[s.ref]
 const ids=new Set([id,...(featuredAncestors[id]||s.line?.map(t=>t.id)||[])])
 const timeline=historyFor(ids).filter(e=>s!==human||e[0]>55)
 if(s===human)for(const [a,name,place,desc,ref,tile,,site] of humanStops)timeline.push([a,tile,name,desc,site.kind,9606])
 const atRank=rank=>s.line?.find(t=>t.rank===rank)
 const [scope,tile]=presentMatch(id,ids,atRank('genus')?.id,atRank('family')?.id,timeline.at(-1))
 if(typeof tile==='string'&&scope!=='group'){
  const source=silhouettes[tile.slice(1)]
  const exact=scope==='species',shared=atRank(scope)
  const desc=exact?'PhyloPic and NCBI agree on the scientific name and taxon ID. The silhouette is one example. Life stage, sex and pose can vary.':
    source[0]+' shares the '+scope+' '+shared.latin+' with '+s.latin+'. The two species can differ in shape.'
  const text=source[5]?desc+' Outlines differ considerably across sources. This example is flagged for review.':desc
  timeline.push([0,tile,exact?s.latin:source[0],text,exact?(source[5]?'Variant · review':'Species silhouette'):scope==='genus'?'Genus example':'Family example',exact?id:(shared?.id??id)])
 }else if(scope==='species')timeline.push([s.extinct?s.extinct.ageMa:0,tile,title(s),s.desc||'An illustration of the selected species.',s.extinct?'Last known form':'Selected species',id])
 else if(!timeline.length)timeline.push(gapForm(3800))
 // Trim extinct species stages after extinction date so morphology terminates cleanly
 if(s.extinct){
  const ea=s.extinct.ageMa
  const trimmed=timeline.filter(st=>st[0]>=ea-1e-9)
  if(!trimmed.some(st=>Math.abs(st[0]-ea)<1e-6)&&tile!=null)trimmed.push([ea,tile,title(s),s.desc,'Last known form',id])
  return trimmed
 }
 return timeline
}
function portraitCredit(id){
 if(typeof id!=='string')return ''
 const [name,uuid,creator]=silhouettes[id.slice(1)]
 return '<p><a target="_blank" rel="noopener" href="https://www.phylopic.org/images/'+uuid+'">'+esc(name)+' · PhyloPic ↗</a><br>'+esc(creator)+' · <a target="_blank" rel="noopener" href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a></p>'
}
function datedComparison(base,site){
 const example=stages.at(-1)
 if(!age||base[1]!=null||!site?.auto||!covers(site,age)||typeof example?.[1]!=='string')return base
 if(site.modern)return site.modern
 const data=silhouettes[example[1].slice(1)]
 if(data[5]||!['genus','family','species'].includes(site.rank))return base
 const genus=current.line?.find(t=>t.rank==='genus')?.latin
 if(example[4]==='Family example'&&site.rank!=='family')return base
 if(site.rank==='species'&&data[0]!==current.latin)return base
 if(site.rank==='genus'&&data[0].split(' ')[0]!==genus)return base
 return site.modern=[site.a,example[1],data[0],'The fossil record supports '+site.group+' in this interval. This silhouette depicts a modern comparison. It cannot establish the shape of this fossil.','Modern comparison']
}

let morphPair={from:null,to:null,weight:0}
function setMorphBar(w,active){
 const bar=$('morphBar')
 if(!bar)return
 bar.style.width=(w*100).toFixed(1)+'%'
 bar.parentElement.hidden=!active
}

function lineageIdsFor(s=current){
 const id=s.id||featuredTaxon[s.ref]
 if(id==null)return []
 return [id,...(featuredAncestors[id]||s.line?.map(t=>t.id)||[])]
}
function activeStageAt(atAge=age){
 if(!stages.length)return null
 const effAge=current.extinct?Math.max(atAge,current.extinct.ageMa):atAge
 const isFinalEmergence=!current.extinct&&current!==redfoot&&!isHuman()&&stages.length>=2&&stages.at(-1)[0]===0&&stages.at(-2)[0]>2.5
 const emergeAge=isFinalEmergence?Math.min(2.5,stages.at(-2)[0]*0.25):0
 let idx=isHuman()&&effAge>0&&effAge<=55
  ?stages.findIndex(e=>e[0]===humanAt(effAge)[0])
  :Math.max(0,stages.findLastIndex(s=>effAge<=s[0]))
 if(isFinalEmergence&&effAge<=emergeAge)idx=stages.length-1
 return {idx,effAge,isFinalEmergence,emergeAge,base:stages[idx]||stages[0],nextStage:stages[idx+1]}
}
// Universal phylogenetic filter: only show fossils whose clade is the active
// stage's taxon or a narrower descendant along the species' own lineage.
function isCurrentLineage(taxonId,atAge=age){
 if(taxonId==null)return true
 const stageTaxon=activeStageAt(atAge)?.base?.[5]
 if(stageTaxon==null)return true
 const chain=lineageIdsFor(current)
 const gIdx=chain.indexOf(taxonId),sIdx=chain.indexOf(stageTaxon)
 return gIdx>=0&&sIdx>=0&&gIdx<=sIdx
}

// Synthesize PBDB-calibrated order/family/genus stages when a catalog species
// lacks curated rules for those narrower ranks, keeping strict monotonicity.
function enrichStagesFromEvidence(species){
 if(!species||!species.id||isVirus(species)||species.extinct||species===redfoot||isHuman()||!evidence.length)return
 const nextStages=buildStages(species)
 const chain=lineageIdsFor(species)
 if(!chain.length)return
 for(const rank of ['order','family','genus']){
  const g=evidence.find(e=>e.rank===rank)
  if(!g||nextStages.some(st=>st[0]>0&&st[5]===g.id))continue
  const gIdx=chain.indexOf(g.id)
  if(gIdx<0)continue
  let parentStage=null,parentIdx=Infinity
  let childStage=null,childIdx=-1
  for(const st of nextStages){
   if(st[5]==null)continue
   const idx=chain.indexOf(st[5])
   if(idx>gIdx&&idx<parentIdx){parentIdx=idx;parentStage=st}
   if(idx>=0&&idx<gIdx&&idx>childIdx){childIdx=idx;childStage=st}
  }
  const maxSpan=rank==='genus'?12:25
  const maxFrac=rank==='genus'?0.4:0.45
  const clean=g.sites
   .filter(r=>r[2]>=0&&(r[3]-r[2])<=Math.max(maxSpan,r[3]*maxFrac))
   .sort((a,b)=>(b[2]+b[3])/2-(a[2]+a[3])/2)
  if(!clean.length)continue
  const cal=clean[clean.length>=4?1:0]
  const rawAge=(cal[2]+cal[3])/2
  if(rank==='genus'&&rawAge>45&&clean.length===1)continue
  const rankCap=rank==='genus'?45:rank==='family'?140:400
  const maxAllowed=parentStage?Math.min(rankCap,parentStage[0]*(rank==='genus'?0.72:0.82)):rankCap
  const minAllowed=Math.max(2.0,childStage&&childStage[0]>0?childStage[0]*1.18:2.0)
  const stageAge=Math.min(rawAge,maxAllowed)
  if(stageAge<minAllowed||(parentStage&&stageAge>=parentStage[0]-0.5))continue
  const endStage=nextStages.at(-1)
  let tile=typeof parentStage?.[1]==='number'?parentStage[1]:(comparisonTaxa[g.id]?'p'+comparisonTaxa[g.id]:null)
  if(tile==null&&rank==='genus'&&silhouettes[species.id])tile='p'+species.id
  if(tile==null&&typeof endStage?.[1]==='string'&&(rank==='genus'||endStage[4]==='Family example'))tile=endStage[1]
  if(tile==null)tile=parentStage?.[1]??null
  if(tile==null)continue
  const rounded=+stageAge.toFixed(2)
  const siteInfo=interval(fossilSite(rank,g.name,cal))
  const desc=stageAge<rawAge-1
   ?'Fossil relatives place the '+rank+' '+g.name+' within this interval (~'+short(rounded)+').'
   :'PBDB fossil records document the '+rank+' '+g.name+' by ~'+short(rounded)+' (sampled interval: '+siteInfo+').'
  const label=rank[0].toUpperCase()+rank.slice(1)+' fossil record'
  nextStages.push([rounded,tile,g.name,desc,label,g.id])
  nextStages.sort((a,b)=>b[0]-a[0])
 }
 stages=nextStages
}

function showForm(){
 const isAfterExtinct=!!(current.extinct&&age<current.extinct.ageMa-1e-7)
 document.body.classList.toggle('afterExtinct',isAfterExtinct)
 const {idx,effAge,isFinalEmergence,emergeAge,base,nextStage}=activeStageAt(age)
 // Prefetch adjacent stage 3D reliefs once the user leaves age 0 so every
 // boundary merges smoothly without adding to cold-load transfer size.
 if(age>0&&!reduced.matches&&typeof morphSurfaceCache?.load==='function'){
  for(const st of [base,stages[idx-1],nextStage,stages[idx+2]]){
   if(st?.[1]!=null)morphSurfaceCache.load(st[1])
  }
 }
 const next=datedComparison(base,focusSite)
 const prevForm=form
 form=next
 // Compute slider-space progress bar between current illustrated stage & next stage
 let w=0,canMorph=false
 if(!isAfterExtinct&&!observing&&nextStage&&base[1]!=null&&nextStage[1]!=null&&base[1]!==nextStage[1]&&next===base&&base[0]>nextStage[0]){
  const targetAge=isFinalEmergence&&nextStage===stages.at(-1)?emergeAge:nextStage[0]
  const pA=positionAt(base[0]),pB=positionAt(targetAge),pNow=positionAt(effAge)
  if(pB>pA+1e-6){
   w=clamp01((pNow-pA)/(pB-pA))
   canMorph=true
  }
 }
 morphPair={from:base,to:canMorph?nextStage:base,weight:w}
 const entry=isHuman()&&effAge>0&&effAge<=55?humanAt(effAge):null
 const portrait=entry&&(entry[4]==='homo-heidelbergensis'&&entry[0]===.79?'Early Homo':humanPortrait[entry[4]])
 const isFinalPresent=!observing&&!isHuman()&&idx===stages.length-1&&(!canMorph||w<=0.01)
 const livePlate=isFinalPresent&&typeof livePlateFor==='function'?livePlateFor(current):null

 if(isAfterExtinct){
  if(typeof transitionPortrait?.setLive==='function')transitionPortrait.setLive(null)
  transitionPortrait(next[1])
  $('formName').textContent=title(current)
  $('formKind').textContent='Extinct · '+(current.extinct.year?current.extinct.year+' CE':short(current.extinct.ageMa))
  setMorphBar(0,false)
 }else if(livePlate){
  if(typeof transitionPortrait?.setLive==='function')transitionPortrait.setLive(livePlate,next[1])
  $('formName').textContent=title(current)
  $('formKind').textContent='Species plate · '+livePlate.source
  setMorphBar(0,false)
 }else{
  if(typeof transitionPortrait?.setLive==='function')transitionPortrait.setLive(null)
  if(prevForm!==next)transitionPortrait(next[1])
  $('formName').textContent=portrait||next[2]
  $('formKind').textContent=entry?([.16,.79,3.3,6,5.5,4.1,3.5,2.52,2.5,1.98,1.9,1.7].includes(next[0])?'Comparison only':'Illustrative portrait'):next[4]||'Representative form'
  setMorphBar(w,canMorph&&w>0.01&&w<0.99)
 }
 $('life').title='Open Evolution Studio · '+next[3]
 $('life').ariaLabel='Open Evolution Studio · '+$('formName').textContent
}

// Evolution Studio modal: large interactive drag-to-tilt 3D morph canvas,
// full-lineage timelapse player, anatomical trait ribbon, and stage list.
let studioCtrl=null,studioRaf=0
$('life').onclick=()=>{
 const illustrated=stages.filter(st=>st[1]!=null)
 const traitList=typeof traitsFor==='function'?traitsFor(current):[]
 openPanel('Evolution Studio','<p>'+esc(title(current))+' · Drag the specimen to tilt in 3D, scrub across its lineage, or play the full transformation timelapse. Intermediate shapes are illustrative transitions between representative body plans.</p>')
 if(studioCtrl){studioCtrl.dispose();studioCtrl=null}
 cancelAnimationFrame(studioRaf)

 if(illustrated.length>=2&&!isVirus(current)){
  const box=document.createElement('div');box.className='studioStage'
  const viewport=document.createElement('div');viewport.className='studioViewport'
  const stillEl=document.createElement('span');stillEl.className='studioStill'
  const c=document.createElement('canvas');c.width=360;c.height=360;c.className='studioCanvas';c.ariaLabel='Interactive 3D lineage morph viewer. Drag to rotate.'
  c.hidden=true
  viewport.append(stillEl,c)
  const caption=document.createElement('div');caption.className='studioCaption'
  const controls=document.createElement('div');controls.className='studioControls'
  const playBtn=document.createElement('button');playBtn.className='pillBtn primary';playBtn.textContent='Play transformation'
  const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='1000';slider.value='0';slider.className='studioRange';slider.ariaLabel='Lineage transformation progress'
  controls.append(playBtn,slider)
  box.append(viewport,caption,controls)
  inside.append(box)
  studioCtrl=createStudioMorph(c,illustrated)
  let sPlaying=false,sPos=0,yaw=0,pitch=0,dragStart=null,lastTs=0
  // Start slider at current species position
  const curIdx=Math.max(0,illustrated.indexOf(form))
  sPos=illustrated.length>1?curIdx/(illustrated.length-1):0
  slider.value=String(Math.round(sPos*1000))
  async function showAt(t){
   sPos=clamp01(t);slider.value=String(Math.round(sPos*1000))
   const maxI=illustrated.length-1
   const scaled=sPos*maxI
   const i=Math.min(maxI-1,Math.max(0,Math.floor(scaled)))
   const w=maxI===0?0:scaled-i
   const a=illustrated[i],b=illustrated[Math.min(maxI,i+1)]
   const tilted=Math.abs(yaw)>0.01||Math.abs(pitch)>0.01
   const resting=!sPlaying&&!dragStart&&!tilted&&(w<0.12||w>0.88||a===b)
   if(resting){
    const chosen=w>=0.5?b:a
    const lp=chosen===illustrated.at(-1)&&typeof livePlateFor==='function'?livePlateFor(current):null
    if(lp){
     stillEl.dataset.live='yes'
     stillEl.dataset.tile=''
     stillEl.style.maskImage='none'
     stillEl.style.backgroundColor='transparent'
     stillEl.style.backgroundImage='url("'+lp.url.replace(/"/g,'\\"')+'")'
     stillEl.style.backgroundSize='cover'
     stillEl.style.backgroundPosition='center'
     stillEl.style.backgroundRepeat='no-repeat'
     stillEl.hidden=false;c.hidden=true
     caption.textContent=title(current)+' · Present'
     return
    }
    delete stillEl.dataset.live
    stillEl.dataset.tile=''
    stillEl.style.backgroundSize=''
    stillEl.style.backgroundPosition=''
    sprite(stillEl,chosen[1])
    stillEl.hidden=false;c.hidden=true
    caption.textContent=chosen[2]+' · '+short(chosen[0])
    return
   }
   stillEl.hidden=true;c.hidden=false
   const info=await studioCtrl?.renderAt(sPos)
   if(info){
    const label=info.weight>0.12&&info.weight<0.88?info.from[2]+' → '+info.to[2]:(info.weight>=0.88?info.to[2]:info.from[2])
    const ageEst=interpolate(info.from[0],info.to[0],info.weight)
    caption.textContent=label+' · '+short(ageEst)
   }
  }
  function tick(now){
   if(!sPlaying||!panel.open){sPlaying=false;playBtn.textContent='Play transformation';showAt(sPos);return}
   const dt=Math.min(80,now-lastTs)/1000;lastTs=now
   const next=sPos+dt/10
   if(next>=1){sPlaying=false;playBtn.textContent='Play transformation';showAt(1);return}
   showAt(next);studioRaf=requestAnimationFrame(tick)
  }
  playBtn.onclick=()=>{
   sPlaying=!sPlaying
   playBtn.textContent=sPlaying?'Pause':'Play transformation'
   if(sPlaying){if(sPos>=0.99)sPos=0;lastTs=performance.now();studioRaf=requestAnimationFrame(tick)}
   else{cancelAnimationFrame(studioRaf);showAt(sPos)}
  }
  slider.oninput=()=>{sPlaying=false;playBtn.textContent='Play transformation';showAt(+slider.value/1000)}
  viewport.onpointerdown=e=>{viewport.setPointerCapture(e.pointerId);dragStart=[e.clientX,e.clientY,yaw,pitch]}
  viewport.onpointermove=e=>{
   if(!dragStart)return
   yaw=dragStart[2]+(e.clientX-dragStart[0])*0.012
   pitch=dragStart[3]+(e.clientY-dragStart[1])*0.010
   studioCtrl?.setTilt(yaw,pitch);showAt(sPos)
  }
  viewport.onpointerup=viewport.onpointercancel=()=>{dragStart=null}
  showAt(sPos)
  panel.addEventListener('close',()=>{sPlaying=false;cancelAnimationFrame(studioRaf);studioCtrl?.dispose();studioCtrl=null},{once:true})
 }

 if(traitList.length){
  inside.insertAdjacentHTML('beforeend','<h3>Key anatomical innovations</h3><div class="traitRibbon"></div>')
  const ribbon=inside.querySelector('.traitRibbon')
  for(const tr of traitList){
   const chip=document.createElement('button')
   chip.className='traitChip'+(age<=tr.age?' unlocked':'')
   chip.title=tr.detail
   chip.innerHTML='<strong>'+esc(tr.label)+'</strong><small>'+short(tr.age)+'</small>'
   chip.onclick=()=>{panel.close();if(observing)setHistory(false);jump(tr.age)}
   ribbon.append(chip)
  }
 }

 if(!stages.includes(form))inside.insertAdjacentHTML('beforeend','<p>'+esc(form[3])+'</p>')
 const studioLive=typeof livePlateFor==='function'?livePlateFor(current):null
 if(studioLive&&typeof livePlateCreditHtml==='function')inside.insertAdjacentHTML('beforeend',livePlateCreditHtml(studioLive))
 const credited=[...new Set([form?.[1],stages.at(-1)?.[1]].filter(id=>typeof id==='string'))]
 if(credited.length)inside.insertAdjacentHTML('beforeend',credited.map(portraitCredit).join(''))
 inside.insertAdjacentHTML('beforeend','<h3>Illustrated checkpoints</h3>')
 for(const stage of stages){
  if(stage[1]==null&&stage!==form)continue
  const [a,id,label,desc]=stage
  const b=row(inside,label,desc,()=>{panel.close();if(observing)setHistory(false);jump(a)},short(a))
  b.classList.add('stage')
  const image=document.createElement('i')
  sprite(image,id);b.prepend(image)
  b.classList.toggle('active',form===stage)
 }
}
