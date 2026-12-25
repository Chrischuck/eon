// Some prints use a field of grey or ochre ink as their background. The
// pale gills and stems can be lighter than the surrounding paper or darker.
// Trace the nearest continuous edge to a loose, closed outline drawn once
// during review. Only alpha changes here. Colors come from the original.
import assert from 'node:assert/strict'

function samplePath(points){
 const path=[]
 for(let i=0;i<points.length;i++){
  const [x,y]=points[i],[u,v]=points[(i+1)%points.length]
  const steps=Math.ceil(Math.hypot(u-x,v-y)/1.2)
  for(let k=0;k<steps;k++)path.push([x+(u-x)*k/steps,y+(v-y)*k/steps])
 }
 assert.ok(path.length>30,'Contour too small')
 // A short chord stabilizes the normal at abrupt changes in direction.
 const n=path.length
 return path.map(([x,y],i)=>{
  const a=path[(i+n-4)%n],b=path[(i+4)%n]
  const dx=b[0]-a[0],dy=b[1]-a[1],s=Math.hypot(dx,dy)
  assert.ok(s>.01,'Folded contour')
  return [x,y,-dy/s,dx/s]
 })
}

function gradient(pixels,w,h){
 function sample(x,y,k){
  const u=Math.min(w-1.001,Math.max(0,x-.5)),v=Math.min(h-1.001,Math.max(0,y-.5))
  const a=Math.floor(u),b=Math.floor(v),i=(b*w+a)*4+k
  const fx=u-a,fy=v-b,j=i+w*4
  return (pixels[i]*(1-fx)+pixels[i+4]*fx)*(1-fy)+(pixels[j]*(1-fx)+pixels[j+4]*fx)*fy
 }
 return (x,y,nx,ny)=>{
  // Average across adjacent cross-sections to suppress speckles and grain.
  let energy=0
  for(let k=0;k<3;k++){
   let s=0
   for(let t=-1;t<=1;t++){
    const a=x-ny*t,b=y+nx*t
    s+=sample(a+nx*1.35,b+ny*1.35,k)-sample(a-nx*1.35,b-ny*1.35,k)
   }
   energy+=s*s
  }
  const g=Math.sqrt(energy/27)
  return g/(g+31)
 }
}

function followEdges(path,radius,gradientAt,inset){
 const m=2*radius+1,n=path.length,energy=new Float32Array(m*n)
 for(let i=0;i<n;i++){
  const [x,y,nx,ny]=path[i]
  for(let j=0;j<m;j++){
   const d=j-radius
   energy[i*m+j]=.24*(d/radius)**2-gradientAt(x+d*nx,y+d*ny,nx,ny)
  }
 }
 // Choose offsets together. A strong gill running into the cap edge should
 // not pull one isolated point away from the outline. Warm up for one lap
 // and enforce the same start and end offset on the second pass.
 const parent=new Uint8Array(m*n)
 let before=new Float64Array(m),after=new Float64Array(m)
 function best(){
  let b=0
  for(let j=1;j<m;j++)if(before[j]<before[b])b=j
  return b
 }
 let seam
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<n;i++){
   for(let j=0;j<m;j++){
    let cost=Infinity,source=0
    for(let k=Math.max(0,j-2);k<=Math.min(j+2,m-1);k++){
     const candidate=before[k]+.062*(j-k)**2
     if(candidate<cost){cost=candidate;source=k}
    }
    after[j]=cost+energy[i*m+j]
    parent[i*m+j]=source
   }
   const swap=before;before=after;after=swap
  }
  if(pass===0){
   seam=best()
   before.fill(Infinity)
   before[seam]=0
  }
 }
 const offsets=new Int16Array(n)
 for(let i=n-1,j=seam;i>=0;i--){
  offsets[i]=j-radius
  j=parent[i*m+j]
 }
 return path.map(([x,y,nx,ny],i)=>{
  const shift=(offsets[(i+n-1)%n]+2*offsets[i]+offsets[(i+1)%n])/4+inset
  return [x+shift*nx,y+shift*ny]
 })
}

