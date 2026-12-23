function database(){
 let core,n,buf,offset,parents,rank,decoder=new TextDecoder()
 let prefixes,original,loaded,latest=0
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
     const response=await fetch('search/'+part+'.bin')
     if(!response.ok)throw Error('Search download failed')
     const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
     if(request!==latest)return false
     const count=new DataView(data).getUint32(0,true)
     const end=data.byteLength-4*count
     allocate(count,end-4)
     buf.set(new Uint8Array(data,4,end-4),65536)
     original=new DataView(data,end)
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
 function record(id){
   const r=rawRecord(id)
   delete r.rawParts
   return r
 }
 const normKey=s=>s.toLowerCase().replace(/[ _'’‐‑–-]/g,'')
 const aliases={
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
   prefixes=q.prefixes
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
    const query=new TextEncoder().encode(key.slice(0,100))
    buf.set(query,2048)
    const ids=new Uint32Array(buf.buffer,4096,core.search(n,query.length))
    const matches=new Set(ids)
    if(Object.hasOwn(aliases,key)){
      const targetId=aliases[key]
      if(!prefixes){if(targetId<n)matches.add(targetId)}
      else if(original){
        for(let i=2;i<n;i++){
          if(original.getUint32(i*4,true)===targetId){matches.add(i);break}
        }
      }
    }
    const wantsJunk=wantsJunkRe.test(q)
    const qLower=q.toLowerCase()
    const rawHits=Array.from(matches,id=>{
      const result=rawRecord(id);result.line=[]
      for(let k=parents[id];k>1&&result.line.length<100;k=parents[k])result.line.push(record(k))
      result.cellular=result.line.some(a=>a.id===131567)
      result.viral=result.line.some(a=>a.id===10239)
      result.synthetic=result.line.some(a=>a.id===28384||a.id===32630)
      return result
    }).filter(r=>r.cellular&&!r.viral&&!r.synthetic)
    const cleanHits=wantsJunk?rawHits:rawHits.filter(r=>!junkRe.test(r.latin))
    const pool=cleanHits.length?cleanHits:rawHits
    const scored=pool.map(r=>{
      const parts=r.rawParts
      const normLatin=normKey(parts[0])
      const commons=parts.slice(1)
      let score=0
      if(Object.hasOwn(aliases,key)&&aliases[key]===r.id)score+=1100
      // Alias match quality
      let bestMatch=0
      if(normLatin===key)bestMatch=Math.max(bestMatch,1000)
      else if(normLatin.startsWith(key))bestMatch=Math.max(bestMatch,420)
      for(const c of commons){
        const nc=normKey(c)
        if(nc===key){bestMatch=Math.max(bestMatch,1050);continue}
        if(nc.startsWith(key))bestMatch=Math.max(bestMatch,260)
        const words=c.toLowerCase().split(/[ _'’‐‑–-]+/).filter(Boolean)
        for(let w=1;w<words.length;w++){
          const suf=words.slice(w).join('')
          if(suf===key)bestMatch=Math.max(bestMatch,700)
          else if(suf.startsWith(key))bestMatch=Math.max(bestMatch,220)
        }
        if(words[0]?.startsWith(key))bestMatch=Math.max(bestMatch,260)
      }
      score+=bestMatch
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
      return {r,score}
    })
    scored.sort((a,b)=>b.score-a.score||a.r.id-b.r.id)
    const hits=scored.slice(0,20).map(({r})=>{delete r.rawParts;return r})
    postMessage({q,channel,hits})
  }
 }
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
 db.postMessage({n,size,chunks,wasm,prefixes:web?.prefixes})
}
