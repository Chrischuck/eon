// Continuous sculpted 3D relief morpher + client-side PhyloPic silhouette
// relief synthesizer. Reuses a single WebGL2 context on the corner card and
// supports an interactive drag-to-tilt studio canvas inside Evolution Studio.
const leftFacingTiles=new Set([28,31,39])

const morphSurfaceCache=(()=>{
 const decoded=new Map()
 const pending=new Map()
 const COUNT=8192

 function decodeBase64(code){
  return code instanceof Uint8Array?code:Uint8Array.fromBase64?Uint8Array.fromBase64(code):Uint8Array.from(atob(code),c=>c.charCodeAt(0))
 }

 function buildFromMask(img,painted=false){
  const w=192,h=192
  const off=document.createElement('canvas');off.width=w;off.height=h
  const ctx=off.getContext('2d',{willReadFrequently:true})
  const scale=Math.min(w/img.width,h/img.height)
  const iw=Math.round(img.width*scale),ih=Math.round(img.height*scale)
  const ox=Math.floor((w-iw)/2),oy=Math.floor((h-ih)/2)
  ctx.drawImage(img,ox,oy,iw,ih)
  const px=ctx.getImageData(0,0,w,h).data
  const field=new Float32Array(w*h),parts=[]
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const j=y*w+x
   if(px[j*4+3]<128)continue
   // The same alpha mask defines the still and sculpted relief, including
   // white feathers and flowers on a transparent background.
   field[j]=Math.min(field[j-w]+1,field[j-1]+1,field[j-w-1]+1.414,field[j-w+1]+1.414)
   parts.push(j)
  }
  if(!parts.length)return null
  for(let i=parts.length-1;i>=0;i--){
   const j=parts[i]
   field[j]=Math.min(field[j],field[j+w]+1,field[j+1]+1,field[j+w+1]+1.414,field[j+w-1]+1.414)
  }
  const buf=new Uint8Array(COUNT*6)
  let offset=0
  function sample(list,n,axis){
   if(n>1){
    if(axis===0)list.sort((a,b)=>a%w-b%w||a-b)
    else list.sort((a,b)=>a-b)
    const half=Math.max(1,list.length>>1)
    sample(list.slice(0,half),n>>1,1-axis)
    sample(list.length>1?list.slice(half):list,n>>1,1-axis)
   }else{
    const j=list[list.length>>1],x=j%w,y=(j-x)/w
    const depth=Math.min(1,field[j]/w*4.2)
    const z=Math.sqrt(depth*(2-depth))
    buf[offset++]=Math.round(x*255/w)
    buf[offset++]=Math.round(y*255/h)
    buf[offset++]=Math.round(255*z)
    if(painted){
     for(let c=0;c<3;c++)buf[offset++]=px[j*4+c]
     return
    }
    // Metallic golden-amber silhouette shading modulated by local relief depth
    buf[offset++]=Math.round(188+67*z)
    buf[offset++]=Math.round(138+88*z)
    buf[offset++]=Math.round(62+98*z)
   }
  }
  sample(parts,COUNT,0)
  return {area:parts.length/(w*h),points:buf}
 }

 function store(id,surf){
  if(decoded.size>=12)decoded.delete(decoded.keys().next().value)
  decoded.set(id,surf)
  return surf
 }

 function getSync(id){
  if(id==null)return null
  if(decoded.has(id))return decoded.get(id)
  if(typeof id==='number'&&bodySurfaces[id]){
   const [area,code]=bodySurfaces[id]
   return store(id,{area,points:decodeBase64(code)})
  }
  return null
 }

 async function load(id){
  if(id==null)return null
  const sync=getSync(id)
  if(sync)return sync
  if(pending.has(id))return pending.get(id)
  const task=(async()=>{
   try{
    if(typeof id==='number'){
     // Only sample a new painting when a transition needs its relief.
     if(id>=museumOffset){
      const img=new Image()
      img.src=await museumURL(id)
      await img.decode()
      const surf=buildFromMask(img,true)
      return surf?store(id,surf):null
     }
     if(window.eonWeb){
      const ok=await eonWeb.relief(id)
      if(!ok||!bodySurfaces[id])return null
     }
     return getSync(id)
    }
    if(typeof id==='string'&&id.startsWith('p')){
     const entry=silhouettes[id.slice(1)]
     if(!entry)return null
     const src=window.eonWeb?eonWeb.base+'masks/'+id.slice(1)+'.png':'data:image/png;base64,'+entry[3]
     const img=new Image()
     img.crossOrigin='anonymous'
     img.src=src
     await img.decode()
     const surf=buildFromMask(img)
     return surf?store(id,surf):null
    }
   }catch{return null}
   return null
  })().finally(()=>pending.delete(id))
  pending.set(id,task)
  return task
 }

 return {getSync,load}
})()

