function database(){
 let core,n,buf,offset,parents,rank,decoder=new TextDecoder()
 function record(id){
   let start=offset[id]+65536+9*n
   const [latin,common]=decoder.decode(buf.subarray(start,buf.indexOf(0,start))).split('|')
   return {id,latin,common,rank:['group','species','genus','family','order','class','phylum','kingdom','domain','subspecies','clade'][rank[id]]}
 }
 onmessage=async({data:q})=>{
  if(typeof q!=='string'){
   n=q.n
   core=(await WebAssembly.instantiate(q.wasm,{env:{abort(){throw Error('WASM')}}})).instance.exports
   core.memory.grow(Math.ceil((n*9+q.size)/65536)+1)
   buf=new Uint8Array(core.memory.buffer)
   let pos=65536
   for(let code of q.chunks){
     const stream=new Blob([Uint8Array.fromBase64?Uint8Array.fromBase64(code):Uint8Array.from(atob(code),x=>x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
     for(;;){let {done,value}=await stream.read();if(done)break;buf.set(value,pos);pos+=value.length}
   }
   parents=new Uint32Array(buf.buffer,65536,n)
   rank=buf.subarray(65536+n*4)
   offset=new Uint32Array(buf.buffer,65536+n*5,n)
   postMessage('ready')
  }else{
    const key=q.toLowerCase().replace(/[ _'’‐‑–-]/g,'').replace(/^redfoottortoise/,'redfootedtortoise')
    if(!key){postMessage({q,hits:[]});return}
    const query=new TextEncoder().encode(key.slice(0,100))
    buf.set(query,2048)
    const ids=new Uint32Array(buf.buffer,4096,core.search(n,query.length))
    const aliases={chelonoidiscarbonaria:50047,geochelonecarbonaria:50047,testudocarbonaria:50047}
    const matches=new Set(ids)
    if(aliases[key])matches.add(aliases[key])
    const hits=Array.from(matches,id=>{
      const result=record(id);result.line=[]
      for(let k=parents[id];k>1&&result.line.length<100;k=parents[k])result.line.push(record(k))
      result.viral=result.line.some(a=>a.id===10239)
      return result
    }).sort((a,b)=>Number(a.viral)-Number(b.viral))
    postMessage({q,hits:hits.slice(0,20)})
  }
 }
}
let db,ready=false,total=0
function indexSpecies(count,n,size,chunks){
 total=count
 db=new Worker(URL.createObjectURL(new Blob(['('+database.toString()+')()'],{type:'text/javascript'})))
 db.onmessage=({data})=>{
   if(data==='ready'){ready=true;lookup(true)}
   else if(data.q===query.value.trim()){
    showHits(data.hits)
    if(pendingSearch===data.q){pendingSearch='';hits.querySelector('button')?.click()}
   }
 }
 db.onerror=e=>{console.error(e.message,e.lineno);statusText.textContent='Index unavailable · curated journeys still work'}
 db.postMessage({n,size,chunks,wasm})
}
