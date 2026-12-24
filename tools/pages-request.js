// Used only for read-only, versioned files on Pages. One short retry
// keeps a temporary gateway error from erasing an entire evidence layer.
async function fetchAtlasFile(input){
 let response
 try{
  response=await fetch(input)
  if(response.ok||![502,503,504].includes(response.status))return response
  // A server asking for a longer pause should not receive a quick retry.
  if(response.headers.has('Retry-After')||input.signal?.aborted||navigator.onLine===false)return response
 }catch(error){
  if(error.name==='AbortError'||input.signal?.aborted||navigator.onLine===false)throw error
 }
 await new Promise(done=>setTimeout(done,240))
 if(response?.body)response.body.cancel().catch(()=>{})
 return fetch(input,{cache:'reload'})
}