function makeMorphProgram(gpu){
 const program=gpu.createProgram()
 function compile(kind,source){
  const sh=gpu.createShader(kind)
  gpu.shaderSource(sh,'#version 300 es\n'+source);gpu.compileShader(sh)
  if(!gpu.getShaderParameter(sh,gpu.COMPILE_STATUS))throw Error(gpu.getShaderInfoLog(sh))
  gpu.attachShader(program,sh)
 }
 compile(gpu.VERTEX_SHADER,`
  precision highp float;
  layout(location=0) in vec3 a;
  layout(location=1) in vec3 aColor;
  layout(location=2) in vec3 b;
  layout(location=3) in vec3 bColor;
  uniform float weight, diameter, flipA, flipB, userYaw, userPitch;
  out vec3 color;
  out float depthVal;
  void main(){
   float arc=sin(weight*3.14159265);
   vec3 pa=vec3(mix(a.x,1.-a.x,flipA),a.yz);
   vec3 pb=vec3(mix(b.x,1.-b.x,flipB),b.yz);
   vec3 p=mix(pa,pb,weight);
   vec3 obj=vec3((p.xy-.5)*vec2(1.94,-1.94),(p.z-.45)*.40);
   float yaw=arc*.24+userYaw;
   float pitch=userPitch;
   obj.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*obj.xz;
   obj.yz=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*obj.yz;
   float scale=1./(1.-obj.z*.28);
   gl_Position=vec4(obj.xy*scale+vec2(0.,.018*arc),-obj.z,1.);
   gl_PointSize=diameter*scale;
   color=mix(aColor,bColor,weight);
   depthVal=p.z;
  }`)
 compile(gpu.FRAGMENT_SHADER,`
  precision highp float;
  in vec3 color;
  in float depthVal;
  out vec4 result;
  void main(){
   vec2 q=gl_PointCoord*2.-1.;
   float d2=dot(q,q);
   if(d2>1.)discard;
   vec3 n=normalize(vec3(q.x,-q.y,sqrt(max(0.,1.-d2))));
   vec3 l=normalize(vec3(-.42,.55,.72));
   float diff=.68+.38*max(dot(n,l),0.);
   float rim=pow(1.-max(n.z,0.),2.2)*.18;
   vec3 lit=color*diff+vec3(1.,.86,.62)*rim*(.4+.6*depthVal);
   result=vec4(lit,1.);
  }`)
 gpu.linkProgram(program)
 if(!gpu.getProgramParameter(program,gpu.LINK_STATUS))throw Error(gpu.getProgramInfoLog(program))
 return program
}

