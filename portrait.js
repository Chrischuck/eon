// The card is a static atlas sprite at rest. Reuse a single depth buffer while
// changing forms. A reversal starts from the current interpolated geometry.
const transitionPortrait=(()=>{
 const mini=$('mini'),still=document.createElement('span'),canvas=document.createElement('canvas')
 still.className='still';canvas.hidden=true
 mini.append(still,canvas)
 let gpu,program,frame=0,started=0,from,to,progress=1,shown=null,prior=null,disabled=false
 const decoded=new Map(),buffers=[]
 function surface(id){
  if(!decoded.has(id)){
   const [area,code]=bodySurfaces[id]
   if(decoded.size>=6)decoded.delete(decoded.keys().next().value)
   decoded.set(id,{area,points:code instanceof Uint8Array?code:Uint8Array.fromBase64?Uint8Array.fromBase64(code):Uint8Array.from(atob(code),c=>c.charCodeAt(0))})
  }
  return decoded.get(id)
 }
 function init(){
  gpu=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true})
  if(!gpu){disabled=true;return}
  canvas.addEventListener('webglcontextlost',()=>{disabled=true;finish()})
  program=gpu.createProgram()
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
   uniform float weight, diameter;
   out vec3 color;
   void main(){
    float arc=sin(weight*3.14159265);
    vec3 p=mix(a,b,weight);
    vec3 obj=vec3((p.xy-.5)*vec2(2.,-2.),(p.z-.45)*.36);
    float yaw=arc*.26;
    obj.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*obj.xz;
    float scale=1./(1.-arc*obj.z*.36);
    gl_Position=vec4(obj.xy*scale+vec2(0.,.022*arc),-obj.z,1.);
    gl_PointSize=diameter*scale;
    color=mix(aColor,bColor,weight)*(.98+arc*(.14*p.z-.05));
   }`)
  compile(gpu.FRAGMENT_SHADER,`
   precision highp float;
   in vec3 color;
   out vec4 result;
   void main(){
    if(length(gl_PointCoord-.5)>.5)discard;
    result=vec4(color,1.);
   }`)
  gpu.linkProgram(program)
  if(!gpu.getProgramParameter(program,gpu.LINK_STATUS))throw Error(gpu.getProgramInfoLog(program))
  gpu.useProgram(program);gpu.enable(gpu.DEPTH_TEST)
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
  mini.dataset.tile=String(id);mini.dataset.wide=still.dataset.wide||'no'
 }
 function finish(){
  cancelAnimationFrame(frame);frame=0;progress=1
  show(shown);still.style.opacity='1';canvas.hidden=true
  mini.removeAttribute('data-moving')
 }
 function draw(now){
  if(reduced.matches||disabled||now-started>=720){finish();return}
  const u=clamp01((now-started)/720)
  progress=smooth(0,1,u)
  if(progress>=.5&&still.dataset.tile!==String(shown))show(shown)
  const amount=(prior===null?1:smooth(0,.18,u))*(1-smooth(.82,1,u))
  const density=Math.sqrt(interpolate(from.area,to.area,progress)/8192)
  gpu.uniform1f(gpu.getUniformLocation(program,'weight'),progress)
  gpu.uniform1f(gpu.getUniformLocation(program,'diameter'),Math.max(2,canvas.width*density*(2.15+.55*Math.sin(Math.PI*u))))
  gpu.clear(gpu.COLOR_BUFFER_BIT|gpu.DEPTH_BUFFER_BIT)
  gpu.drawArrays(gpu.POINTS,0,8192)
  canvas.hidden=false;canvas.style.opacity=String(amount)
  still.style.opacity=String(1-amount)
  frame=requestAnimationFrame(draw)
 }
 let revision=0
 return async id=>{
  if(id===shown)return
  const request=++revision
  const previous=shown
  shown=id
  if(window.eonWeb&&typeof id==='number'&&!reduced.matches&&!disabled){
   const target=eonWeb.relief(id)
   if(typeof previous==='number'&&!document.hidden&&(!bodySurfaces[id]||!bodySurfaces[previous])){
    // Keep a slow transfer from replaying a transition after the scrubber moved.
    const loaded=Promise.all([target,eonWeb.relief(previous)])
    const pair=await Promise.race([loaded,new Promise(resolve=>setTimeout(resolve,180))])
    if(request!==revision)return
    if(!pair?.every(Boolean)){finish();return}
   }
  }
  if(typeof id==='string'||typeof previous==='string'||id==null||previous==null||reduced.matches||disabled||document.hidden){
   finish()
   if(!reduced.matches&&previous!==null&&!document.hidden)still.animate([{opacity:.25},{opacity:1}],{duration:240,easing:'ease-out'})
   return
  }
  if(!gpu)init()
  if(disabled){finish();return}
  prior=previous
  if(frame&&progress<1){
   cancelAnimationFrame(frame)
   if(progress===0){from=from||surface(previous)}
   else{
    const points=new Uint8Array(from.points.length)
    for(let i=0;i<points.length;i++)points[i]=Math.round(interpolate(from.points[i],to.points[i],progress))
    from={points,area:interpolate(from.area,to.area,progress)}
    prior=null
   }
  }else from=surface(previous)
  to=surface(id)
  const dim=Math.max(144,Math.min(384,Math.round(mini.offsetWidth*Math.min(2.5,devicePixelRatio*1.6))))
  if(canvas.width!==dim)canvas.width=canvas.height=dim
  gpu.viewport(0,0,dim,dim)
  for(let i=0;i<2;i++){
   gpu.bindBuffer(gpu.ARRAY_BUFFER,buffers[i])
   gpu.bufferData(gpu.ARRAY_BUFFER,(i?to:from).points,gpu.DYNAMIC_DRAW)
  }
  mini.dataset.moving='true';started=performance.now();progress=0
  frame=requestAnimationFrame(draw)
 }
})()
