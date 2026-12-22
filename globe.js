const engine=new WebAssembly.Instance(new WebAssembly.Module(wasm),{env:{abort(){throw Error('core')}}}).exports
const proj=new Float64Array(engine.memory.buffer,2048,3)
const sphere=document.querySelector('#planet'),sky=document.querySelector('#sky'),overlay=document.querySelector('#pins')
const gl=sphere.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true})
let age=0,lon=71,lat=30,zoom=1,grid=false,clouds=true,ranges=true,readyMap=false,raf,drag
function shader(type,code){
 const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+code);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 return s
}
const prog=gl.createProgram()
gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`))
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform highp sampler2D earth,cloud,plates,tileMap;
uniform highp sampler2DArray details;
uniform vec2 aim,craterLL;
uniform float seq, veil, darkness, habitat;
uniform float z,t,showGrid,showCloud;
float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float terrain(vec2 p){
 float f=0.,w=.5;for(int i=0;i<7;i++){f+=w*noise(p);w*=.51;p=mat2(1.7,1.1,-1.1,1.7)*p+3.;}return f;
}
// World-space unit vector to crater and two local tangent vectors in view space.
vec3 camera(vec3 h){
 return vec3(h.x,h.y*cos(aim.y)-h.z*sin(aim.y),h.y*sin(aim.y)+h.z*cos(aim.y));
}
vec3 glow(vec2 d, vec2 center,float size){
 float r=length(d-center)/size;
 return vec3(1.,.34,.045)*exp(-r*1.6)+vec3(1.,.87,.6)*exp(-r*r*9.);
}
vec3 bolide(vec2 d,vec2 point,vec2 direction,float left){
 vec2 q=d-point;
 float u=dot(q,direction),w=abs(dot(q,vec2(-direction.y,direction.x)));
 float width=.008+max(0.,u)*.105;
 float turbulent=noise(q*88.+vec2(left*7.,left*3.));
 float trail=smoothstep(-.012,.025,u)*exp(-u*6.5);
 vec3 hot=mix(vec3(1.,.19,.018),vec3(1.,.82,.39),exp(-w*2./width));
 vec3 gas=hot*trail*exp(-w*w/(width*width))*(.9+turbulent);
 vec3 wake=vec3(.93,.29,.045)*exp(-w/(width*3.))*trail*.45;
 return gas+wake+glow(d,point,.065)*1.7;
}
void main(){
 vec2 d=(uv-.5)*2.32/z;
 float r=length(d);
 // Antialias the surface itself. Only the meteor emits light beyond it.
 float edge=.6*fwidth(r);
 float coverage=1.-smoothstep(1.-edge,1.+edge,r);
 vec3 airColor=mix(vec3(.72,.77,.8),vec3(.87,.55,.31),smoothstep(2000.,3500.,t));
 float dl=craterLL.x-aim.x,ca=cos(craterLL.y),sa=sin(craterLL.y);
 vec3 site=camera(vec3(sin(dl)*ca,sa,cos(dl)*ca));
 vec3 east=camera(vec3(cos(dl),0.,-sin(dl)));
 vec3 north=camera(vec3(-sa*sin(dl),ca,-sa*cos(dl)));
 vec3 path=normalize(1.13*site+.5*(east+north));
 float elapsed=seq-2.8;
 float haze=veil;
 float peak=exp(-max(0.,elapsed)*2.9)*step(0.,elapsed);
 float cold=exp(-abs(t-444.)/2.8);
 float warm=max(exp(-abs(t-252.)/2.),exp(-abs(t-201.)/1.8));
 airColor=mix(airColor,vec3(.81,.88,.93),cold);
 airColor=mix(airColor,vec3(.94,.47,.19),warm*.75);
 airColor=mix(airColor,vec3(.76,.52,.35),haze);
 vec3 fire=vec3(0.);
 if(seq>=0.&&elapsed<.04&&site.z>0.){
  float left=max(0.,-elapsed);
  fire=bolide(d,site.xy+path.xy*(left*.32-left*left*.008),normalize(path.xy),left)*smoothstep(0.,.42,seq)*smoothstep(-.04,.0,-elapsed);
 }
 float alpha=min(1.,coverage+max(fire.r,max(fire.g,fire.b)));
 if(coverage==0.){outColor=vec4(fire/max(alpha,.000001),alpha);return;}
 vec3 v=vec3(d/max(r,1.),sqrt(max(0.,1.-r*r)));
 float y=v.y*cos(aim.y)+v.z*sin(aim.y),zz=v.z*cos(aim.y)-v.y*sin(aim.y);
 vec2 ll=vec2(atan(v.x,zz)+aim.x,asin(clamp(y,-1.,1.)));
 vec2 p=vec2(fract(.5+ll.x/6.283185),.5-ll.y/3.141593);
 // Leave longitude continuous across the date line for correct derivatives.
 vec3 c=texture(earth,vec2(.5+ll.x/6.283185,p.y)).rgb;
 if(z>=1.5&&t<8.){
  vec2 gridPos=vec2(p.x,min(p.y,.999999))*vec2(32.,16.);
  ivec2 cell=ivec2(gridPos);
  float layer=round(texelFetch(tileMap,cell,0).r*255.)-1.;
  if(layer>=0.){
   vec2 local=fract(gridPos);
   vec2 atlasUV=(local*512.+4.)/520.;
   vec3 hi=textureLod(details,vec3(atlasUV,layer),0.).rgb;
   // Feather only when the adjacent tile is still at the base resolution.
   vec2 edge=min(local,1.-local);
   float blend=1.;
   if(min(edge.x,edge.y)<.045){
    ivec2 dir=ivec2(sign(local-.5));
    if(texelFetch(tileMap,ivec2((cell.x+dir.x+32)%32,cell.y),0).r==0.)blend*=smoothstep(0.,.045,edge.x);
    if(texelFetch(tileMap,ivec2(cell.x,clamp(cell.y+dir.y,0,15)),0).r==0.)blend*=smoothstep(0.,.045,edge.y);
   }
   c=mix(c,hi,blend*smoothstep(1.5,2.7,z));
  }
 }
 float ocean=1.-smoothstep(-.025,.075,c.r-c.b);
 ocean*=smoothstep(.015,.12,c.b-c.r);
 c=mix(c*vec3(1.08,1.09,1.02),vec3(.018,.115,.218)+c*vec3(.52,.66,.61),ocean);
 if(t>0.){
  vec3 normal=vec3(cos(ll.x)*cos(ll.y),sin(ll.x)*cos(ll.y),sin(ll.y));
  vec2 f=vec2(6.,7.)+normal.xz*3.8+max(0.,t-1800.)*.00036;

  float h=terrain(f),detail=terrain(f*12.);
  vec2 px=mix(.48,.24,smoothstep(1.,3.,z))/vec2(textureSize(plates,0));
  vec3 mask=.25*(texture(plates,uv+px).rgb+texture(plates,uv-px).rgb+texture(plates,uv+vec2(px.x,-px.y)).rgb+texture(plates,uv+vec2(-px.x,px.y)).rgb);
  float land=mask.r;
  if(t>1800.){
    float g=terrain(normal.yz*4.8+normal.xy*1.6+vec2(t,-t)*.00036);
    h=mix(h,g,smoothstep(1800.,1940.,t)*(.5+.36*normal.y));
  }
  float old=smoothstep(1800.,1950.,t);
  land=mix(land,smoothstep(.54,.57,h),old);
  detail=mix(mask.g*.87+.13*detail,detail,old);
  float coast=1.-smoothstep(.012,.057,abs(h-.545));
  float shore=smoothstep(.05,.95,land);
  vec3 sand=mix(vec3(.24,.22,.17),vec3(.79,.63,.42),h);
  vec3 rock=mix(sand,vec3(.14,.3,.19),smoothstep(.4,.65,h)*(1.-smoothstep(320.,470.,t)));
  rock*=.64+detail*.99;
  rock+=vec3(1.,.22,.03)*old*smoothstep(.73,.8,detail)*smoothstep(.62,.7,h);
  vec3 sea=mix(vec3(.02,.085,.166),vec3(.08,.33,.42),.22*h+.23*detail+land*.42);
  sea+=vec3(.03,.075,.11)*coast*old;
  if(habitat>.0)sea=mix(sea,vec3(.96,.65,.19),habitat*coast*.76*(1.-shore));
  c=mix(c,mix(sea,rock,shore),smoothstep(0.,8.,t));
 }
 vec4 cl=texture(cloud,p);
 c=mix(c,vec3(.91,.96,1.),showCloud*cl.a*mix(.52,.065,smoothstep(1.05,3.6,z)));
 vec2 g=abs(fract(ll*1.909859+.5)-.5);
 c+=showGrid*.105*(1.-smoothstep(.0,.0045,min(g.x,g.y)));
 float light=dot(v,normalize(vec3(-.42,.58,.87)));
 c*=.33+.84*smoothstep(-.35,.9,light);
 // A soft veil on the sunlit surface leaves the night side in shadow.
 float scatter=.13*smoothstep(.32,.96,r)*smoothstep(.0,.75,light);
 c=mix(c,airColor,scatter);
 c=mix(c,c*vec3(.78,.94,1.2)+.15*smoothstep(.69,.92,abs(y)),cold);
 c=mix(c,c*vec3(1.17,.87,.74)+vec3(.08,.025,.0),warm);
 c=mix(c,c*vec3(.67,.98,.79),exp(-abs(t-372.)/2.));
 if(seq>=0.&&elapsed>=0.){
   float arc=acos(clamp(dot(v,site),-1.,1.));
   float field=terrain(p*vec2(25.,14.)+vec2(.06,-.01)*elapsed);
   float front=elapsed*.64;
   float ring=exp(-abs(arc-front)*54.)*exp(-elapsed*1.4);
   float ash=(1.-smoothstep(front-.22,front+.2,arc+.33*(field-.5)))*smoothstep(.15,2.,elapsed);
   vec3 smoke=mix(vec3(.28,.23,.17),vec3(.89,.69,.50),field);
   c=mix(c,smoke*(.55+.40*light),ash*.29*haze);
   c=mix(c,c*vec3(.55,.58,.67)+vec3(.022,.023,.028),darkness);
   c+=glow(d,site.xy,.23+elapsed*.1)*peak*3.*step(0.,site.z);
   c+=vec3(1.,.49,.12)*(ring+2.*exp(-arc*12.)*exp(-elapsed*.6));
   c+=vec3(1.,.83,.52)*peak*.37;
 }
 outColor=vec4((c*coverage+fire)/alpha,alpha);
}`))
gl.linkProgram(prog);gl.useProgram(prog)
const uniform=name=>gl.getUniformLocation(prog,name)
if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
const continents=makeContinents(gl)
const surfaceTiles=createSurfaceTiles(gl,uniform)
Promise.all(textures.map(async(src,i)=>{
 const img=new Image();img.src=src;await img.decode()
 gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.uniform1i(uniform(['earth','cloud','plates'][i]),i)
})).then(()=>{readyMap=true;if(document.readyState!=='loading')paint()})
function fit(){
 const scale=Math.min(devicePixelRatio,2)
 for(let el of [sphere,overlay,sky]){
   el.width=Math.round(el.clientWidth*scale);el.height=Math.round(el.clientHeight*scale)
 }
 let ctx=sky.getContext('2d'),seed=702
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let j=0;j<sky.width*sky.height/1300;j++){
   ctx.fillStyle='rgba(210,228,255,'+(.08+random()**3*.6)+')'
   ctx.beginPath();ctx.arc(random()*sky.width,random()*sky.height,(.2+random()**4*.85)*scale,0,7);ctx.fill()
 }
 paint()
}
function paint(){
 if(raf)return
 raf=requestAnimationFrame(now=>{
  raf=0;if(!readyMap)return
  advanceSpin(now)
  easeView(now)
  surfaceTiles.update()
  continents.render()
  gl.viewport(0,0,sphere.width,sphere.height)
  const skyState=atmosphere(sequence)
  for(let [name,value] of Object.entries({z:zoom,t:age,showGrid:+grid,showCloud:+clouds,veil:skyState.veil,darkness:skyState.darkness,habitat:ranges?earlyHabitat(age):0}))gl.uniform1f(uniform(name),value)
  gl.uniform1f(uniform('seq'),reduced.matches&&sequence>=0&&sequence<3.6?-1:sequence)
  gl.uniform2f(uniform('craterLL'),(typeof crater==="undefined"?-75.562605:crater[0])*Math.PI/180,(typeof crater==="undefined"?24.057869:crater[1])*Math.PI/180)
  gl.uniform2f(uniform('aim'),lon*Math.PI/180,lat*Math.PI/180);gl.drawArrays(gl.TRIANGLES,0,3)
  if(typeof current!=="undefined")drawRange()
 })
}
function drawRange(){
 const ctx=overlay.getContext('2d'),size=overlay.width,px=size/overlay.clientWidth
 ctx.clearRect(0,0,size,size)
 if(sequence>=0&&!reduced.matches)debris(ctx,size,px)
 if(!ranges)return
 if(!observing)drawDispersals(ctx,size,px)
 const dot=(x,y)=>{engine.project(x,y,lon,lat);return [size/2+proj[0]*size*zoom/2.32,size/2+proj[1]*size*zoom/2.32,proj[2]]}
 if(age>0){
   ctx.shadowColor='#f5aa39';ctx.shadowBlur=6*px;ctx.fillStyle='#ffd377';ctx.strokeStyle='#4b2d09';ctx.lineWidth=px
   if(sequence<0&&!focusSite?.human)for(let [x,y] of visibleSites){
    const [cx,cy,z]=dot(x,y)
    if(z<0)continue
    ctx.beginPath();ctx.arc(cx,cy,4.5*px,0,7);ctx.stroke();ctx.fill()
   }
   drawFocus(ctx,size,px)
   return
 }
 if(observing===true){
  ctx.fillStyle='#ffcd69';ctx.strokeStyle='#633909';ctx.lineWidth=.8*px
  for(let [x,y,first] of observations[current.ref][1]){
    if(first>year)break
    const [u,v,z]=dot(x,y)
    if(z<0)continue
    ctx.beginPath();ctx.arc(u,v,(first===year?5:2.8)*px,0,7);ctx.fill();ctx.stroke()
  }
  return
 }
 if(regional)return drawRegions(ctx,px,dot)
 for(let [x,y,w,h] of current.zones||[]){
   const [cx,cy,vis]=dot(x,y);if(vis<.05)continue
   ctx.save();ctx.strokeStyle='#ffce70';ctx.lineWidth=px*1.3;ctx.fillStyle='#ffb63860';ctx.shadowColor='#ffac27';ctx.shadowBlur=px*9;ctx.beginPath()
   for(let i=0;i<=64;i++){
     const a=i*Math.PI/32,d=1+.1*Math.sin(5*a+x)+.12*Math.cos(3*a+y)
     const [u,v]=dot(x+w*d*Math.cos(a),y+h*d*Math.sin(a))
     ctx.lineTo(u,v)
   }
   ctx.closePath();ctx.fill();ctx.stroke()
   ctx.beginPath();ctx.arc(cx,cy,9*px,0,7);ctx.strokeStyle='#ffe497bb';ctx.stroke()
   ctx.beginPath();ctx.arc(cx,cy,4*px,0,7);ctx.fillStyle='#fff3c6';ctx.fill();ctx.restore()
 }
}
// Angular velocity in degrees per millisecond. Integrating the exponential
// analytically gives the same glide at 60 Hz and 120 Hz.
const pointers=new Map(),spin={x:0,y:0,at:null},samples=[]
const boundLat=y=>Math.max(-89,Math.min(89,y))
function stopSpin(){
 spin.at=null;spin.x=spin.y=0;samples.length=0
}
function advanceSpin(now){
 if(spin.at==null)return
 if(following||pointers.size||document.hidden||reduced.matches){stopSpin();return}
 const dt=Math.max(0,now-spin.at),tau=710,decay=Math.exp(-dt/tau)
 spin.at=now
 lon+=spin.x*tau*(1-decay)
 lat=boundLat(lat+spin.y*tau*(1-decay))
 spin.x*=decay;spin.y*=decay
 if(Math.abs(lat)>=89)spin.y=0
 if(Math.hypot(spin.x,spin.y)*zoom<.001){stopSpin();return}
 paint()
}
function sampleDrag(t){
 samples.push([t,lon,lat])
 while(samples.length>2&&t-samples[1][0]>95)samples.shift()
}
overlay.onpointerdown=e=>{
 if(e.pointerType==='mouse'&&e.button!==0)return
 stopSpin()
 overlay.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);drag=null
 if(pointers.size===1)sampleDrag(e.timeStamp)
}
overlay.onpointerup=overlay.onpointercancel=overlay.onlostpointercapture=e=>{
 if(!pointers.delete(e.pointerId))return
 drag=null
 const a=samples[0],b=samples.at(-1)
 if(!pointers.size&&e.type==='pointerup'&&!following&&!reduced.matches&&samples.length>1&&e.timeStamp-b[0]<95){
  const ms=Math.max(16,e.timeStamp-a[0])
  const dx=b[1]-a[1],dy=b[2]-a[2],speed=Math.hypot(dx,dy)/ms
  if(speed*zoom>.024){
   const factor=Math.min(1,.36/(speed*zoom))/ms
   spin.x=dx*factor;spin.y=dy*factor;spin.at=performance.now()
   paint()
  }
 }
 samples.length=0
}
overlay.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p)return
 pointers.set(e.pointerId,e)
 if(pointers.size>1){
  const [a,b]=pointers.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  if(drag&&d>0)changeZoom(d/drag)
  drag=d;return
 }
 const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY
 if(!dx&&!dy)return
 if(following)setFollowing(false)
 const s=140/overlay.clientWidth/zoom
 lon-=dx*s;lat=boundLat(lat+dy*s)
 sampleDrag(e.timeStamp);paint()
}
function changeZoom(f){stopSpin();zoom=Math.max(.7,Math.min(4,zoom*f));paint()}
overlay.onwheel=e=>{e.preventDefault();changeZoom(Math.exp(-e.deltaY*.002))}
document.addEventListener('visibilitychange',stopSpin)
window.addEventListener('blur',stopSpin)
window.addEventListener('resize',fit)
