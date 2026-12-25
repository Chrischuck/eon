// Look for complete printed insects and pair them with the words immediately below.
// These are review proposals only. A crop enters Eon through seitz-reviewed.tsv.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
import {beetleContrast,beetleGroups,beetleSettings,shadedPrint,suggestWingMarks} from './museum-beetles.mjs'
import {cutPrint,checkPlateMask} from './museum-matte.mjs'

export function wingFigures(pixels,w,h,level=50,gap=2,minimum=.00094,shaded=false){
 const {ink}=shaded?shadedPrint(pixels,w,h):beetleContrast(pixels,.88,99)
 return beetleGroups(ink,w,h,level,w*h*minimum,gap).filter(g=>{
  const dx=g.right-g.left+1,dy=g.bottom-g.top+1
  return g.y<h*.948&&g.y>h*.042&&g.x>.04*w&&g.x<.961*w&&
   dx>=.045*w&&dx/w<.81&&dy/h<.55&&dx/dy>.58&&dx/dy<3.2&&g.pixels.length>dx*dy*.126
 }).map(g=>{
  const dx=g.right-g.left+1,dy=g.bottom-g.top+1
  // Leave room for antennae on the upper edge. Keep the printed captions out.
  const l=Math.max(0,Math.floor(g.left-dx*.075)),r=Math.min(w,Math.ceil(g.right+dx*.075))
  const t=Math.max(0,Math.floor(g.top-dy*.13)),b=Math.min(h,Math.ceil(g.bottom+dy*.073))
  return {box:[l,t,r-l,b-t],pos:[+(g.x/w).toFixed(4),+(g.y/h).toFixed(4)],size:[dx,dy],bottom:g.bottom}
 })
}
export function matchWings(names,figs,labels,w,h,inscriptions=new Map()){
 const found=[]
 for(const name of names){
  const epithet=inscriptions.has(name)?inscriptions.get(name):name.split(' ')[1]
  if(!epithet||!/^[a-z]{2,32}$/.test(epithet))continue
  let best=null
  for(const {text,box:[x,y,a,c]} of labels){
   const lower=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
   const re=new RegExp('\\b'+epithet+'\\b','g')
   for(const m of lower.matchAll(re)){
    const cx=w*(x+a*(m.index+epithet.length*.5)/lower.length),yy=y*h
    for(const [ix,f]of figs.entries()){
     const [l,,b,d]=f.box,aspect=f.size[0]/f.size[1]
     const ex=Math.abs(l+b/2-cx)/b,ey=(yy-f.bottom)/d
     if(aspect<.95||ex>.41||ey<-.19||ey>.48)continue
     const score=ex+Math.abs(ey-.03)*.72+Math.max(0,1.18-aspect)*.45+(/\bU\b/.test(text)?.16:0)
     if(!best||score<best.score)best={name,ix,score:+score.toFixed(3),text}
    }
   }
  }
  if(best&&best.score<.42)found.push(best)
 }
 return found.filter(a=>!found.some(b=>b!==a&&b.ix===a.ix))
}

// Many plates show only the left or right pair of wings. Compare the two
// halves of the alpha mask. Never mirror a wing to synthesize the other.
export function wingOverlap(data,{width:w,height:h,channels}){
 assert.equal(channels,4)
 assert.equal(data.length,w*h*4)
 let visible=0,paired=0,l=w,r=-1
 for(let i=3;i<data.length;i+=4){
  if(data[i]<85)continue
  const x=((i-3)/4)%w
  if(x<l)l=x
  if(x>r)r=x
  visible++
 }
 if(!visible)return 0
 for(let y=0;y<h;y++)for(let x=l;x<=r;x++){
  const row=4*y*w+3
  if(data[row+4*x]>=85&&data[row+4*(l+r-x)]>=85)paired++
 }
 return paired/visible
}

