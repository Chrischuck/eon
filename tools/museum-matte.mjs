// Prepare museum illustrations at import time. All clients consume the
// same transparent WebP. No pixel reads, white color key or blend mode in CSS.
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {engravingPass,checkedEngraving} from './museum-engraving-gaps.mjs'
import {repairFold} from './museum-folds.mjs'
import {beetleMask} from './museum-beetles.mjs'
import {watercolorMasks,clearGrains,separateFoliage} from './museum-watercolors.mjs'
import {traceSpecimen} from './museum-contours.mjs'
import {outlines,tightContours,openings} from './museum-outlines.mjs'
import {studyProfiles,largeWhite,pale,fine,focus,detailMasks,omitMasks,faintLines,inkProfiles,shoots} from './museum-regions.mjs'

// Preserve the subtle etched lines in white petals on these sheets.
const paleEngravings=new Set([
 '9516972-curtis-142','9520832-curtis-142','9521199-curtis-142','9521227-curtis-142',
 '9522219-curtis-142','9579788-curtis-143','9588720-curtis-143','9590456-curtis-143',
 '9594337-curtis-143','9607051-curtis-144','9651260-curtis-145','9658688-curtis-145',
 '9658719-curtis-145','9658734-curtis-145',
 '12166482-curtis-137','12114212-curtis-138','12114622-curtis-138','12118917-curtis-138',
 '10213828-curtis-139','12040460-curtis-139','12048556-curtis-139','9471719-curtis-140',
 '12122381-curtis-138','12039877-curtis-139','9473946-curtis-140',
 '8835915-curtis-82','3060417-curtis-96',
 '9855848-curtis-127','2770186-curtis-132','9945127-curtis-132','9994121-curtis-133',
 '10086049-curtis-136','12180551-curtis-136','12188361-curtis-136','12195794-curtis-136',
 '12202576-curtis-136','12210029-curtis-136','12210391-curtis-136','12210437-curtis-136',
 '2713714-curtis-117','9610888-curtis-117','9697576-curtis-121','3059214-curtis-123',
 '2770278-curtis-126','9575058-curtis-116','9580809-curtis-116','9585312-curtis-117',
 '9610307-curtis-117','17240804-curtis-117','9658181-curtis-119','9658488-curtis-119',
 '9672945-curtis-119','9681191-curtis-120','5057719-curtis-122','2701585-curtis-123',
 '2951963-curtis-124','17018805-curtis-125',
 '9505617-curtis-110','9495546-curtis-84','17081841-curtis-99','8942776-curtis-104',
 '2953683-curtis-108','9492064-curtis-108','3113146-curtis-109','9498894-curtis-109',
 '12344868-curtis-83','9607652-curtis-95','9443052-curtis-104','9557656-curtis-115',
 '9558099-curtis-115',
 '8743735-curtis-67','9035088-curtis-98','8787880-curtis-74','3658154-curtis-78',
 '11935979-curtis-76','8874945-curtis-85','3059788-curtis-85',
 '8629611-curtis-57','8657815-curtis-60','8660338-curtis-62','8676517-curtis-62',
 '8676788-curtis-62','3564698-curtis-64','8729538-curtis-66','9609151-curtis-68',
 '3106714-curtis-69','12135179-curtis-77','8705811-curtis-65',
 '11435184-curtis-42','8571802-curtis-53'])
const magazine=row=>studyProfiles.has(row.slug)||/-(?:orchidalbum|thome)-/.test(row.slug)||
 /-(?:curtis|bateman)-/.test(row.slug)&&['PD-Art (PD-old-70)','PD-Art (PD-old-100)'].includes(row.proof?.[6])
const clamp=x=>Math.max(0,Math.min(1,x))
const background='#00000000'

// Estimate the local color of the sheet from unprinted patches. A single
// white threshold would mistake both foxing and pale petals for paper.
function paperField(px,w,h,watercolour=false,ink=null){
 const step=watercolour?Math.max(26,Math.round(w*.043)):24,nx=Math.ceil(w/step),ny=Math.ceil(h/step)
 const grid=new Float32Array(nx*ny*3),tone=new Float32Array(nx*ny)
 const lum=new Uint8Array(w*h)
 for(let j=0;j<lum.length;j++){
  const k=4*j
  lum[j]=(px[k]+2*px[k+1]+px[k+2]+2)>>2
 }
 for(let y=0,c=0;y<ny;y++)for(let x=0;x<nx;x++,c++){
  const x0=x*step,y0=y*step,x1=Math.min(w,x0+step),y1=Math.min(h,y0+step)
  const bins=new Uint16Array(256)
  for(let b=y0;b<y1;b++)for(let j=b*w+x0;j<b*w+x1;j++)bins[lum[j]]++
  let n=(x1-x0)*(y1-y0)*.24,v=255
  while(v>0&&n>bins[v])n-=bins[v--]
  let r=0,g=0,blue=0,hits=0
  for(let b=y0;b<y1;b++)for(let j=b*w+x0;j<b*w+x1;j++)if(Math.abs(lum[j]-v)<=3){
   r+=px[j*4];g+=px[j*4+1];blue+=px[j*4+2];hits++
  }
  grid.set([r/hits,g/hits,blue/hits],c*3)
  tone[c]=v
 }
 const sorted=tone.slice().sort(),base=sorted[Math.floor(tone.length*.70)]
 assert.ok(base>=148,'The paper cannot be separated from the illustration')
 // Discard tiles occupied by ink. Fill the holes from adjacent paper to
 // keep colors continuous over broad leaves, shadows and binding gradients.
 const reliable=new Uint8Array(tone.length)
 let refRG=0,refGB=0,nt=0
 for(let j=0;j<tone.length;j++)if(Math.abs(tone[j]-base)<8){
  refRG+=grid[j*3]-grid[j*3+1];refGB+=grid[j*3+1]-grid[j*3+2];nt++
 }
 refRG/=nt;refGB/=nt
 for(let j=0;j<tone.length;j++){
  const k=j*3
  const diff=Math.max(Math.abs(grid[k]-grid[k+1]-refRG),Math.abs(grid[k+1]-grid[k+2]-refGB))
  reliable[j]=watercolour?+(tone[j]>=base-13&&diff<5):+(tone[j]>=base-34&&diff<15)
 }
 assert.ok(reliable.some(Boolean),'Unrecognized paper color')
 for(let d=1;reliable.includes(0);d++){
  for(let j=0;j<tone.length;j++){
   if(reliable[j])continue
   let n=0,r=0,g=0,b=0
   for(const i of [j-nx,j+nx,j%nx?j-1:-1,(j+1)%nx?j+1:-1]){
    if(!reliable[i]||reliable[i]>d)continue
    r+=grid[i*3];g+=grid[i*3+1];b+=grid[i*3+2];n++
   }
   if(n){grid.set([r/n,g/n,b/n],j*3);reliable[j]=d+1}
  }
 }
 const score=new Uint8Array(w*h)
 for(let y=0;y<h;y++){
  const a=Math.max(0,(y+.5)/step-.5),y0=Math.floor(a),y1=Math.min(ny-1,y0+1),fy=a-y0
  for(let x=0;x<w;x++){
   const b=Math.max(0,(x+.5)/step-.5),x0=Math.floor(b),x1=Math.min(nx-1,x0+1),fx=b-x0
   const j=y*w+x
   let hi=0,lo=255
   for(let c=0;c<3;c++){
    const t=grid[(y0*nx+x0)*3+c]*(1-fx)+grid[(y0*nx+x1)*3+c]*fx
    const u=grid[(y1*nx+x0)*3+c]*(1-fx)+grid[(y1*nx+x1)*3+c]*fx
    const delta=t*(1-fy)+u*fy-px[j*4+c]
    hi=Math.max(hi,delta);lo=Math.min(lo,delta)
   }
   if(ink)ink[j]=Math.min(255,hi-lo)
   // The white belly of a fish can be lighter and cooler than the sheet.
   // Keep that signal as well as darker ink in the Naturalis watercolors.
   const difference=watercolour?Math.max(hi,-lo*.85,(hi-lo-2)*1.25)*1.17:hi+.28*Math.max(0,hi-lo-6)
   score[j]=Math.round(255*clamp(difference/255))
  }
 }
 return score
}

// Pencil contours can separate a nearly white belly from similarly
// colored paper. Detect sustained changes on either side of a thin line,
// averaging away individual paper grains before looking for an edge.
function pencilEdges(px,score,w,h){
 const n=w*h,gray=new Uint16Array(n),sample=new Uint16Array(n)
 for(let j=0;j<n;j++)gray[j]=px[4*j]+2*px[4*j+1]+px[4*j+2]
 for(let j=2*w+2;j<n-2*w-2;j++){
  const sum=gray[j]*4+2*(gray[j-1]+gray[j+1]+gray[j-w]+gray[j+w])+
    gray[j-w-1]+gray[j-w+1]+gray[j+w-1]+gray[j+w+1]
  sample[j]=Math.round(sum/16)
 }
 for(let y=5;y<h-5;y++)for(let j=y*w+5;j<y*w+w-5;j++){
  const dx=Math.abs(sample[j+2]-sample[j-2]),dy=Math.abs(sample[j+w*2]-sample[j-w*2])
  const v=Math.max(dx,dy)+.35*Math.min(dx,dy)
  if(v<=25||score[j]>=34||v>120&&score[j]<13)continue
  score[j]=Math.max(score[j],Math.min(34,Math.round(v*.67-3)))
 }
}

// Close short breaks in outlines before filling enclosed highlights.
// Restrict this to profiles without openings between limbs or coils.
function mendOutline(matte,w,h,gap=7,bounds){
 const n=w*h
 for(const step of [1,w]){
  for(let j=gap*step;j<n;j++){
   if(!matte[j]||matte[j-step])continue
   if(bounds&&(j%w<bounds[0]*w||j%w>bounds[2]*w||j<n*bounds[1]||j>n*bounds[3]))continue
   for(let i=2;i<=gap&&(step!==1||i<=j%w);i++)if(matte[j-i*step]){
    for(let k=1;k<i;k++)matte[j-k*step]=192
    break
   }
  }
 }
 const temp=matte.slice()
 for(let j=w+1;j<n-w-1;j++){
  if(temp[j]&&temp[j-1]&&temp[j+1]&&temp[j-w]&&temp[j+w])matte[j]=255
 }
}

