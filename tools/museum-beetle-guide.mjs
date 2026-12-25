// Generate possible cutouts for review. Image order is independent of
// printed figure numbers. Only the reviewed ledger can publish a crop.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
import {beetleContrast,beetleGroups} from './museum-beetles.mjs'
import {cutPrint,checkPlateMask} from './museum-matte.mjs'

export function beetleBoxes(data,w,h,width,height){
 assert.ok([w,h,width,height].every(Number.isSafeInteger)&&w>0&&h>0&&w<=width&&h<=height)
 assert.ok(w<=2100&&h<=2100&&width<=4000&&height<=5500&&data.length===4*w*h)
 const {ink}=beetleContrast(data)
 const groups=beetleGroups(ink,w,h,58,w*h*.001)
 const boxes=[]
 for(const {left,right,top,bottom,x,y} of groups){
  if(y>=h*.91||y<=h*.04||x<=w*.05||x>=w*.95)continue
  const px=Math.max(6,(right-left+1)*.13),py=Math.max(6,(bottom-top+1)*.11)
  const l=Math.max(0,Math.floor((left-px)*width/w)),t=Math.max(0,Math.floor((top-py)*height/h))
  const r=Math.min(width,Math.ceil((right+px+1)*width/w)),b=Math.min(height,Math.ceil((bottom+py+1)*height/h))
  boxes.push([l,t,r-l,b-t])
 }
 return boxes
}

async function draft(bytes,box,name,output){
 const [left,top,width,height]=box
 const {data,info}=await sharp(bytes,{limitInputPixels:22e6}).extract({left,top,width,height})
  .toColourspace('srgb').resize(1280,1280,{fit:'inside',withoutEnlargement:true})
  .ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {image}=cutPrint(data,info.width,info.height,'commons',{slug:name})
 const art=await image.webp({quality:88,alphaQuality:94,effort:4}).toBuffer()
 const check=await sharp(art).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const review=checkPlateMask(check.data,check.info,name)
 const file=name+'.webp'
 fs.writeFileSync(path.join(output,file),art)
 return {box,file,review}
}

async function propose(rows,cache,output,page){
 const subset=rows.filter(q=>q.page===page)
 const {original,width,height,kind}=subset[0]
 assert.ok(subset.every(q=>q.original===original&&q.width===width&&q.height===height&&q.kind===kind))
 assert.ok(['jpg','png'].includes(kind)&&Number.isSafeInteger(page)&&page>0)
 const file=path.join(cache,'original-'+page+'.'+kind)
 assert.ok(fs.statSync(file).size<=8500000,'Oversize Reitter sheet')
 const bytes=fs.readFileSync(file)
 assert.equal(createHash('sha1').update(bytes).digest('hex'),original,'Original scan changed')
 const input=sharp(bytes,{limitInputPixels:22e6}),meta=await input.metadata()
 assert.ok(width===meta.width&&height===meta.height&&(!meta.pages||meta.pages===1))
 assert.equal(meta.format,kind==='jpg'?'jpeg':'png')
 const {data,info}=await input.resize(2100,2100,{fit:'inside',withoutEnlargement:true})
  .toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const boxes=beetleBoxes(data,info.width,info.height,width,height),proposals=[]
 for(const [i,box] of boxes.entries()){
  try{proposals.push(await draft(bytes,box,page+'-reitter-draft-'+i,output))}
  catch(e){
   if(e.code!=='ERR_ASSERTION')throw e
   proposals.push({box,rejected:e.message})
  }
 }
 const labels=subset.map(({book,latin,printed,review})=>({book,latin,printed,review}))
 const record={page,width,height,original,labels,proposals}
 fs.writeFileSync(path.join(output,page+'.json'),JSON.stringify(record,null,1)+'\n')
 console.log(page,proposals.filter(q=>q.file).length,'previews for review')
}

async function main(){
 const [manifest,cache,output,...ids]=process.argv.slice(2)
 assert.ok(output,'Usage: node tools/museum-beetle-guide.mjs beetle-candidates.json cache output [page ...]')
 const rows=JSON.parse(fs.readFileSync(manifest,'utf8'))
 const pages=new Set(rows.map(q=>q.page))
 fs.mkdirSync(output,{recursive:true})
 for(const page of ids.length?new Set(ids.map(Number)):pages){
  assert.ok(pages.has(page),'Unknown sheet '+page)
  await propose(rows,cache,output,page)
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
