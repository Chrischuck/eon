// One transparent, square illustration (or an evenly spaced square atlas).
// Write each painting under its stable ID. No changes to older tile numbers.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {taxonomy} from './taxonomy.mjs'
import {runInNewContext} from 'node:vm'
import {appendPaintings,paintingKey,paintingTile,readPaintings} from './museum-art.mjs'
import sharp from 'sharp'
import {checkPlateMask} from './museum-matte.mjs'
import assert from 'node:assert/strict'

import {pathToFileURL} from 'node:url'

// A PNG can have an alpha channel while still painting a white rectangle.
// Check the source before attributing connected pixels to adjacent subjects.
export function checkTransparency(pixels){
 let transparent=0
 for(let i=3;i<pixels.length;i+=4)if(pixels[i]<=22)transparent++
 assert.ok(transparent>=pixels.length/40,'Expected a transparent background on at least 10% of the sheet')
}

// The rest of a partly failed sheet can still be useful. Check original
// cell boundaries before masking so translucent paper cannot disappear
// into an adjacent component and leave a misleading partial specimen.
export function cellBackground(pixels,width,x0,y0,x1,y1){
 const gutter=Math.min(x1-x0,y1-y0)*.08
 let clear=0,edge=0,blank=0
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const transparent=pixels[(y*width+x)*4+3]<=22
  if(transparent)clear++
  if(Math.min(x-x0,x1-1-x,y-y0,y1-1-y)<gutter){
   edge++
   if(transparent)blank++
  }
 }
 return clear>=(x1-x0)*(y1-y0)*.1&&blank>=edge*.45
}

// A soft crop can look transparent on a light viewer but form a visible
// straight ledge on the navy mount. Look for a sustained band at the same
// depth, rather than scattered bright whiskers or individual white marks.
export function fringeSpan(data,{width:w,height:h}){
 let best=0
 for(const [length,depth,origin,along,inward] of [[w,h,0,1,w],[w,h,w*(h-1),1,-w],[h,w,0,w,1],[h,w,w-1,w,-1]]){
  const last=new Int32Array(depth).fill(-10),span=new Int32Array(depth)
  const stride=inward*4
  for(let x=0;x<length;x++){
   let k=(origin+x*along)*4+3
   for(let j=0;j+5<depth;j++,k+=stride){
    if(data[k]<10)continue
    if(data[k]<135&&data[k+stride]<158&&data[k+stride*2]<168&&data[k+stride*3]<180&&data[k+stride*2]>=11&&data[k+stride*4]>=10){
     for(let a=j;a<=j+1;a++){
      span[a]=x-last[a]<=2?span[a]+1:1
      last[a]=x
      best=Math.max(best,span[a])
     }
    }
    break
   }
  }
 }
 return best
}

// The sheet can contain isolated washes below the opacity of any
// assigned ink. Clipping those washes to the crop leaves pale square
// corners. Keep the soft edge of each assigned detail, including hairs
// and separated markings, and discard unanchored background.
export function clearLooseWash(pixels,w,h){
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=4*(w*y+x)+3
  if(!pixels[k]||pixels[k]>=48)continue
  let anchored=false
  for(let b=Math.max(0,y-2);b<=Math.min(y+2,h-1)&&!anchored;b++){
   for(let a=Math.max(0,x-2);a<=Math.min(x+2,w-1);a++){
    if(pixels[(b*w+a)*4+3]>=48){anchored=true;break}
   }
  }
  if(!anchored)pixels[k]=0
 }
}

export function softenFringe(pixels,w,l,t,r,b,pad){
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
  const k=4*(w*y+x)+3,a=pixels[k]
  if(a===0||a>=150)continue
  const edge=Math.min(x-l,r-x,y-t,b-y)
  // Attenuate diffuse low-alpha patches while retaining fine, denser
  // anatomical features, including translucent fins and insect wings.
  const keep=smooth((a-24)/126)
  const falloff=smooth(edge/(pad+2))
  pixels[k]=Math.round(a*(keep+(1-keep)*falloff*smooth(a/96)))
 }
}