const transitionPortrait=(()=>{
 const mini=$('mini'),stillPrev=document.createElement('span'),still=document.createElement('span'),canvas=document.createElement('canvas')
 stillPrev.className='stillPrev';stillPrev.hidden=true;stillPrev.style.opacity='0'
 still.className='still';canvas.hidden=true
 mini.append(stillPrev,still,canvas)
 let gpu,program,frame=0,started=0,from,to,progress=1,shown=null,prior=null,disabled=false
 let continuous=false,flipFrom=0,flipTo=0,pairKey='',prevAnim=null,inAnim=null
 const buffers=[]
 let locs={}

 function init(){
  gpu=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true})
  if(!gpu){disabled=true;return}
  canvas.addEventListener('webglcontextlost',()=>{disabled=true;finish()})
  program=makeMorphProgram(gpu)
  gpu.useProgram(program);gpu.enable(gpu.DEPTH_TEST)
  for(const k of ['weight','diameter','flipA','flipB','userYaw','userPitch'])locs[k]=gpu.getUniformLocation(program,k)
  for(let i=0;i<2;i++){
   buffers[i]=gpu.createBuffer()
   gpu.bindBuffer(gpu.ARRAY_BUFFER,buffers[i])
   for(let j=0;j<2;j++){
    const slot=2*i+j
    gpu.enableVertexAttribArray(slot)
    gpu.vertexAttribPointer(slot,3,gpu.UNSIGNED_BYTE,true,6,3*j)
   }
  }
 }

 function show(id){
  sprite(still,id)
  mini.classList.toggle('museumArt',still.classList.contains('museumArt'))
  mini.dataset.tile=String(id);mini.dataset.wide=still.dataset.wide||'no'
 }

 function needsFlip(aId,bId){
  const aLeft=typeof aId==='number'&&leftFacingTiles.has(aId)
  const bLeft=typeof bId==='number'&&leftFacingTiles.has(bId)
  return aLeft&&!bLeft?[1,0]:(!aLeft&&bLeft?[0,1]:[0,0])
 }

 function ensureSize(){
  const dim=Math.max(144,Math.min(384,Math.round((mini.offsetWidth||160)*Math.min(2.5,devicePixelRatio*1.6))))
  if(canvas.width!==dim||canvas.height!==dim)canvas.width=canvas.height=dim
  gpu.viewport(0,0,dim,dim)
 }

 function uploadPair(aId,bId,aSurf,bSurf){
  const key=aId+'->'+bId
  if(pairKey===key&&from===aSurf&&to===bSurf)return
  pairKey=key;from=aSurf;to=bSurf
  ;[flipFrom,flipTo]=needsFlip(aId,bId)
  for(let i=0;i<2;i++){
   gpu.bindBuffer(gpu.ARRAY_BUFFER,buffers[i])
   gpu.bufferData(gpu.ARRAY_BUFFER,(i?to:from).points,gpu.DYNAMIC_DRAW)
  }
 }

 function renderFrame(w,opacity=1,stillOpacity=0,yaw=0,pitch=0){
  ensureSize()
  const density=Math.sqrt(interpolate(from.area,to.area,w)/8192)
  gpu.useProgram(program)
  gpu.uniform1f(locs.weight,w)
  gpu.uniform1f(locs.diameter,Math.max(2.3,canvas.width*density*(2.65+.38*Math.sin(Math.PI*w))))
  gpu.uniform1f(locs.flipA,flipFrom)
  gpu.uniform1f(locs.flipB,flipTo)
  gpu.uniform1f(locs.userYaw,yaw)
  gpu.uniform1f(locs.userPitch,pitch)
  gpu.clear(gpu.COLOR_BUFFER_BIT|gpu.DEPTH_BUFFER_BIT)
  gpu.drawArrays(gpu.POINTS,0,8192)
  canvas.hidden=false;canvas.style.opacity=String(opacity)
  still.style.opacity=String(stillOpacity)
 }

 function cancelAnims(){
  if(prevAnim){prevAnim.cancel();prevAnim=null}
  if(inAnim){inAnim.cancel();inAnim=null}
 }

 function finish(){
  cancelAnimationFrame(frame);frame=0;progress=1;continuous=false
  cancelAnims()
  show(shown);still.style.opacity='1';stillPrev.hidden=true;stillPrev.style.opacity='0';canvas.hidden=true
  mini.removeAttribute('data-moving')
 }

 function draw(now){
  const dur=820
  if(reduced.matches||disabled||now-started>=dur){finish();return}
  const u=clamp01((now-started)/dur)
  progress=smooth(0,1,u)
  if(progress>=.5&&still.dataset.tile!==String(shown))show(shown)
  const outAmt=prior===null?0:1-smooth(0,.22,u)
  const inAmt=smooth(.80,1,u)
  const amount=(prior===null?1:smooth(0,.20,u))*(1-inAmt)
  stillPrev.hidden=outAmt<=.005
  stillPrev.style.opacity=String(outAmt)
  renderFrame(progress,amount,inAmt)
  frame=requestAnimationFrame(draw)
 }

 let revision=0
 async function transition(id){
  if(id===shown&&!continuous)return
  const request=++revision
  const previous=shown
  shown=id
  continuous=false
  if(id==null||previous==null||reduced.matches||disabled||document.hidden){
   finish()
   if(!reduced.matches&&previous!==null&&!document.hidden)still.animate([{opacity:.25},{opacity:1}],{duration:260,easing:'ease-out'})
   return
  }
  const prevSync=morphSurfaceCache.getSync(previous)
  const nextSync=morphSurfaceCache.getSync(id)
  if(!prevSync||!nextSync){
   cancelAnimationFrame(frame);frame=0;progress=1;continuous=false
   cancelAnims()
   canvas.hidden=true;mini.removeAttribute('data-moving')
   sprite(stillPrev,previous);stillPrev.hidden=false;stillPrev.style.opacity='1'
   show(id);still.style.opacity='1'
   prevAnim=stillPrev.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.95)'}],{duration:420,easing:'ease-out',fill:'forwards'})
   inAnim=still.animate([{opacity:0,transform:'scale(1.04)'},{opacity:1,transform:'scale(1)'}],{duration:420,easing:'ease-out',fill:'forwards'})
   prevAnim.onfinish=()=>{stillPrev.hidden=true;stillPrev.style.opacity='0';prevAnim=null}
   inAnim.onfinish=()=>{inAnim=null}
   morphSurfaceCache.load(previous);morphSurfaceCache.load(id)
   return
  }
  const prevSurf=prevSync,nextSurf=nextSync
  if(request!==revision)return
  if(!gpu)init()
  if(disabled){finish();return}
  cancelAnims()
  prior=previous
  let startSurf=prevSurf
  if(frame&&progress<1&&from&&to){
   cancelAnimationFrame(frame)
   if(progress>0){
    const pts=new Uint8Array(from.points.length)
    for(let i=0;i<pts.length;i++)pts[i]=Math.round(interpolate(from.points[i],to.points[i],progress))
    startSurf={points:pts,area:interpolate(from.area,to.area,progress)}
    prior=null
   }
  }
  if(prior!==null){sprite(stillPrev,prior);stillPrev.hidden=false;stillPrev.style.opacity='1'}
  else{stillPrev.hidden=true;stillPrev.style.opacity='0'}
  pairKey=''
  uploadPair(previous,id,startSurf,nextSurf)
  mini.dataset.moving='true';started=performance.now();progress=0
  frame=requestAnimationFrame(draw)
 }

 // Keep scrubber-driven portrait switches crisp instead of holding a frozen point-cloud blob.
 function scrub(fromId,toId,rawWeight){
  transition(clamp01(rawWeight)>=0.5?toId:fromId)
 }

 transition.scrub=scrub
 transition.isContinuous=()=>false
 transition.reset=()=>{
  revision++
  cancelAnimationFrame(frame);frame=0;progress=1;continuous=false
  cancelAnims()
  shown=null;prior=null;pairKey=''
  canvas.hidden=true;stillPrev.hidden=true;stillPrev.style.opacity='0';still.style.opacity='1'
  mini.removeAttribute('data-moving')
 }
 return transition
})()

