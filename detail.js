// The low-resolution globe stays resident. The detail cache has a fixed GPU
// budget, independent of how many high-resolution tiles the user visits.
function createSurfaceTiles(gl,uniform){
 const edge=520,count=24,slots=Array(count).fill(-1),table=new Uint8Array(512)
 const atlas=gl.createTexture(),lookup=gl.createTexture()
 let last='',wanted=[],active=new Set(),failed=new Set(),allocated=false
 const bind=(unit,type,tex)=>{
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(type,tex)
 }
 const array=gl.TEXTURE_2D_ARRAY,flat=gl.TEXTURE_2D
 bind(4,array,atlas)
 gl.texParameteri(array,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(array,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texParameteri(array,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(array,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.uniform1i(uniform('details'),4)
 bind(5,flat,lookup)
 gl.texParameteri(flat,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
 gl.texParameteri(flat,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 gl.texImage2D(flat,0,gl.R8,32,16,0,gl.RED,gl.UNSIGNED_BYTE,table)
 gl.uniform1i(uniform('tileMap'),5)
 const rad=Math.PI/180
 const centers=detailTiles.map((_,id)=>{
  const a=((id%32+.5)*11.25-180)*rad,b=(90-((id>>5)+.5)*11.25)*rad
  return {id,x:Math.cos(a)*Math.cos(b),y:Math.sin(a)*Math.cos(b),z:Math.sin(b)}
 })
 function install(img,id){
  let slot=slots.indexOf(-1)
  if(slot<0)slot=slots.findIndex(old=>!wanted.includes(old))
  if(slot<0)return
  if(slots[slot]>=0)table[slots[slot]]=0
  slots[slot]=id;table[id]=slot+1
  bind(4,array,atlas)
  gl.texSubImage3D(array,0,0,0,slot,edge,edge,1,gl.RGBA,gl.UNSIGNED_BYTE,img)
  bind(5,flat,lookup)
  gl.texSubImage2D(flat,0,0,0,32,16,gl.RED,gl.UNSIGNED_BYTE,table)
 }
 function pump(){
  while(active.size<2){
   const id=wanted.find(i=>!table[i]&&!active.has(i)&&!failed.has(i))
   if(id===undefined)return
   active.add(id)
   const img=new Image()
   img.src=detailTiles[id]
   img.decode().then(()=>{
    if(wanted.includes(id)){install(img,id);paint()}
   }).catch(()=>failed.add(id)).finally(()=>{active.delete(id);pump()})
  }
 }
 function update(){
  const enabled=age<8&&zoom>=1.5
  const key=enabled?[lon,lat,zoom].join('/'):'base'
  if(last===key)return
  last=key
  if(!enabled){wanted=[];return}
  if(!allocated){
   bind(4,array,atlas)
   gl.texStorage3D(array,1,gl.RGBA8,edge,edge,count)
   allocated=true
  }
  const x=Math.cos(lon*rad)*Math.cos(lat*rad),y=Math.sin(lon*rad)*Math.cos(lat*rad),z=Math.sin(lat*rad)
  const limit=Math.cos(Math.asin(1.16/zoom)+.14)
  for(const c of centers)c.score=x*c.x+y*c.y+z*c.z
  wanted=centers.filter(c=>c.score>limit).sort((a,b)=>b.score-a.score).slice(0,count).map(c=>c.id)
  pump()
 }
 return {update,settled:()=>!active.size&&wanted.every(i=>table[i]||failed.has(i)),
  status:()=>[wanted.length,wanted.filter(i=>table[i]).length,slots.filter(i=>i>=0).length,failed.size]}
}
