// Portable Eon.html inlines the collection. Local index.html opens the
// selected painting as a script because browsers block file:// pixel reads.
// Pages requests a WebP directly. Each ID is verified by the gallery index.
const museumLocal={}
const museumPending=new Map()
const museumOffset=10000000
const museumSources=new Map()
for(const [id,[tile]] of Object.entries(museumPortraits)){
 namedArt.set(+id,tile)
 museumSources.set(tile,+id)
}
// An interval may use a present-day comparison only if the named species
// belongs to that branch. The audit checks the resolved tile, including
// pre-existing numeric assignments, against the full catalog.
for(const rule of formRules){
 if(rule[3]!=='member')continue
 const donor=museumBranches[rule[0]]?.[0]
 if(!donor||!namedArt.has(donor))throw Error('Missing museum comparison for '+rule[0])
 rule[3]=namedArt.get(donor)
}
function describeHistorical(stage){
 if(stage[6]||stage[0]===0)return stage
 const source=museumSources.get(stage[1])
 if(!source||source===stage[5]||!stage[4]?.toLowerCase().includes('comparison'))return stage
 const [,latin,label]=museumPortraits[source]
 const group=museumBranches[stage[5]]?.[2]||stage[2]
 const note='This living species illustrates '+group+'. The date refers to the group. Its ancient relatives may have looked different.'
 stage[6]={kind:'historical',source,shared:stage[5],latin,label,note}
 return stage
}
function museumURL(tile){
 const id=tile-museumOffset
 if(window.eonWeb)return eonWeb.base+'assets/museum/'+id+'.webp'
 const local=()=>'data:image/webp;base64,'+museumLocal[id]
 if(museumLocal[id])return local()
 if(!museumPortraits[id])return ''
 if(!museumPending.has(id)){
  const promise=new Promise(resolve=>{
   const script=document.createElement('script')
   script.src='assets/museum/paintings/'+id+'.js'
   script.onload=script.onerror=()=>{
    script.remove()
    museumPending.delete(id)
    resolve(museumLocal[id]?local():'')
   }
   document.head.append(script)
  })
  museumPending.set(id,promise)
 }
 return museumPending.get(id)
}

// Both the WASM worker and the full-catalog audit supply leaf-first paths.
// No name matching and no traversal into the lineage of a virus's host.
function presentMatch(id,ids){
 const has=k=>ids instanceof Set?ids.has(k):ids.includes(k)
 if(has(10239)||!has(131567))return ['gap',null]
 if(namedArt.has(id))return ['species',namedArt.get(id),id,id]
 for(const shared of ids){
  const entry=museumBranches[shared]
  if(!entry)continue
  const [source,rank]=entry
  const kind=['genus','family','order'].includes(rank)?rank:'group'
  return [kind,namedArt.get(source),shared,source]
 }
 return ['gap',null]
}

function museumStage(s,id,ids){
 const [kind,tile,shared,source]=presentMatch(id,ids)
 if(tile==null)return null
 const exact=kind==='species'
 const painted=museumPortraits[source]
 const branch=museumBranches[shared]
 const label=exact?(s.common?title(s):painted[2]):painted[2]
 const plate={kind,shared,source,latin:painted[1],label,microbe:ids.has(2)||ids.has(2157)}
 if(exact){
  const desc=s.desc||'An illustration of '+painted[1]+'. Individuals, life stages and markings can vary.'
  return [s.extinct?.ageMa||0,tile,label,desc,s.extinct?'Last known form':'Selected species',id,plate]
 }
 const [,rank,group,closer]=branch
 const role=rank[0].toUpperCase()+rank.slice(1)+' example'
 const link=closer?'the '+closer+' within the '+rank+' '+group:'the '+rank+' '+group
 const caution=kind==='group'||kind==='order'?'This broad comparison may look very different from the selected species.':'Features may differ.'
 plate.note='This species and '+s.latin+' both belong to '+link+'. '+caution
 const desc='The painting shows '+painted[1]+'. '+plate.note
 return [0,tile,label,desc,role,shared,plate]
}

function museumNote(stage){
 const plate=stage?.[6]
 if(!plate)return ''
 const id=plate.source
 const name=plate.latin
 const role=plate.kind==='species'?'Species plate':stage[4]
 const color=plate.microbe?' Cell colors are illustrative.':''
 const text=plate.kind==='species'
  ?'An artist’s interpretation of the selected species. Colors and proportions are illustrative.'
  :plate.note+color
 return '<aside class="museumNote"><div>'+esc(role)+' · AI illustration</div>'+
  '<a target="_blank" rel="noopener" href="https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+id+'">'+esc(name)+' ↗</a><p>'+esc(text)+'</p></aside>'
}
