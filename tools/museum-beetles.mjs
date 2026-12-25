// The insects in the Reitter and Seitz volumes share sheets with small line
// drawings, letters, scale indicators and other species. Keep the ink
// connected to the chosen specimen, including very narrow antennae.
import assert from 'node:assert/strict'

function percentile(bins,count){
 let i=0
 while(i<255&&count>bins[i])count-=bins[i++]
 return i
}

export function beetleContrast(px,quantile=.72,lower=160){
 const size=px.length/4
 const hist=Array.from({length:3},()=>new Uint32Array(256))
 for(let j=0;j<px.length;j+=4){
  hist[0][px[j]]++;hist[1][px[j+1]]++;hist[2][px[j+2]]++
 }
 const paper=hist.map(bins=>percentile(bins,Math.ceil(size*quantile)))
 const [r,g,b]=paper
 assert.ok(Math.min(r,g,b)>lower,'Dark insect sheet')
 const ink=new Uint8Array(size)
 for(let i=0,j=0;i<size;i++,j+=4)
  ink[i]=Math.max(0,r-px[j],g-px[j+1],b-px[j+2])
 return {paper,ink}
}

// The binding can cast a gradient across a two-page spread. Estimate
// the paper on an even grid. Median slopes ignore tiles filled by wings.
// Use this only to isolate ink. Never recolor the interior of a specimen.
export function shadedPrint(px,w,h){
 assert.ok(px.length===w*h*4&&w>=20&&h>=20)
 const n=10,step=Math.max(1,Math.floor(Math.min(w,h)/620))
 const tiles=[]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const bins=Array.from({length:3},()=>new Uint32Array(256))
  let count=0
  for(let v=Math.floor(y*h/n);v<Math.floor((y+1)*h/n);v+=step){
   for(let u=Math.floor(x*w/n);u<Math.floor((x+1)*w/n);u+=step){
    const i=(v*w+u)*4
    for(let k=0;k<3;k++)bins[k][px[i+k]]++
    count++
   }
  }
  tiles.push(bins.map(b=>percentile(b,Math.ceil(count*.93))))
 }
 const quantile=(a,q)=>a.sort((l,r)=>l-r)[Math.floor(q*a.length)]
 const plane=[0,1,2].map(k=>{
  function slope(stride){
   const slopes=[]
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const at=y*(stride===1?n:1)+x*stride
    for(let j=x+3;j<n;j++){
     const a=tiles[at][k],b=tiles[at+(j-x)*stride][k]
     if(Math.min(a,b)>105)slopes.push((b-a)*n/(j-x))
    }
   }
   const mid=slopes.length?quantile(slopes,.5):0
   return Math.max(-110,Math.min(110,mid))
  }
  const dx=slope(1),dy=slope(n)
  const base=quantile(tiles.map((p,i)=>p[k]-((i%n+.5)*dx+(Math.floor(i/n)+.5)*dy)/n),.64)
  return [base,dx/w,dy/h]
 })
 const [r,g,b]=plane
 const ink=new Uint8Array(w*h)
 const paper=plane.map(([a,x,y])=>Math.min(255,a+x*w/2+y*h/2))
 assert.ok(Math.min(...paper)>105,'Dark insect sheet')
 for(let y=0,i=0;y<h;y++){
  const red=r[0]+r[2]*y,green=g[0]+g[2]*y,blue=b[0]+b[2]*y
  for(let x=0;x<w;x++,i++){
   const j=i*4
   ink[i]=Math.round(Math.max(0,Math.min(255,red+r[1]*x)-px[j],Math.min(255,green+g[1]*x)-px[j+1],Math.min(255,blue+b[1]*x)-px[j+2]))
  }
 }
 return {ink,plane,paper}
}

// Return components in scan order. Do not join the right end of a row
// to the left end of the following row.
export function beetleGroups(ink,w,h,level,minimum,gap=1){
 const seen=new Uint8Array(w*h),queue=new Uint32Array(w*h),groups=[]
 for(let at=0;at<ink.length;at++){
  if(ink[at]<level||seen[at])continue
  let left=w,right=-1,top=h,bottom=-1,sx=0,sy=0,mass=0,count=1
  seen[at]=1;queue[0]=at
  for(let head=0;head<count;head++){
   const p=queue[head],x=p%w,y=(p-x)/w
   if(x<left)left=x
   if(x>right)right=x
   if(y<top)top=y
   if(y>bottom)bottom=y
   sx+=x*ink[p];sy+=y*ink[p];mass+=ink[p]
   const first=Math.max(x-gap,0),last=Math.min(x+gap,w-1)
   for(let v=Math.max(y-gap,0);v<=Math.min(y+gap,h-1);v++)
    for(let a=v*w+first,b=v*w+last;a<=b;a++){
     if(ink[a]<level||seen[a])continue
     seen[a]=1
     queue[count++]=a
    }
  }
  if(count>=minimum)groups.push({left,right,top,bottom,mass,x:sx/mass,y:sy/mass,pixels:queue.slice(0,count)})
 }
 return groups
}

