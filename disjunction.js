// A comparison of modern ranges, independent of the dated dispersal player.
// Keep the user's explicit Compare selection and individual checklist views.
let pairMode=true
function activePair(){
 if(age||observing)return null
 const pair=relativesByRef.get(current.ref)
 if(partner&&!pair?.members.includes(partner))return null
 return pair
}
function mappedPair(){
 return ranges&&pairMode?activePair():null
}
function visitMember(s){
 if(partner)clearPartner(false)
 choose(s)
}
function visitPairFossil(pair){
 visitMember(pair.members.includes(current)?current:pair.members[0])
 jump(pair.fossil[0])
 center()
}
function otherMember(pair){
 return pair.members.find(s=>s!==current)
}
function pairPlate(s){
 return museumPortraits[s.plateKey||s.id][0]
}
function showRelative(){
 const pair=activePair(),visible=!!pair
 const fossil=relativesByRef.get(current.ref)?.fossil
 const atFossil=fossil&&active?.[7]?.id===fossil[7].id&&!observing
 $('relative').hidden=!visible
 $('pairGuide').hidden=!(visible||atFossil)
 $('breadcrumb').hidden=visible||!!atFossil
 document.body.classList.toggle('hasPair',visible)
 if(atFossil){
  $('pairGuide').firstChild.textContent='Compare living species '
  $('pairGuide').title='Return to both living species on the globe'
  $('pairGuide').onclick=()=>visitMember(current)
  return
 }
 if(!visible)return
 const other=otherMember(pair)
 $('pairGuide').firstChild.textContent=pair.count===2?'Disjunct distribution ':'Relatives far apart '
 $('pairGuide').title='Explore disjunct distribution and all '+relativePairs.length+' pairs'
 $('pairGuide').onclick=()=>openDisjunction()
 $('relativeName').textContent=title(other)
 $('relativePlace').textContent=(other.latin===title(other)?'':other.latin+' · ')+other.region
 sprite($('relativeArt'),pairPlate(other))
 $('visitRelative').onclick=()=>visitMember(other)
 $('visitRelative').ariaLabel='Switch to '+title(other)+(title(other)===other.latin?'':' · '+other.latin)+' · '+other.place
 $('whyApart').onclick=()=>openDisjunction(pair)
}
function pairGuideRow(){
 const pair=relativesByRef.get(current.ref)
 if(pair)row(inside,'Why so far apart?',pair.title+' · Disjunct distribution',()=>openDisjunction(pair),'→')
}