// A scanline fill with four subpixel samples vertically and horizontal
// fractional coverage keeps narrow rims smooth at both gallery sizes.
function fill(path,w,h){
 const rows=Array.from({length:h*4},()=>[])
 let [a,b]=path.at(-1)
 for(const [u,v] of path){
  const top=Math.max(0,Math.ceil(Math.min(b,v)*4-.5))
  const bottom=Math.min(h*4,Math.ceil(Math.max(b,v)*4-.5))
  for(let i=top;i<bottom;i++)rows[i].push(a+(u-a)*((i+.5)/4-b)/(v-b))
  a=u;b=v
 }
 const coverage=new Float32Array(w*h),matte=new Uint8Array(w*h)
 let l=w,r=-1,t=h,bottom=-1
 for(let i=0;i<rows.length;i++){
  const y=i>>2,row=rows[i].sort((a,b)=>a-b)
  assert.equal(row.length%2,0,'Contour is open')
  for(let j=0;j<row.length;j+=2){
   const x0=Math.max(0,row[j]),x1=Math.min(w,row[j+1])
   for(let x=Math.floor(x0);x<x1;x++){
    coverage[y*w+x]+=Math.min(x+1,x1)-Math.max(x,x0)
    if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>bottom)bottom=y
   }
  }
 }
 for(let i=0;i<matte.length;i++)matte[i]=Math.min(255,Math.round(coverage[i]*63.75))
 return {matte,l,r,t,b:bottom}
}

function boundary(px,w,h,guide,tight,opening){
 assert.ok(Array.isArray(guide)&&guide.length>=3&&guide.every(p=>
  p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)),'Invalid contour')
 const points=guide.map(([x,y])=>[x*w,y*h])
 const winding=points.reduce((sum,[x,y],i)=>{
  const [u,v]=points[(i+1)%points.length]
  return sum+x*v-y*u
 },0)
 if(winding<0)points.reverse()
 // A fine tail can be narrower than the default search window. For a
 // tightly drawn guide, avoid snapping both sides onto the stronger edge.
 const radius=tight?Math.max(1,Math.round(w*.0035)):Math.max(4,Math.min(24,Math.round(w*.016)))
 const gradientAt=gradient(px,w,h)
 const inset=tight?.12:.32
 const samples=samplePath(points),path=followEdges(samples,radius,gradientAt,opening?-inset:inset)
 // A guide from another edition must not cut a silhouette from empty
 // paper. Require sustained contrast along the selected boundary.
 let supported=0
 for(let i=0;i<path.length;i++){
  const [x,y]=path[i],[,,nx,ny]=samples[i]
  if(gradientAt(x,y,nx,ny)>.25)supported++
 }
 assert.ok(supported>path.length*.65,'Insufficient edge contrast for guide')
 return fill(path,w,h)
}

// A closed space between stems or legs can have exactly the same tone
// as a highlight. Remove it only when its own outline has been reviewed.
export function traceSpecimen(px,w,h,guide,tight=false,openings=[]){
 const result=boundary(px,w,h,guide,tight,false)
 assert.ok(Array.isArray(openings)&&openings.length<=12,'Invalid openings')
 if(!openings.length)return result
 const {matte}=result
 let area=0,removed=0
 for(const a of matte)area+=a
 for(const loop of openings){
  const hole=boundary(px,w,h,loop,true,true)
  let overlap=0,total=0
  for(let y=hole.t;y<=hole.b;y++)for(let x=hole.l;x<=hole.r;x++){
   const i=y*w+x,alpha=hole.matte[i]
   if(!alpha)continue
   const cut=Math.round(matte[i]*alpha/255)
   matte[i]-=cut
   total+=alpha
   overlap+=cut
  }
  assert.ok(total>255*9&&overlap>=total*.995,'Opening crosses the outline or another opening')
  removed+=overlap
 }
 assert.ok(removed<area*.6,'Openings cover most of the subject')
 return result
}