// A scan or an illustration can depict clear membranes as opaque white.
// Only apply this at packing time to individually checked wing studies.
// Keep strong colored markings, dark veins and the white legs intact.
// A new edition of the source must be reviewed again before opting in.
// Outer extent on either side of the body in each cell. Keep opaque
// wings and the helicopter damselfly’s white band just inside its tips.
const clearWingSheets=new Map([
 ['5240c293ad0a2f4545d33d60cf0242d2bccaee5cb2c0e42888dbf86c013aed56',{reach:[1,1,1,1,1,1,1,1,1]}],
 ['2bf34892fe9b23e50b837a170f6835df68a6e8fc80d403ea9dde4873384eafcf',{reach:[1,1,0,1,0,.35,1,1,0]}],
 // True flies hold their wings farther back than damselflies and dragonflies.
 ['e15c621f1abc4c0528600609e08f401c0ed018518ab7cbcbd02a7d51a3b4a9ac',{reach:[1,1,1,1,1,1,1,1,1],end:1.12}],
 ['0cf4607d252457bcda54a5e209e17aebccd794ee6d4b95cebdcf0cd982e66125',{reach:[0,0,1,1,1,1,0,0,1],end:1.12}],
 ['324a990ad269dc2e48347429654af77a2828bafcd14fc63909d1ce2f61af93c6',{reach:[1,1,1,1],end:1.12}],
 // Cicadas can hold their forewings close together beyond the abdomen.
 ['ad6a240179224919c326d4278d39923dd5b03553a91df91b653561205fc03bf0',{reach:[1,0,0,1,0,0,1,1,1],end:1.12}],
 ['fe308fe4daa75d70c0c57148749776ef446f3fc4b83828fe12d26572937dcbe6',{reach:[0,1,0,1],end:1.12,tail:.74}]
])
export function wingOpacity(rgba,w,l,t,r,b,reach=1,end=.7,tail=1.5){
 const width=r-l+1,height=b-t+1
 const smooth=f=>f<=0?0:f>=1?1:f*f*(3-2*f)
 for(let y=t;y<=b;y++){
  const v=(y-t)/height
  const band=smooth((v-.04)/.06)*smooth((end-v)/.12)
  if(!band)continue
  // The abdomen tapers before the gap between these long folded wings.
  // Let the margin shrink with it instead of leaving two opaque stripes.
  const taper=.14*smooth((v-tail+.28)/.28)
  for(let x=l;x<=r;x++){
   const k=4*(w*y+x)
   if(!rgba[k+3])continue
   const distance=Math.abs((x-l)/width-.5)
   const side=smooth((distance-.065+taper)/.068)*smooth((reach-distance)/.039)
   const low=Math.min(rgba[k],rgba[k+1],rgba[k+2])
   const wash=smooth((low-96)/145)
   rgba[k+3]=Math.round(rgba[k+3]*(1-.84*side*band*wash))
  }
 }
}