const gapLessons=[
 {
  label:'A range splits',
  caption:'A continuous forest can break into patches as the climate cools. This is range fragmentation. Populations left on either side of the gap can evolve into different species.',
  example:'Tulip tree fossils in Germany help explain the gap between the living species in North America and Asia.',
  genus:'Liriodendron'
 },
 {
  label:'A barrier is crossed',
  caption:'In long-distance dispersal, a few individuals reach a distant habitat. A bird might carry seeds to an island. A new population there can evolve in isolation.',
  example:'DNA evidence led researchers to propose that the ancestors of an Australian trapdoor spider rafted across the ocean from Africa.',
  genus:'Moggridgea'
 }
]
// Schematic habitats are intentionally separate from the geographic globe.
// Both histories lead to the same two patches, without an inferred route.
function gapDiagram(crossing){
 const land='<path d="M3 51Q12 32 30 35T55 39Q72 37 78 55T71 83Q48 96 28 84T3 51Z M111 42Q115 25 143 28T178 53Q181 70 162 78T135 84Q113 82 105 67T111 42Z"/>'
 const bridge='<path d="M44 44Q73 56 94 48T141 40L142 71Q110 65 90 72T52 73Z"/>'
 const dots=(color,places)=>'<g fill="'+color+'" stroke="#07111b" stroke-width="1.2">'+places.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4"/>').join('')+'</g>'
 const left=dots('#ffcf78',[[22,55],[32,68],[45,51],[58,64]])
 const right=[[130,47],[144,62],[161,52],[128,70]]
 const frame=(x,now)=>'<g transform="translate('+x+' 0)"><text x="90" y="16" text-anchor="middle">'+(now?'Later':'Earlier')+'</text>'+
  '<g fill="#41625b">'+land+(!crossing&&!now?bridge:'')+'</g>'+left+
  (now?dots('#83e8f7',right):crossing?'':dots('#ffcf78',[[76,57],[91,64],[109,56],...right]))+'</g>'
 return '<svg class="gapDiagram" role="img" aria-label="'+(crossing?'One patch on the left becomes two patches across a barrier.':'One continuous band of populations breaks into two separate patches.')+'" viewBox="0 0 402 99">'+frame(1,false)+frame(221,true)+
  '<path d="M191 57h20m-6-6 6 6-6 6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" fill="none"/></svg>'
}
function addGapLessons(){
 const box=document.createElement('div')
 box.className='gapLessons'
 box.innerHTML='<div class="gapChoices" role="group" aria-label="How can a gap form?"></div><div class="gapExample" aria-live="polite"></div>'
 const [buttons,example]=box.children
 const show=i=>{
  const lesson=gapLessons[i]
  Array.from(buttons.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  example.innerHTML=gapDiagram(i===1)+'<small>Green shows habitat. Dots show populations.</small><p>'+lesson.caption+'</p><p>'+lesson.example+'</p><div class="lessonLinks"></div>'
  const pair=relativePairs.find(p=>p.genus===lesson.genus)
  const links=example.lastElementChild
  if(pair.fossil){
   const past=document.createElement('button')
   past.className='textLink visitFossil'
   past.textContent='See the fossil →'
   past.onclick=()=>visitPairFossil(pair)
   links.append(past)
  }
  const view=document.createElement('button')
  view.className='textLink visitLiving'
  view.textContent=pair.fossil?'See living trees →':'See '+pair.title.toLowerCase()+' on the globe →'
  view.onclick=()=>visitMember(pair.members[0])
  links.append(view)
 }
 gapLessons.forEach((lesson,i)=>{
  const b=document.createElement('button')
  b.textContent=lesson.label
  b.onclick=()=>show(i)
  buttons.append(b)
 })
 show(0)
 inside.append(box)
}

function openDisjunction(pair){
 hits.hidden=true;query.blur();pendingSearch='';clearTimeout(timer)
 openPanel('Disjunct distribution','<p class="gapLead">A species or group of relatives has a <strong>disjunct distribution</strong> when it lives in separate areas with a wide gap in between. How can close relatives end up so far apart?</p>')
 if(pair){
  const scope=pair.count===2?'2 living species':'2 of '+pair.count+' living species shown'
  inside.insertAdjacentHTML('beforeend','<div class="pairStudy"><div class="subhead">'+esc(pair.genus)+' · '+scope+'</div><div class="pairMembers"></div></div>')
  const members=inside.querySelector('.pairMembers')
  for(const s of pair.members.includes(current)?[current,otherMember(pair)]:pair.members){
   const b=document.createElement('button')
   b.innerHTML='<span class="pairArt"></span><strong>'+esc(s.region)+'</strong><em>'+esc(s.latin)+'</em>'
   b.ariaLabel='Show '+title(s)+' on the globe'
   b.onclick=()=>visitMember(s)
   sprite(b.firstChild,pairPlate(s))
   members.append(b)
   if(members.children.length===1)members.insertAdjacentHTML('beforeend','<span class="pairDistance">≈ '+pair.distance+'</span>')
  }
  inside.insertAdjacentHTML('beforeend','<h3>'+esc(pair.heading)+'</h3><p>'+esc(pair.story)+'</p><p>'+esc(pair.evidence)+'</p>'+
   '<small class="pairNote">The dotted line measures the shortest distance over Earth’s surface between two example regions. It does not trace a journey or show the edges of either range.</small>')
  if(pair.fossil)row(inside,'Visit the fossil record',pair.fossil[1]+' · '+interval(pair.fossil[7]),()=>visitPairFossil(pair),'↗').classList.add('visitFossil')
  row(inside,'How do gaps form?','Explore both explanations and all '+relativePairs.length+' pairs',()=>openDisjunction(),'→')
  if(pair.genus==='Meta')row(inside,'Compare the two moss spiders','The only two living species in their genus',()=>visitMember(relativePairs.find(p=>p.genus==='Microhexura').members[0]),'↗')
  inside.insertAdjacentHTML('beforeend','<details class="gapSources"><summary>Evidence and sources</summary>'+pair.sources.map(k=>'<p>'+link(k)+'</p>').join('')+'</details>')
 }else{
  addGapLessons()
  const small=relativePairs.filter(p=>p.count===2),larger=relativePairs.filter(p=>p.count>2)
  inside.insertAdjacentHTML('beforeend','<h3>Just two living species</h3><p>A genus groups closely related species. Each genus below has just two known living species. Choose a pair, then tap the blue diamond on the globe to switch species.</p>')
  for(const p of [...small,...larger]){
   if(p===larger[0])inside.insertAdjacentHTML('beforeend','<h3>Spiders in larger genera</h3><p>These pairs show what it takes to establish a close relationship when there are many other species to consider.</p>')
   const [a,b]=p.members
   const button=row(inside,p.title,a.region+' · '+b.region,()=>visitMember(a),'≈ '+p.distance)
   button.classList.add('gapRow')
   const plates=document.createElement('span')
   plates.className='pairThumbs'
   for(const s of p.members){
    const art=document.createElement('span')
    art.className='pairArt'
    sprite(art,pairPlate(s))
    plates.append(art)
   }
   button.prepend(plates)
  }
  inside.insertAdjacentHTML('beforeend','<h3>How can we tell?</h3><p>Fossils can reveal where a group used to live. DNA can help estimate when two branches separated. Researchers compare those dates with changes in climate and geography. Few observations can also leave an apparent gap.</p>'+
   '<p>'+link('disjunction')+'</p><p>'+link('biogeography')+'</p>')
 }
 panel.scrollTop=0
}

// Project the spherical ruler with the same camera as the planet. Break the
// path at the horizon so a hidden marker never appears through the Earth.
function drawPair(ctx,px,dot,pair){
 ctx.save()
 ctx.beginPath()
 let visible=false
 for(const point of pair.arc){
  const [x,y,z]=dot(...point)
  if(z>0){
   if(visible)ctx.lineTo(x,y)
   else ctx.moveTo(x,y)
  }
  visible=z>0
 }
 ctx.lineCap='round'
 ctx.setLineDash([1.2*px,6*px])
 ctx.lineWidth=4*px;ctx.strokeStyle='#061221aa';ctx.stroke()
 ctx.lineWidth=2*px;ctx.strokeStyle='#fff4d9';ctx.stroke()
 ctx.restore()
 const first=drawRelativePin(ctx,px,dot,otherMember(pair),false,pair)
 drawRelativePin(ctx,px,dot,current,true,pair,first?.box)
}

// On a rotated globe both markers can project onto the same side of the
// disk. Try both directions and leave space for the other pin and label.
function placePairLabel(side,x,y,radius,w,h,other,px,occupied){
 const left=x<side/2
 const prefer=y<side*.28||y<side*.7&&!left?1:-1
 const [ox,oy,depth]=other
 const blocked=occupied?[occupied.map(n=>n/px)]:[]
 if(depth>0)blocked.push([ox/px-radius,oy/px-radius,ox/px+radius,oy/px+radius])
 for(const offset of [0,h+4]){
  for(const dy of [prefer,-prefer]){
   const cy=y+dy*(radius+12+h/2+offset)
   if(side<460&&cy+h/2>side-25)continue
   const reach=Math.sqrt(Math.max(0,(side*.485)**2-(Math.abs(cy-side/2)+h/2)**2))
   const edge=Math.min(side*.37,reach)-w/2
   if(edge<1)continue
   const near=Math.max(-edge,Math.min(edge,x-side/2+(left?1:-1)*w*.18))
   for(const delta of [near,left?-edge:edge,left?edge:-edge]){
    const cx=side/2+delta
    if(Math.abs(cx-x)>w*1.1)continue
    const rect=[cx-w/2,cy-h/2,cx+w/2,cy+h/2]
    if(!blocked.some(([l,t,r,b])=>rect[0]<r+4&&rect[2]>l-4&&rect[1]<b+4&&rect[3]>t-4))
     return {cx,cy,dy,box:rect.map(n=>n*px)}
   }
  }
 }
}

function drawRelativePin(ctx,px,dot,s,selected,pair,occupied){
 const [u,v,z]=dot(...s.aim)
 if(z<=0)return
 const side=overlay.width/px,x=u/px,y=v/px
 if(Math.hypot(x-side/2,y-side/2)>side*.48)return
 const color=selected?'#ffcf78':'#84edff'
 const action=()=>pair?(selected?openDisjunction(pair):visitMember(s)):(setFollowing(false),panTo(...s.aim))
 const hit={x:u,y:v,r:18*px,kind:'relative',title:title(s),sub:s.place,action}
 ctx.save();ctx.scale(px,px)
 const small=side<460
 const radius=small?9:11
 ctx.shadowColor='#031124';ctx.shadowBlur=6*px
 ctx.lineWidth=1.7;ctx.strokeStyle=color;ctx.fillStyle='#081324e0'
 ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();ctx.stroke()
 ctx.shadowBlur=0;ctx.fillStyle=color
 ctx.beginPath()
 if(selected)ctx.arc(x,y,radius*.45,0,Math.PI*2)
 else{ctx.moveTo(x,y-5.5);ctx.lineTo(x+5.5,y);ctx.lineTo(x,y+5.5);ctx.lineTo(x-5.5,y);ctx.closePath()}
 ctx.fill()
 if(pair){
  const name=s.latin.replace(/^([A-Z])[a-z]+ /,'$1. ')
  const text=side<275?10:small?11:13
  const font='750 '+text+'px Manrope, sans-serif'
  const italic='italic '+(text+1)+'px Georgia, serif'
  ctx.font=font
  const h=side<275?23:2*text+20
  const regionWidth=ctx.measureText(s.region).width
  ctx.font=italic
  const w=Math.ceil(Math.max(regionWidth,h>23?ctx.measureText(name).width:0))+18
  const other=selected?otherMember(pair):current
  const label=placePairLabel(side,x,y,radius,w,h,dot(...other.aim),px,occupied)
  if(label){
   const {cx,cy,dy}=label
   ctx.lineWidth=1.2;ctx.strokeStyle=color
   ctx.beginPath();ctx.moveTo(x,y+dy*radius);ctx.lineTo(cx,cy-dy*h/2);ctx.stroke()
   ctx.fillStyle='#061422ed';ctx.strokeStyle=color+'80';ctx.lineWidth=.9
   ctx.beginPath();ctx.roundRect(cx-w/2,cy-h/2,w,h,8);ctx.fill();ctx.stroke()
   ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color
   ctx.fillText(s.region,cx,cy-(h>23?8:0))
   if(h>23){
    ctx.font=italic;ctx.fillStyle='#f8f7ef'
    ctx.fillText(name,cx,cy+8)
   }
   hit.box=label.box
  }
 }
 registerHit(hit)
 ctx.restore()
 return hit
}
