// Reconstruct spherical land geometry in a separate pass. Each triangle stays
// attached to its plate, including when it crosses a pole or the antimeridian.
function makeContinents(gl){
 // The web build already decodes these arrays. Local HTML stores base64.
 const decode=(data,T)=>{
  if(data instanceof T)return data
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),ch=>ch.charCodeAt(0))
  return new T(bytes.buffer)
 }
 const {ids,ages}=plateData
 const rotations=decode(plateData.poles,Int16Array)
 const points=decode(plateData.points,Int16Array)
 const faces=decode(plateData.indices,Uint32Array)
 const count=faces.length
 const program=gl.createProgram()
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`
 precision highp float;
 layout(location=0) in vec3 base;
 layout(location=1) in vec3 attributes;
 uniform highp sampler2D poles;
 uniform vec2 aim;
 uniform float age, zoom, sampleAt;
 out float depth,coverage;
 out vec3 local;
 void main(){
   int i=int(attributes.x),j=int(sampleAt);
   vec4 a=texelFetch(poles,ivec2(i,j),0),b=texelFetch(poles,ivec2(i,j+1),0);
   vec4 q=normalize(mix(a,b,fract(sampleAt)));
   vec3 u=normalize(base);
   vec3 v=u+2.*cross(q.xyz,cross(q.xyz,u)+q.w*u);
   float f=dot(v.xy,vec2(cos(aim.x),sin(aim.x)));
   float x=dot(v.xy,vec2(-sin(aim.x),cos(aim.x)));
   float y=v.z*cos(aim.y)-f*sin(aim.y);
   depth=v.z*sin(aim.y)+f*cos(aim.y);
   float span=clamp(age*.012,1.5,16.);
   coverage=(1.-smoothstep(attributes.y-span,attributes.y+span,age))*smoothstep(attributes.z-span,attributes.z+span,age);
   local=u;
   gl_Position=vec4(x*zoom/1.16,y*zoom/1.16,0.,1.);
 }`))
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 in float depth,coverage;
 in vec3 local;
 out vec4 color;
 uniform highp sampler2D surface;
 void main(){
   if(depth<0.||coverage<.001)discard;
   vec3 p=normalize(local);
   vec2 uv=vec2(.5+atan(p.y,p.x)/6.283185,.5-asin(clamp(p.z,-1.,1.))/3.141593);
   vec3 tex=textureLod(surface,uv,0.).rgb;
   float relief=clamp(dot(tex,vec3(.4,.52,.08)),.18,.85);
   color=vec4(1.,relief,tex.g,1.)*coverage;
 }`))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
 const u=name=>gl.getUniformLocation(program,name)
 const vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i,3,gl.SHORT,false,12,i*6)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW)
 gl.bindVertexArray(null)
 const poles=gl.createTexture(),land=gl.createTexture(),target=gl.createFramebuffer()
 gl.useProgram(program)
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,poles)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,ids.length,ages.length,0,gl.RGBA,gl.FLOAT,Float32Array.from(rotations,x=>x/32767))
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 gl.uniform1i(u('poles'),3);gl.uniform1i(u('surface'),0)
 gl.useProgram(prog)
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,land)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.uniform1i(uniform('plates'),2)
 let width=0,last=''
 function render(){
  const size=Math.min(2048,Math.round(sphere.width*1.45))
  // A blank pass before 1950 Ma must never replace the 1800 Ma mask
  // during the transition to reconstructed plates.
  const state=[size,age>=1950?0:Math.min(1800,Math.fround(age)),lon,lat,zoom].join('/')
  if(last===state)return
  last=state
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  if(size!==width){
    width=size
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,land)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,width,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,land,0)
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Plate mask unavailable')
  }
  gl.viewport(0,0,width,width)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  if(age>0&&age<1950){
    gl.useProgram(program);gl.bindVertexArray(vao)
    gl.uniform2f(u('aim'),lon*Math.PI/180,lat*Math.PI/180)
    gl.uniform1f(u('zoom'),zoom)
    gl.uniform1f(u('age'),Math.min(age,1800))
    gl.uniform1f(u('sampleAt'),Math.min(ages.length-1.0001,age<=600?age/2:300+(age-600)/5))
    gl.enable(gl.BLEND);gl.blendEquation(gl.MAX)
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)
    gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(prog)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 }
 // Rotate a present-day locality with exactly the plate motion used by the GPU.
 function locate([x,y,id,t,l,b],a){
   const i=ids.indexOf(id)
   if(i<0||a>1800)return [l,b]
   const r=Math.PI/180
   const s=Math.min(ages.length-1.0001,a<=600?a/2:300+(a-600)/5)
   const start=(Math.floor(s)*ids.length+i)*4
   const q=[0,1,2,3].map(n=>interpolate(rotations[start+n],rotations[start+n+ids.length*4],s%1))
   const norm=Math.hypot(...q)
   const [u,v,w,k]=q.map(n=>n/norm)
   const X=Math.cos(x*r)*Math.cos(y*r),Y=Math.sin(x*r)*Math.cos(y*r),Z=Math.sin(y*r)
   const A=v*Z-w*Y+k*X,B=w*X-u*Z+k*Y,C=u*Y-v*X+k*Z
   return [Math.atan2(Y+2*(w*A-u*C),X+2*(v*C-w*B))/r,Math.asin(Math.max(-1,Math.min(1,Z+2*(u*B-v*A))))/r]
 }
 return {render,locate}
}