// A detected contour straddles the pencil line. On its outside, some
// pixels are just unpainted paper. Use the earlier color measurement
// within this narrow band, leaving even bright white interiors intact.
function trimContour(matte,colour,w,h){
 const n=w*h,depth=new Uint8Array(n)
 for(let j=w+1;j<n-w-1;j++)if(matte[j])depth[j]=Math.min(5,1+Math.min(depth[j-1],depth[j-w]))
 for(let j=n-w-2;j>=w+1;j--){
  if(!depth[j])continue
  const d=depth[j]=Math.min(depth[j],1+Math.min(depth[j+1],depth[j+w]))
  if(d<5){
   const pigment=clamp((colour[j]-13)/47)
   const opacity=clamp((d-2.65)/2.3)
   matte[j]=Math.round(matte[j]*Math.max(pigment,opacity))
  }
 }
}

// A shaded binding can join a specimen along one edge. Estimate a shadow
// only when it extends most of the length of that margin.
function clearBinding(ink,w,h){
 const lines=new Uint32Array(256)
 for(const reverse of [false,true]){
  const side=reverse?w-1:0,step=reverse?-1:1
  let quiet=0
  for(let offset=0;offset<Math.min(w*.17,62)&&quiet<5;offset++){
   const x=side+offset*step
   lines.fill(0)
   for(let j=x;j<w*h;j+=w)lines[ink[j]]++
   let v=0,count=.32*h
   while(count>lines[v]&&v<255)count-=lines[v++]
   if(v<12)quiet++
   else{
    quiet=0
    for(let j=x;j<w*h;j+=w)ink[j]=Math.max(0,ink[j]-v-4)
   }
  }
 }
}

// The library placed its scale on different edges of different sheets.
// Locate the band of red printer's ink instead of chopping off all roots.
export function removeScale(px,w,h,ink){
 let ruler
 for(const side of ['bottom','left','right']){
  const vertical=side!=='bottom',len=vertical?h:w,depth=vertical?w:h
  let best=0,line=0
  const at=(i,k)=>vertical?i*w+(side==='left'?k:w-k-1):(h-1-k)*w+i
  const red=j=>px[4*j]>px[4*j+1]+36&&px[4*j]>px[4*j+2]+32&&px[4*j+1]<193
  for(let k=0;k<depth*.12;k++){
   let n=0
   for(let i=0;i<len;i++)if(red(at(i,k)))n++
   if(n>best){best=n;line=k}
  }
  if(best<Math.max(8,len*.032))continue
  // A reddish stem or fruit on the same row is not part of the ruler.
  // Use the longest uninterrupted run of closely spaced type.
  let l=len,r=-1,start=-1,prev=-1
  for(let i=0;i<len;i++)for(let k=Math.max(0,line-3);k<=line+3;k++){
   if(!red(at(i,k)))continue
   if(start===-1||i-prev>Math.max(6,len*.016))start=i
   prev=i
   if(i-start>r-l){l=start;r=i}
   break
  }
  const span=r-l+1
  if(span<len*.092||span>len*.8)continue
  // A petal or a root can produce a longer red run than printed type.
  // Test its thickness across the line, including the paper on either side.
  const radius=Math.ceil(span*.17),end=Math.min(depth,line+Math.ceil(span*.18))
  const begin=Math.max(0,line-radius)
  let thick=0
  for(let i=l;i<=r;i++){
   let count=0
   for(let k=begin;k<end;k++)if(red(at(i,k)))count++
   if(count>Math.max(13,span*.095))thick++
  }
  if(thick>span*.055)continue
  // A Flora Danica sheet contains one scale. Prefer a long, dense
  // line close to the margin over a second band of pigment elsewhere.
  const confidence=best*span/(line+4)
  if(!ruler||confidence>ruler.confidence){
   ruler={confidence,at,begin,end,a:Math.max(0,l-Math.ceil(span*.075)),b:Math.min(len,r+Math.ceil(span*.075))}
  }
 }
 if(!ruler)return
 const {at,begin,end,a,b}=ruler
 for(let k=begin;k<end;k++)for(let i=a;i<b;i++)ink[at(i,k)]=0
}

// The engraved antennae on these two butterflies are dotted lines.
// Keep the disconnected ink inside the reviewed areas, leaving the
// paper between dots and the figure number above the head transparent.
const antennae=new Map([
 ['56369760-wings',[[.34,.06,.464,.35],[.52,.06,.65,.35]]],
 ['56463140-wings',[[.395,.226,.455,.336],[.52,.226,.594,.336]]]
])

// Label connected ink. Keep the main illustration, including separated
// pieces where thin engraved stems briefly disappear into the paper.
function selectSubject(score,w,h,fish,slug,single=false,printed=false,review,engraving){
 const n=w*h,labels=new Uint32Array(n),queue=new Uint32Array(n)
 const strong=fish?25:33,threshold=fish?14:20
 const parts=[]
 let id=0
 for(let j=0;j<n;j++){
  if(labels[j]||score[j]<strong)continue
  id++
  let l=w,r=-1,t=h,b=-1,mass=0,start=0,end=1,core=0
  labels[j]=id;queue[0]=j
  while(start<end){
   const k=queue[start++],x=k%w,y=(k-x)/w
   if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
   mass+=Math.min(1,score[k]/80)
   if(score[k]>=55)core++
   for(let dy=-1;dy<=1;dy++)for(let a=k+dy*w-1;a<=k+dy*w+1;a++){
    if(labels[a]||score[a]<threshold)continue
    labels[a]=id;queue[end++]=a
   }
  }
  const dx=r-l+1,dy=b-t+1
  if(end<10||!core||Math.max(dx,dy)<5)continue
  if(!fish){
   if(r<w*.068||l>w*.932||b<h*.057||t>h*.923)continue
   if((t>h*.84||b<h*.105)&&dx>4*dy)continue
   if((r<w*.14||l>w*.86)&&dy>5*dx)continue
   if(core<end*.028)continue
  }
  const offset=Math.max(Math.abs((l+r)/w-1),Math.abs((t+b)/h-1))
  const weight=mass*(1-.51*offset)*(1+Math.max(dx/w,dy/h))
  parts.push({id,l,r,t,b,dx,dy,end,mass,weight})
 }
 parts.sort((a,b)=>b.weight-a.weight)
 const first=parts[0]
 assert.ok(first&&first.mass>n*.00045,'No distinct specimen found')
 const keep=new Uint8Array(id+1)
 keep[first.id]=1
 for(const [x0,y0,x1,y1] of antennae.get(slug)||[]){
  for(let y=Math.floor(y0*h);y<y1*h;y++)for(let x=Math.floor(x0*w);x<x1*w;x++){
   const j=y*w+x
   if(labels[j]&&score[j]>48)keep[labels[j]]=1
  }
 }
 // A page often contains enlarged seeds or dissections inside the bounding
 // box of the plant. Use distances to ink, not distances to rectangles.
 const nearby=new Uint8Array(n),eligible=new Uint8Array(id+1)
 for(const p of parts)if(p.mass>Math.max(10,first.mass*.00065))eligible[p.id]=1
 const shoot=shoots.get(slug)
 if(shoot){
  const [x,y]=shoot
  const part=labels[Math.floor(y*h)*w+Math.floor(x*w)]
  assert.ok(eligible[part]&&part!==first.id,'Check separate flowering shoot '+slug)
  keep[part]=1
 }
 let last=0
 for(let j=0;j<n;j++)if(keep[labels[j]]){queue[last++]=j;nearby[j]=1}
 for(let next=0;!single&&next<last;next++){
  const j=queue[next]
  if(nearby[j]>(fish?2:slug==='42739856-curtis-133'?22:5))continue
  for(let dy=-1;dy<=1;dy++)for(let k=j+dy*w-1;k<=j+dy*w+1;k++){
   if(k<0||k>=n||nearby[k]||Math.abs(k%w-j%w)>1)continue
   nearby[k]=nearby[j]+1;queue[last++]=k
   if(eligible[labels[k]])keep[labels[k]]=1
  }
 }
 const matte=new Uint8Array(n)
 let l=w,r=0,t=h,b=0
 for(let j=0;j<n;j++)if(keep[labels[j]]){
  const x=j%w,y=(j-x)/w
  if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
  matte[j]=Math.round(255*clamp((score[j]-(fish?6:9))/(fish?26:29)))
 }
 if(/-(kawahara|clarke|bleeker|(?:porto|hawaii|samoa)-\d+|godeffroy-[\da-z]+)$/.test(slug)&&(fish&&!inkProfiles.has(slug)||pale.has(slug)))mendOutline(matte,w,h)
 // Some pale moths have very faint pigment between their wing veins.
 // Close only reviewed outlines, away from open antennae and legs.
 const gap=insectInk.get(slug)?.[2]
 if((slug.includes('-lilies-')||printed)&&pale.has(slug))mendOutline(matte,w,h,3,pale.get(slug))
 if(gap)mendOutline(matte,w,h,gap,insectInk.get(slug)[3])
 // Restore enclosed highlights without filling open water or the gaps
 // between leaves. Light petals can be nearly the color of the sheet.
 const seen=new Uint8Array(n)
 const windows=new Set(watercolorMasks.get(slug)?.gaps)
 const holeSize=slug==='2103615-curtis-82'?4:slug==='41714961-kawahara'?38:Math.max(38,n*.00038)
 for(let j=0;j<n;j++){
  if(matte[j]||seen[j])continue
  let start=0,end=1,outer=false
  queue[0]=j;seen[j]=1
  while(start<end){
   const k=queue[start++]
   if(k<w||k>=n-w||k%w===0||k%w===w-1)outer=true
   for(let v=0;v<4;v++){
    const a=k+(v===0?-w:v===1?w:v===2?-1:1)
    if(a<0||a>=n||seen[a]||matte[a])continue
    seen[a]=1;queue[end++]=a
   }
  }
  if(!outer&&(fish||end<holeSize||fillDetail(slug,queue,end,w,h))){
   // Only reviewed points or a fingerprinted engraving can open a gap.
   const opened=windows.size>0&&windows.delete([j%w,Math.floor(j/w),end].join(','))||
    !!engraving&&engraving.open(queue.subarray(0,end))
   if(review)review.opening(queue.subarray(0,end),opened)
   if(opened)continue
   for(let i=0;i<end;i++)matte[queue[i]]=255
  }
 }
 assert.equal(windows.size,0,'Missing reviewed watercolor opening in '+slug)
 // Shell engravings share the fish thresholds, but their fine engraved
 // spines must retain the original transparency.
 // A pale petal in Edwards’s Botanical Register can hold hundreds of
 // nearly clear stipples. Restore only enclosed ink after opening the
 // reviewed gaps between stems and petals.
 if((fish&&!slug.includes('-shells-'))||/-edwards-\d+$/.test(slug))sealHighlights(matte,w,h,queue,seen)
 return {matte,l,r,t,b}
}

