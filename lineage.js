// Checkpoints are a visual guide to body plans, not divergence dates.
// Columns: viewing age (Ma), atlas tile, form, distinguishing trait.
const illustrations=['specimens','amber','forms','branches','hominins','wildlife'].map(name=>'assets/'+name+'.png')
let stages=[],form=null,groups=new Set()
function sprite(el,id){
 if(el.dataset.tile===String(id))return
 el.dataset.tile=String(id)
 el.style.maskImage='none';el.style.backgroundColor='transparent';el.style.backgroundImage='none'
 el.dataset.wide='no'
 el.classList.toggle('gap',id==null)
 if(id==null)return
 if(typeof id==='string'){
  const [left,top,right,bottom]=silhouettes[id.slice(1)][4]
  const scaling=.94*192/(Math.max(right-left,bottom-top)+1)
  const mask=window.eonWeb?eonWeb.base+'masks/'+id.slice(1)+'.png':'data:image/png;base64,'+silhouettes[id.slice(1)][3]
  el.style.maskImage='url("'+mask+'")'
  el.style.maskSize=scaling*100+'%';el.style.maskRepeat='no-repeat'
  const center=(x,y)=>(.5-scaling*(x+y+1)/384)/(1-scaling)*100+'%'
  el.style.maskPosition=center(left,right)+' '+center(top,bottom)
  el.style.backgroundColor='#ffda97'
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
 if(s===human)for(const [a,name,place,desc,ref,tile,,site] of humanStops)timeline.push([a,tile,name,desc,site.kind])
 const atRank=rank=>s.line?.find(t=>t.rank===rank)
 const [scope,tile]=presentMatch(id,ids,atRank('genus')?.id,atRank('family')?.id,timeline.at(-1))
 if(typeof tile==='string'){
  const source=silhouettes[tile.slice(1)]
  const exact=scope==='species',shared=atRank(scope)
  const desc=exact?'PhyloPic and NCBI agree on the scientific name and taxon ID. The silhouette is one example. Life stage, sex and pose can vary.':
    source[0]+' shares the '+scope+' '+shared.latin+' with '+s.latin+'. The two species can differ in shape.'
  const text=source[5]?desc+' Outlines differ considerably across sources. This example is flagged for review.':desc
  timeline.push([0,tile,exact?s.latin:source[0],text,exact?(source[5]?'Variant · review':'Species silhouette'):scope==='genus'?'Genus example':'Family example'])
 }else if(scope==='species')timeline.push([0,tile,title(s),s.desc||'An illustration of the selected species.','Selected species'])
 else if(!timeline.length)timeline.push(gapForm(3800))
 return timeline
}
function portraitCredit(id){
 if(typeof id!=='string')return ''
 const [name,uuid,creator]=silhouettes[id.slice(1)]
 return '<p><a target="_blank" rel="noopener" href="https://www.phylopic.org/images/'+uuid+'">'+esc(name)+' · PhyloPic ↗</a><br>'+esc(creator)+' · <a target="_blank" rel="noopener" href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a></p>'
}
// Only bridge a gap when the active fossil interval supports the shared
// rank. This is explicitly a present-day comparator, never a fossil portrait.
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
function showForm(){
 const base=isHuman()&&age>0&&age<=55?stages.find(e=>e[0]===humanAt(age)[0]):stages.findLast(s=>age<=s[0])||stages[0]
 const next=datedComparison(base,focusSite)
 if(form===next)return
 form=next
 transitionPortrait(form[1])
 const entry=isHuman()&&age>0&&age<=55?humanAt(age):null
 const portrait=entry&&(entry[4]==='homo-heidelbergensis'&&entry[0]===.79?'Early Homo':humanPortrait[entry[4]])
 $('formName').textContent=portrait||form[2]
 $('formKind').textContent=entry?([.16,.79,3.3,6,5.5,4.1,3.5,2.52,2.5,1.98,1.9,1.7].includes(form[0])?'Comparison only':'Illustrative portrait'):form[4]||'Representative form'
 $('life').title='View stages · '+form[3]
 $('life').ariaLabel='View illustrated stages · '+$('formName').textContent
}
$('life').onclick=()=>{
 openPanel('Organism through time','<p>'+esc(title(current))+' · Illustrations show representative body plans, sometimes from related branches. Dates are viewing stops. The animated transitions are illustrative. Colors, sizes and soft tissues are approximate.</p>')
 if(!stages.includes(form))inside.insertAdjacentHTML('beforeend','<p>'+esc(form[3])+'</p>')
 inside.insertAdjacentHTML('beforeend',portraitCredit(stages.at(-1)?.[1]))
 for(let stage of stages){
  if(stage[1]==null&&stage!==form)continue
  const [a,id,label,desc]=stage
  const b=row(inside,label,desc,()=>{panel.close();if(observing)setHistory(false);jump(a)},short(a))
  b.classList.add('stage')
  const image=document.createElement('i')
  sprite(image,id);b.prepend(image)
  b.classList.toggle('active',form===stage)
 }
 inside.querySelector('.active')?.scrollIntoView({block:'center'})
}
