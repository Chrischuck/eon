// Optional local review helper. Only a human-approved guide travels to
// museum-outlines.mjs. The gallery and the normal build never load ONNX.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import sharp from 'sharp'
import {traceSpecimen} from './museum-contours.mjs'

// Approximate a coarse foreground estimate with an editable guide for
// traceSpecimen. The largest positive loop encloses a specimen. Negative
// loops may be spaces between limbs, stems or other parts of that subject.

function simplify(input,tol){
 const found=[]
 function span(lo,hi,depth=0){
  assert.ok(depth<=512&&found.length<=500,'Review the proposed silhouette')
  const [a,b]=input[lo],[c,d]=input[hi],dx=c-a,dy=d-b
  let middle=-1,max=tol*tol
  for(let j=lo+1;j<hi;j++){
   const [x,y]=input[j],u=x-a,v=y-b
   const t=Math.max(0,Math.min(1,(dx*u+dy*v)/(dx*dx+dy*dy||1)))
   const diff=(u-t*dx)**2+(v-t*dy)**2
   if(diff>max){max=diff;middle=j}
  }
  if(middle===-1){found.push(input[lo]);return}
  span(lo,middle,depth+1);span(middle,hi,depth+1)
 }
 span(0,input.length-1)
 return found
}

export function guideFromMask(data,w,h,tol=1.2){
 return contoursFromMask(data,w,h,tol).points
}

export function contoursFromMask(data,w,h,tol=1.2){
 assert.ok(Number.isInteger(w)&&Number.isInteger(h)&&w>2&&h>2&&w<=1280&&h<=1280&&data.length===w*h)
 assert.ok(Number.isFinite(tol)&&tol>0)
 const stride=w+1
 const edges=new Map()
 let edgeCount=0
 function add(i,j){
  assert.ok(++edgeCount<=120000,'Mask too noisy for an outline')
  const out=edges.get(i)
  if(out)out.push(j)
  else edges.set(i,[j])
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,k=i+y
  if(!data[i])continue
  if(!y||!data[i-w])add(k,k+1)
  if(x===w-1||!data[i+1])add(k+1,k+1+stride)
  if(y===h-1||!data[i+w])add(k+stride+1,k+stride)
  if(!x||!data[i-1])add(k+stride,k)
 }
 const gaps=[]
 let best,area=0
 for(const start of edges.keys()){
  let k=start,prev=0,size=0
  const path=[]
  do{
   const out=edges.get(k)
   const x=k%stride,y=(k-x)/stride
   path.push([x,y])
   let next
   if(out.length===1){
    next=out[0]
    edges.delete(k)
   }else if(!prev)next=out.pop()
   else{
    // At a shared corner stay on this pixel's boundary.
    const turn=prev===1?stride:prev===-1?-stride:prev===stride?-1:1
    const ix=out.indexOf(k+turn)
    assert.ok(ix>=0)
    next=out.splice(ix,1)[0]
   }
   prev=next-k
   if(prev===stride)size+=x
   if(prev===-stride)size-=x
   k=next
  }while(k!==start)
  if(size>area){best=path;area=size}
  if(-size>=Math.max(64,w*h*.0003)&&path.length>=40)gaps.push({size,path})
 }
 assert.ok(area>w*h*.018,'Foreground too small')
 function loop(path,tolerance){
  return simplify([...path,path[0]],tolerance).map(([x,y])=>[+(x/w).toFixed(5),+(y/h).toFixed(5)])
 }
 const points=loop(best,tol)
 assert.ok(points.length>=8&&points.length<=500,'Review the proposed silhouette')
 const openings=[]
 // Small islands elsewhere on a sheet can also surround empty space.
 // Reject their loops before attempting to match any fine edges.
 for(const gap of gaps.sort((a,b)=>a.size-b.size)){
  if(openings.length===12)break
  const [x,y]=gap.path[0]
  let inside=false
  for(let i=0;i<best.length;i++){
   const [u,v]=best[i],[a,b]=best[(i+1)%best.length]
   if((v>y)!==(b>y)&&x<u+(y-v)*(a-u)/(b-v))inside=!inside
  }
  if(!inside)continue
  const path=loop(gap.path,Math.max(.8,tol*.55))
  if(path.length>=3)openings.push(path)
 }
 return {points,openings}
}

// SlimSAM 77-uniform, Xenova ONNX export 5850ab45f587c112167512ffef949107115e26a0.
const models=[
 ['vision_encoder','9f8433273a6750b587779baa0cf5508111001bf7e7acfcf585d370139fd366d0'],
 ['prompt_encoder_mask_decoder','f4514391764fbd56e08e119060d874ecd7d52994bfb1968af159e12d4943b5bb']
]
function loadModel(folder,[name,digest]){
 const bytes=fs.readFileSync(path.join(folder,name+'.onnx'))
 assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,'Unexpected model '+name)
 return bytes
}