// Partly transparent strokes can form a dark seam inside a restored fish
// belly or petal. Seal only weak ink enclosed by fully opaque pigment. A zero-alpha
// pixel or a path to the exterior protects the entire gap.
export function sealHighlights(matte,w,h,queue=new Uint32Array(w*h),seen=new Uint8Array(w*h)){
 seen.fill(0)
 const n=w*h
 for(let j=0;j<n;j++){
  if(seen[j]||!matte[j]||matte[j]===255)continue
  let start=0,end=1,open=false
  queue[0]=j;seen[j]=1
  while(start<end){
   const k=queue[start++],x=k%w
   // Visit the entire connected stroke even when its first pixel is at
   // the edge. Otherwise the next row can appear to be a closed highlight.
   for(let d=0;d<4;d++){
    const a=k+(d===0?-w:d===1?w:d===2?-1:1)
    if(a<0||a>=n||(d===2&&x===0)||(d===3&&x===w-1)||!matte[a]){open=true;continue}
    if(seen[a]||matte[a]===255)continue
    seen[a]=1;queue[end++]=a
   }
  }
  if(!open)for(let i=0;i<end;i++)matte[queue[i]]=255
 }
}

// Retain the enclosed white petals and bulbs in very light engravings.
function fillDetail(slug,queue,end,w,h){
 const orchid=slug.includes('-lindenia-')
 const wing=insectInk.get(slug)?.[3]
 const region=wing??pale.get(slug)??(orchid?fine.get(slug):null)
 const maxArea=wing ? .28 : largeWhite.get(slug)??(orchid ? .0028 : .026)
 if(!region||end>w*h*maxArea)return false
 let x=0,y=0
 for(let i=0;i<end;i++){
  x+=queue[i]%w
  y+=Math.floor(queue[i]/w)
 }
 x/=end*w;y/=end*h
 return region[0]<x&&x<region[2]&&region[1]<y&&y<region[3]
}

function applyDetails(shapes,score,w,h,keep){
 if(!shapes)return
 for(const shape of shapes){
  for(let y=0;y<h;y++){
   const v=(y+.5)/h,crossings=[]
   let [x0,y0]=shape.at(-1)
   for(const [x1,y1] of shape){
    if((v<y0)!==(v<y1))crossings.push(Math.round(w*(x0+(x1-x0)*(v-y0)/(y1-y0))))
    x0=x1;y0=y1
   }
   crossings.sort((a,b)=>a-b)
   for(let i=0;i<crossings.length;i+=2)for(let x=crossings[i];x<crossings[i+1];x++){
    const j=y*w+x
    score[j]=keep?Math.max(64,score[j]):0
   }
  }
 }
}

// Some studies extend to all four sides of the paper. Let the cut
// strokes taper out at the margin, without adding a rectangular vignette.
const edgeStudies=new Map([
 ['1970.355.672-2-26109',.145], // loblolly pine
 ['1970.355.661-2-26119',.117], // maypop
 ['1970.355.669-2-25886',.084], // blueflag
 ['1970.355.592-2-26286',.08] // rosebay
])
function finishMargins(matte,paper,w,h,slug){
 const width=edgeStudies.get(slug)
 if(!width)return
 const needles=slug==='1970.355.672-2-26109'?paperField(paper,w,h,true):null
 for(let j=0;j<matte.length;j++){
  if(!matte[j])continue
  const u=(j%w+.5)/w,v=(Math.floor(j/w)+.5)/h
  const x=clamp((Math.min(u,1-u)-.013)/width)
  const y=clamp((Math.min(v,1-v)-.009)*h/(width*w))
  // Air between the needles can be enclosed by crossing strokes.
  const weight=needles?clamp((needles[j]-10)/56):1
  matte[j]=Math.round(matte[j]*x*x*(3-2*x)*y*y*(3-2*y)*weight)
 }
}

// A shell occupies a small part of a larger plate. Estimate the paper
// color around its reviewed crop, then follow the enclosing ink line.
// Ignore any neighboring scales or figure numbers still inside the crop.
function shellMask(paper,w,h,slug){
 const bins=Array.from({length:3},()=>new Uint32Array(256)),n=w*h
 const pad=Math.max(3,Math.floor(Math.min(w,h)*.04))
 let count=0
 for(let j=0;j<n;j++){
  const x=j%w,y=(j-x)/w
  if(x>=pad&&x<w-pad&&y>=pad&&y<h-pad)continue
  for(let c=0;c<3;c++)bins[c][paper[4*j+c]]++
  count++
 }
 const base=bins.map(hist=>{
  let i=0,m=count*.55
  while(hist[i]<m)m-=hist[i++]
  return i
 })
 const pale=slug.includes('-shells-17-')
 const spiny=slug==='27225143-shells-16-26' // Ariadnaria borealis
 const score=new Uint8Array(n)
 const mask=new Uint8Array(n)
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const j=y*w+x,k=4*j
  const r=base[0]-paper[k],g=base[1]-paper[k+1],b=base[2]-paper[k+2]
  const dark=Math.max(r,g,b)
  const edge=Math.max(dark, -Math.min(r,g,b), (dark-Math.min(r,g,b))*.89)
  score[j]=Math.round(255*clamp((edge-(pale?2:spiny?14:6))/(pale?110:190)))
 }
 applyDetails(detailMasks.get(slug),score,w,h,true)
 applyDetails(omitMasks.get(slug),score,w,h,false)
 for(let j=0;j<n;j++)if(score[j]>=24)mask[j]=255
 // Repair short gaps in the engraving before filling the enclosed shell.
 if(!spiny)mendOutline(mask,w,h,pale?6:4)
 for(let j=0;j<n;j++)if(mask[j]===192)score[j]=Math.max(30,score[j])
 else if(score[j]<20)score[j]=0
 const rough=selectSubject(score,w,h,true,slug,true)
 // The spines on Ariadnaria taper to a single line. A morphological
 // opening would erase the tips, so keep the original contour.
 if(spiny){
  softenWatercolor(rough.matte,w,h,rough.l,rough.r,rough.t,rough.b)
  return rough
 }
 const {matte}=rough
 const cleaned=new Uint8Array(n)
 const radius=Math.max(2,Math.min(9,Math.round(Math.min(w,h)*.049)))
 // Remove narrow bridges to lettering, then restore the contour of the
 // shell from the largest surviving patch. Keep highlights fully opaque.
 const disk=[]
 for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
  if(x*x+y*y<=radius*radius)disk.push(y*w+x)
 }
 for(let y=radius;y<h-radius;y++)for(let x=radius;x<w-radius;x++){
  const j=y*w+x
  if(matte[j]&&disk.every(d=>matte[j+d]))cleaned[j]=255
 }
 const core=selectSubject(cleaned,w,h,true,slug,true)
 matte.fill(0)
 for(let j=0;j<n;j++)if(core.matte[j])for(const d of disk)matte[j+d]=255
 const l=core.l-radius,r=core.r+radius,t=core.t-radius,b=core.b+radius
 softenWatercolor(matte,w,h,l,r,t,b)
 return {matte,l,r,t,b}
}

export function cutPrint(px,w,h,album,row,review){
 assert.equal(px.length,w*h*4)
 const watercolour=/-(kawahara|clarke|bleeker|(?:porto|hawaii|samoa)-\d+|godeffroy-[\da-z]+)$/.test(row.slug)
 const fish=row.slug.endsWith('-bleeker')||row.slug.endsWith('-raver')||watercolour&&!row.proof[4].startsWith('col-')
 const paper=Buffer.from(px)
 for(let k=0;k<paper.length;k+=4)if(px[k+3]<255){
  const f=px[k+3]/255
  for(let c=0;c<3;c++)paper[k+c]=Math.round(px[k+c]*f+255*(1-f))
 }
 repairFold(paper,w,h,row.slug)
 const guide=outlines.get(row.slug)
 const insectSheet=/-(reitter|jacobson|seitz)-/.test(row.slug)
 const shell=row.slug.includes('-shells-')
 const {matte,l,r,t,b}=guide?traceSpecimen(paper,w,h,guide,tightContours.has(row.slug),openings.get(row.slug)):
  insectSheet?beetleMask(paper,w,h,row.slug):
  shell?shellMask(paper,w,h,row.slug):inkMask(px,paper,w,h,album,row,watercolour,fish,review)
 // The anglerfish lure forks several times. Preserve each ink stroke and
 // discard the pale paper enclosed by its branches above the dark bulb.
 if(row.slug==='62174179-clarke')for(let j=0;j<Math.floor(h*.214)*w;j++){
  if(!matte[j])continue
  const c=j*4
  matte[j]=Math.round(matte[j]*clamp((226-Math.min(paper[c],paper[c+1],paper[c+2]))/55))
 }
 if(album==='walcott'){
  const mask=watercolorMasks.get(row.slug)
  if(mask)assert.equal(mask.id,row.id,'Reassigned watercolor mask')
  let raw
  if(mask&&mask.mode!=='preserve'){
   // Use pigment before the pencil boost. It exposes faint paper along
   // a margin without making the pale center of a flower transparent.
   raw=paperField(paper,w,h,true)
   if(mask.foliage)separateFoliage(paper,matte,raw,w,h,mask.foliage)
   if(mask.mode!=='foliage'){
    const soft=mask.mode==='soft'
    const strength=raw.map(v=>Math.min(255,Math.round(soft?Math.max(0,v-3)*2.4:Math.max(0,v-4)*2)))
    trimContour(matte,strength,w,h)
   }
   clearGrains(matte,w,h,mask.foliage?5:mask.mode==='soft'?4:8)
  }
  softenWatercolor(matte,w,h,l,r,t,b)
  finishMargins(matte,paper,w,h,row.slug)
  if(mask?.mode==='edge')featherInk(paper,matte,raw,w,h,l,r,t,b)
 }
 // Remove the light rim on aged sheets while keeping the pale petals.
 if(album==='lilies'||magazine(row)){
  if(pale.has(row.slug)&&(!row.slug.endsWith('-enhanced')||fine.has(row.slug))){
   const strength=paperField(paper,w,h,true)
   for(let i=0;i<strength.length;i++)strength[i]=Math.min(255,Math.max(0,strength[i]-5)*3)
   trimContour(matte,strength,w,h)
  }
  softenWatercolor(matte,w,h,l,r,t,b)
 }
 if(!watercolour&&!guide&&!insectSheet)releasePaper(paper,matte,w,h,l,r,t,b)
 const fitted=watercolour||shell||insectSheet||isInsectPrint(row.slug)||album==='lilies'||album==='walcott'||magazine(row)||!!guide||row.slug.endsWith('-amsterdam')
 const result=finishPrint(paper,w,h,fitted,fish,matte,l,r,t,b,printTurns.get(row.slug))
 // Private review sheets compare the original and final mask at scan scale.
 if(review)review.mask(paper,matte)
 return result
}

