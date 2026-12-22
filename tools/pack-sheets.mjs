// Pack individual generated illustrations into 1254x1254 RGBA 4x4 sprite sheets.
// Uses border-seeded flood-fill background removal so internal whites (teeth,
// penguin belly, shark underside, butterfly wing spots) are preserved cleanly.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {PNG} from 'pngjs'

function removeOuterWhite(rgba, w, h){
 const isBgCandidate=(i)=>{
  const r=rgba[i],g=rgba[i+1],b=rgba[i+2],a=rgba[i+3]
  if(a<16)return true
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b)
  return r>=228&&g>=228&&b>=228&&(mx-mn)<=26
 }
 const visited=new Uint8Array(w*h)
 const q=new Int32Array(w*h)
 let head=0,tail=0
 const push=(x,y)=>{
  if(x<0||y<0||x>=w||y>=h)return
  const idx=y*w+x
  if(visited[idx])return
  if(!isBgCandidate(idx*4))return
  visited[idx]=1
  q[tail++]=idx
 }
 for(let x=0;x<w;x++){push(x,0);push(x,h-1)}
 for(let y=0;y<h;y++){push(0,y);push(w-1,y)}
 while(head<tail){
  const idx=q[head++],x=idx%w,y=(idx-x)/w
  push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1)
 }
 // Remove visited outer background pixels
 for(let idx=0;idx<w*h;idx++){
  if(visited[idx])rgba[idx*4+3]=0
 }
 // Smooth 2px feather fringe adjacent to background where color is very bright & neutral
 const copy=new Uint8Array(rgba)
 for(let pass=0;pass<2;pass++){
  const prev=pass===0?copy:new Uint8Array(rgba)
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const idx=y*w+x,p=idx*4
   if(prev[p+3]===0)continue
   const nb=prev[(idx-1)*4+3]===0||prev[(idx+1)*4+3]===0||prev[(idx-w)*4+3]===0||prev[(idx+w)*4+3]===0
   if(!nb)continue
   const r=prev[p],g=prev[p+1],b=prev[p+2],lum=(r+g+b)/3,sat=Math.max(r,g,b)-Math.min(r,g,b)
   if(lum>210&&sat<35){
    const t=Math.max(0,Math.min(1,(250-lum)/45))
    rgba[p+3]=Math.round(prev[p+3]*t*0.7)
   }else if(lum>185&&sat<28){
    rgba[p+3]=Math.round(prev[p+3]*0.8)
   }
  }
 }
}

async function processTile(file, cellSize){
 const raw=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width:w,height:h}=raw.info
 const rgba=Buffer.from(raw.data)
 removeOuterWhite(rgba,w,h)
 // Find content bounding box
 let minX=w,minY=h,maxX=-1,maxY=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(rgba[(y*w+x)*4+3]>24){
   if(x<minX)minX=x;if(x>maxX)maxX=x
   if(y<minY)minY=y;if(y>maxY)maxY=y
  }
 }
 if(maxX<minX||maxY<minY)throw Error('Empty image after cutout: '+file)
 const cw=maxX-minX+1,ch=maxY-minY+1
 const pad=Math.round(cellSize*0.06)
 const inner=cellSize-pad*2
 const cropped=await sharp(rgba,{raw:{width:w,height:h,channels:4}})
  .extract({left:minX,top:minY,width:cw,height:ch})
  .resize(inner,inner,{fit:'inside',withoutEnlargement:false})
  .ensureAlpha()
  .png()
  .toBuffer()
 return cropped
}

async function packSheet(outFile, tileFiles){
 if(tileFiles.length!==16)throw Error('Expected 16 tiles for '+outFile+', got '+tileFiles.length)
 const size=1254,n=4
 const composites=[]
 for(let i=0;i<16;i++){
  const col=i%n,row=Math.floor(i/n)
  const x0=Math.round(size*col/n),x1=Math.round(size*(col+1)/n)
  const y0=Math.round(size*row/n),y1=Math.round(size*(row+1)/n)
  const cellW=x1-x0,cellH=y1-y0
  const buf=await processTile(tileFiles[i],Math.min(cellW,cellH))
  const meta=await sharp(buf).metadata()
  const left=x0+Math.round((cellW-meta.width)/2)
  const top=y0+Math.round((cellH-meta.height)/2)
  composites.push({input:buf,left,top})
 }
 await sharp({create:{width:size,height:size,channels:4,background:{r:0,g:0,b:0,alpha:0}}})
  .composite(composites)
  .png({compressionLevel:9})
  .toFile(outFile)
 console.log('Packed',outFile,'('+(fs.statSync(outFile).size/1024/1024).toFixed(2)+' MB)')
}

const configPath=process.argv[2]
if(!configPath)throw Error('Usage: node tools/pack-sheets.mjs <manifest.json>')
const manifest=JSON.parse(fs.readFileSync(configPath,'utf8'))
for(const [outFile,files] of Object.entries(manifest)){
 await packSheet(outFile,files)
}
