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
   const res=await (req.destination?fetchAtlasFile(req):fetch(req))
   if(res.ok&&res.status===200)await cache.put(req,res.clone()).catch(()=>{})
   return res
  })())
 }
})