// Keep the colored sprig without its overlapping pencil study.
const coloredSprigs=new Set([
 '18893171-1832-6-57', // Barbarea vulgaris
 '18925610-1877-17-63', // Cornus mas
 '753635-japonica', // Acer buergerianum
 '756433-japonica', // Aralia cordata
 '815200-japonica', // Castanopsis cuspidata
 '764663-japonica', // Cornus officinalis
 '767915-japonica', // Deutzia gracilis
 '770165-japonica', // Distylium racemosum
 '772763-japonica', // Forsythia suspensa
 '758452-japonica', // Tetradium ruticarpum
 '785777-japonica', // Lilium callosum
 '795309-japonica', // Nageia nagi
 '815137-japonica', // Prunus tomentosa
 '815144-japonica', // Pterocarya rhoifolia
 '770128-japonica', // Weigela hortensis
])
// The engraver placed grayscale studies directly across colored branches.
// Remove neutral hatching on these sheets only. Keep dark contours that
// touch colored ink, and leave the interior of white flowers alone.
const grayscaleStudies=new Set([
 '77293878-edwards-17', // Brownlowia elata
 '8693853-curtis-63','15496701-curtis-73','3093048-curtis-63','5187189-curtis-63',
 '75325947-lilies-enhanced', // Chasmanthe aethiopica
 '5864907-blanco', // Canna indica
 '5959163-blanco', // Pangium edule
 '5994951-blanco', // Jatropha curcas
 '6590115-blanco', // Arenga pinnata
 '6593482-blanco', // Codiaeum variegatum
 '761524-blanco', // Morinda citrifolia
 '762346-blanco', // Senna occidentalis
 '790455-blanco', // Senna alata
 '940127-blanco', // Oroxylum indicum
 '940148-blanco', // Aleurites moluccanus
 '942495-blanco', // Clerodendrum chinense
 '977689-blanco', // Abelmoschus moschatus
 '1006106-blanco', // Luffa acutangula
 '1222577-blanco', // Benincasa hispida
 '1222604-blanco', // Crescentia alata
 '1224653-blanco', // Peltophorum pterocarpum
 '1273975-blanco', // Phaseolus lunatus
 '5908216-blanco', // Maclura cochinchinensis
 '5933178-blanco', // Pisonia aculeata
 '5967818-blanco', // Osbeckia chinensis
 '6210289-blanco', // Synedrella nodiflora
 '6590353-blanco', // Pongamia pinnata
 '6590597-blanco', // Coccinia grandis
 '6592173-blanco', // Blumea balsamifera
 '6593541-blanco', // Dendrobium anosmum
 '6599155-blanco', // Amaranthus cruentus
 '6601972-blanco', // Artocarpus ovatus
 '6603677-blanco', // Delonix regia
 '6605431-blanco', // Pterospermum semisagittatum
 '6605454-blanco', // Artocarpus camansi
 '998669-blanco', // Artocarpus altilis
])
function excludeStudies(score,paper,w,h){
 const color=new Uint8Array(score.length)
 for(let j=0;j<color.length;j++){
  const i=4*j,r=paper[i],g=paper[i+1],b=paper[i+2]
  color[j]=Math.max(r,g,b)-Math.min(r,g,b)
 }
 for(let j=w+1;j<score.length-w-1;j++){
  if(score[j]<20||color[j]>24)continue
  let local=0
  for(let y=j-w;y<=j+w;y+=w)local=Math.max(local,color[y-1],color[y],color[y+1])
  score[j]=Math.round(score[j]*clamp((Math.max(color[j],local*.70)-9)/14))
 }
}

// A few yellowed sheets have a pronounced amber shadow near the binding.
// The ink in the affected side margins is green. The center of the plant,
// including warm-colored fruit, is outside these reviewed areas.
const amberTop=new Set([
 '9449-thome','8566-thome','8930-thome','9032-thome','9494-thome',
 '9571-thome','9087-thome','9555031-hartinger','9555434-hartinger'
])
const greenMargin=new Set(['9001-thome','8689-thome','8948-thome','9449-thome'])
function fadeBinding(score,paper,w,h,slug){
 const margin=greenMargin.has(slug)
 const top=amberTop.has(slug)
 if(!margin&&!top)return
 for(let y=0;y<h;y++){
  const edge=top&&y<h*.08
  if(!edge&&!margin)break
  const end=edge?w:Math.ceil(.245*w)
  for(let x=0;x<end;x++){
   const j=y*w+x
   if(score[j]<20)continue
   const i=j*4,r=paper[i],g=paper[i+1],b=paper[i+2]
   if(edge&&r>168&&g>126&&b>53&&r-g>13&&g-b>=27)score[j]=0
   else if(margin&&x<w*.245&&r>=g+3)score[j]=Math.round(score[j]*clamp((13-r+g)/10))
  }
 }
}
// The sepia shading behind the Lindenia flowers is printed on top of
// the paper. Reject that band of neutral browns after correcting the
// paper gradient. Colored petals and the dark base of each shoot remain.
const orchidWash=new Set([
 '42764932-lindenia-1892',
 '42764951-lindenia-1892',
 '42764998-lindenia-1892',
 '42764648-lindenia-1893',
 '42764659-lindenia-1893',
 '42764797-lindenia-1893',
 '42764558-lindenia-1894',
 '42766227-lindenia-1896',
 '42775808-lindenia-1896'
])
function fadeOrchidWash(paper,score){
 for(let j=0;j<score.length;j++){
  const k=4*j,r=paper[k],g=paper[k+1],b=paper[k+2]
  const red=r-g,gold=g-b
  const pigment=Math.max(3-red,red-19,4-gold,gold-21,130-g)
  score[j]=Math.round(score[j]*clamp((pigment+1)/7))
 }
}

// Preserve hairlines, smooth the stippled edges where a pale wash meets
// the paper and restore opacity to isolated pixels inside a solid stroke.
function softenWatercolor(matte,w,h,l,r,t,b){
 const src=matte.slice()
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
  const i=y*w+x
  if(!src[i])continue
  const solid=src[i-1]+src[i+1]+src[i-w]+src[i+w]+src[i-w-1]+src[i-w+1]+src[i+w-1]+src[i+w+1]
  if(solid>1240)matte[i]=Math.max(src[i],Math.min(255,Math.round(solid/6)))
  else matte[i]=Math.round(src[i]*(.22+.78*solid/1240))
 }
}

// A gold keyline can touch the stem. Suppress low-contrast ink only along
// the margin. In the center, keep faint petals and brighter washes.
function watercolorSheet(score,w,h,slug,paper){
 // Keep the flowers of the full-bleed rhododendron study.
 if(slug==='1970.355.55-2-26145'){
  for(let j=0;j<score.length;j++){
   const i=j*4,red=paper[i]-paper[i+1]
   score[j]=red>19?Math.min(255,red*2+26):0
  }
  return
 }
 const faint=slug==='1970.355.160-2-26064'
 const cardinal=slug==='1970.355.338-2-25932'
 const wintergreen=slug==='1970.355.204-2-25942'
 const mallow=slug==='1970.355.336-2-26289'
 const backing=slug==='1970.355.559-2-26144'
 const tinted=slug==='1970.355.680-1-26021',queencup=slug==='1970.355.150-2-26250'
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const j=y*w+x,s=score[j]
  const inset=Math.min(x/w,(w-x-1)/w,y/h,(h-y-1)/h)
  if(wintergreen){
   // Keep the green runners from a brown wash beneath the berries.
   const p=4*j,r=paper[p],g=paper[p+1],b=paper[p+2]
   score[j]=y>=h*.49||x<w*.236||x>w*.793?0:
    Math.round(s*clamp((2*g-r-b-2)/14)*clamp((25-r+g)/7))
  }
  else if(cardinal){
   // Isolate the upper red raceme from the adjacent grass and dragonfly.
   const p=j*4,r=paper[p],g=paper[p+1],b=paper[p+2],u=x/w,v=y/h
   const stem=v<.171&&u>.357&&u<.488||Math.abs(u-.422-.12*v)<.018
   const pigment=clamp((r-g-36)/18)*clamp((249-g-b)/60)
   score[j]=v>.417||u<.28||u>.626?0:Math.round(Math.max(
    Math.min(255,s*1.2)*pigment,stem?s*clamp((153-g)/25):0))
  }
  else if(mallow&&y<h*.29){
   // The upper leaves cross a horizontal crease in the rose mallow sheet.
   const p=j*4
   score[j]=Math.round(s*clamp(Math.max((125-paper[p])/22,(paper[p+1]-paper[p]+34)/14)))
  }
  else if(backing&&x>w*.759)score[j]=Math.max(0,s-60)
  else if(faint&&x>w*.29&&x<w*.73&&y>h*.33&&y<h*.87)score[j]=Math.round(Math.min(255,s*1.66))
  else if(queencup&&y<h*.773&&paper[j*4]>=paper[j*4+1]&&paper[j*4+1]-paper[j*4+2]<24)score[j]=0
  else if(tinted&&y<h*.59){
   // A warm wash beneath these stalks touches the stems. The stalks
   // are green or much darker than the wash.
   const i=j*4,r=paper[i],g=paper[i+1],b=paper[i+2]
   score[j]=Math.round(s*clamp(Math.max((g-r+2)/6,(170-g)/26,(g-b-30)/18)))
   if(inset<.05)score[j]=0
  }else if(inset<.039)score[j]=Math.max(0,s-76)
  else if(inset<.051)score[j]=Math.max(0,s-24)
  else if(s<58)score[j]=Math.min(58,Math.round(Math.max(0,s-3)*1.44))
 }
}

