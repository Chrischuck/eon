// Cache only this project's generated files. Keep other Pages sites on the
// same origin untouched and let existing tabs finish on their current version.
const scope=self.registration.scope
const prefix='eon:'+scope+':',name=prefix+base
const url=file=>new URL(file,scope).href
// The top-level page and worker may update at different times. Cache the
// immutable copy alongside its assets so an offline visit never mixes builds.
const shell=base+'offline.html'
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(name).then(cache=>cache.addAll(
  [shell,...core.map(file=>base+file)].map(file=>new Request(url(file),{cache:'force-cache'}))
 )))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key)
  await self.clients.claim()
 })())
})
// A Pages deployment replaces the complete directory, even for an open
// tab. Look up the new release only after an uncached file disappears.
// Never substitute another build's program, stylesheet or boot tables.
function compatibleFile(file){
 if(/^search\/q-[a-z0-9]+\.bin$/.test(file)||/^assets\/museum\/(wsc)?\d+\.webp$/.test(file))return 'catalog'
 const match=/^(art|relief|masks|tiles|records)\/[a-z0-9]+\.(?:webp|bin|jpg|png)$/.exec(file)
 return match?.[1]
}
let discovering,successor
function matches(release,group){
 return release&&typeof release.base==='string'&&/^v[a-f0-9]{16}\/$/.test(release.base)&&
  release.base!==base&&release.compatibility?.[group]===compatibility[group]
}
async function readAsset(req){
 const file=req.url.slice(url(base).length)
 const group=compatibleFile(file)
 const retry=release=>fetch(url(release.base+file),{redirect:'error',signal:req.signal})
 const canMove=group&&compatibility[group]
 const target=canMove&&matches(successor,group)?successor:null
 const res=await (target?retry(target):req.destination?fetchAtlasFile(req):fetch(req))
 if(!canMove||res.status!==404||req.signal.aborted||navigator.onLine===false)return res
 try{
  // Share discovery when a gallery page requests several pictures together.
  discovering??=fetch(url('release.json'),{cache:'no-store',redirect:'error'})
   .then(r=>r.ok?r.json():null).finally(()=>{discovering=null})
  const latest=await discovering
  if(!matches(latest,group)||latest.base===target?.base)return res
  const recovered=await retry(latest)
  if(recovered.status===200){
   successor=latest
   return recovered
  }
 }catch{}
 return res
}
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(scope))return
 const path=req.url.split('?')[0]
 if(req.mode==='navigate'&&(path===scope||path===url('index.html'))){
  event.respondWith((async()=>{
   try{
    const res=await fetch(req,{cache:'no-cache'})
    if(res.ok||res.status!==404&&res.status<500)return res
    return await caches.match(url(shell),{cacheName:name})||res
   }catch{
    return await caches.match(url(shell),{cacheName:name})||Response.error()
   }
  })())
 }else if(req.url.startsWith(url(base))){
  event.respondWith((async()=>{
   const cache=await caches.open(name)
   const hit=await cache.match(req)
   if(hit)return hit
   // The app and its search worker handle binary requests, including
   // first visits without a controller. Avoid retrying them twice.
   const res=await readAsset(req)
   if(res.ok&&res.status===200)await cache.put(req,res.clone()).catch(()=>{})
   return res
  })())
 }
})
