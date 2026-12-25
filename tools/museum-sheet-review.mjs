// Review enclosed gaps, glows or misaligned crops on the timeline sheets.
// Approvals refer to the original pixels. A seam requires both sides.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {PNG} from 'pngjs'
import sharp from 'sharp'
import {sheets,gridSize,tileBox} from './museum-sheets.mjs'
import {realign,reachesEdge} from './museum-seams.mjs'
import {fadeGlow} from './museum-matte.mjs'
import {suspectedOpenings,clearOpenings} from './museum-openings.mjs'

const [dir,action,file,...rest]=process.argv.slice(2)
assert.ok(dir&&!dir.startsWith('-')&&!rest.length&&(!action||['--glow','--seams'].includes(action)&&!file||action==='--apply'&&file),
 'Usage: node tools/museum-sheet-review.mjs review-directory [--glow | --seams | --apply approvals.json]')
const editing=action==='--apply'
const approved=new Map(),proofs=[],draft=[],changes=[]
if(editing){
 const entries=JSON.parse(fs.readFileSync(file,'utf8'))
 for(const row of entries){
  assert.ok(Number.isInteger(row.tile)&&!approved.has(row.tile)&&Array.isArray(row.accept),'Invalid approval')
  approved.set(row.tile,row)
 }
}else fs.mkdirSync(dir,{recursive:true})
const mount='#101d2c'
const size=222,columns=3,perPage=12
function sample(data,raw){
 return sharp(data,{raw}).resize(size,size,{fit:'contain',background:mount}).png().toBuffer()
}
async function sheet(number,panels){
 const width=2*size+18,height=size+32,layers=[]
 for(const [i,{before,after,row}] of panels.entries()){
  const left=i%columns*width+4,top=Math.floor(i/columns)*height
  const caption=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${2*size}" height="30">
   <text x="10" y="19" font-size="14" fill="#ffca72">${row.tile} · ${row.sheet} · ${row.seam?'sheet alignment':row.glow?row.glow+' soft pixels':row.regions.length+' regions'}</text>
  </svg>`)
  layers.push({input:before,left,top},{input:after,left:left+size,top},{input:caption,left,top:top+size})
 }
 const create={width:columns*width,height:height*Math.ceil(panels.length/columns),channels:3,background:mount}
 await sharp({create}).composite(layers).png().toFile(path.join(dir,'review-'+number+'.png'))
}
const digest=data=>createHash('sha256').update(data).digest('hex')
let tile=0,count=0,total=0,glows=0,aligned=0
for(const [index,name] of sheets.entries()){
 const source='assets/'+name+'.png',grid=gridSize(index)
 const image=PNG.sync.read(fs.readFileSync(source))
 const seams=action==='--seams'||Array.from(approved.values()).some(v=>v.sheet===name&&v.seam&&v.accept.length)
 let dirty=false,alignment
 for(let pos=0;pos<grid*grid;pos++,tile++){
  const choice=approved.get(tile)
  if(editing&&!seams&&(!choice||!choice.accept.length))continue
  const {left,top,width,height}=tileBox(pos%grid,Math.floor(pos/grid),grid,image.width,image.height)
  const info={width,height,channels:4},data=Buffer.alloc(4*width*height)
  function copy(write,target=data,pixels=image.data){
   for(let y=0;y<height;y++){
    const src=4*((top+y)*image.width+left),dst=4*y*width
    if(write)data.copy(image.data,src,dst,dst+4*width)
    else pixels.copy(target,dst,src,src+4*width)
   }
  }
  copy(false)
  if(seams){
   if(!reachesEdge(data,info))continue
   alignment??=realign(image,grid)
   const preview=Buffer.alloc(data.length)
   copy(false,preview,alignment.output)
   const {dx,dy}=alignment.boxes[pos]
   assert.ok(!reachesEdge(preview,info),'No safe margin on tile '+tile)
   const row={tile,sheet:name,hash:digest(data),seam:[dx,dy],result:digest(preview),accept:[]}
   if(editing){
    assert.deepEqual(choice,{...row,accept:[0]},'Approve the complete sheet at tile '+tile)
    preview.copy(data)
    copy(true)
    aligned++;dirty=true
    approved.delete(tile)
   }else{
    proofs.push({before:await sample(data,info),after:await sample(preview,info),row})
    draft.push(row)
   }
   continue
  }
  if(action==='--glow'||choice?.glow){
   // Low alpha can be genuine detail. Compare the complete result on
   // navy, then approve only the tiles where a cloudy fringe is visible.
   const hash=digest(data),preview=Buffer.from(data),glow=fadeGlow(preview)
   if(!editing&&glow<width*height*.045)continue
   const row={tile,sheet:name,hash,glow,result:digest(preview),accept:[]}
   if(editing){
    assert.deepEqual(choice,{...row,accept:[0]},'Changed glow review at tile '+tile)
    preview.copy(data)
    copy(true)
    glows++;total+=glow
    dirty=true
    approved.delete(tile)
   }else{
    proofs.push({before:await sample(data,info),after:await sample(preview,info),row})
    draft.push(row)
   }
   continue
  }
  const areas=suspectedOpenings(data,info)
  if(!editing&&!areas.length)continue
  const row={tile,sheet:name,hash:digest(data),
   regions:areas.map(({x0,y0,x1,y1,area})=>[x0,y0,x1,y1,area]),accept:[]}
  if(editing){
   assert.deepEqual({...choice,accept:[]},row,'Changed artwork or review at tile '+tile)
   const ids=new Set(choice.accept)
   assert.ok(ids.size===choice.accept.length&&Array.from(ids).every(i=>Number.isInteger(i)&&areas[i]),
    'Invalid region selection at tile '+tile)
   total+=clearOpenings(data,info,areas.filter((_,i)=>ids.has(i)))
   copy(true)
   count+=ids.size
   dirty=true
   approved.delete(tile)
  }else{
   const before=await sample(data,info)
   clearOpenings(data,info,areas)
   proofs.push({before,after:await sample(data,info),row})
   draft.push(row)
  }
 }
 if(dirty)changes.push([source,image])
}
if(editing){
 assert.ok(changes.length&&Array.from(approved.values()).every(v=>v.accept.length===0),'Missing or unknown approvals')
 // Validate the entire selection before writing the first sheet.
 for(const [source,image] of changes){
  const tmp=source+'.'+process.pid+'.tmp'
  fs.writeFileSync(tmp,PNG.sync.write(image),{flag:'wx'})
  fs.renameSync(tmp,source)
 }
 console.log({sheets:changes.length,openings:count,glows,aligned,backgroundPixels:total})
}else{
 for(let i=0;i<proofs.length;i+=perPage)await sheet(1+i/perPage,proofs.slice(i,i+perPage))
 fs.writeFileSync(path.join(dir,'draft.json'),JSON.stringify(draft,null,2)+'\n')
 console.log({tiles:tile,review:draft.length})
}