// A narrow strip of the pale paper can stay attached to beetles or the
// hairline edges of a wing. Look for a darker stroke a few pixels inward.
// Preserve lightly colored interiors and isolated lines without a dark core.
function featherInk(paper,matte,score,w,h,l,r,t,b){
 const old=matte.slice(),sample=Buffer.from(paper)
 const dirs=[1,-1,w,-w,1+w,1-w,w-1,-w-1]
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
  const i=y*w+x
  if(!old[i]||score[i]>166||!score[i])continue
  let peak=0,near=i
  for(const d of dirs){
   if(old[i+d]>64&&old[i+2*d]>64)continue
   for(let k=1;k<=3;k++){
    const j=i-k*d
    if(!old[j])break
    const weight=score[j]-(k-1)*25
    if(weight>peak){peak=weight;near=j}
   }
  }
  if(peak<=score[i])continue
  const depth=clamp((peak-45)/92)
  const ink=clamp((score[i]-13)/Math.min(170,peak-6))
  const mix=depth*(1-ink)
  matte[i]=Math.round(old[i]*(1-mix))
  for(let c=0;c<3;c++)paper[i*4+c]=Math.round(sample[i*4+c]*(1-mix)+sample[near*4+c]*mix)
 }
}

// Adjust the ink threshold on discolored sheets before tracing the wings.
// Each entry specifies gain and fade, then optionally the widest gap
// in an outline to bridge and the bounds for restoring pale interiors.
const isInsectPrint=slug=>slug.includes('-insects-')||slug.endsWith('-wings')
const insectInk=new Map([
 ['10853025-insects-4-238',[1.25,1,2,[0.088,0.397,0.891,0.791]]],
 ['10854326-insects-4-202',[1.19,1,2,[0.131,0.172,0.915,0.89]]],
 ['11379957-insects-5-217',[0.97,20,1,[0.116,0.125,0.967,0.805]]],
 ['11379849-insects-5-92',[1.33,3,4,[0.12,0.177,0.905,0.892]]],
 ['14782592-insects-8-5',[1.18,0,3,[0.058,0.301,0.935,0.524]]],
 ['14786323-insects-8-573',[1.34,2,2,[0.32,0.224,0.741,0.648]]],
 ['56369837-wings',[1.13,0,2,[0.15,0.24,0.9,0.78]]],
 ['56370556-wings',[1.65,0]],
 ['56370616-wings',[2.15,0,5,[0.08,0.31,0.93,0.82]]],
 ['56371107-wings',[1.13,0,1,[0.25,0.29,0.74,0.76]]],
 ['56463040-wings',[1.16,0,3,[0.09,0.17,0.95,0.87]]],
 ['56463046-wings',[1.23,0,3,[0.09,0.23,0.9,0.88]]],
 ['56369635-wings',[1.31,0,3,[0.08,0.08,0.94,0.85]]],
 ['55443434-wings',[1,41]],
 ['56369549-wings',[1.75,0]],
 ['56370610-wings',[1.7,0,3,[0.08,0.22,0.9,0.89]]],
 ['56369497-wings',[1.23,0]],
 ['56370143-wings',[1.15,0,4,[0.08,0.1,0.94,0.86]]],
 ['56370280-wings',[1,14]],
 ['56463246-wings',[1.55,0,9,[0.055,0.29,0.94,0.88]]],
 ['56463248-wings',[1.3,0,9,[0.13,0.35,0.85,0.87]]],
 ['56369869-wings',[1.35,0,3,[0.1,0.12,0.89,0.52]]],
 ['56369867-wings',[1.06,0,2,[0.16,0.09,0.88,0.85]]],
 ['56463069-wings',[1.12,0,3,[0.06,0.13,0.94,0.82]]],
 ['56369760-wings',[1.26,0]],
 ['56370067-wings',[1.12,0,2,[0.08,0.13,0.92,0.84]]],
 ['56370555-wings',[1.14,0,3,[0.18,0.21,0.94,0.87]]],
 ['56463140-wings',[1.14,10,4,[0.08,0.12,0.92,0.77]]],
 ['56463157-wings',[1.22,0,4,[0.13,0.2,0.86,0.88]]],
 ['56462972-wings',[1.12,0,2,[0.08,0.18,0.9,0.78]]],
 ['56370285-wings',[1,12]],
 ['10736000-insects-1-32',[1.3,0]],
 ['10727157-insects-1-6',[1.25,0]],
 ['10864145-insects-1-43',[1,6]],
 ['10785206-insects-2-104',[1,60]],
 ['10785274-insects-2-766',[1,29]],
 ['10820605-insects-2-746',[1,36]],
 ['10851130-insects-3-133',[1.17,0]],
 ['10851156-insects-3-194',[1.24,0]],
 ['10851167-insects-3-198',[1.64,4]],
 ['10851276-insects-3-257',[1.2,0]],
 ['10850253-insects-3-385',[1.85,0]],
 ['10851408-insects-3-411',[1.28,1]],
 ['10851106-insects-3-73',[1.4,2]],
 ['10853009-insects-4-137',[1.2,0]],
 ['10854324-insects-4-190',[1.46,0]],
 ['10853038-insects-4-265',[1.4,0,3,[0.62,0.598,0.85,0.78]]],
 ['10853108-insects-4-516',[1.47,0]],
 ['10854304-insects-4-57',[1.3,0]],
 ['10854361-insects-4-484',[1.35,0]],
 ['10854383-insects-4-528',[1.72,0]],
 ['11379769-insects-5-24',[1.04,8]],
 ['11379879-insects-5-140',[1.11,0,4,[0.23,0.39,0.86,0.86]]],
 ['11379906-insects-5-157',[1.28,0,5,[0.055,0.496,0.735,0.905]]],
 ['11379914-insects-5-169',[1.22,0,5,[0.11,0.32,0.72,0.93]]],
 ['11379920-insects-5-177',[1.14,0,3,[0.21,0.07,0.89,0.67]]],
 ['11379944-insects-5-193',[1.45,0,4,[0.06,0.08,0.89,0.89]]],
 ['11375305-insects-5-40',[1.13,0,2,[0.23,0.05,0.73,0.95]]],
 ['11382842-insects-5-336',[1.61,1,5,[0.08,0.2,0.86,0.95]]],
 ['11382894-insects-5-400',[1.28,0,4,[0.14,0.31,0.84,0.81]]],
 ['11382902-insects-5-404',[1.24,0,3,[0.26,0.16,0.85,0.8]]],
 ['11382949-insects-5-459',[1.3,0,5,[0.13,0.2,0.88,0.86]]],
 ['11379809-insects-5-68',[1.2,0,5,[0.1,0.41,0.88,0.89]]],
 ['11383198-insects-5-722',[1.32,0,6,[0.1,0.06,0.9,0.89]]],
 ['10868959-insects-6-467',[1.21,0,4,[0.16,0.36,0.88,0.89]]],
 ['10868992-insects-6-603',[1.37,0,4,[0.15,0.24,0.84,0.86]]],
 ['10869023-insects-6-643',[1.32,0,5,[0.1,0.2,0.86,0.84]]],
 ['10869900-insects-6-495',[1.35,0,4,[0.12,0.34,0.87,0.79]]],
 ['10868841-insects-6-88',[1.2,0,4,[0.18,0.21,0.74,0.72]]],
 ['10869080-insects-6-759',[1.35,0,4,[0.12,0.34,0.85,0.88]]],
 ['10870010-insects-6-763',[1,6]],
 ['14777136-insects-8-126',[1.2,0,2,[0.12,0.13,0.92,0.81]]],
 ['14785856-insects-8-106',[1.33,0,3,[0.13,0.25,0.88,0.78]]],
 ['14786755-insects-8-146',[1.32,0,4,[0.14,0.15,0.86,0.83]]],
 ['14786764-insects-8-142',[1.2,18]],
 ['14786690-insects-8-241',[1.3,0,4,[0.2,0.17,0.89,0.74]]],
 ['14786711-insects-8-182',[1.15,0,4,[0.08,0.19,0.85,0.82]]],
 ['14782466-insects-8-557',[1.25,0]],
 ['14782553-insects-8-637',[1.29,0]],
 ['14782772-insects-8-66',[1.17,0,2,[0.1,0.18,0.86,0.71]]],
 ['14786347-insects-8-589',[1.13,2]],
 ['14782641-insects-8-9',[1.18,0,2,[0.07,0.13,0.9,0.79]]],
 ['14785905-insects-8-765',[1.17,0,3,[0.6,0.45,0.92,0.75]]]
])
// Mounted Bleeker illustrations can have both cream paper and dark board
// in one crop. Screen uncolored margins before finding a connected fish.
function bleekerInk(paper,score){
 for(let i=0;i<score.length;i++){
  const k=i*4,r=paper[k],g=paper[k+1],b=paper[k+2]
  const lo=Math.min(r,g,b),hi=Math.max(r,g,b),spread=hi-lo
  const ink=clamp((188-lo)/35)*Math.max(clamp((spread-15-.26*Math.max(0,lo-90))/24),clamp((161-lo)/68))
  score[i]=Math.floor(148*ink)
 }
}

// Faint uncolored anatomical diagrams can cross painted stems. Measure
// pigment relative to the surrounding paper, which can itself be yellow.
// Only apply this step to individually reviewed sheets or parts of a sheet.
export function suppressStudies(score,ink,w,h,settings){
 const [amount,...regions]=Array.isArray(settings)?settings:[settings]
 const broad=amount<0,threshold=Math.abs(amount)
 const core=new Uint8Array(w*h),near=new Uint8Array(w*h)
 // Protect dense paint and narrow colored lines, extending the protection
 // one pixel into the antialiased edge. The negative profile protects dense
 // neutral markings as well, for petals with a pale gray wash.
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const j=y*w+x
  if(score[j]<24)continue
  let painted=0
  for(let k=j-2*w;k<=j+2*w;k+=w)for(let i=k-2;i<=k+2;i++){
   if(score[i]>=34&&(broad||ink[i]>=threshold*.52))painted++
  }
  if(painted>=(broad?15:13)||ink[j]>threshold*1.31&&score[j]>52)core[j]=1
 }
 for(let j=w+1;j<core.length-w-1;j++){
  if(!core[j])continue
  near.fill(1,j-w-1,j-w+2)
  near.fill(1,j-1,j+2)
  near.fill(1,j+w-1,j+w+2)
 }
 const apply=(x0,y0,x1,y1)=>{
  const left=Math.round(x0*w),right=Math.round(x1*w),top=Math.round(y0*h),bottom=Math.round(y1*h)
  for(let y=top;y<bottom;y++)for(let j=y*w+left;j<y*w+right;j++){
   if(near[j]||score[j]<16)continue
   const strength=clamp(ink[j]/threshold-.38)
   score[j]=Math.round(score[j]*strength)
   near[j]=1 // Apply overlapping regions only once.
  }
 }
 if(!regions.length)apply(0,0,1,1)
 for(const region of regions)apply(...region)
}