export const beetleSettings=new Map([
])

// Some engravings show antennal segments separated by more than one
// line width of bare paper. A wider flood fill would also pick up the
// feet of the insect above. Only admit existing ink near a reviewed path.
export function strokeGuide(guide){
 const points=guide.slice(1)
 assert.ok(guide[0]==='stroke'&&points.length>=4&&points.length<=16&&points.length%2===0
  &&points.every(n=>Number.isFinite(n)&&n>0&&n<1),'Invalid stroke guide')
 return points
}

function keepStroke(ink,alpha,w,h,level,group,guide){
 const side=Math.min(w,h),radius=Math.max(2,Math.round(side*.011))
 const points=guide.map((n,i)=>Math.floor(n*(i%2?h:w)))
 const source=Math.max(15,Math.ceil(level*.72))
 let length=0,found=0,blank=0,added=0
 for(let k=2;k<points.length;k+=2){
  const x0=points[k-2],y0=points[k-1],dx=points[k]-x0,dy=points[k+1]-y0
  const steps=Math.ceil(Math.hypot(dx,dy))
  assert.ok(steps&&length+steps<=side*.55,'Recheck stroke length')
  for(let j=k===2?0:1;j<=steps;j++){
   const x=Math.round(x0+dx*j/steps),y=Math.round(y0+dy*j/steps)
   assert.ok(x-radius>1&&y-radius>1&&x+radius<w-2&&y+radius<h-2,'Stroke touches crop edge')
   let supported=false,attached=false
   for(let v=y-radius;v<=y+radius;v++)for(let u=x-radius;u<=x+radius;u++){
    if((u-x)**2+(v-y)**2>radius*radius)continue
    const p=v*w+u
    if(ink[p]<source)continue
    supported=true
    if(alpha[p]===255)attached=true
    if(alpha[p])continue
    alpha[p]=192
    group.left=Math.min(group.left,u)
    group.right=Math.max(group.right,u)
    group.top=Math.min(group.top,v)
    group.bottom=Math.max(group.bottom,v)
    added++
   }
   if(!length)assert.ok(attached,'Stroke must start on the original specimen')
   length++
   if(supported){found++;blank=0}
   else assert.ok(++blank<=4*radius,'Recheck stroke across open paper')
  }
 }
 assert.ok(found>=length*.65&&added,'Recheck segmented ink')
}