export function markSet(points){
 assert.ok(Array.isArray(points)&&points.length>0&&points.length<=64,'Expected 1 to 64 marks')
 for(const mark of points){
  assert.ok(Array.isArray(mark)&&(mark.length===2||mark.length===3)&&
   mark.slice(0,2).every(n=>Number.isFinite(n)&&n>=0&&n<=1)&&
   (mark.length===2||mark[2]===0||mark[2]===1),'Invalid normalized mark')
 }
 assert.ok(points.some(mark=>mark[2]!==0),'Mark the specimen with at least one positive point')
 return points
}

async function predict(ort,encoder,decoder,bytes,points){
 const {data,info:{width:w,height:h}}=await sharp(bytes)
  .resize(1024,1024,{fit:'inside'}).toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true})
 const n=1024*1024,channels=new Float32Array(n*3)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*1024+x,j=(y*w+x)*3
  channels[i]=(data[j]/255-.485)/.229
  channels[i+n]=(data[j+1]/255-.456)/.224
  channels[i+n*2]=(data[j+2]/255-.406)/.225
 }
 const image=await encoder.run({pixel_values:new ort.Tensor('float32',channels,[1,3,1024,1024])})
 const coords=Float32Array.from(points.flatMap(([x,y])=>[x*w,y*h]))
 const labels=BigInt64Array.from(points.map(([x,y,label=1])=>BigInt(label)))
 const result=await decoder.run({...image,
  input_points:new ort.Tensor('float32',coords,[1,1,points.length,2]),
  input_labels:new ort.Tensor('int64',labels,[1,1,points.length])})
 const scores=Array.from(result.iou_scores.data)
 const masks=result.pred_masks.data
 assert.equal(scores.length,3)
 assert.equal(masks.length,scores.length*256*256)
 return scores.map((score,i)=>({score,i,values:masks.subarray(i*65536,(i+1)*65536)}))
}

async function propose({score,i,values},px,w,h,dest){
 const side=Math.max(w,h)
 const soft=Buffer.from(values.map(v=>Math.round(Math.min(255,Math.max(0,v*24+127)))))
 const raw=await sharp(soft,{raw:{width:256,height:256,channels:1}})
  .resize(side,side,{fit:'fill'}).greyscale().raw().toBuffer()
 const mask=new Uint8Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)mask[y*w+x]=+(raw[y*side+x]>117)
 const {points,openings}=contoursFromMask(mask,w,h,Math.max(1.1,side*.0023))
 // Never lose a good outer cutout because of an ambiguous inner edge.
 let matte,review
 try{
  matte=traceSpecimen(px,w,h,points,false,openings).matte
 }catch(error){
  if(!openings.length||error.code!=='ERR_ASSERTION')throw error
  matte=traceSpecimen(px,w,h,points).matte
  review=error.message
 }
 const cut=Buffer.from(px)
 for(let j=0;j<matte.length;j++)cut[j*4+3]=matte[j]
 const picture=path.basename(dest)+'-'+i+'.png'
 const bytes=await sharp(cut,{raw:{width:w,height:h,channels:4}}).png().toBuffer()
 fs.writeFileSync(dest+'-'+i+'.png',bytes)
 return {i,score,picture,points,openings:review?[]:openings,review,sha256:createHash('sha256').update(bytes).digest('hex')}
}

export function originalFile(row,cache){
 const {page,kind,width,height,original}=row
 assert.ok(Number.isSafeInteger(page)&&page>0&&['jpg','png'].includes(kind)&&
   [width,height].every(n=>Number.isInteger(n)&&n>=88&&n<=4096))
 const file=path.join(cache,'original-'+page+'.'+kind)
 assert.ok(fs.statSync(file).size<=(kind==='png'?5000000:1000000),'Oversize original scan')
 const bytes=fs.readFileSync(file)
 assert.equal(createHash('sha1').update(bytes).digest('hex'),original,'Changed source scan')
 return bytes
}