// Three scans of the bound volume have a shadow over the dorsal spines.
// Estimate the light falloff from the blank leading edge for segmentation
// only. Leave the original pigment and the white patches on the fins intact.
const gutterDepth=new Map([
 ['42792069-porto-38139',.085],['42792094-porto-38144',.052],['42792140-porto-38151',.074]
])
function easeGutter(paper,w,h,depth,right){
 const copy=Buffer.from(paper)
 const distance=Math.ceil(w*.009)
 const plain=[251,235,211]
 const shadow=new Float32Array(w*3)
 for(let x=0;x<w;x++)for(let c=0;c<3;c++){
  let sum=0,n=0
  for(let i=Math.max(0,x-distance);i<=Math.min(w-1,x+distance);i++){
   sum+=paper[i*4+c]+paper[(w+i)*4+c]
   n+=2
  }
  shadow[x*3+c]=Math.max(0,plain[c]-sum/n)
 }
 for(let y=0;y<h;y++){
  const f=Math.exp(-y/(h*depth))
  for(let x=0;x<w;x++)for(let c=0;c<3;c++){
   const k=(y*w+x)*4+c
   copy[k]=Math.min(255,Math.round(paper[k]+shadow[x*3+c]*f))
  }
 }
 if(right)for(let y=0;y<h;y++)for(let c=0;c<3;c++){
  const last=((y+1)*w-1)*4+c
  const shade=Math.max(0,plain[c]-(copy[last]+copy[last-4])*.5)
  for(let x=0;x<w*.3;x++){
   const k=last-x*4
   copy[k]=Math.min(255,Math.round(copy[k]+shade*Math.exp(-x/(w*.067))))
  }
 }
 return copy
}

// On these bound Thomé pages both horizontal margins are clear at
// the spine. Measure the falloff at each end and interpolate down the
// page for segmentation only. Use the original pigment for the WebP.
const shadedSpines=new Set(['9519-thome-64','9513-thome-84-a','8655-thome-326','9015-thome-510'])
function levelSpine(paper,w,h){
 const stop=Math.floor(.6*w),out=Buffer.from(paper)
 const profile=bottom=>{
  const samples=new Float32Array(stop*3)
  const radius=Math.ceil(w*.008)
  for(let x=0;x<stop;x++){
   let n=0
   for(let u=Math.max(0,x-radius);u<=x+radius;u++)for(let v=3;v<11;v++){
    const i=4*((bottom?h-1-v:v)*w+u)
    for(let c=0;c<3;c++)samples[3*x+c]+=paper[i+c]
    n++
   }
   for(let c=0;c<3;c++)samples[3*x+c]/=n
  }
  for(let c=0;c<3;c++){
   const ref=samples[3*(stop-1)+c]
   for(let x=0;x<stop;x++)samples[3*x+c]=Math.max(0,ref-samples[3*x+c])
  }
  return samples
 }
 const top=profile(false),bottom=profile(true)
 for(let y=0;y<h;y++){
  const t=y/(h-1)
  for(let x=0;x<stop;x++)for(let c=0;c<3;c++){
   const j=3*x+c,i=4*(y*w+x)+c
   out[i]=Math.min(255,Math.round(paper[i]+top[j]*(1-t)+bottom[j]*t))
  }
 }
 return out
}

function inkMask(px,paper,w,h,album,row,watercolour,fish,review){
 const insect=isInsectPrint(row.slug)
 const profile=studyProfiles.get(row.slug)
 const ink=profile?new Uint8Array(w*h):null
 const depth=gutterDepth.get(row.slug)
 const leveled=shadedSpines.has(row.slug)?levelSpine(paper,w,h):
  depth?easeGutter(paper,w,h,depth,row.slug==='42792069-porto-38139'):paper
 const score=paperField(leveled,w,h,insect||watercolour||album==='walcott'||album==='lilies'&&row.slug.endsWith('-enhanced'),ink)
 if(insect){
  const [strength,fade]=insectInk.get(row.slug)||[1.13,0]
  for(let i=0;i<score.length;i++)score[i]=Math.round(255*clamp((score[i]-fade)*strength/255))
 }
 if(album==='walcott')watercolorSheet(score,w,h,row.slug,paper)
 const mounted=row.slug.endsWith('-bleeker')
 if(mounted)bleekerInk(paper,score)
 const colour=watercolour&&fish&&!inkProfiles.has(row.slug)?score.slice():null
 if(colour&&!mounted)pencilEdges(paper,score,w,h)
 if(!fish||watercolour)clearBinding(score,w,h)
 // These engraved flowers and grasses are particularly light in the scan.
 const detail=fine.get(row.slug)||(!row.slug.startsWith('8706630-')&&pale.get(row.slug))
 if(detail&&album==='walcott'){
  const [x0,y0,x1,y1]=detail
  const lines=score.slice()
  pencilEdges(paper,lines,w,h)
  for(let y=Math.floor(y0*h);y<y1*h;y++)for(let x=Math.floor(x0*w);x<x1*w;x++){
   const j=y*w+x
   score[j]=Math.min(255,Math.max(lines[j],Math.round(score[j]*2.7)))
  }
 }else if(detail&&!watercolour){
  const [x0,y0,x1,y1]=detail
  const faint=faintLines.has(row.slug)
  for(let y=Math.floor(y0*h);y<y1*h;y++)for(let x=Math.floor(x0*w);x<x1*w;x++){
   const j=y*w+x
   score[j]=Math.min(255,Math.round(faint?Math.max(0,score[j]-3)*3.7:Math.max(0,score[j]-4)*2.2))
  }
 }
 if(row.slug==='8755931-curtis-69'){
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/w,v=y/h
   if(v>.95-.247*u&&u>.27||u<.40&&v<.095||u<.16&&v>.269&&v<.34)score[y*w+x]=0
  }
 }
 if(row.slug==='9194-thome'){
  // Keep the fruiting branch. The flowers below are a separate figure.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=x/w,b=y/h
   if(b>.19&&a<.115||b>.36&&a<.32||b>.70||b>.59&&a<.36||b<.23&&a>.74)score[y*w+x]=0
  }
 }
 if(row.slug==='8736-thome'){
  for(let y=Math.floor(.82*h);y<h;y++)for(let x=Math.floor(.8*w);x<w;x++)score[y*w+x]=0
 }
 if(row.slug==='8950-thome'){
  for(let y=0;y<h;y++)for(let x=0;x<w*.26;x++){
   const j=y*w+x
   if(paper[j*4]>paper[j*4+1]+2||x<.032*w||y>.78*h)score[j]=0
  }
 }
 if(coloredSprigs.has(row.slug)){
  for(let j=0;j<score.length;j++){
   const k=j*4,r=paper[k],g=paper[k+1],b=paper[k+2],light=Math.min(r,g,b)
   const pigment=Math.max(r,g,b)-light
   if(light>115&&pigment<22)score[j]=Math.round(score[j]*clamp((pigment-7)/15))
  }
 }
 if(grayscaleStudies.has(row.slug))excludeStudies(score,paper,w,h)
 fadeBinding(score,paper,w,h,row.slug)
 // White petals can be brighter than the paper. Retain the faint
 // outlines inside the flower bounds without admitting the whole page.
 if((album==='lilies'||magazine(row))&&pale.has(row.slug)){
  const [x0,y0,x1,y1]=pale.get(row.slug)
  const colour=paperField(paper,w,h,true)
  const lines=colour.slice()
  pencilEdges(paper,lines,w,h)
  const clean=row.slug.endsWith('-enhanced')
  const dark=magazine(row)&&!paleEngravings.has(row.slug)
  for(let y=Math.floor(y0*h);y<y1*h;y++)for(let x=Math.floor(x0*w);x<x1*w;x++){
   const j=y*w+x
   const signal=clean?colour[j]*3.25:Math.max(0,colour[j]-4)*2.2
   if(dark)score[j]=Math.max(score[j],Math.min(255,Math.round(Math.max(0,colour[j]-7)*1.72)),colour[j]>13?lines[j]:0)
   else score[j]=Math.max(score[j],Math.min(255,Math.round(signal)),colour[j]>6?lines[j]:0)
  }
 }
 if(ink)suppressStudies(score,ink,w,h,profile)
 if(orchidWash.has(row.slug))fadeOrchidWash(paper,score)
 if(album==='flora')removeScale(paper,w,h,score)
 if(row.slug==='8950-thome'){
  for(let y=Math.floor(.654*h);y<h;y++)for(let x=Math.ceil(.70*w);x<w;x++)score[y*w+x]=0
 }
 applyDetails(detailMasks.get(row.slug),score,w,h,true)
 applyDetails(omitMasks.get(row.slug),score,w,h,false)
 const crop=focus.get(row.slug)||[0,0,1,1]
 // Reserve a blank boundary so neighboring rows cannot wrap in the flood.
 const border=fish?1:Math.max(2,Math.round(w*.012))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const j=y*w+x
  if(x<border||x>=w-border||y<border||y>=h-border||px[j*4+3]<20||
    x<crop[0]*w||y<crop[1]*h||x>=crop[2]*w||y>=crop[3]*h)score[j]=0
 }
 const entry=checkedEngraving(album,row)
 const decision=review?.engraving===undefined?entry:review.engraving
 const pass=decision&&engravingPass(decision,w,h)
 const {matte,l,r,t,b}=selectSubject(score,w,h,fish,row.slug,insect||mounted,magazine(row),review,pass)
 if(pass&&entry===decision)pass.verify(entry)
 if(pass&&review?.record)review.record(pass.summary())
 if(insect){
  softenWatercolor(matte,w,h,l,r,t,b)
  featherInk(paper,matte,score,w,h,l,r,t,b)
  applyDetails(omitMasks.get(row.slug),matte,w,h,false)
 }
 if(mounted){
  softenWatercolor(matte,w,h,l,r,t,b)
  featherInk(paper,matte,score,w,h,l,r,t,b)
 }else if(colour)trimContour(matte,colour,w,h)
 return {matte,l,r,t,b}
}