function beetleStencil(px,w,h,slug){
 const [level,gap,...cuts]=beetleSettings.get(slug)??[31,2]
 const wings=slug?.includes('-seitz-')
 const shaded=wings&&cuts[0]==='shaded'
 if(shaded)cuts.shift()
 const {ink,plane,paper}=shaded?shadedPrint(px,w,h):wings?beetleContrast(px,.893,105):beetleContrast(px)
 // A weevil's antennae and legs may enclose a large patch of paper
 // right next to its head. Keep those gaps open on reviewed figures.
 const open=cuts[0]==='open'
 if(open){
  cuts.shift()
  // Some scans have a yellow fringe on bare paper beside the legs.
  // A blue-channel difference alone is unreliable there.
  for(let i=0,j=0;i<ink.length;i++,j+=4){
   const shade=Math.max(0,paper[0]-px[j],paper[1]-px[j+1])
   ink[i]=Math.min(ink[i],Math.round(2.5*shade+.09*ink[i]))
  }
 }
 const highlights=new Set(),gaps=new Set()
 const marks=[],strokes=[]
 let antennae
 for(const guide of cuts){
  if(guide[0]==='stroke'){
   assert.ok(strokes.length<(wings?2:4),'Too many insect strokes')
   if(wings)assert.ok(guide.slice(1).every((v,i)=>i%2===0||v<.55),'Keep an antenna guide above the wing center')
   strokes.push(strokeGuide(guide))
   continue
  }
  if(guide[0]==='wing'){
   assert.ok(wings,'Expected a butterfly or moth')
   marks.push(wingMark(guide))
   continue
  }
  if(guide[0]==='antennae'){
   assert.ok(wings&&!antennae&&guide.length===7,'Invalid antenna guide')
   antennae=guide.slice(1)
   continue
  }
  if(guide.length===2||guide[2]==='gap'){
   const [x,y]=guide,points=guide[2]==='gap'?gaps:highlights
   points.add(Math.floor(y*h)*w+Math.floor(x*w))
   continue
  }
  // Break a contact with an adjacent drawing along a reviewed line.
  const [x0,y0,x1,y1]=guide
  const dx=(x1-x0)*w,dy=(y1-y0)*h,steps=Math.ceil(Math.hypot(dx,dy))
  for(let j=0;j<=steps;j++){
   const x=Math.floor(x0*w+dx*j/steps),y=Math.floor(y0*h+dy*j/steps)
   for(let v=Math.max(0,y-1);v<=Math.min(h-1,y+1);v++)
    ink.fill(0,v*w+Math.max(0,x-1),v*w+Math.min(w,x+2))
  }
 }
 const groups=beetleGroups(ink,w,h,level,Math.ceil(w*h*.007),gap)
 assert.ok(groups.length,'No beetle or butterfly found')
 const group=groups.sort((a,b)=>b.mass-a.mass)[0]
 assert.ok(Math.abs(group.x/w-.5)<.26&&Math.abs(group.y/h-.5)<.26,'Off-center insect')
 const alpha=new Uint8Array(w*h)
 for(const p of group.pixels)alpha[p]=255
 for(const stroke of strokes)keepStroke(ink,alpha,w,h,level,group,stroke)
 const {left:l,right:r,bottom:b,pixels}=group
 let t=group.top
 assert.ok(l>1&&r<w-2&&t>1&&b<h-2,'Ink touches the edge of the crop')
 if(antennae)t=followAntennae(ink,alpha,w,h,level,group,antennae)
 else if(wings)keepAntennae(ink,alpha,w,h,level,group)
 // A paper-colored spot inside the wing cases is part of the painted
 // body. Retain small enclosed highlights and remove air between legs.
 const bg=new Uint8Array(w*h)
 for(let i=0;i<bg.length;i++)bg[i]=255-alpha[i]
 for(const hole of beetleGroups(bg,w,h,255,1)){
  if(hole.left<=l||hole.right>=r||hole.top<=t||hole.bottom>=b)continue
  // Glossy water beetles often have a broad white reflection along a
  // wing case. Its center lies over the body. Do not fill larger gaps
  // out by the legs or between the mandibles.
  const central=Math.abs(hole.x-group.x)<(r-l)*(open ? .18 : .21)&&hole.y>t+.26*(b-t)&&hole.y<t+.69*(b-t)
  // A reviewed point can identify a pale reflection off the main
  // axis. It must lie inside a bounded gap in this particular crop.
  let checked=false,clear=false
  if(highlights.size||gaps.size)for(const p of hole.pixels){
   if(highlights.delete(p))checked=true
   if(gaps.delete(p))clear=true
  }
  // Folded legs can trap paper near the center of the body.
  if(wings && !checked && !clear && hole.y<t+.35*(b-t) && Math.abs(hole.x-group.x)<(r-l)*.17 && hole.pixels.length>pixels.length*.00094)continue
  if(clear){
   assert.ok(!checked,'Conflicting paper and highlight points')
   continue
  }
  if(checked)assert.ok(hole.pixels.length<pixels.length*.10,'Oversized highlight')
  else if(hole.pixels.length>pixels.length*(central ? .068 : open ? .00008 : .008))continue
  for(const p of hole.pixels)alpha[p]=128
 }
 assert.equal(highlights.size,0,'Highlight outside an enclosed gap')
 assert.equal(gaps.size,0,'Paper point outside an enclosed gap')
 if(marks.length)keepWingMarks(alpha,w,h,group,marks)
 return {alpha,ink,plane,paper,group,t,wings,marks}
}

// Expose retained areas with very little ink for inspection on dark
// backgrounds. A point on an actual pixel is safe to use as a gap or
// highlight guide even when the arithmetic center is outside a crescent.
export function beetleEnclosures(px,w,h,slug){
 const {alpha,group}=beetleStencil(px,w,h,slug)
 const retained=alpha.map(a=>a===128?255:0)
 const min=Math.max(5,Math.round(group.pixels.length*.00016))
 const holes=beetleGroups(retained,w,h,255,min)
 return holes.map(({pixels,x,y,left,right,top,bottom})=>{
  let point,closest=Infinity
  for(const i of pixels){
   const d=(i%w-x)**2+(Math.floor(i/w)-y)**2
   if(d<closest){closest=d;point=i}
  }
  return {area:pixels.length,box:[left,top,right,bottom],
   position:[+((x-group.x)/(group.right-group.left)).toFixed(4),
    +((y-group.top)/(group.bottom-group.top)).toFixed(4)],
   guide:[+((point%w+.5)/w).toFixed(5),+((Math.floor(point/w)+.5)/h).toFixed(5),'gap']}
 }).sort((a,b)=>b.area-a.area)
}