export async function encodeSheet(file,ids,onIssue){
 const n=Math.sqrt(ids.length)
 assert.ok(Number.isInteger(n)&&n>0&&ids.length<65535,'Invalid grid')
 const image=sharp(file,{limitInputPixels:8192*8192})
 const {width,height,hasAlpha}=await image.metadata()
 assert.ok(hasAlpha&&width===height&&width/n>=192,'Expected transparent square cells at least 192 px across')
 // Detect slight atlas misalignment. Assign connected ink to its center cell
 // so a tusk or antenna extending into a gutter isn't cut off or pasted onto
 // the next specimen. Retain separate parts like spores in their own cells.
 const pixels=await image.toColourspace('srgb').ensureAlpha().raw().toBuffer()
 checkTransparency(pixels)
 const glass=clearWingSheets.get(createHash('sha256').update(typeof file==='string'?readFileSync(file):file).digest('hex'))
 const owner=new Uint16Array(width*height),queue=new Int32Array(owner.length)
 // Track the entire assigned silhouette, including any wing, spine or tail
 // that extends beyond the usual gutter. A faint fringe alone must not
 // expand the crop or pull in an adjacent specimen.
 const bounds=ids.map(()=>({l:width,t:height,r:-1,b:-1}))
 const ink=j=>pixels[j*4+3]>=48
 const unit=width/n
 for(let start=0;start<owner.length;start++){
  if(!ink(start)||owner[start])continue
  let xsum=0,ysum=0,head=0,end=0
  function push(j){
   if(!owner[j]&&ink(j)){owner[j]=65535;queue[end++]=j}
  }
  push(start)
  while(head<end){
   const j=queue[head++],x=j%width,y=(j-x)/width
   xsum+=x;ysum+=y
   for(let dy=Math.max(-1,-y);dy<=1&&y+dy<height;dy++){
    for(let dx=Math.max(-1,-x);dx<=1&&x+dx<width;dx++)push(j+dy*width+dx)
   }
  }
  const cell=1+Math.floor(xsum/end/unit)+n*Math.floor(ysum/end/unit)
  const box=bounds[cell-1]
  for(let i=0;i<end;i++){
   const j=queue[i]
   owner[j]=cell
   if(pixels[j*4+3]<70)continue
   const x=j%width,y=(j-x)/width
   box.l=Math.min(box.l,x);box.r=Math.max(box.r,x)
   box.t=Math.min(box.t,y);box.b=Math.max(box.b,y)
  }
 }
 const output=[]
 for(const [i,id] of ids.entries()){
  if(id==='-')continue
  assert.match(id,paintingKey)
  const x=i%n,y=Math.floor(i/n),pad=Math.round(unit*.12)
  if(!cellBackground(pixels,width,Math.round(unit*x),Math.round(unit*y),Math.round(unit*(x+1)),Math.round(unit*(y+1)))){
   if(onIssue){onIssue(id,'Background extends into the margin');continue}
   throw Error('Check transparency at '+id)
  }
  const {l,t,r,b}=bounds[i]
  const x0=Math.max(0,Math.min(Math.round(unit*x)-pad,l-2))
  const y0=Math.max(0,Math.min(Math.round(unit*y)-pad,t-2))
  const w=Math.min(width,Math.max(Math.round(unit*(x+1))+pad,r+3))-x0
  const h=Math.min(height,Math.max(Math.round(unit*(y+1))+pad,b+3))-y0
  if(r-l>unit*1.35||b-t>unit*1.35){
   if(onIssue)onIssue(id,'Check for joined specimens')
   else console.warn('Check for joined specimens at '+id)
  }
  const rgba=Buffer.alloc(w*h*4)
  for(let row=0;row<h;row++){
   for(let col=0;col<w;col++){
    const j=(y0+row)*width+x0+col
    if(owner[j]===i+1||(!owner[j]&&pixels[j*4+3]>22&&
     Math.floor((x0+col)/unit)===x&&Math.floor((y0+row)/unit)===y)){
     rgba.writeUInt32LE(pixels.readUInt32LE(j*4),(row*w+col)*4)
    }
   }
  }
  // Shrink the near-transparent fringe left by many atlas exporters. Keep
  // translucent wings, fine antennae and pale interiors on the dark canvas.
  let left=w,top=h,right=-1,bottom=-1,visible=0
  for(let j=0;j<w*h;j++){
   const k=j*4+3,col=j%w,row=Math.floor(j/w)
   const a=rgba[k]
   rgba[k]=a<48?Math.round(Math.max(0,a-22)*48/26):a
   if(a<70)continue
   left=Math.min(left,col);right=Math.max(right,col)
   top=Math.min(top,row);bottom=Math.max(bottom,row)
   visible++
  }
  if(!(visible>unit*unit*.015&&visible<unit*unit*.85)){
   if(onIssue){onIssue(id,'Empty cell or opaque background');continue}
   throw Error('Empty cell or opaque background at '+id)
  }
  if(left===0||top===0||right===w-1||bottom===h-1){
   if(onIssue)onIssue(id,'Check cell boundary')
   else console.warn('Check atlas boundary at '+id)
  }
  clearLooseWash(rgba,w,h)
  if(glass?.reach[i])wingOpacity(rgba,w,left,top,right,bottom,glass.reach[i],glass.end,glass.tail)
  left=Math.max(0,left-2);top=Math.max(0,top-2)
  right=Math.min(w-1,right+2);bottom=Math.min(h-1,bottom+2)
  const extent=()=>Math.max(right-left+1,bottom-top+1)
  const size=extent()
  const pack=(border=21)=>sharp(rgba,{raw:{width:w,height:h,channels:4}})
   .extract({left,top,width:right-left+1,height:bottom-top+1})
   .resize(384-2*border,384-2*border,{fit:'contain',background:'#00000000'})
   .extend({left:border,top:border,right:border,bottom:border,background:'#00000000'})
   .webp({quality:93,alphaQuality:95,effort:5}).toBuffer()
  let bytes=await pack()
  let decoded=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  if(fringeSpan(decoded.data,decoded.info)>=28){
   // A run of faint, aligned pixels can be the edge of cropped fur.
   // Recover the outer pixels from the original sheet, then reduce only
   // low-opacity ink near the edge. Never feather opaque white markings.
   const pad=Math.ceil(size*.035)
   left=Math.max(0,left-pad);right=Math.min(w-1,right+pad)
   top=Math.max(0,top-pad);bottom=Math.min(h-1,bottom+pad)
   softenFringe(rgba,w,left,top,right,bottom,pad)
   // The extra pixels come out of the clear surround, so paintings
   // with soft edges keep the same visual scale as crisp ones.
   bytes=await pack(Math.max(8,Math.round((384-342*extent()/size)/2)))
   decoded=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
   if(onIssue&&fringeSpan(decoded.data,decoded.info)>=28)onIssue(id,'Inspect translucent edge')
  }
  // Apply the Pages rules to the exact bytes shown in review. A rectangle
  // on a clear sheet can pass the gutter checks and still carry its paper.
  try{
   checkPlateMask(decoded.data,decoded.info,id)
  }catch(error){
   if(!onIssue||!(error instanceof assert.AssertionError))throw error
   onIssue(id,error.message)
   continue
  }
  output.push([id,bytes])
 }
 return output
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const check=process.argv[2]==='--check'
 const [file,manifest,...extra]=process.argv.slice(check?3:2)
 assert.ok(file&&manifest?.endsWith('.tsv')&&!extra.length,'Usage: node tools/pack-museum.mjs [--check] image.png labels.tsv (use - to skip a cell)')
 const rows=readFileSync(manifest,'utf8').trimEnd().split(/\r?\n/)
 const ids=rows.map(line=>line.split('\t')[0]),n=Math.sqrt(ids.length)
 assert.ok(ids.length>0&&ids.length<65535&&Number.isInteger(n),'Provide one row per cell in a square grid')
 const selected=ids.filter(id=>id!=='-')
 assert.ok(selected.length&&new Set(selected).size===selected.length,'Missing or repeated species ID')
 {
  const {ranks,label,path}=taxonomy()
  const paintings=runInNewContext(readFileSync('museum-index.js','utf8')+';({...museumPortraits,...museumSynonyms})')
  for(const row of rows){
   if(row==='-')continue
   const [key,latin,name,...rest]=row.split('\t')
   assert.match(key,paintingKey)
   const id=Number(key),registered=paintings[key]
   // For supplemental plates the reviewed registry supplies the identity.
   // New bulk imports still require a matching NCBI species.
   assert.ok(check&&key.startsWith('wsc')||ranks[id]===1&&path(id).includes(131567)&&label(id)===latin,
    'Invalid species ID or scientific name: '+row)
   assert.ok(!rest.length&&name&&name.length<=80&&!/[<>]/.test(name),'Invalid display name: '+row)
   if(check)assert.ok(registered&&registered[0]===paintingTile(key)&&registered[1]===latin&&registered[2]===name,
    'Painting metadata differs from museum index: '+row)
   else assert.ok(!registered,'Already illustrated: '+row)
  }
 }
 const output=await encodeSheet(file,ids)
 assert.ok(output.length,'No specimens selected')
 if(check){
  const saved=readPaintings()
  for(const [id,bytes] of output)assert.ok(saved[id]===bytes.toString('base64'),'Different WebP for '+id+' in '+file)
 }else{
  appendPaintings(output,rows.filter(r=>r!=='-'))
 }
 console.log((check?'Verified ':'Added ')+output.length+' plates · '+output.reduce((sum,[,b])=>sum+b.length,0)+' bytes')
}