// Scans are already anti-aliased against the paper. At an outside edge,
// estimate the fraction of pigment in the mixed pixel from a nearby paper
// sample and the next intact stroke. On navy, carrying that paper color
// into the final image would leave a bright outline. Ignore highlights,
// pale petals and isolated lines where no inward sample supports a blend.
export function releasePaper(px,matte,w,h,l,r,t,b){
 const dirs=[1,-1,w,-w,1+w,1-w,w-1,-w-1]
 const alpha=matte.slice(),sample=Buffer.from(px)
 for(let y=Math.max(1,t);y<=Math.min(h-2,b);y++)for(let x=Math.max(1,l);x<=Math.min(w-2,r);x++){
  const i=y*w+x,k=i*4
  if(!alpha[i]||px[k]+px[k+1]+px[k+2]<325)continue
  let weight=0,opacity=1,inside=0
  for(const d of dirs){
   if(alpha[i+d]>64||alpha[i-d]<222)continue
   const a=(i+d)*4,z=(i-d)*4
   if(Math.min(px[a],px[a+1],px[a+2])<181)continue
   const dr=px[a]-sample[z],dg=px[a+1]-sample[z+1],db=px[a+2]-sample[z+2]
   if(dr+dg+db<130)continue
   const red=px[a]-px[k],green=px[a+1]-px[k+1],blue=px[a+2]-px[k+2]
   const part=(red*dr+green*dg+blue*db)/(dr*dr+dg*dg+db*db)
   if(part<0||part>.9)continue
   const error=Math.hypot(red-part*dr,green-part*dg,blue-part*db)
   const score=clamp((45-error)/25)*clamp((dr+dg+db-130)/145)*(1-part)
   if(score>weight){weight=score;opacity=part;inside=z}
  }
  if(!weight)continue
  for(let c=0;c<3;c++)px[k+c]=Math.round(px[k+c]*(1-weight)+sample[inside+c]*weight)
  matte[i]=Math.min(alpha[i],Math.round(255*Math.max(.18,opacity,1-weight)))
 }
}

// Some figures were printed sideways to fit their sheets. Restore their
// orientation without mirroring any asymmetric markings.
const printTurns=new Map([
 ['54964125-bleeker',90],['56684444-bleeker',90],['56684480-bleeker',90],
 ['56684557-bleeker',90],['54961422-bleeker',90],['54961426-bleeker',90],
 ['54961545-bleeker',270],['56369497-wings',90],['56369550-wings',90]
])
function finishPrint(paper,w,h,limitSize,fish,matte,l,r,t,b,turn){
 const width=r-l+1,height=b-t+1
 const rgba=Buffer.alloc(width*height*4)
 let visible=0,light=0
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
  const j=y*w+x,a=matte[j]
  if(!a)continue
  const k=j*4,i=((y-t)*width+x-l)*4
  const red=paper[k],green=paper[k+1],blue=paper[k+2]
  const lum=(red+green*2+blue)/4
  const lift=fish?1:1.12
  for(let c=0;c<3;c++){
   const v=paper[k+c]
   // A slight tonal lift keeps dark engraved details legible against navy.
   const value=v+(v-lum)*(fish?.07:.16)+Math.max(0,185-lum)*(lift-1)
   rgba[i+c]=Math.round(255*clamp(value/255))
  }
  rgba[i+3]=a
  if(a>100){visible++;if(Math.min(red,green,blue)>190)light++}
 }
 const area=visible/(width*height),span=Math.max(width/w,height/h)
 assert.ok(area>.004&&area<.95&&span>.08,'Review silhouette area')
 const size=Math.max(width,height),scale=limitSize?Math.min(1,504/size):1
 const pad=Math.round(size*scale*.071)
 const xpad=Math.max(pad,Math.ceil((144-width*scale)/2)),ypad=Math.max(pad,Math.ceil((144-height*scale)/2))
 const image=sharp(rgba,{raw:{width,height,channels:4}})
 if(scale<1)image.resize(504,504,{fit:'inside'})
 if(turn)image.rotate(turn).extend({left:ypad,right:ypad,top:xpad,bottom:xpad,background})
 else image.extend({left:xpad,right:xpad,top:ypad,bottom:ypad,background})
 return {image,stats:{l,r,t,b,area,span,visible,light:light/visible,width,height}}
}

// A transparent margin alone does not make a transparent specimen. Reject a
// white page inset inside a clear WebP as well as a fully opaque background.
// In a botanical print a small explanatory figure can touch the main
// plant. Its corners can survive extraction even when every outer margin
// is transparent. Look for adjacent straight edges and a filled interior.
function insetPanel(data,w,h,l,r,t,b){
 const run=Math.max(15,Math.ceil(Math.max(b-t,r-l)*.062))
 const stride=w*4
 function corner(i,step,down){
  // Demand support along both edges. Allow two soft pixels at the corner.
  let side=0,filled=0,pale=0
  for(let k=0;k<run;k++){
   const j=i+k*down
   if(data[j]>=140&&data[j-step]<128)side++
   if(data[j+(run-1)*step]>=140&&data[j+(run>>1)*step]>=140)filled++
   // Straight cuts at a stem or waterline are common in nature prints.
   // A sheet has a broad, consistently pale area behind the figure.
   for(let q=1;q<run;q+=3){
    const p=j+q*step
    const low=Math.min(data[p-3],data[p-2],data[p-1]),high=Math.max(data[p-3],data[p-2],data[p-1])
    if(low>162&&high-low<42)pale++
   }
  }
  return side>=run-2&&filled>=run-2&&pale>run*Math.ceil((run-1)/3)*.58
 }
 for(let y=Math.max(t,2);y<=Math.min(h-3,b);y++){
  let up=0,down=0
  for(let x=l;x<=r;x++){
   const i=y*stride+x*4+3
   if(data[i]<156){up=down=0;continue}
   up=data[i-2*stride]<72?up+1:0
   down=data[i+2*stride]<72?down+1:0
   if(up>=run||down>=run){
    const dy=up>=run?stride:-stride
    if(y+(run-1)*Math.sign(dy)<0||y+(run-1)*Math.sign(dy)>=h)continue
    if(x<=w-3&&corner(i,-4,dy)||x>=run+1&&corner(i-(run-1)*4,4,dy))return true
   }
  }
 }
 return false
}

// Warm, aged paper can leave a thin discolored strip at a cut edge even
// without a complete rectangle. A long, perfectly straight pale margin on
// the very outside of the specimen calls for another pass through review.
function paperStrip(data,w,l,r,t,b){
 const run=Math.max(34,Math.ceil(Math.max(b-t,r-l)*.15))
 const line=(i,step,inward,length)=>{
  const edge=j=>+(data[j]>=93&&data[j-inward]<65&&data[j-3]>=176&&data[j-2]>=136&&data[j-1]>=48)
  let found=0
  for(let a=0;a<length;a++,i+=step){
   found+=edge(i)
   if(a>=run)found-=edge(i-run*step)
   if(found>=run*.55)return true
  }
  return false
 }
 const stride=4*w
 for(let k=0;k<3;k++){
  if(line((t+k)*stride+4*l+3,4,stride,r-l+1)||line((b-k)*stride+4*l+3,4,-stride,r-l+1)||
     line(t*stride+4*(l+k)+3,stride,4,b-t+1)||line(t*stride+4*(r-k)+3,stride,-4,b-t+1))return true
 }
 return false
}

// A scan can have a transparent middle and still carry a page border.
// Flag long thin rules at the edge of the subject, including dark bindings
// and strips of paper which only survive along one side of the scan.
function hasFrame(data,w,l,r,t,b,threshold=96){
 const span=Math.max(r-l+1,b-t+1)
 const strip=Math.max(3,Math.round(span*.026))
 function side(start,step,inward,length,depth){
  if(length<span*.56||depth<5*strip)return false
  let hits=0,detached=0,aligned=0
  const tolerance=Math.max(2,Math.round(span*.008))
  for(let x=0;x<length;x++,start+=step){
   let i=0
   while(i<strip&&data[start+inward*i]<threshold)i++
   if(i===strip)continue
   hits++
   if(i<tolerance)aligned++
   if(data[start+inward*strip*2]<48&&data[start+inward*strip*3]<48)detached++
  }
  // Slightly bowed blades of grass and tails can also run along the rim.
  return hits>length*.76&&aligned>length*.74&&detached>length*.44
 }
 const top=(t*w+l)*4+3,width=r-l+1,height=b-t+1,row=w*4
 return side(top,4,row,width,height)||side(top+(b-t)*row,4,-row,width,height)||
  side(top,row,4,height,width)||side(top+(r-l)*4,row,-4,height,width)
}

// Some transparent artwork includes a faint outline of the export canvas.
// Remove it only if all four sides are complete, with a completely clear
// gap to the subject. A white petal, antenna or fin must never be clipped.
export function trimExportFrame(data,w,h){
 const edge=(offset,step,n)=>{
  for(let i=0;i<n;i++,offset+=step)if(data[offset*4+3]<24)return false
  return true
 }
 if(!edge(0,1,w)||!edge((h-1)*w,1,w)||!edge(0,w,h)||!edge(w-1,w,h))return false
 const band=Math.max(3,Math.ceil(Math.min(w,h)*.006)),gap=band*4
 if(gap*2>=Math.min(w,h))return false
 const clear=(offset,step,n)=>{
  for(let i=0;i<n;i++,offset+=step)if(data[offset*4+3])return false
  return true
 }
 for(let i=band;i<gap;i++){
  if(!clear(i*w+i,1,w-2*i)||!clear((h-i-1)*w+i,1,w-2*i)||
     !clear(i*w+i,w,h-2*i)||!clear(i*w+w-1-i,w,h-2*i))return false
 }
 for(let y=0;y<h;y++){
  const i=y*w*4
  if(y<band||y>=h-band)data.fill(0,i,i+4*w)
  else{
   data.fill(0,i,i+4*band)
   data.fill(0,i+(w-band)*4,i+4*w)
  }
 }
 return true
}