export function beetleMask(px,w,h,slug){
 const {alpha,ink,plane,paper,group,t,wings,marks}=beetleStencil(px,w,h,slug)
 const {left:l,right:r,bottom:b}=group
 const matte=new Uint8Array(w*h)
 const distance=wings?pageDistance(alpha,w,h):null
 const fields=marks.length?pageDistance(alpha.map(a=>a===192?0:255),w,h):null
 for(let y=t;y<=b;y++)for(let i=y*w+l;i<=y*w+r;i++){
  if(!alpha[i])continue
  matte[i]=255
  if(ink[i]>=175)continue
  if(wings ? distance[i]>=11 : alpha[i]===128)continue
  let strongest=ink[i],edge=false
  const radius=wings?4:1,x=i-y*w
  const left=Math.max(0,x-radius),right=Math.min(w-1,x+radius)
  for(let d=Math.max(0,y-radius)*w;d<=Math.min(h-1,y+radius)*w;d+=w)for(let j=d+left;j<=d+right;j++){
   if(!alpha[j])edge=true
   else if(ink[j]>strongest)strongest=ink[j]
  }
  if(!wings&&!edge)continue
  // A soft wing margin can spread several pixels onto the page. Fade
  // the correction inward so pale spots deeper in the wing stay white.
  const inset=fields?Math.min(11,3+fields[i]*2):11
  const f=wings?Math.max(0,Math.min(1,(inset-distance[i])/Math.min(6,inset-1))):1
  // Keep fine, isolated strokes of an antenna legible.
  const fine=wings&&y<t+.39*(b-t)&&Math.abs(x-group.x)<(r-l)*.22
  const cover=Math.min(1,ink[i]/Math.max(fine?82:127,strongest*(wings ? .95 : .91)))
  const a=f===1?cover:1-(1-cover)*f*f*(3-2*f)
  matte[i]=Math.round(255*(wings&&!fine?a**1.2:a))
  if(a===0)continue
  for(let c=0;c<3;c++){
   const k=i*4+c
   const bg=plane?Math.min(255,plane[c][0]+plane[c][1]*x+plane[c][2]*y):paper[c]
   px[k]=Math.max(0,Math.min(255,Math.round(bg+(px[k]-bg)/a)))
  }
 }
 return {matte,l,r,t,b}
}

// A pale field can reach the background through a break in a printed vein.
// Find just the reviewed field after excluding a narrow band beside the ink,
// then put its margin back. Never extend the silhouette into the open page.
export function wingMark(guide){
 const [,x,y,radius]=guide
 assert.ok(guide.length===4&&Number.isFinite(x)&&x>0&&x<1&&Number.isFinite(y)&&y>0&&y<1
  &&Number.isInteger(radius)&&radius>0&&radius<=6,'Invalid wing mark')
 return {x,y,radius}
}

function wingFields(alpha,w,h,group){
 const {left:l,right:r,top:t,bottom:b,pixels}=group
 const depth=pageDistance(alpha.map(a=>a?0:255),w,h)
 const fields=new Map()
 function find(radius){
  assert.ok(2*radius<=(r-l)*.04,'Wing gap too wide')
  if(fields.has(radius))return fields.get(radius)
  const core=depth.map(d=>d>radius?255:0)
  // Ignore narrow breaks in the ink while finding the unpainted page.
  // Restore the original margins before looking for individual pale fields.
  const exterior=beetleGroups(core,w,h,255,1).find(q=>q.left===0&&q.top===0)
  const inside=new Uint8Array(w*h).fill(255)
  for(const p of exterior.pixels)inside[p]=0
  const separation=pageDistance(inside,w,h)
  const spots=separation.map((d,i)=>d>radius&&!alpha[i]?255:0)
  const choices=beetleGroups(spots,w,h,255,1).filter(q=>
   q.left>l&&q.right<r&&q.top>t&&q.bottom<b&&q.pixels.length<pixels.length*.18)
  fields.set(radius,choices)
  return choices
 }
 return {find,depth}
}

