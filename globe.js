const engine=new WebAssembly.Instance(new WebAssembly.Module(wasm),{env:{abort(){throw Error('core')}}}).exports
const proj=new Float64Array(engine.memory.buffer,2048,3)
const sphere=document.querySelector('#planet'),sky=document.querySelector('#sky'),overlay=document.querySelector('#pins')
const gl=sphere.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:true})
let age=0,lon=71,lat=30,zoom=1,grid=false,clouds=true,ranges=true,readyMap=false,raf,drag
let hitTargets=[],hoveredHit=null,cloudPhase=0,lastCloudTime=0
function registerHit(t){hitTargets.push(t)}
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
uniform float seq, veil, darkness, habitat, glaciation, snowball, cloudShift, volGlow;
uniform float z,t,showGrid,showCloud;
float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float terrain(vec2 p){
 float f=0.,w=.5;for(int i=0;i<7;i++){f+=w*noise(p);w*=.51;p=mat2(1.7,1.1,-1.1,1.7)*p+3.;}return f;
}
vec3 camera(vec3 h){
 return vec3(h.x,h.y*cos(aim.y)-h.z*sin(aim.y),h.y*sin(aim.y)+h.z*cos(aim.y));
}
// At polar viewing angles adjacent pixels can straddle the longitude wrap.
// Keep mipmap selection local so that no stripe cuts across the polar cap.
vec4 sampleGlobe(highp sampler2D tex,vec2 p){
 vec2 dx=dFdx(p),dy=dFdy(p);
 dx.x-=round(dx.x);
 dy.x-=round(dy.x);
 return textureGrad(tex,p,dx,dy);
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
 vec3 wake=vec3(.93,.29,.045)*exp(-w/(width*2.2))*trail*.38;
 return gas+wake+glow(d,point,.065)*1.7;
}
void main(){
 vec2 d=(uv-.5)*2.32/z;
 float r=length(d);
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
  float rimFade=1.-smoothstep(1.02,1.15,r);
  fire=bolide(d,site.xy+path.xy*(left*.32-left*left*.008),normalize(path.xy),left)*smoothstep(0.,.42,seq)*smoothstep(-.04,.0,-elapsed)*rimFade;
 }
 float fireAlpha=clamp(max(fire.r,max(fire.g,fire.b)),0.,1.);
 float alpha=min(1.,coverage+fireAlpha);
 if(coverage==0.){outColor=vec4(clamp(fire,0.,1.),fireAlpha);return;}
 vec3 v=vec3(d/max(r,1.),sqrt(max(0.,1.-r*r)));
 float y=v.y*cos(aim.y)+v.z*sin(aim.y),zz=v.z*cos(aim.y)-v.y*sin(aim.y);
 vec2 ll=vec2(atan(v.x,zz)+aim.x,asin(clamp(y,-1.,1.)));
 vec2 p=vec2(fract(.5+ll.x/6.283185),.5-ll.y/3.141593);
 vec3 c=sampleGlobe(earth,vec2(.5+ll.x/6.283185,p.y)).rgb;
 if(z>=1.5&&t<8.){
  vec2 gridPos=vec2(p.x,min(p.y,.999999))*vec2(32.,16.);
  ivec2 cell=ivec2(gridPos);
  float layer=round(texelFetch(tileMap,cell,0).r*255.)-1.;
  if(layer>=0.){
   vec2 local=fract(gridPos);
   vec2 atlasUV=(local*512.+4.)/520.;
   vec3 hi=textureLod(details,vec3(atlasUV,layer),0.).rgb;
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
 float waterMask=ocean;
 float landMask=1.-ocean;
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
  // Subtle volcanic fissure glow during End-Permian & End-Triassic eruptions
  rock+=vec3(1.,.26,.04)*volGlow*smoothstep(.71,.81,detail)*smoothstep(.58,.70,h)*.44;
  vec3 sea=mix(vec3(.02,.085,.166),vec3(.08,.33,.42),.22*h+.23*detail+land*.42);
  sea+=vec3(.03,.075,.11)*coast*old;
  if(habitat>.0)sea=mix(sea,vec3(.96,.65,.19),habitat*coast*.76*(1.-shore));
  float blendAge=smoothstep(0.,8.,t);
  c=mix(c,mix(sea,rock,shore),blendAge);
  waterMask=mix(ocean,1.-shore,blendAge);
  landMask=mix(1.-ocean,shore,blendAge);
 }
 // Paleoclimate icehouse & Cryogenian Snowball Earth ice sheets
 if(glaciation>0.01){
  float iceLat=abs(y);
  float iceEdge=mix(.92,.44,glaciation);
  iceEdge=mix(iceEdge,.02,snowball);
  float iceNoise=terrain(vec2(ll.x*2.4,ll.y*3.2)+vec2(4.,1.))*0.24;
  float iceMask=smoothstep(iceEdge-0.14,iceEdge+0.12,iceLat+iceNoise-0.08);
  vec3 iceCol=mix(vec3(.70,.83,.92),vec3(.90,.95,.99),smoothstep(.4,.9,iceMask));
  // Preserve clear continental relief readability beneath Snowball ice
  iceCol*=mix(.72+.28*landMask,1.,1.-snowball);
  float iceStrength=clamp(glaciation*.68+snowball*.18,0.,.78)*(t<0.05?smoothstep(0.,.012,t):1.);
  c=mix(c,iceCol,iceMask*iceStrength);
  waterMask*=1.-iceMask*iceStrength;
 }
 vec4 cl=sampleGlobe(cloud,vec2(fract(p.x+cloudShift),p.y));
 float cloudAmt=showCloud*cl.a*mix(.52,.065,smoothstep(1.05,3.6,z));
 c=mix(c,vec3(.91,.96,1.),cloudAmt);
 vec2 g=abs(fract(ll*1.909859+.5)-.5);
 c+=showGrid*.105*(1.-smoothstep(.0,.0045,min(g.x,g.y)));
 vec3 sunDir=normalize(vec3(-.42,.58,.87));
 float light=dot(v,sunDir);
 // Subtle Blinn-Phong ocean specular glint for crisp 3D depth (no outer halo!)
 vec3 halfV=normalize(sunDir+vec3(0.,0.,1.));
 float spec=pow(max(dot(v,halfV),0.),38.)*waterMask*(1.-cloudAmt)*(1.-darkness*.85)*.22;
 c*=.33+.84*smoothstep(-.35,.9,light);
 c+=vec3(.95,.97,1.)*spec*smoothstep(-.05,.65,light);
 // Soft sunlit surface veil only — leaves the night side and rim crisp without a blue halo.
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
 outColor=vec4(clamp(c*coverage+fire,0.,1.),alpha);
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
  if(typeof playing!=='undefined'&&playing&&!reduced.matches){
   const dt=lastCloudTime?Math.min(100,now-lastCloudTime):16
   cloudPhase=(cloudPhase+dt*0.000008)%1
  }
  lastCloudTime=now
  advanceSpin(now)
  easeView(now)
  surfaceTiles.update()
  continents.render()
  gl.viewport(0,0,sphere.width,sphere.height)
  const skyState=atmosphere(sequence)
  const clState=typeof earthState==='function'?earthState(age):{ice:0,snowball:0}
  const volGlow=reduced.matches?0:Math.max(Math.exp(-Math.abs(age-252)/2.6),Math.exp(-Math.abs(age-201)/2.0))
  for(let [name,value] of Object.entries({
   z:zoom,t:age,showGrid:+grid,showCloud:+clouds,
   veil:skyState.veil,darkness:skyState.darkness,
   habitat:ranges?earlyHabitat(age):0,
   glaciation:clState.ice,snowball:clState.snowball,
   cloudShift:reduced.matches?0:cloudPhase,
   volGlow
  }))gl.uniform1f(uniform(name),value)
  gl.uniform1f(uniform('seq'),reduced.matches&&sequence>=0&&sequence<3.6?-1:sequence)
  gl.uniform2f(uniform('craterLL'),(typeof crater==="undefined"?-75.562605:crater[0])*Math.PI/180,(typeof crater==="undefined"?24.057869:crater[1])*Math.PI/180)
  gl.uniform2f(uniform('aim'),lon*Math.PI/180,lat*Math.PI/180);gl.drawArrays(gl.TRIANGLES,0,3)
  if(typeof current!=="undefined")drawRange()
 })
}
function drawRange(){
 const ctx=overlay.getContext('2d'),size=overlay.width,px=size/overlay.clientWidth
 ctx.clearRect(0,0,size,size)
 hitTargets=[]
 const dot=(x,y)=>{engine.project(x,y,lon,lat);return [size/2+proj[0]*size*zoom/2.32,size/2+proj[1]*size*zoom/2.32,proj[2]]}
 if(sequence>=0&&!reduced.matches)debris(ctx,size,px)
 if(typeof drawPaleoCorridors==='function')drawPaleoCorridors(ctx,size,px,dot)
 if(typeof drawPaleoLakes==='function')drawPaleoLakes(ctx,size,px,dot)
 if(typeof drawLandLabels==='function')drawLandLabels(ctx,size,px,dot)
 if(!ranges)return
 const inDisp=typeof inDispersalWindow==='function'&&!!inDispersalWindow(age)
 if(!observing)drawDispersals(ctx,size,px)
 if(age>0){
  if(!inDisp){
   const spreadSites=typeof activeSpreadSites==='function'?activeSpreadSites(age):[]
   const fossilPoints=!focusSite?.human?visibleSites.map(rec=>dot(rec[0],rec[1])):[]
   const showAreaWash=fossilPoints.length>=2||spreadSites.length>=2
   if(showAreaWash){
    ctx.save()
    ctx.shadowBlur=0
    const washRadius=24*px
    for(const [cx,cy,z] of fossilPoints){
     if(z<0)continue
     const grad=ctx.createRadialGradient(cx,cy,0,cx,cy,washRadius)
     grad.addColorStop(0,'rgba(255,198,92,0.22)')
     grad.addColorStop(1,'rgba(255,180,60,0)')
     ctx.fillStyle=grad
     ctx.beginPath();ctx.arc(cx,cy,washRadius,0,Math.PI*2);ctx.fill()
    }
    for(const [sx,sy] of spreadSites){
     const [cx,cy,z]=dot(sx,sy)
     if(z<0)continue
     const grad=ctx.createRadialGradient(cx,cy,0,cx,cy,washRadius*1.2)
     grad.addColorStop(0,'rgba(255,198,92,0.24)')
     grad.addColorStop(1,'rgba(255,180,60,0)')
     ctx.fillStyle=grad
     ctx.beginPath();ctx.arc(cx,cy,washRadius*1.2,0,Math.PI*2);ctx.fill()
    }
    ctx.restore()
   }
   ctx.shadowColor='#f5aa39';ctx.shadowBlur=6*px;ctx.fillStyle='#ffd377';ctx.strokeStyle='#4b2d09';ctx.lineWidth=px
   if(!focusSite?.human)for(let rec of visibleSites){
    const [x,y,lo,hi,id,taxon,country,formation]=rec
    const [cx,cy,z]=dot(x,y)
    if(z<0)continue
    ctx.beginPath();ctx.arc(cx,cy,4.5*px,0,7);ctx.stroke();ctx.fill()
    const label=taxon||siteGroup||'Fossil record'
    const sub=[formation,country].filter(Boolean).join(' · ')||(lo===hi?short(lo):short(hi)+'–'+short(lo))
    registerHit({x:cx,y:cy,r:11*px,kind:'fossil',title:label,sub,action:()=>{
     const rank=evidence.find(g=>g.name===siteGroup)?.rank||'group'
     const site=typeof fossilSite==='function'&&taxon!=null
      ?fossilSite(rank,siteGroup,rec)
      :{a:(lo+hi)/2,point:[x,y],lo,hi,id,group:siteGroup||'Fossil',name:'PBDB '+id,kind:'Fossil record',source:'pbdb',auto:true}
     inspected=site;setFollowing(false);panTo(x,y);jump(site.a)
    }})
   }
   for(const [sx,sy,name,sub,grp] of spreadSites){
    const [cx,cy,z]=dot(sx,sy)
    if(z<0)continue
    ctx.beginPath();ctx.arc(cx,cy,4.8*px,0,7);ctx.stroke();ctx.fill()
    registerHit({x:cx,y:cy,r:12*px,kind:'spread',title:name,sub:sub||grp,action:()=>{
     setFollowing(false);panTo(sx,sy);$('key').textContent=grp+' · '+name
    }})
   }
   drawFocus(ctx,size,px)
  }
  if(typeof drawDispersalRoutes==='function')drawDispersalRoutes(ctx,size,px,dot)
  if(typeof drawPartnerLayer==='function')drawPartnerLayer(ctx,size,px,dot)
  drawHoverHalo(ctx,px)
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
 // Hide living range zones after an extinct species' extinction date
 if(current.extinct&&age<current.extinct.ageMa-1e-7)return
 const pair=mappedPair()
 if(pair){
  drawPair(ctx,px,dot,pair)
  return
 }
 if(regional){
  drawRegions(ctx,px,dot)
  if(typeof regions!=='undefined')for(const j of [2,3]){
   for(const ix of regional[j]){
    const [name,x,y]=regions[ix],[u,v,z]=dot(x,y)
    if(z<0)continue
    registerHit({x:u,y:v,r:10*px,kind:'region',title:name,sub:j===3?'Introduced region':'Reporting area',action:()=>{
     setFollowing(false);panTo(x,y);$('key').textContent=name+(j===3?' · introduced':' · reporting area')
    }})
   }
  }
 }
 if(mapAt(current))drawLocationRecords(ctx,px,dot,mapAt(current))
 else if(!regional){
  if(relativesByRef.has(current.ref))drawRelativePin(ctx,px,dot,current,true)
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
 if(typeof drawDispersalRoutes==='function')drawDispersalRoutes(ctx,size,px,dot)
 if(typeof drawPartnerLayer==='function')drawPartnerLayer(ctx,size,px,dot)
 drawHoverHalo(ctx,px)
}

function drawHoverHalo(ctx,px){
 if(!hoveredHit)return
 ctx.save()
 ctx.shadowBlur=0
 ctx.strokeStyle=hoveredHit.kind==='partner'?'#9ff0ff':'#fff3d0'
 ctx.lineWidth=1.8*px
 ctx.beginPath();ctx.arc(hoveredHit.x,hoveredHit.y,11*px,0,Math.PI*2);ctx.stroke()
 ctx.restore()
}

function findHit(clientX,clientY){
 if(!overlay.clientWidth||!hitTargets.length)return null
 const rect=overlay.getBoundingClientRect()
 const px=overlay.width/overlay.clientWidth
 const mx=(clientX-rect.left)*px,my=(clientY-rect.top)*px
 let best=null,bestD=Infinity
 for(const t of hitTargets){
  if(t.box&&mx>=t.box[0]&&mx<=t.box[2]&&my>=t.box[1]&&my<=t.box[3])return t
  const d=Math.hypot(mx-t.x,my-t.y)
  if(d<=Math.max(12*px,t.r)&&d<bestD){bestD=d;best=t}
 }
 return best
}

function updateGlobeTip(hit,clientX,clientY){
 const tip=$('globeTip')
 if(!tip)return
 if(!hit||hit.box){tip.hidden=true;overlay.style.cursor=hit?'pointer':'';return}
 const rect=overlay.getBoundingClientRect()
 tip.innerHTML='<strong>'+esc(hit.title)+'</strong>'+(hit.sub?'<small>'+esc(hit.sub)+'</small>':'')
 tip.style.left=Math.max(16,Math.min(rect.width-16,clientX-rect.left))+'px'
 tip.style.top=Math.max(14,clientY-rect.top-14)+'px'
 tip.hidden=false
 overlay.style.cursor='pointer'
}

// Angular velocity in degrees per millisecond. Integrating the exponential
// analytically gives the same glide at 60 Hz and 120 Hz.
const pointers=new Map(),spin={x:0,y:0,at:null},samples=[]
let downPos=null,movedDist=0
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
 if(pointers.size===1){downPos=[e.clientX,e.clientY];movedDist=0;sampleDrag(e.timeStamp)}
}
overlay.onpointerup=overlay.onpointercancel=overlay.onlostpointercapture=e=>{
 if(!pointers.delete(e.pointerId))return
 drag=null
 // Treat short click/tap as direct globe marker picking
 if(!pointers.size&&e.type==='pointerup'&&downPos&&movedDist<5){
  const hit=findHit(e.clientX,e.clientY)
  if(hit){downPos=null;samples.length=0;updateGlobeTip(null,0,0);hit.action();return}
 }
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
 downPos=null;samples.length=0
}
overlay.onpointermove=e=>{
 let p=pointers.get(e.pointerId)
 if(!p){
  if(e.pointerType==='mouse'){
   const hit=findHit(e.clientX,e.clientY)
   if(hit!==hoveredHit){hoveredHit=hit;paint()}
   updateGlobeTip(hit,e.clientX,e.clientY)
  }
  return
 }
 pointers.set(e.pointerId,e)
 if(pointers.size>1){
  const [a,b]=pointers.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  if(drag&&d>0)changeZoom(d/drag)
  drag=d;return
 }
 const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY
 if(!dx&&!dy)return
 movedDist+=Math.hypot(dx,dy)
 if(movedDist<3&&pointers.size===1)return
 if(hoveredHit){hoveredHit=null;updateGlobeTip(null,0,0)}
 if(following)setFollowing(false)
 const s=140/overlay.clientWidth/zoom
 lon-=dx*s;lat=boundLat(lat+dy*s)
 sampleDrag(e.timeStamp);paint()
}
overlay.onpointerleave=()=>{if(hoveredHit){hoveredHit=null;updateGlobeTip(null,0,0);paint()}}
function changeZoom(f){stopSpin();if(typeof manualZoom!=='undefined')manualZoom=true;zoom=Math.max(.7,Math.min(4,zoom*f));paint()}
overlay.onwheel=e=>{e.preventDefault();changeZoom(Math.exp(-e.deltaY*.002))}
document.addEventListener('visibilitychange',stopSpin)
window.addEventListener('blur',stopSpin)
window.addEventListener('resize',fit)