// Some early sprites have a diffuse translucent glow outside the body.
// Fade the low-opacity wash only on reviewed tiles. Opacity 155 is the
// threshold used by geometry.mjs. All relief samples stay identical.
export function fadeGlow(data){
 let changed=0
 for(let i=3;i<data.length;i+=4){
  const a=data[i]
  if(!a||a>=155)continue
  const t=Math.max(0,(a-52)/103)
  const value=Math.round(a*t*t*(3-2*t))
  if(value!==a)changed++
  data[i]=value
 }
 return changed
}

// A pale export glow can hug an irregular outline and pass every test for
// a rectangular sheet. Measure the spread of translucent, nearly neutral
// paint. A gradual fade crosses several opacity levels over four samples.
// A milky patch between stems can instead be almost uniformly bright.
// Scale the sample spacing with the image. Preserve opaque white plumage,
// fine edges and the low-opacity membranes between insect wing veins.
function hasWhiteHaze(data,w,h,painted){
 const d=Math.max(2,Math.round(Math.min(w,h)/128))
 const steps=[4*d,-4*d,4*d*w,-4*d*w]
 const pale=i=>{
  const low=Math.min(data[i],data[i+1],data[i+2])
  const high=Math.max(data[i],data[i+1],data[i+2])
  return low>=166&&high>=192&&high-low<=54
 }
 let fade=0,milky=0
 for(let y=d;y<h-d;y++){
  for(let x=d,i=4*(w*y+d);x<w-d;x++,i+=4){
   const a=data[i+3]
   if(a<24||a>=224||!pale(i))continue
   if(a>=150&&Math.min(data[i],data[i+1],data[i+2])>=213){
    let broad=true
    for(const step of steps){
     const j=i+step
     if(data[j+3]<112||data[j+3]>=245||!pale(j)){broad=false;break}
    }
    if(broad&&++milky>painted*.025)return true
   }
   if(a>180||x<d*2||x>=w-d*2||y<d*2||y>=h-d*2)continue
   for(const step of steps){
    const before=i-step,after=i+step,end=after+step
    const lo=data[before+3],hi=data[after+3]
    if(lo>=22&&lo<a-5&&hi>=a+6&&hi<=a+85&&data[end+3]>=hi+5&&
       pale(before)&&pale(after)&&pale(end)){
     if(++fade>painted*.075)return true
     break
    }
   }
  }
 }
 return false
}

export function checkPlateMask(data,{width:w,height:h,channels},name){
 assert.ok(w>=128&&h>=128&&channels===4&&data.length===4*w*h,'Bad size for '+name)
 let l=w,t=h,r=-1,b=-1,visible=0,clear=0,open=0,soft=0
 let left=w,top=h,right=-1,bottom=-1
 const rim=Math.max(2,Math.floor(Math.min(w,h)*.035))
 const edge=w*h-(w-2*rim)*(h-2*rim)
 // Walk the alpha channel by row. Only clear pixels need a margin test.
 for(let y=0,k=3;y<h;y++){
  const outer=y<rim||y>=h-rim
  for(let x=0;x<w;x++,k+=4){
   const a=data[k]
   if(a<24){
    clear++
    if(outer||x<rim||x>=w-rim)open++
   }else{
    if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;bottom=y
    if(a<224)soft++
    if(a<96)continue
    visible++
    if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;b=y
   }
  }
 }
 assert.ok(visible>w*h*.005,'Blank painting for '+name)
 assert.ok(clear>w*h*.14&&open>edge*.66,'Opaque background for '+name)
 assert.ok(visible<(r-l+1)*(b-t+1)*.956,'Rectangular backing for '+name)
 assert.ok(!hasFrame(data,w,l,r,t,b),'Scan frame on '+name)
 // Inspect the translucent extent too. A resized one-pixel border can sit
 // well outside the opaque subject and retain less than 15% opacity.
 if(Math.max(l-left,right-r,t-top,bottom-b)>2){
  assert.ok(!hasFrame(data,w,left,right,top,bottom,24),'Translucent scan frame on '+name)
 }
 assert.ok(!insetPanel(data,w,h,l,r,t,b),'Inset panel on '+name)
 const painted=w*h-clear
 if(soft>painted*.025)assert.ok(!hasWhiteHaze(data,w,h,painted),'White haze on '+name)
 return {straightMargin:paperStrip(data,w,l,r,t,b)}
}

// Bird Album exports a roughly ten-pixel white sticker edge on a 1070 px
// canvas. Work at half scale before the final downsample. Only the outside
// of the sticker loses opacity. Snowy plumage and eye glints are untouched.
export function removeSticker(data,w,h){
 assert.equal(Math.max(w,h),535,'Review changed sticker dimensions')
 const n=w*h,d=new Float32Array(n)
 for(let j=0;j<n;j++){
  const a=data[4*j+3]
  d[j]=a<128?a/255-.5:Math.min(12,a/255+.5)
  if(a>207)d[j]=12
 }
 const diag=Math.SQRT2
 for(let y=1;y<h;y++)for(let j=w*y+1;j<w*(y+1)-1;j++){
  d[j]=Math.min(d[j],1+d[j-w],1+d[j-1],diag+d[j-w-1],diag+d[j-w+1])
 }
 for(let y=h-2;y>=0;y--)for(let j=w*(y+1)-2;j>w*y;j--){
  d[j]=Math.min(d[j],1+d[j+w],1+d[j+1],diag+d[j+w-1],diag+d[j+w+1])
 }
 // The contour rounds off notches between toes and feathers. Follow only
 // the connected pure white ink into these corners, bounded in depth.
 const reach=new Uint8Array(n),queue=new Int32Array(n)
 let end=0
 for(let j=0;j<n;j++)if(d[j]>=2.8&&d[j]<4.6){
  reach[j]=1;queue[end++]=j
 }
 for(let start=0;start<end;start++){
  const j=queue[start]
  if(reach[j]>22)continue
  for(let v=0;v<4;v++){
   const a=j+(v===0?-w:v===1?w:v===2?-1:1),k=a*4
   if(a<0||a>=n||reach[a]||d[a]<4.6||data[k+3]<224)continue
   if(Math.min(data[k],data[k+1],data[k+2])<250)continue
   reach[a]=reach[j]+1;queue[end++]=a
  }
 }
 for(let j=0;j<n;j++){
  const k=j*4,a=data[k+3],distance=d[j]
  if(reach[j]>1){data[k+3]=0;continue}
  if(a===0||distance>10)continue
  const lo=Math.min(data[k],data[k+1],data[k+2])
  const paper=clamp((lo-225)/26)
  const alpha=clamp((distance-4.45)*1.2+.4-paper*1.15)
  const tint=clamp((250-lo)/50)
  const keep=Math.min(alpha,Math.max(tint,clamp((distance-5.45)/1.1)))
  data[k+3]=Math.round(a*keep)
  if(keep<=0||distance>6.8||tint<.05)continue
  // Reduce the white fringe where the old edge was antialiased with ink.
  let nearest=j
  for(const i of [j-1,j+1,j-w,j+w])if(d[i]>d[nearest])nearest=i
  const blend=clamp((6.65-distance)*.55)*(1-Math.abs(lo-193)/205)
  for(let ch=0;ch<3;ch++)data[k+ch]=Math.round(data[k+ch]*(1-blend)+data[4*nearest+ch]*blend)
 }
}

// Fit the silhouette rather than the input canvas. Different collections
// export very different margins. Preserve natural proportions throughout.
export function fitSpecimen(data,w,h,{side=288,pad=16,cutoff=72}={}){
 let l=w,t=h,r=-1,b=-1
 for(let j=0;j<w*h;j++)if(data[j*4+3]>=cutoff){
  const x=j%w,y=(j-x)/w
  if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
 }
 assert.ok(r>l&&b>t,'No visible subject')
 l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(w-1,r+2);b=Math.min(h-1,b+2)
 return sharp(data,{raw:{width:w,height:h,channels:4}}).extract({left:l,top:t,width:r-l+1,height:b-t+1})
  .resize(side,side,{fit:'contain',background}).extend({left:pad,right:pad,top:pad,bottom:pad,background})
}

// Match the light on the painted plates. Model a very soft light from the
// upper left using only the supplied silhouette at several scales. Keep
// markings, holes, translucent fins and white undersides in the source.
async function lightMarine(data,w,h){
 const alpha=Buffer.alloc(w*h)
 for(let j=0;j<alpha.length;j++)alpha[j]=data[4*j+3]
 const scales=[3,13,44]
 const fields=await Promise.all(scales.map(sigma=>
  sharp(alpha,{raw:{width:w,height:h,channels:1}}).greyscale().blur(sigma).raw().toBuffer()
 ))
 const shade=new Float32Array(alpha.length)
 for(const [i,field] of fields.entries()){
  const step=scales[i],dx=Math.ceil(.55*step),dy=step*w
  const strength=[.14,.23,.32][i]/255
  for(let j=0;j<alpha.length;j++){
   if(!alpha[j])continue
   const x=j%w,a=j+dy+dx,b=j-dy-dx
   const up=x>=dx&&b>=0?field[b]:0
   const down=x+dx<w&&a<field.length?field[a]:0
   shade[j]+=strength*(down-up)
  }
 }
 for(let j=0;j<alpha.length;j++){
  if(!alpha[j])continue
  const tone=shade[j],light=Math.max(0,tone),shadow=Math.min(0,tone)
  for(let c=0;c<3;c++){
   const k=j*4+c,v=data[k]
   const reflect=(255-v)*(.43+v/255*.62)
   const shift=reflect*light*(1-c*.055)+v*shadow*(1-c*.07)
   data[k]=Math.max(0,Math.min(255,Math.round(v+shift)))
  }
 }
}

export async function marineSpecimen(data,w,h){
 assert.equal(Math.max(w,h),900,'Review changed Sea Album export')
 const {data:rgba,info}=await fitSpecimen(data,w,h,{side:518,pad:29,cutoff:12}).raw().toBuffer({resolveWithObject:true})
 await lightMarine(rgba,info.width,info.height)
 return sharp(rgba,{raw:{width:info.width,height:info.height,channels:4}})
}