// The studio and globe share the browser's WebGL context budget. Reuse
// one surface across visits and allocate nothing for still-only sessions.
const studioCanvas=document.createElement('canvas')
studioCanvas.width=studioCanvas.height=360
studioCanvas.className='studioCanvas'
studioCanvas.ariaLabel='Interactive 3D lineage morph viewer. Drag to rotate.'
let studioDevice=null
studioCanvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault()
 studioDevice=null
})
function studioGraphics(){
 if(studioDevice)return studioDevice.gpu.isContextLost()?null:studioDevice
 const gpu=studioCanvas.getContext('webgl2',{alpha:true,antialias:true,depth:true})
 if(!gpu||gpu.isContextLost())return null
 const program=makeMorphProgram(gpu)
 gpu.useProgram(program);gpu.enable(gpu.DEPTH_TEST)
 const locs={}
 for(const k of ['weight','diameter','flipA','flipB','userYaw','userPitch'])locs[k]=gpu.getUniformLocation(program,k)
 const buffers=[gpu.createBuffer(),gpu.createBuffer()]
 for(let i=0;i<2;i++){
  gpu.bindBuffer(gpu.ARRAY_BUFFER,buffers[i])
  for(let j=0;j<2;j++){
   const slot=2*i+j
   gpu.enableVertexAttribArray(slot)
   gpu.vertexAttribPointer(slot,3,gpu.UNSIGNED_BYTE,true,6,3*j)
  }
 }
 studioDevice={gpu,program,locs,buffers}
 return studioDevice
}