async function processScan(row,cache,output,marks,ort,encoder,decoder){
 const bytes=originalFile(row,cache)
 const {width,height,format,pages}=await sharp(bytes,{limitInputPixels:4096**2}).metadata()
 assert.ok(format===(row.kind==='png'?'png':'jpeg')&&(!pages||pages===1)&&width===row.width&&height===row.height,'Unexpected dimensions')
 const {data,info}=await sharp(bytes).resize(1280,1280,{fit:'inside',withoutEnlargement:true})
  .toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const dest=path.join(output,String(row.page))
 const masks=await predict(ort,encoder,decoder,bytes,marks)
 const proposals=[]
 for(const mask of masks){
  try{proposals.push(await propose(mask,data,info.width,info.height,dest))}
  catch(error){
   if(error.code!=='ERR_ASSERTION')throw error
   proposals.push({i:mask.i,rejected:error.message})
  }
 }
 const {page,latin,book,original}=row
 const record={page,latin,book,original,width,height,marks,proposals}
 const temporary=dest+'.'+process.pid+'.tmp'
 fs.writeFileSync(temporary,JSON.stringify(record,null,1)+'\n',{flag:'wx'})
 fs.renameSync(temporary,dest+'.json')
 return proposals.filter(item=>item.points).length
}

// A completed record is the commit point for a scan. Only skip it on a
// later run if the inputs and all of the review images are still intact.
export function checkDraft(row,marks,output){
 const dest=path.join(output,row.page+'.json')
 if(!fs.existsSync(dest))return false
 const entry=JSON.parse(fs.readFileSync(dest,'utf8'))
 for(const key of ['page','latin','book','original','width','height'])
  assert.equal(entry[key],row[key],'Changed '+key+' in review queue')
 assert.deepEqual(entry.marks,marks,'Use a fresh directory for changed marks')
 assert.ok(Array.isArray(entry.proposals)&&entry.proposals.length===3,'Incomplete draft')
 for(const [i,item] of entry.proposals.entries()){
  assert.equal(item.i,i)
  if(typeof item.rejected==='string'&&item.rejected.length)continue
  assert.ok(Array.isArray(item.points)&&item.points.length>=8&&item.points.length<=500)
  if(item.openings!==undefined)assert.ok(Array.isArray(item.openings)&&item.openings.length<=12&&
   item.openings.every(loop=>Array.isArray(loop)&&loop.length>=3&&loop.length<=500&&
    loop.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1))))
  assert.equal(item.picture,row.page+'-'+i+'.png')
  const picture=path.join(output,item.picture)
  assert.ok(fs.existsSync(picture),'Missing draft image '+item.picture)
  assert.equal(createHash('sha256').update(fs.readFileSync(picture)).digest('hex'),item.sha256,
   'Changed draft image '+item.picture)
 }
 return true
}

async function main(){
 const {values,positionals}=parseArgs({options:{models:{type:'string',default:'sources/studio/slimsam'},
  marks:{type:'string'},limit:{type:'string'}},allowPositionals:true})
 assert.equal(positionals.length,3,'Usage: node tools/museum-guide.mjs candidates.json source-cache output [--models=dir] [--marks=points.json] [--limit=N]')
 const [manifest,cache,output]=positionals
 const rows=JSON.parse(fs.readFileSync(manifest,'utf8'))
 const marks=values.marks?JSON.parse(fs.readFileSync(values.marks,'utf8')):{}
 const count=values.limit===undefined?Number.MAX_SAFE_INTEGER:Number(values.limit)
 assert.ok(Array.isArray(rows)&&Number.isSafeInteger(count)&&count>0&&marks&&typeof marks==='object'&&!Array.isArray(marks))
 const all=new Map()
 for(const row of rows){
  assert.ok(Number.isSafeInteger(row.page)&&row.page>0&&!all.has(row.page),'Missing or duplicate page')
  all.set(row.page,row)
 }
 for(const id of Object.keys(marks)){
  assert.ok(String(+id)===id&&all.has(+id),'Unrecognized page '+id)
  markSet(marks[id])
 }
 const queue=[]
 fs.mkdirSync(output,{recursive:true})
 for(const row of all.values()){
  const points=marks[row.page]||[[.5,.5]]
  if(checkDraft(row,points,output)){
   originalFile(row,cache)
   continue
  }
  queue.push([row,points])
  if(queue.length>=count)break
 }
 if(!queue.length){console.log('No remaining scans');return}
 const modelBytes=models.map(source=>loadModel(values.models,source))
 const ort=await import('onnxruntime-web')
 ort.env.wasm.numThreads=1
 const sessions=[]
 let total=0,done=0
 try{
  for(const bytes of modelBytes)sessions.push(await ort.InferenceSession.create(bytes,{executionProviders:['wasm']}))
  for(const [row,points] of queue){
   const added=await processScan(row,cache,output,points,ort,...sessions)
   console.log(row.page,row.latin,added,'outlines for review')
   done++
   total+=added
  }
 }finally{
  for(const session of sessions)await session.release()
 }
 console.log('Prepared',total,'drafts from',done,'scans. Inspect each outline before importing.')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