function keepWingMarks(alpha,w,h,group,marks){
 const {find}=wingFields(alpha,w,h,group)
 for(const {x,y,radius} of marks){
  const start=Math.floor(y*h)*w+Math.floor(x*w)
  const q=find(radius).find(f=>f.pixels.includes(start))
  assert.ok(q&&!alpha[start],'Choose a separate wing field apart from the open page')
  for(const i of q.pixels)alpha[i]=192
 }
}

// Offline proposals only. Choose a point deep inside each significant
// pale region. Publishing the alternate requires a new reviewed row.
export function suggestWingMarks(px,w,h,slug){
 const {alpha,group,wings}=beetleStencil(px,w,h,slug)
 assert.ok(wings,'Expected a butterfly or moth')
 const radius=Math.min(2,Math.floor((group.right-group.left)*.02))
 if(radius<1)return []
 const {find,depth}=wingFields(alpha,w,h,group)
 const choices=find(radius).filter(q=>q.pixels.length>group.pixels.length*.0049)
 if(choices.length>22)return []
 return choices.map(q=>{
  const p=q.pixels.reduce((a,b)=>depth[a]>=depth[b]?a:b)
  return ['wing',+((p%w+.5)/w).toFixed(5),+(((p/w|0)+.5)/h).toFixed(5),radius]
 })
}

// Chebyshev distance to the nearest unpainted pixel. The outer
// border is empty, as checked when isolating the main ink component.
function pageDistance(alpha,w,h){
 const d=alpha.slice()
 for(let y=1;y<h-1;y++)for(let i=y*w+1;i<(y+1)*w-1;i++)
  if(d[i])d[i]=Math.min(254,d[i-1],d[i-w-1],d[i-w],d[i-w+1])+1
 for(let y=h-2;y>=1;y--)for(let i=(y+1)*w-2;i>y*w;i--)
  if(d[i])d[i]=Math.min(d[i],1+Math.min(d[i+1],d[i+w-1],d[i+w],d[i+w+1]))
 return d
}

// A second printed name sometimes sits between the antennae. The
// reviewer marks both tips and the head. Only keep ink from a narrow
// strip along each shaft. Never draw a replacement across a blank gap.
function followAntennae(ink,alpha,w,h,level,group,marks){
 const {left:l,right:r,top:t,bottom:b}=group
 const [lx,ly,hx,hy,rx,ry]=marks
 assert.ok(lx<hx&&hx<rx&&ly<hy&&ry<hy&&hx>.32&&hx<.68&&hy<.56,'Recheck antenna positions')
 const width=Math.max(3,Math.round((r-l)*.013))
 let top=t
 for(const [x,y] of [[lx,ly],[rx,ry]]){
  const dx=(hx-x)*w,dy=(hy-y)*h,steps=Math.ceil(Math.hypot(dx,dy))
  let visible=0
  for(let j=0;j<=steps;j++){
   const cx=Math.floor(x*w+dx*j/steps),cy=Math.floor(y*h+dy*j/steps)
   let hit=false
   for(let row=Math.max(cy-width,2);row<=Math.min(cy+width,b);row++){
    for(let col=Math.max(l,cx-width);col<=Math.min(r,cx+width);col++){
     if((cx-col)**2+(cy-row)**2>width**2)continue
     const p=row*w+col
     if(ink[p]<Math.min(level,12))continue
     if(row<top)top=row
     alpha[p]=255
     hit=true
    }
   }
   if(hit)visible++
  }
  assert.ok(visible>steps*.32,'Too little ink along the antenna')
 }
 return top
}

function keepAntennae(ink,alpha,w,h,level,{left:l,right:r,top:t,bottom:b,pixels}){
 // Thin antennae are sometimes printed with a break. Keep fine strokes
 // between the forewings, using only ink from this illustration.
 const start=new Uint8Array(ink.length)
 for(let y=Math.max(4,Math.round(t-.07*(b-t)));y<=t+.38*(b-t);y++){
  for(let x=Math.round(l+.27*(r-l)); x<=l+.73*(r-l);x++){
   const p=y*w+x
   if(alpha[p]===0)start[p]=ink[p]
  }
 }
 for(const q of beetleGroups(start,w,h,Math.min(12,level),Math.max(4,Math.round(.019*(r-l))),3)){
  if(q.left<l+.28*(r-l)||q.right>l+.72*(r-l)||q.top<=t-.061*(b-t)||q.bottom<=t+.051*(b-t))continue
  if(q.pixels.length>pixels.length*.015||q.bottom-q.top<.048*(b-t)||q.bottom-q.top<(q.right-q.left)*.42)continue
  for(const p of q.pixels)if(p>=w*t)alpha[p]=255
 }
}
