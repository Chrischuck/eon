function database(requestFile){
 let core,n,buf,offset,parents,rank,decoder=new TextDecoder()
 let prefixes,original,loaded,latest=0,artNames={},mapNames={}
 const localIds=new Map(),artKeys=new Map()
 function allocate(count,bytes){
   n=count
   const pages=Math.ceil((65536+bytes)/65536)
   const grow=pages-core.memory.buffer.byteLength/65536
   if(grow>0)core.memory.grow(grow)
   buf=new Uint8Array(core.memory.buffer)
   parents=new Uint32Array(buf.buffer,65536,n)
   rank=buf.subarray(65536+n*4)
   offset=new Uint32Array(buf.buffer,65536+n*5,n)
 }
 async function loadPrefix(key,request){
   let prefix=key.slice(0,1)
   if(!Object.hasOwn(prefixes,prefix))return false
   while(prefix.length<key.length&&Object.hasOwn(prefixes,key.slice(0,prefix.length+1)))prefix=key.slice(0,prefix.length+1)
   const part=prefixes[prefix]
   if(loaded!==part){
     const response=await requestFile('search/q-'+prefix+'.bin')
     if(!response.ok)throw Error('Search download failed')
     const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
     if(request!==latest)return false
     const count=new DataView(data).getUint32(0,true)
     const end=data.byteLength-4*count
     allocate(count,end-4)
     buf.set(new Uint8Array(data,4,end-4),65536)
     original=new DataView(data,end)
     localIds.clear()
     for(let i=2;i<count;i++)if(rank[i]===1)localIds.set(original.getUint32(i*4,true),i)
     loaded=part
   }
   return true
 }
 function rawRecord(id){
   let start=offset[id]+65536+9*n
   const rawParts=decoder.decode(buf.subarray(start,buf.indexOf(0,start))).split('|')
   const [latin,common]=rawParts
   return {id:original?original.getUint32(id*4,true):id,latin,common,rank:['group','species','genus','family','order','class','phylum','kingdom','domain','subspecies','clade'][rank[id]],rawParts}
 }
 function readSpecies(id,prefix){
   const result=rawRecord(id);result.line=[]
   const plate=artNames[result.id],sources=mapNames[result.id]
   if(plate){
     // The compiled plate includes reviewed catalog names. Reject a raw
     // WASM hit if its only matching name was removed during review.
     const raw=result.rawParts
     if(plate[0])result.common=plate[0]
     result.rawParts=[result.latin,...plate.filter(Boolean),...(sources||[])]
     if(prefix&&raw.some((s,i)=>i&&s&&!plate.includes(s)&&normKey(s).startsWith(prefix))&&
        !result.rawParts.some(s=>normKey(s).includes(prefix)))return null
   }else if(sources){
     // Keep the catalog label. A synonym can identify a record without
     // becoming its common name or implying a dedicated illustration.
     result.rawParts.push(...sources)
   }
   for(let k=parents[id];k>1&&result.line.length<100;k=parents[k])result.line.push(record(k))
   result.cellular=result.line.some(a=>a.id===131567)
   result.viral=result.line.some(a=>a.id===10239)
   result.synthetic=result.line.some(a=>a.id===28384||a.id===32630)
   return result
 }
 function localId(taxon){
   if(!prefixes)return taxon>=2&&taxon<n?taxon:0
   return localIds.get(taxon)||0
 }
 function record(id){
   const r=rawRecord(id)
   delete r.rawParts
   return r
 }
 const normKey=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
 function damerau(a,b,maxD=3){
   const la=a.length,lb=b.length
   if(Math.abs(la-lb)>maxD)return maxD+1
   if(a===b)return 0
   const prev2=new Int32Array(lb+1),prev=new Int32Array(lb+1),cur=new Int32Array(lb+1)
   for(let j=0;j<=lb;j++)prev[j]=j
   for(let i=1;i<=la;i++){
     cur[0]=i;let rowMin=i
     for(let j=1;j<=lb;j++){
       const cost=a.charCodeAt(i-1)===b.charCodeAt(j-1)?0:1
       let v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+cost)
       if(i>1&&j>1&&a.charCodeAt(i-1)===b.charCodeAt(j-2)&&a.charCodeAt(i-2)===b.charCodeAt(j-1))v=Math.min(v,prev2[j-2]+cost)
       cur[j]=v;if(v<rowMin)rowMin=v
     }
     if(rowMin>maxD)return maxD+1
     prev2.set(prev);prev.set(cur)
   }
   return prev[lb]
 }
 function fuzzyProbes(key){
   const out=[],seen=new Set([key])
   const push=s=>{if(s&&s.length>=3&&!seen.has(s)&&out.length<10){seen.add(s);out.push(s)}}
   push(key.replace(/(.)\1+/g,'$1'))
   for(const [a,b] of [['ph','f'],['f','ph'],['qu','gu'],['k','c'],['c','k'],['y','i'],['i','y'],['ae','ea'],['ea','ae'],['ch','sh']]){
     if(key.includes(a))push(key.replace(a,b))
   }
   for(let i=0;i<Math.min(3,key.length-1);i++){
     push(key.slice(0,i)+key[i+1]+key[i]+key.slice(i+2))
   }
   for(let len=Math.min(key.length-1,Math.max(5,key.length-1));len>=3;len--){
     push(key.slice(0,len))
   }
   return out
 }
 const aliases={
   tetraodonnigroviridis:2608428,tetraodonbiocellatus:3354403,deathstalker:6883,deathstalkerscorpion:6883,
   chelonoidiscarbonaria:50047,geochelonecarbonaria:50047,testudocarbonaria:50047,
   dog:9612,dogs:9612,domesticdog:9612,puppy:9612,
   orca:9733,killerwhale:9733,
   chimp:9598,chimpanzee:9598,
   gorilla:9593,
   panda:9646,giantpanda:9646,
   polarbear:29073,
   grizzly:9644,grizzlybear:9644,
   honeybee:7460,
   baldeagle:52644,
   goldeneagle:8962,
   happyfacespider:233488,
   seychellesfrog:356330,
   seychellescaecilian:8450,
   marineiguana:51208,
   ringtailedlemur:9447,
   oahutreesnail:115943,
   capuchin:9516,
   darwinsfinch:48883,
   iiwi:3149790,
   camel:9837,
   bactriancamel:9837,
   kangaroo:9321,
   redkangaroo:9321,
   kiwi:8822,
   galapagostortoise:66189,
   tuatara:8508,
   baobab:69109,
   galapagospenguin:156760,
   silversword:76672,
   devilsholepupfish:69136,
   pupfish:69136,
   devilshole:69136
 }
 const junkRe=/\bsp\.|\bmetagenome\b|\buncultured\b|\bunclassified\b|\benvironmental\b|\bendosymbiont\b|\bsymbiont\b|\bsynthetic\b/i
 const noiseNounRe=/\b(tapeworm|lungworm|roundworm|heartworm|hookworm|fluke|flea|louse|mange|bacillus|blight|rot|rust|wilt|smut|mosaic|fern|plant|bills)\b/i
 const wantsJunkRe=/metagenome|uncultured|endosymbiont|symbiont|\bsp\b/i
 onmessage=async({data:msg})=>{
  const isObj=msg&&typeof msg==='object'&&!('wasm' in msg)
  const q=isObj?msg.q:msg
  const channel=isObj?msg.channel:'main'
  if(typeof q!=='string'){
   core=(await WebAssembly.instantiate(q.wasm,{env:{abort(){throw Error('WASM')}}})).instance.exports
   artNames=q.artNames||{}
   mapNames=q.mapNames||{}
   artKeys.clear()
   for(const index of [artNames,mapNames])for(const [id,names] of Object.entries(index)){
    const keys=new Set()
    for(const name of names){
     const words=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
     for(let i=0;i<words.length;i++)if(!i||words[i].length>=3)keys.add(words.slice(i).join(''))
    }
    for(const term of keys){
     const prefix=term.slice(0,3)
     if(!artKeys.has(prefix))artKeys.set(prefix,[])
     artKeys.get(prefix).push([+id,term])
    }
   }
   prefixes=q.prefixes&&Object.fromEntries(q.prefixes.map((key,i)=>[key,i]))
   if(prefixes){postMessage('ready');return}
   allocate(q.n,q.n*9+q.size)
   let pos=65536
   for(let code of q.chunks){
     const stream=new Blob([Uint8Array.fromBase64?Uint8Array.fromBase64(code):Uint8Array.from(atob(code),x=>x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
     for(;;){let {done,value}=await stream.read();if(done)break;buf.set(value,pos);pos+=value.length}
   }
   postMessage('ready')
  }else{
    const request=++latest
    const key=normKey(q).replace(/^redfoottortoise/,'redfootedtortoise')
    if(!key){postMessage({q,channel,hits:[]});return}
    if(prefixes){
      try{
        if(!await loadPrefix(key,request)){
          if(request===latest)postMessage({q,channel,hits:[]})
          return
        }
      }catch{
        if(request===latest)postMessage({q,channel,error:true})
        return
      }
    }
    // Gallery cards supply a full scientific name and a numeric taxon.
    // Read that exact row in the loaded shard, bypassing ranked suggestions.
    if(channel==='museum'||channel==='deeplink'){
      const id=Number.isInteger(msg.taxon)&&localId(msg.taxon)
      const r=id&&rank[id]===1&&readSpecies(id)
      const hits=[]
      if(r&&r.cellular&&!r.viral&&!r.synthetic&&r.latin===q){delete r.rawParts;hits.push(r)}
      if(channel==='museum'||hits.length){postMessage({q,channel,hits});return}
    }
    const query=new TextEncoder().encode(key.slice(0,100))
    buf.set(query,2048)
    const ids=new Uint32Array(buf.buffer,4096,core.search(n,query.length))
    const matches=new Set(ids)
    const exactAliasIds=new Set()
    const fuzzyAliasIds=new Set()
    if(Object.hasOwn(aliases,key)){
      exactAliasIds.add(aliases[key])
    }else if(key.length>=4&&!/virus|viridae|phage/i.test(key)){
      const aMax=key.length<=5?1:key.length<=9?2:3
      for(const [ak,tid] of Object.entries(aliases)){
        if(damerau(key,ak,aMax)<=aMax)fuzzyAliasIds.add(tid)
      }
    }
    const addTargetIds=targetSet=>{
      for(const targetId of targetSet){
        const id=localId(targetId)
        if(id)matches.add(id)
      }
    }
    if(key.length>=3)for(const [target,term] of artKeys.get(key.slice(0,3))||[]){
      if(!term.startsWith(key))continue
      const id=localId(target)
      if(id)matches.add(id)
    }
    addTargetIds(exactAliasIds)
    addTargetIds(fuzzyAliasIds)
    const wantsJunk=wantsJunkRe.test(q)
    const qLower=q.toLowerCase()
    const rawById=new Map()
    for(const id of matches){
      const r=readSpecies(id,key)
      if(r?.cellular&&!r.viral&&!r.synthetic)rawById.set(r.id,r)
    }
    // All rows for a complete name share one prefix table. Keep those
    // matches together, including synonyms that open different maps.
    // Only guess spellings (and fetch other tables) for incomplete hits.
    let cleanCount=0,complete=false
    for(const r of rawById.values()){
      if(!wantsJunk&&junkRe.test(r.latin))continue
      cleanCount++
      if(r.rawParts.some(name=>normKey(name)===key)){complete=true;break}
      if(cleanCount>=4)break
    }
    if(!complete&&cleanCount<4&&key.length>=4&&!/virus|viridae|phage/i.test(key)){
      const maxD=key.length<=5?1:key.length<=9?2:3
      const probes=fuzzyProbes(key)
      const loadedPart=loaded
      const runProbes=()=>{
        const enc=new TextEncoder()
        let added=0
        for(const pr of probes){
          if(rawById.size>=40)break
          if(prefixes){
            let pfx=pr.slice(0,1)
            if(!Object.hasOwn(prefixes,pfx))continue
            while(pfx.length<pr.length&&Object.hasOwn(prefixes,pr.slice(0,pfx.length+1)))pfx=pr.slice(0,pfx.length+1)
            if(prefixes[pfx]!==loaded)continue
          }
          const pb=enc.encode(pr.slice(0,100))
          buf.set(pb,2048)
          const pids=new Uint32Array(buf.buffer,4096,core.search(n,pb.length))
          for(const pid of pids){
            const r=readSpecies(pid)
            if(!r.cellular||r.viral||r.synthetic||rawById.has(r.id))continue
            const nl=normKey(r.rawParts[0])
            let bd=Math.min(damerau(key,nl,maxD),nl.length>key.length?damerau(key,nl.slice(0,key.length+1),maxD):maxD+1)
            for(const c of r.rawParts.slice(1)){
              const nc=normKey(c)
              bd=Math.min(bd,damerau(key,nc,maxD),nc.length>key.length?damerau(key,nc.slice(0,key.length+1),maxD):maxD+1)
              for(const w of c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/)){
                if(w.length>=3)bd=Math.min(bd,damerau(key,w,maxD),w.length>key.length?damerau(key,w.slice(0,key.length+1),maxD):maxD+1)
              }
            }
            if(bd<=maxD){
              r.fuzzy=true;r.fuzzyDist=bd
              rawById.set(r.id,r);added++
              if(rawById.size>=40)break
            }
          }
        }
        return added
      }
      runProbes()
      if(prefixes&&rawById.size<4){
        const tried=new Set([loadedPart])
        let extraLoads=0
        for(const pr of probes){
          if(extraLoads>=2||rawById.size>=4)break
          let pfx=pr.slice(0,1)
          if(!Object.hasOwn(prefixes,pfx))continue
          while(pfx.length<pr.length&&Object.hasOwn(prefixes,pr.slice(0,pfx.length+1)))pfx=pr.slice(0,pfx.length+1)
          const part=prefixes[pfx]
          if(tried.has(part))continue
          tried.add(part);extraLoads++
          try{
            if(!await loadPrefix(pr,request)||request!==latest)break
            addTargetIds(fuzzyAliasIds)
            runProbes()
          }catch{}
        }
        if(request!==latest)return
      }
    }
    const rawHits=Array.from(rawById.values())
    const cleanHits=wantsJunk?rawHits:rawHits.filter(r=>!junkRe.test(r.latin))
    const pool=cleanHits.length?cleanHits:rawHits
    const scored=pool.map(r=>{
      const parts=r.rawParts
      const normLatin=normKey(parts[0])
      const commons=parts.slice(1)
      let score=0
      if(exactAliasIds.has(r.id))score+=1100
      else if(fuzzyAliasIds.has(r.id)){score+=650;r.fuzzy=true}
      // Alias match quality
      let bestMatch=0
      if(normLatin===key)bestMatch=Math.max(bestMatch,1000)
      else if(normLatin.startsWith(key))bestMatch=Math.max(bestMatch,420)
      for(const c of commons){
        const nc=normKey(c)
        // A regional alias can also be another species' main name.
        // Match the gallery's preference for that name, retaining both.
        if(nc===key){bestMatch=Math.max(bestMatch,c===r.common?1075:1050);continue}
        if(nc.startsWith(key))bestMatch=Math.max(bestMatch,260)
        const words=c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
        for(let w=1;w<words.length;w++){
          const suf=words.slice(w).join('')
          if(suf===key)bestMatch=Math.max(bestMatch,700)
          else if(suf.startsWith(key))bestMatch=Math.max(bestMatch,220)
        }
        if(words[0]?.startsWith(key))bestMatch=Math.max(bestMatch,260)
      }
      if(!bestMatch&&r.fuzzy){
        const d=r.fuzzyDist??1
        bestMatch=Math.max(120,620-d*150)
      }
      score+=bestMatch
      if(bestMatch>=700&&artNames[r.id])score+=65
      // Biological prominence
      if(commons.length)score+=180
      if(r.line.some(a=>a.id===33208))score+=60
      if(r.line.some(a=>a.id===7742))score+=50
      if(r.line.some(a=>a.id===33090))score+=25
      score+=r.id<100000?50:r.id<500000?20:0
      const displayName=r.common||r.latin
      score-=Math.min(40,displayName.length)*0.5
      if(commons.some(c=>noiseNounRe.test(c))){
        const m=commons.join(' ').match(noiseNounRe)
        if(!m||!qLower.includes(m[1].toLowerCase()))score-=280
      }
      if(/\b(?:sp|cf|aff)\.|[0-9]/i.test(r.latin))score-=350
      // A reviewed plate alias can refer to another catalog entry with
      // different range evidence. An exact binomial keeps its own identity.
      const exactName=normLatin===key&&/^[A-Z][a-z-]+ [a-z][a-z-]+$/.test(r.latin)
      if(exactName)delete r.fuzzy
      return {r,score,exactName}
    })
    scored.sort((a,b)=>b.exactName-a.exactName||b.score-a.score||a.r.id-b.r.id)
    const hits=scored.slice(0,20).map(({r})=>{delete r.rawParts;return r})
    postMessage({q,channel,hits})
  }
 }
}
// Pages uses this same function to generate the prefix shards.
function museumSearchNames(portraits){
 const names={}
 for(const [id,[tile,latin,display,,aliases=[]]] of Object.entries(portraits)){
  if(id.startsWith('wsc'))continue
  const label=display!==latin?display:''
  if(label||aliases.length)names[id]=[label,...aliases]
 }
 return names
}
let db,ready=false,total=0
function indexSpecies(count,n,size,chunks,web){
 total=web?count:count-103421-22148
 db=new Worker(web?web.worker:URL.createObjectURL(new Blob(['('+database.toString()+')()'],{type:'text/javascript'})))
 db.onmessage=({data})=>{
   if(data==='ready'){
    ready=true;lookup(true)
    if(typeof onDeepLinkReady==='function')onDeepLinkReady()
   }
   else if(data.channel==='museum')finishMuseumSelection(data)
   else if(data.channel==='compare'){
    if(typeof window.onCompareHits==='function')window.onCompareHits(data.hits||[])
   }
   else if(data.channel==='deeplink'){
    if(typeof window.onDeepLinkHits==='function')window.onDeepLinkHits(data.hits||[])
   }
   else if(data.q===query.value.trim()){
    if(data.error){
     pendingSearch=''
     statusText.textContent='This search is unavailable. Reconnect and try again.'
     return
    }
    showHits(data.hits)
    if(pendingSearch===data.q){pendingSearch='';hits.querySelector('button')?.click()}
   }
 }
 db.onerror=e=>{console.error(e.message,e.lineno);statusText.textContent='Index unavailable · curated journeys still work'}
 const artNames=museumSearchNames(museumPortraits)
 db.postMessage({n,size,chunks,wasm,prefixes:web?.prefixes,artNames,mapNames})
}