function readLabels(file){
 if(!fs.existsSync(file))return []
 const labels=JSON.parse(fs.readFileSync(file))
 assert.ok(Array.isArray(labels)&&labels.length<5000)
 for(const {text,box} of labels){
  assert.ok(typeof text==='string'&&text.length<2000)
  assert.ok(Array.isArray(box)&&box.length===4&&box.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
 }
 return labels
}

async function proposal(bytes,figure,slug,settings,pale){
 const [left,top,width,height]=figure.box
 assert.ok(width>=100&&height>=130,'Small specimen')
 const {data,info}=await sharp(bytes,{limitInputPixels:22e6}).extract({left,top,width,height})
  .resize(1280,1280,{fit:'inside',withoutEnlargement:true}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 if(pale){
  const marks=suggestWingMarks(data,info.width,info.height,slug)
  if(!marks.length)return
  settings.push(...marks)
 }
 const {image}=cutPrint(data,info.width,info.height,'commons',{slug})
 const webp=await image.webp({quality:88,alphaQuality:94,effort:4}).toBuffer()
 const decoded=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const check=checkPlateMask(decoded.data,decoded.info,slug)
 const overlap=wingOverlap(decoded.data,decoded.info)
 assert.ok(overlap>=.795,'Check for a single wing or an incomplete drawing')
 return {webp,overlap,...check}
}

// A faint wash can join the wing to the next drawing. Only try a
// stronger cutoff on that specific failure. Never retry a broken pair.
export async function wingDraft(slug,pale,render,shaded=false){
 const profiles=pale?[[10,3],[16,3]]:[[16,3]]
 profiles.push([22,2],[31,2],[42,2],[52,2])
 let initialError
 for(const settings of profiles){
  if(shaded)settings.push('shaded')
  beetleSettings.set(slug,settings)
  try{
   const draft=await render(settings)
   if(!draft)return
   if(initialError){
    assert.ok(draft.overlap>=.87,'Recheck wings after removing the edge tint')
    draft.initialError=initialError
   }
   return {...draft,settings}
  }catch(e){
   if(e.message!=='Ink touches the edge of the crop')throw e
   initialError=e.message
  }finally{beetleSettings.delete(slug)}
 }
 throw Error(initialError)
}

async function prepare(file,dir,out,...flags){
 assert.ok(out&&flags.every(f=>f==='--shaded'),'Usage: node tools/museum-seitz-guide.mjs seitz-candidates.json scans output-directory [--shaded]')
 const shaded=flags.includes('--shaded')
 const pages=new Map()
 for(const row of JSON.parse(fs.readFileSync(file))){
  assert.ok(Number.isSafeInteger(row.page)&&row.page>0&&typeof row.review==='string')
  if(!pages.has(row.page))pages.set(row.page,[])
  pages.get(row.page).push(row)
 }
 fs.mkdirSync(out,{recursive:true})
 let drafts=0
 for(const [page,rows] of pages){
  const input=path.join(dir,'original-'+page+'.jpg')
  if(!fs.existsSync(input))continue
  const bytes=fs.readFileSync(input),sum=createHash('sha1').update(bytes).digest('hex')
  const {data,info:{width:w,height:h}}=await sharp(bytes,{limitInputPixels:22e6})
   .toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.ok(rows.every(r=>r.original===sum&&r.width===w&&r.height===h),'Changed Seitz sheet '+page)
  const figs=shaded?wingFigures(data,w,h,48,1,.00064,true):wingFigures(data,w,h)
  const names=rows.map(q=>q.latin)
  const labels=readLabels(input+'.labels.json')
  const inscriptions=new Map(rows.map(row=>[row.latin,row.printed??row.latin.split(' ')[1]]))
  const candidates=matchWings(names,figs,labels,w,h,inscriptions)
  for(const item of candidates){
   const key=page+'-seitz-draft-'+item.ix
   const row=rows.find(r=>r.latin===item.name)
   // Keep the alternative beside the normal result even if the first
   // attempt failed the wing-pair check. Neither file approves itself.
   for(const pale of [false,true]){
    let result
    try{result=await wingDraft(key,pale,settings=>proposal(bytes,figs[item.ix],key,settings,pale),shaded)}
    catch(e){
     if(pale)item.pale={error:e.message}
     else item.error=e.message
     continue
    }
    if(!result)continue
    const {webp,settings,...review}=result
    review.file=key+(pale?'-pale':'')+'.webp'
    review.draft=[row.review,...figs[item.ix].box,JSON.stringify(settings)].join('\t')
    fs.writeFileSync(path.join(out,review.file),webp)
    if(pale)item.pale=review
    else Object.assign(item,review)
    drafts++
   }
  }
  const report={page,width:w,height:h,names,figures:figs,candidates,shaded}
  fs.writeFileSync(path.join(out,page+'.json'),JSON.stringify(report,null,2)+'\n')
 }
 console.log(drafts,'drafts for visual review')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await prepare(...process.argv.slice(2))