function createStudioMorph(stageList){
 let yaw=0,pitch=0,pairKey='',curA=null,curB=null,flipA=0,flipB=0,disposed=false
 let pending=0,loaded=null
 async function renderAt(t){
  if(disposed||!stageList.length)return
  const request=++pending
  const maxI=stageList.length-1
  const scaled=clamp01(t)*maxI
  const i=Math.min(maxI-1,Math.max(0,Math.floor(scaled)))
  const w=maxI===0?0:scaled-i
  const a=stageList[i],b=stageList[Math.min(maxI,i+1)]
  const [sa,sb]=await Promise.all([morphSurfaceCache.load(a[1]),morphSurfaceCache.load(b[1])])
  if(disposed||request!==pending||!sa||!sb)return
  const device=studioGraphics()
  if(!device)return
  const {gpu,program,locs,buffers}=device
  const key=a[1]+'->'+b[1]
  if(loaded!==device||pairKey!==key){
   loaded=device
   pairKey=key;curA=sa;curB=sb
   flipA=typeof a[1]==='number'&&leftFacingTiles.has(a[1])?1:0
   flipB=typeof b[1]==='number'&&leftFacingTiles.has(b[1])?1:0
   if(flipA&&flipB){flipA=0;flipB=0}
   for(let k=0;k<2;k++){
    gpu.bindBuffer(gpu.ARRAY_BUFFER,buffers[k])
    gpu.bufferData(gpu.ARRAY_BUFFER,(k?sb:sa).points,gpu.DYNAMIC_DRAW)
   }
  }
  const density=Math.sqrt(interpolate(curA.area,curB.area,w)/8192)
  gpu.viewport(0,0,studioCanvas.width,studioCanvas.height)
  gpu.useProgram(program)
  gpu.uniform1f(locs.weight,w)
  gpu.uniform1f(locs.diameter,Math.max(2.8,studioCanvas.width*density*(2.7+.35*Math.sin(Math.PI*w))))
  gpu.uniform1f(locs.flipA,flipA)
  gpu.uniform1f(locs.flipB,flipB)
  gpu.uniform1f(locs.userYaw,yaw)
  gpu.uniform1f(locs.userPitch,pitch)
  gpu.clear(gpu.COLOR_BUFFER_BIT|gpu.DEPTH_BUFFER_BIT)
  gpu.drawArrays(gpu.POINTS,0,8192)
  return {from:a,to:b,weight:w}
 }
 return {
  renderAt,
  setTilt(y,p){yaw=y;pitch=Math.max(-0.8,Math.min(0.8,p))},
  cancel(){pending++},
  dispose(){disposed=true;loaded=curA=curB=null}
 }
}
