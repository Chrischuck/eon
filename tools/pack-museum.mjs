// One transparent, square illustration (or an evenly spaced square atlas).
// Write each painting under its stable ID. No changes to older tile numbers.
import {readFileSync} from 'node:fs'
import {taxonomy} from './taxonomy.mjs'
import {runInNewContext} from 'node:vm'
import {appendPaintings,paintingKey,paintingTile,readPaintings} from './museum-art.mjs'
import sharp from 'sharp'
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
 const owner=new Uint16Array(width*height),queue=new Int32Array(owner.length)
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
  for(let j=0;j<end;j++)owner[queue[j]]=cell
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
  const x0=Math.max(0,Math.round(unit*x)-pad),y0=Math.max(0,Math.round(unit*y)-pad)
  const w=Math.min(width,Math.round(unit*(x+1))+pad)-x0,h=Math.min(height,Math.round(unit*(y+1))+pad)-y0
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
  left=Math.max(0,left-2);top=Math.max(0,top-2)
  right=Math.min(w-1,right+2);bottom=Math.min(h-1,bottom+2)
  const bytes=await sharp(rgba,{raw:{width:w,height:h,channels:4}})
   .extract({left,top,width:right-left+1,height:bottom-top+1})
   .resize(342,342,{fit:'contain',background:'#00000000'})
   .extend({left:21,top:21,right:21,bottom:21,background:'#00000000'})
   .webp({quality:93,alphaQuality:95,effort:5}).toBuffer()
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
