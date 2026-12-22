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
 function record(id){
   let start=offset[id]+65536+9*n
   const [latin,common]=decoder.decode(buf.subarray(start,buf.indexOf(0,start))).split('|')
   return {id:original?original.getUint32(id*4,true):id,latin,common,rank:['group','species','genus','family','order','class','phylum','kingdom','domain','subspecies','clade'][rank[id]]}
 }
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
    const key=q.toLowerCase().replace(/[ _'’‐‑–-]/g,'').replace(/^redfoottortoise/,'redfootedtortoise')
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
    const aliases={chelonoidiscarbonaria:50047,geochelonecarbonaria:50047,testudocarbonaria:50047}
    const matches=new Set(ids)
    if(!prefixes&&Object.hasOwn(aliases,key))matches.add(aliases[key])
    const hits=Array.from(matches,id=>{
      const result=record(id);result.line=[]
      for(let k=parents[id];k>1&&result.line.length<100;k=parents[k])result.line.push(record(k))
      result.viral=result.line.some(a=>a.id===10239)
      return result
    }).sort((a,b)=>Number(a.viral)-Number(b.viral))
    postMessage({q,channel,hits:hits.slice(0,20)})
  }
 }
}
let db,ready=false,total=0
function indexSpecies(count,n,size,chunks,web){
 total=count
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
