// Exercise the renderer protocol, negative paths and resume behavior using
// the bundled 2x2 PNG solely as a format fixture, in an isolated checkout.
// No renderer, generated output or fake assignments touch the real gallery.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {realign,reachesEdge} from './museum-seams.mjs'
import {plan,jobFolders,survey} from './museum-plan.mjs'
import {priorities,priorityRows,priorityGroup} from './museum-priorities.mjs'
import {render,review,apply,remaining} from './museum-batch.mjs'
import {readPaintings,fieldNoteRow,notesPath} from './museum-art.mjs'
import {walcottURL,reviewedWalcott,checkWalcottProof,walcottAccount} from './museum-walcott.mjs'
import {checkLilyProof,lilyURL,lilyCredits} from './museum-lilies.mjs'
import {birdEvidence,albumIndex,readPacks} from './museum-albums.mjs'
import {gbifMatch} from './museum-bird-names.mjs'
import sharp from 'sharp'
import {paleEdge,reviewScore} from './museum-paper.mjs'
import {suspectedOpenings,clearOpenings} from './museum-openings.mjs'
import {engravingGaps,checkedEngraving,readEngravings,engravingPass,engravingSource} from './museum-engraving-gaps.mjs'
import {readWatercolorMasks,watercolorMasks,separateFoliage,clearGrains} from './museum-watercolors.mjs'
import {birdReviews,birdDigest,birdCandidates,clearBirdOpenings,regionKey} from './museum-bird-openings.mjs'
import {checkTransparency,cellBackground,encodeSheet,fringeSpan,softenFringe,clearLooseWash,wingOpacity} from './pack-museum.mjs'
import {printSignature,checkPrintReuse} from './museum-reuse.mjs'
import {savePrintComparisons} from './museum-print-comparisons.mjs'
import {findFold,repairFold} from './museum-folds.mjs'
import {checkDraft,contoursFromMask,guideFromMask,markSet,originalFile} from './museum-guide.mjs'
import {outlines,tightContours,openings} from './museum-outlines.mjs'
import {traceSpecimen} from './museum-contours.mjs'
import {removeScale,suppressStudies,sealHighlights,cutPrint,fadeGlow,checkPlateMask,releasePaper,trimExportFrame,removeSticker,fitSpecimen,marineSpecimen} from './museum-matte.mjs'
import {wingOverlap,matchWings,wingDraft,wingFigures} from './museum-seitz-guide.mjs'
import {beetleBoxes,beetleRows} from './museum-beetle-guide.mjs'
import {beetleMask,beetleSettings,beetleEnclosures,shadedPrint,suggestWingMarks} from './museum-beetles.mjs'
import {candidateList,compare,decodeSheet,trialPrint} from './museum-magazine-guide.mjs'
import {pale,faintLines,studyProfiles} from './museum-regions.mjs'
import {magazineCandidate,magazinePrint,reviewedInsect,reviewedMammal,reviewedFungus,reviewedFish,checkCommonsProof,reviewedFigure,reviewedMount,commonsURL,printLineage} from './museum-commons.mjs'
import {checkDutchProof,batavaSlug,batavaURL} from './museum-batava.mjs'
import {floraEntry,floraImage,verifyPlant,checkPlantProof} from './museum-flora.mjs'
import {specimenKey,usableSpecimen,samples} from './museum-records.mjs'

async function exerciseReview(file){
 const {chromium}=await import('playwright')
 const {pathToFileURL}=await import('node:url')
 const browser=await chromium.launch()
 try{
  for(const width of [360,1180]){
   const context=await browser.newContext({offline:true,viewport:{width,height:780},isMobile:width<600,hasTouch:width<600})
   const page=await context.newPage(),errors=[]
   page.setDefaultTimeout(9000)
   page.on('pageerror',e=>errors.push(e.message))
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   await page.goto(pathToFileURL(path.resolve(file)).href)
   const first=page.locator('article:has(input:enabled)').first()
   const preview=first.locator('.preview')
   const box=first.locator('input')
   assert.equal(await box.isChecked(),false)
   assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
   await preview.click()
   const dialog=page.getByRole('dialog')
   assert.equal(await dialog.locator('h2').innerText(),await first.locator('em').innerText())
   assert.equal(await box.isChecked(),false)
   assert.ok(await dialog.evaluate(d=>d.getBoundingClientRect().right<=innerWidth&&d.getBoundingClientRect().bottom<=innerHeight))
   const frame=dialog.locator('.frame')
   assert.match(await frame.evaluate(el=>getComputedStyle(el).backgroundImage),/radial-gradient/)
   await dialog.getByRole('button',{name:'Zoom 2×'}).click()
   assert.ok(await frame.evaluate(el=>el.scrollWidth>=el.clientWidth*1.98&&el.scrollLeft>0))
   await dialog.getByRole('button',{name:'Fit to window'}).click()
   assert.ok(await frame.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   await page.keyboard.press('Escape')
   assert.equal(await box.isChecked(),false)
   await box.check()
   await preview.click()
   await dialog.getByRole('button',{name:'Close'}).click()
   assert.equal(await box.isChecked(),true)
   const saved=page.waitForEvent('download')
   await page.locator('#save').click()
   const download=await saved
   const review=JSON.parse(fs.readFileSync(await download.path(),'utf8'))
   assert.deepEqual(review.approvals.flatMap(a=>a.ids),[Number(await box.getAttribute('data-id'))])
   assert.deepEqual(errors,[])
   await context.close()
   console.log('Offline review, zoom and selection passed at',width)
  }
 }finally{await browser.close()}
}

// A wing from the second cell crosses into the first by much more than
// the old fixed gutter. It must stay whole and with its own specimen.
{
 const side=480,raw={width:side,height:side,channels:4},rgba=Buffer.alloc(side*side*4)
 for(let y=0;y<240;y++)for(let x=0;x<480;x++){
  const d=(x-77)**2+(y-120)**2
  const body=((x-361)/71)**2+((y-120)/73)**2
  const dx=x-167,dy=y-120
  const color=d<54**2?0xe53623ff:body<1||x>159&&x<363&&Math.abs(dy)<13?0x234ebfff:0
  rgba.writeUInt32BE(dx*dx+dy*dy<14**2?0x3ae545ff:color,(y*side+x)*4)
 }
 const atlas=await sharp(rgba,{raw}).png().toBuffer()
 const warnings=[]
 const plates=await encodeSheet(atlas,['1','2','-','-'],(id,msg)=>warnings.push([id,msg]))
 assert.deepEqual(warnings,[])
 assert.deepEqual(plates.map(x=>x[0]),['1','2'])
 for(const [id,bytes] of plates){
  const colors={red:0,green:0,blue:0}
  const pixels=await sharp(bytes).ensureAlpha().raw().toBuffer()
  for(let i=0;i<pixels.length;i+=4){
   if(pixels[i+3]<160)continue
   const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]]
   colors[r>g&&r>b?'red':g>b?'green':'blue']++
  }
  if(id==='1')assert.ok(colors.red>10000&&!colors.blue&&!colors.green)
  else assert.ok(colors.blue>10000&&colors.green>450&&!colors.red,'Wing tip missing or mixed with the next specimen')
 }
}

// A faint, sheared-off haze around whiskers may leave a vertical line
// against navy. Softening this fringe must preserve opaque white detail.
{
 const w=156,h=164,raw={width:w,height:h}
 for(const axis of [0,1]){
  const pixels=Buffer.alloc(4*w*h)
  for(let i=14;i<=96;i++)for(let j=15;j<=70;j++){
   const a=axis?i*w+j:j*w+i
   pixels.writeUInt32BE(j<30?0xf7f7f742:0xffffffff,a*4)
  }
  assert.ok(fringeSpan(pixels,raw)>=80)
  softenFringe(pixels,w,14,14,98,98,11)
  const alpha=j=>pixels[(axis?44*w+j:j*w+44)*4+3]
  assert.ok(alpha(15)<alpha(27)&&alpha(27)<=66)
  assert.equal(alpha(45),255)
  assert.equal(pixels.readUInt32BE((44*w+44)*4),0xffffffff)
 }
}

// Membrane translucence affects only the light wash beyond the body.
{
 const width=100,data=Buffer.alloc(width*width*4,255)
 const at=(x,y)=>4*(y*width+x)
 data.writeUInt32BE(0x852412ff,at(78,32)) // red wing patch
 data.writeUInt32BE(0x585757f1,at(20,27)) // dark crossvein
 data.writeUInt32BE(0xfffcfd00,at(18,23)) // transparent space
 wingOpacity(data,width,0,0,99,99)
 assert.equal(data.readUInt32BE(at(78,32)),0x852412ff)
 assert.equal(data.readUInt32BE(at(20,27)),0x585757f1)
 assert.equal(data.readUInt32BE(at(18,23)),0xfffcfd00)
 assert.equal(data.readUInt32BE(at(50,33)),0xffffffff)
 assert.equal(data.readUInt32BE(at(20,92)),0xffffffff)
 const white=data[at(80,30)+3]
 assert.ok(white>25&&white<65)
 assert.equal(data[at(20,30)+3],white)
 data.fill(255)
 wingOpacity(data,width,0,0,99,99,.35)
 assert.equal(data[at(80,30)+3],white)
 assert.equal(data[at(86,30)+3],255)
 // Fly wings can extend to the base of the picture. Preserve the
 // central body, red markings and dark veins right down to the tips.
 data.fill(255)
 data.writeUInt32BE(0x882412fa,at(76,88))
 data.writeUInt32BE(0x282727fe,at(82,96))
 wingOpacity(data,width,0,0,99,99,1,1.12)
 assert.equal(data[at(80,96)+3],white)
 assert.equal(data[at(50,98)+3],255)
 assert.equal(data.readUInt32BE(at(76,88)),0x882412fa)
 assert.equal(data.readUInt32BE(at(82,96)),0x282727fe)
 data.fill(255)
 data.writeUInt32BE(0x493923f7,at(54,83))
 wingOpacity(data,width,0,0,99,99,1,1.12,.74)
 assert.equal(data[at(50,45)+3],255)
 assert.equal(data[at(53,82)+3],white)
 assert.equal(data.readUInt32BE(at(54,83)),0x493923f7)
}

// Faint corner haze has no nearby ink. Keep the faint edges around a
// separate white seta as well as the body. Never wrap support across rows.
{
 const w=20,h=18,pixels=Buffer.alloc(w*h*4)
 const pos=(x,y)=>(w*y+x)*4
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)pixels.writeUInt32BE(0xffeedf1f,pos(x,y))
 pixels.writeUInt32BE(0xffffffff,pos(0,1))
 for(let x=7;x<15;x++)pixels.writeUInt32BE(0xffffff3e,pos(x,10))
 clearLooseWash(pixels,w,h)
 const alpha=(x,y)=>pixels[pos(x,y)+3]
 assert.equal(alpha(0,1),255)
 assert.equal(alpha(19,0),0)
 assert.equal(alpha(2,3),31)
 assert.equal(alpha(3,3),0)
 assert.equal(alpha(11,10),62)
 assert.equal(alpha(11,9),31)
 assert.equal(alpha(12,7),0)
 assert.equal(alpha(19,17),0)
}

// Transparent gutters can hide a rectangular scrap of light paper.
// The review must disable only the affected specimen. A direct import
// without a review callback must reject the entire sheet before writing.
{
 const side=480,raw={width:side,height:side,channels:4},rgba=Buffer.alloc(side*side*4)
 for(let y=44;y<196;y++)for(let x=44;x<196;x++){
  const specimen=(x-120)**2+(y-120)**2<48**2
  rgba.writeUInt32BE(specimen?0x305142ff:0xf9f5edff,(y*side+x)*4)
  if(specimen)rgba.writeUInt32BE(0xffffffff,(y*side+x+240)*4)
 }
 const atlas=await sharp(rgba,{raw}).png().toBuffer(),warnings=[]
 const ids=['1','2','-','-']
 const plates=await encodeSheet(atlas,ids,(id,msg)=>warnings.push([id,msg]))
 assert.deepEqual(plates.map(([id])=>id),['2'])
 assert.deepEqual(warnings,[['1','Rectangular backing for 1']])
 await assert.rejects(encodeSheet(atlas,ids),/Rectangular backing for 1/)
}

// A pale fish belly can have a thin translucent seam under the scales.
// Leave the antialiased outline, open fin notches and true holes alone.
{
 const w=20,h=16,matte=new Uint8Array(w*h)
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++)matte[y*w+x]=255
 for(let y=3;y<10;y++)matte[y*w+2]=117
 for(let x=5;x<14;x++)matte[5*w+x]=85
 matte[5*w+9]=208
 matte[9*w+6]=0
 matte[10*w+6]=142
 for(let x=9;x<18;x++)matte[11*w+x]=128
 const expected=matte.slice()
 expected.fill(255,5*w+5,5*w+14)
 sealHighlights(matte,w,h)
 assert.deepEqual(matte,expected)
 sealHighlights(matte,w,h)
 assert.deepEqual(matte,expected)
}

// The botanical pass reuses the work arrays from the paper flood fill.
// Keep a narrow gap between petals open even with residual ink at its rim.
{
 const w=12,h=9,n=w*h,matte=new Uint8Array(n).fill(255)
 const queue=new Uint32Array(n).fill(n-1),seen=new Uint8Array(n).fill(1)
 matte[4*w+2]=46
 matte[4*w+3]=195
 matte[4*w+4]=211
 matte[4*w+6]=79
 matte[4*w+7]=0
 matte[5*w+7]=218
 for(let y=0;y<6;y++)matte[y*w+9]=156
 const expected=matte.slice()
 expected.fill(255,4*w+2,4*w+5)
 sealHighlights(matte,w,h,queue,seen)
 assert.deepEqual(matte,expected)
}

// Scattered highlights and enclosed whites do not resemble exposed paper.
// An irregular tab on an otherwise transparent plate merits a close look.
{
 const w=240,h=196,info={width:w,height:h,channels:4},pixels=Buffer.alloc(w*h*4)
 const paint=(x,y,color)=>pixels.writeUInt32BE(color,(y*w+x)*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const d=((x-110)/77)**2+((y-98)/64)**2
  paint(x,y,d<.15?0xfffcf5ff:d<1?0x4d794fff:0xfff4db00)
 }
 // RGB hidden in the clear margin and the pale flower center stay out.
 assert.equal(paleEdge(pixels,info),null)
 assert.throws(()=>paleEdge(pixels,{...info,channels:3}),/decoded RGBA/)
 for(let y=71;y<112;y++)for(let x=168;x<211-Math.abs(y-91)/2;x++)paint(x,y,0xfff7dcff)
 const before=Buffer.from(pixels)
 checkPlateMask(pixels,info,'attached tab')
 const patch=paleEdge(pixels,info)
 assert.ok(patch&&patch.score>=reviewScore)
 assert.ok(patch.left>=168&&patch.top>=71&&patch.left+patch.width<=211&&patch.top+patch.height<=112)
 assert.ok(patch.area>900&&patch.exposed>60)
 // It is a review hint. A valid pale subject must survive intact too.
 assert.deepEqual(pixels,before)
 const webp=await sharp(pixels,{raw:info}).webp({quality:88,alphaQuality:94}).toBuffer()
 const decoded=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 assert.ok(paleEdge(decoded.data,decoded.info)?.score>=reviewScore)
}

// Two loops in one painting. Only the selected opening is transparent.
// The other contains an equally bright natural marking. Even RGB hidden
// under full transparency and adjacent pale strokes must remain intact.
{
 const w=134,h=104,raw={width:w,height:h,channels:4}
 const p=Buffer.alloc(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const d=Math.min(Math.hypot(x-38,y-52),Math.hypot(x-96,y-52))
  p.writeUInt32BE(d<17?0xffffffff:d<25?0x56341aff:0xffffff00,(y*w+x)*4)
 }
 const before=Buffer.from(p),regions=suspectedOpenings(p,raw)
 assert.equal(regions.length,2)
 assert.deepEqual(p,before)
 assert.throws(()=>suspectedOpenings(p,{...raw,channels:3}),/RGBA/)
 const gap=regions.find(region=>region.x0<60)
 // Bird approvals are tied to the species, full raster and exact island.
 const key=regionKey(gap),line=['55',birdDigest(p),key].join('\t')
 const review=birdReviews(line).get(55)
 const trial=Buffer.from(p)
 assert.equal(birdCandidates(p,raw).length,2)
 assert.equal(clearBirdOpenings(trial,raw),0)
 assert.throws(()=>birdReviews(line+'\n'+line),/unique/)
 assert.throws(()=>birdReviews(line+'\t'+key),/duplicate/)
 assert.throws(()=>birdReviews(line+'\t0,0,536,19,812'),/Invalid opening/)
 assert.throws(()=>clearBirdOpenings(trial,raw,{...review,regions:['0,0,2,2,9']}),/Missing reviewed/)
 const modified=Buffer.from(trial)
 modified[7]=255
 assert.throws(()=>clearBirdOpenings(modified,raw,review),/changed since review/)
 assert.deepEqual(trial,before)
 assert.equal(clearBirdOpenings(trial,raw,review),gap.area)
 assert.equal(clearOpenings(p,raw,[]),0)
 assert.throws(()=>clearOpenings(p,raw,[gap,gap]),/Invalid opening/)
 assert.deepEqual(p,before)
 assert.equal(clearOpenings(p,raw,[gap]),gap.area)
 assert.deepEqual(trial,p)
 assert.equal(p[(52*w+38)*4+3],0)
 for(let y=0;y<h;y++){
  const start=(y*w+67)*4,end=(y*w+w)*4
  assert.deepEqual(p.subarray(start,end),before.subarray(start,end))
 }
 const webp=await sharp(p,{raw}).webp({quality:90,alphaQuality:100}).toBuffer()
 const {data,info}=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const remaining=suspectedOpenings(data,info).filter(o=>o.white>=32)
 assert.equal(remaining.length,1)
 assert.ok(remaining[0].x0>67)
 assert.equal(data[(52*w+38)*4+3],0)
 // White touching the free edge of a petal is not an enclosed region.
 const petal=Buffer.from(p)
 for(let y=0;y<h;y++)for(let x=67;x<w;x++){
  if(Math.hypot(x-96,y-52)<25)petal.writeUInt32BE(0xffffffff,(y*w+x)*4)
 }
 assert.equal(suspectedOpenings(petal,raw).length,0)
}

// A tail straddles a vertical seam. The bottom left subject spans a
// horizontal seam. Do not let either appear in the neighbouring cell.
{
 const width=101,height=103,data=Buffer.alloc(width*height*4)
 function block(x,y,w,h,color){
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)data.writeUInt32BE(color,4*(i+j*width))
 }
 block(6,7,24,27,0x33aaffff)
 block(48,9,40,23,0xfefefaff)
 block(11,48,25,35,0x995500ff)
 block(62,65,29,27,0x449922ff)
 const image={width,height,data},original=Buffer.from(data)
 const {output,boxes}=realign(image,2)
 assert.ok(data.equals(original))
 const ink=buf=>new Uint32Array(buf.buffer,buf.byteOffset,buf.length/4).slice().sort()
 assert.deepEqual(ink(output),ink(data))
 const colors=[0x33aaffff,0xfefefaff,0x995500ff,0x449922ff]
 for(const [id,b] of boxes.entries()){
  const tile=Buffer.alloc(b.width*b.height*4)
  for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++){
   const rgba=output.readUInt32BE(4*((b.top+y)*width+b.left+x))
   assert.ok(!rgba||rgba===colors[id])
   tile.writeUInt32BE(rgba,4*(y*b.width+x))
  }
  assert.ok(!reachesEdge(tile,b))
  for(const i of [1,b.width,b.width*2-1,tile.length/4-2]){
   tile[i*4+3]=25
   assert.ok(reachesEdge(tile,b))
   tile[i*4+3]=0
  }
 }
 assert.ok(realign({...image,data:output},2).output.equals(output))
 // Joined drawings must go back to the artist.
 block(20,20,38,5,0xffffffff)
 assert.throws(()=>realign(image,2),/drawings/)
}

// Haze follows the specimen and still leaves all four corners clear.
// Check a wide gradient and a patch of milky backing trapped inside a
// loop of stem. A narrow feathered edge and a glassy wing must survive.
{
 const w=384,h=384,raw={width:w,height:h,channels:4}
 function leaf(fringe,backing=0,peak=208){
  const data=Buffer.alloc(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const radius=Math.hypot(x-192,(y-192)*1.3)
   const ink=radius<34?backing:radius<61?0xfefefaff:0x417f38ff
   const alpha=Math.round(peak*(1-(radius-108)/fringe))
   if(radius<=108)data.writeUInt32BE(ink,(y*w+x)*4)
   else if(alpha>0)data.writeUInt32BE(0xf6f2e000+alpha,(y*w+x)*4)
  }
  return data
 }
 assert.throws(()=>checkPlateMask(leaf(32),raw,'glow'),/White haze/)
 assert.throws(()=>checkPlateMask(leaf(2,0xfcf9f0c4),raw,'film'),/White haze/)
 // The reviewed cleanup changes alpha below the relief threshold only.
 const original=leaf(32,0,112),corrected=Buffer.from(original)
 assert.throws(()=>checkPlateMask(original,raw,'faint glow'),/White haze/)
 assert.ok(fadeGlow(corrected)>0)
 for(let k=0;k<corrected.length;k++){
  if(k%4===3&&original[k]<155)assert.ok(corrected[k]<=original[k])
  else assert.equal(corrected[k],original[k])
 }
 checkPlateMask(corrected,raw,'cleaned glow')
 // A brighter painted backdrop still requires replacement.
 const bright=leaf(32)
 fadeGlow(bright)
 assert.throws(()=>checkPlateMask(bright,raw,'bright glow'),/White haze/)
 checkPlateMask(leaf(2),raw,'white petal')
 checkPlateMask(leaf(2,0xfffdf848),raw,'translucent wing')
}

// A white subject is valid. A white rectangular sheet, even on transparent
// padding, is not. A blank picture and a cream scanner backing fail as well.
{
 const w=250,h=194,raw={width:w,height:h,channels:4}
 const pixels=Buffer.alloc(w*h*4)
 assert.throws(()=>checkPlateMask(pixels,raw,'blank'),/Blank painting/)
 for(let y=28;y<h-28;y++)for(let x=35;x<w-35;x++)pixels.writeUInt32BE(0xffffffff,(y*w+x)*4)
 assert.throws(()=>checkPlateMask(pixels,raw,'padded'),/Rectangular backing/)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const r=((x-w/2)/95)**2+((y-h/2)/46)**2
  const color=r<.6?0xffffffff:r<1?0x327453ff:0xf6eddaff
  pixels.writeUInt32BE(color,(y*w+x)*4)
 }
 assert.throws(()=>checkPlateMask(pixels,raw,'opaque'),/Opaque background/)
 const {image}=cutPrint(pixels,w,h,'commons',{slug:'1234-raver'})
 const {data,info}=await image.raw().toBuffer({resolveWithObject:true})
 assert.ok(!checkPlateMask(data,info,'clear').straightMargin)
 for(const color of [0x313230db,0xf6eddaff]){
  const frame=Buffer.from(data)
  for(let x=12;x<info.width-12;x++)for(let y=3;y<6;y++)frame.writeUInt32BE(color,4*(info.width*y+x))
  assert.throws(()=>checkPlateMask(frame,info,'frame'),/Scan frame/)
 }
 // The 640 px Arcadia raster once carried a faint outline that shrank
 // the subject on the plate. It survived resizing at only 14% opacity.
 const size=320,box=Buffer.alloc(size*size*4)
 for(let y=108;y<212;y++)for(let x=68;x<252;x++)if(((x-160)/90)**2+((y-160)/50)**2<1){
  box.writeUInt32BE(0xfffdf2ff,(size*y+x)*4)
 }
 const interior=Buffer.from(box)
 for(let i=0;i<size;i++){
  for(const j of [i,size*(size-1)+i,i*size,(i+1)*size-1])box.writeUInt32BE(0xffffff23,j*4)
 }
 const dimensions={width:size,height:size,channels:4}
 assert.throws(()=>checkPlateMask(box,dimensions,'fine outline'),/Translucent scan frame/)
 const touching=Buffer.from(box)
 for(let y=0;y<=130;y++)touching.writeUInt32BE(0xffffffff,4*(size*y+160))
 const untouched=Buffer.from(touching)
 assert.equal(trimExportFrame(touching,size,size),false)
 assert.deepEqual(touching,untouched)
 assert.ok(trimExportFrame(box,size,size))
 assert.deepEqual(box,interior)
 assert.equal(trimExportFrame(box,size,size),false)
 checkPlateMask(box,dimensions,'pale specimen')
 const binding=Buffer.from(data)
 for(let x=23;x<83;x++)if(x%5)binding.writeUInt32BE(0xe8ab5ab8,(15*info.width+x)*4)
 assert.ok(checkPlateMask(binding,info,'binding').straightMargin)
 const inset=Buffer.from(data)
 for(let y=17;y<54;y++)for(let x=15;x<58;x++)inset.writeUInt32BE(0xf9f5eeff,(y*info.width+x)*4)
 assert.throws(()=>checkPlateMask(inset,info,'cropped study'),/Inset panel/)
 const original=printSignature(data,info,'first')
 const lighter=Buffer.from(data)
 for(let i=0;i<lighter.length;i+=4)lighter[i]=Math.min(255,lighter[i]+5)
 assert.throws(()=>checkPrintReuse([original,printSignature(lighter,info,'second')]),/possible duplicate/)
 for(let i=0;i<lighter.length;i+=4)lighter[i+1]=0
 checkPrintReuse([original,printSignature(lighter,info,'other')])
 assert.equal(data[3],0)
 const center=(Math.floor(info.height/2)*info.width+Math.floor(info.width/2))*4
 assert.equal(data.readUInt32BE(center),0xffffffff,'White markings must remain opaque')
 assert.throws(()=>cutPrint(Buffer.alloc(w*h*4,255),w,h,'flora',{slug:'1234-1810'}),/No distinct specimen/)
}

// A partially covered scan pixel should bring pigment, not paper, to
// the navy gallery. Keep a white marking deeper inside the same subject.
{
 const w=50,h=31,data=Buffer.alloc(w*h*4,255),alpha=Buffer.alloc(w*h)
 for(let y=9;y<=21;y++)for(let x=10;x<=40;x++){
  const i=y*w+x
  data.writeUInt32BE(x===10?0xcbdacfff:x===27?0xffffffff:0x325741ff,i*4)
  alpha[i]=255
 }
 const y=16*w
 releasePaper(data,alpha,w,h,10,40,9,21)
 assert.ok(alpha[y+10]<120&&data[(y+10)*4]<120)
 assert.equal(alpha[y+27],255)
 assert.equal(data.readUInt32BE((y+27)*4),0xffffffff)
 assert.equal(data.readUInt32BE((y+11)*4),0x325741ff)
}

// The optional review tool stays offline in tests. A single circle has an
// internal hole and unrelated ink in the corner with its own hole.
{
 const w=180,h=144,mask=new Uint8Array(w*h)
 for(let i=0;i<w*h;i++){
  const d=Math.hypot(i%w-90,Math.floor(i/w)-72)
  mask[i]=+(d<51&&d>9||i%w<20&&i/w<20&&Math.hypot(i%w-10,Math.floor(i/w)-10)>6)
 }
 const points=guideFromMask(mask,w,h)
 assert.ok(points.length>=12&&points.length<60)
 for(const [x,y] of points)assert.ok(Math.abs(Math.hypot(x*w-90,y*h-72)-51)<2)
 const contours=contoursFromMask(mask,w,h)
 assert.deepEqual(contours.points,points)
 assert.equal(contours.openings.length,1)
 for(const [x,y] of contours.openings[0])assert.ok(Math.abs(Math.hypot(x*w-90,y*h-72)-9)<2)
 assert.throws(()=>guideFromMask(mask,w,h+1))
 assert.throws(()=>guideFromMask(new Uint8Array(w*h),w,h),/too small/)
 const noisy=Uint8Array.from({length:400**2},(_,i)=>(Math.floor(i/400)+i)%2)
 assert.throws(()=>guideFromMask(noisy,400,400),/noisy/)
 const marks=[[.4,.5],[.6,.7,0]]
 assert.deepEqual(markSet(marks),marks)
 for(const bad of [[],[[.5,.5,0]],[[1.01,.5]],[[.5,.5,2]],[[NaN,.2]]])
  assert.throws(()=>markSet(bad))
}

for(const key of tightContours)assert.ok(outlines.has(key),'Missing tight contour '+key)

for(const [key,loops] of openings){
 assert.ok(outlines.has(key),'Missing outline around opening '+key)
 assert.ok(loops.length>0)
}

// A real measurement strip is narrow and sits close to the edge.
// Paint may share its red color even where the petals touch a margin.
{
 const w=390,h=640
 const page=Buffer.alloc(w*h*4,255),ink=new Uint8Array(w*h).fill(255)
 const red=(x,y)=>page.writeUInt32BE(0xbd492aff,4*(y*w+x))
 for(let y=55;y<=152;y++)for(let x=23;x<=68;x++)red(x,y)
 removeScale(page,w,h,ink)
 assert.ok(ink.every(v=>v===255),'A broad flower is not a scale')
 for(let y=489;y<615;y++)if(y%8)for(let x=367;x<371;x++)red(x,y)
 // A thin red root can also run close to a different edge.
 for(let x=117;x<180;x++)red(x,608)
 removeScale(page,w,h,ink)
 assert.equal(ink[551*w+369],0,'Printed scale remains')
 assert.equal(ink[87*w+33],255,'Red petal was removed')
 assert.equal(ink[608*w+130],255,'Second band removed a root')
 assert.equal(ink[550*w+30],255)
}

// The outline guide follows a printed edge on grey paper, preserving
// white highlights and dark markings inside the same solid object.
{
 const w=300,h=240,px=Buffer.alloc(w*h*4)
 const guide=Array.from({length:32},(_,i)=>{
  const angle=Math.PI*i/16
  return [(148+90*Math.cos(angle))/w,(118+93*Math.sin(angle))/h]
 })
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const r=Math.hypot(x+.5-150,y+.5-120)
  px.writeUInt32BE(r>90?0x898477ff:x<150?0xffffffff:0x301d0bff,(y*w+x)*4)
 }
 const {matte}=traceSpecimen(px,w,h,guide)
 assert.equal(matte[120*w+61],255,'Upper tones retained')
 assert.equal(matte[120*w+238],255,'Lower tones retained')
 assert.equal(matte[120*w+58],0,'Paper removed')
 assert.ok(matte[120*w+59]<128,'Subpixel edge follows the boundary')
 assert.equal(matte[120*w+241],0,'Paper removed')
 assert.ok(matte.some(v=>v>0&&v<255),'Missing anti-aliased edge')
 assert.deepEqual(traceSpecimen(px,w,h,guide.toReversed()).matte,matte)
 // The same stock shows through two spaces inside the subject and
 // surrounds a detached spot of ink outside the subject.
 const ring=(cx,cy)=>Array.from({length:20},(_,i)=>{
  const angle=Math.PI*i/10
  return [(cx+13*Math.cos(angle))/w,(cy+13*Math.sin(angle))/h]
 })
 const gaps=[]
 for(const [cx,cy] of [[115,120],[185,120],[30,30]]){
  gaps.push(ring(cx,cy))
  for(let y=cy-13;y<cy+13;y++)for(let x=cx-13;x<cx+13;x++){
   if(Math.hypot(x+.5-cx,y+.5-cy)<13)
    px.writeUInt32BE(cy===30?0x301d0bff:0x898477ff,(y*w+x)*4)
  }
 }
 const pass=(...loops)=>traceSpecimen(px,w,h,guide,false,loops).matte
 assert.equal(pass()[120*w+115],255,'Keep highlights unless explicitly marked')
 const cut=pass(gaps[0],gaps[1].toReversed())
 for(const x of [115,185])assert.equal(cut[120*w+x],0)
 for(const x of [99,135,203])assert.equal(cut[120*w+x],255)
 assert.throws(()=>pass(gaps[2]),/crosses/)
 assert.throws(()=>pass(gaps[0],gaps[0]),/crosses/)
 assert.throws(()=>pass(ring(112,76)),/Insufficient edge/)
 assert.throws(()=>traceSpecimen(Buffer.alloc(px.length,255),w,h,guide),/Insufficient edge/)
 assert.throws(()=>traceSpecimen(px,w,h,[[0,1],[1,0],[-1,.5]]),/Invalid contour/)
}

{
 const birds=albumIndex('bird'),reviews=birdReviews()
 for(const id of reviews.keys())assert.ok(birds.has(id),'Stale bird review '+id)
 assert.equal(reviews.get(681203).regions.length,4,'Parotia head wires and toes')
 for(const id of [37039,681200,288094])assert.ok(!reviews.has(id),'Preserve plumage '+id)
}
// Remove the outer white sticker rim without cutting out white plumage.
{
 const w=535,h=260,sticker=Buffer.alloc(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const r=Math.hypot(x-267,y-130)
  const color=r>100?0:r>95||r<30?0xffffffff:0x4d7f6bff
  sticker.writeUInt32BE(color,(y*w+x)*4)
 }
 removeSticker(sticker,w,h)
 const sample=x=>sticker.readUInt32BE((130*w+x+267)*4)
 assert.equal(sample(99)&255,0)
 assert.equal(sample(90),0x4d7f6bff)
 assert.equal(sample(0),0xffffffff)
 const {data,info}=await fitSpecimen(sticker,w,h).raw().toBuffer({resolveWithObject:true})
 assert.equal(info.width,320)
 checkPlateMask(data,info,'bird')
}

// Imported marine art keeps soft fins and interior whites. In particular,
// a second pass through Sharp must not unpremultiply the edges twice.
{
 const w=900,h=420,marine=Buffer.alloc(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const r=((x-w/2)/412)**2+((y-h/2)/188)**2
  const color=r>1?0:r>.76?0x322d2c44:r<.04?0xffffffff:0x564937ff
  marine.writeUInt32BE(color,(y*w+x)*4)
 }
 const lit=await marineSpecimen(marine,w,h)
 const {data,info}=await lit.raw().toBuffer({resolveWithObject:true})
 assert.equal(info.width,576)
 assert.equal(info.height,576)
 checkPlateMask(data,info,'marine')
 const sample=(x,y)=>4*((y+288)*576+x+288)
 assert.equal(data.readUInt32BE(sample(0,0)),0xffffffff)
 assert(data[sample(0,-74)]>data[sample(0,74)])
 assert.equal(data[sample(240,0)+3],68)
 assert(data[sample(240,0)]<90)
 await assert.rejects(marineSpecimen(marine,360,h),/changed Sea Album/)
}

// A historical caption can refer to a different name. Test the modern
// figure and family, as well as the checks that can veto an assignment.
const danceFly={id:1403661,latin:'Empis borealis',slug:'10735824-insects-1-18',
 proof:['Empis borealis','Britishentomologyvolume1Plate18.jpg','Empididae','caption','col-8BZMG',
  '1101','PD Old','220bfe7f3a4d47a6c5fe00d279bfed5d36dee44c'],
 url:'https://upload.wikimedia.org/wikipedia/commons/9/94/Britishentomologyvolume1Plate18.jpg'}
checkCommonsProof(danceFly)
assert.equal(commonsURL(danceFly),danceFly.url)
assert.deepEqual(reviewedFigure(danceFly),{left:81,top:714,width:476,height:442})
assert.ok(printLineage(danceFly,[33208,50557]))
assert.ok(!printLineage(danceFly,[33208,6447]))
assert.throws(()=>checkCommonsProof({...danceFly,id:45954}))
for(const slug of ['10735824-insects-2-18','10735824-insects-1-19','10735824-insects-0-18']){
 assert.throws(()=>checkCommonsProof({...danceFly,slug}))
}
for(const [i,value] of [[0,'Taxus baccata'],[1,'Other insect.jpg'],[4,'col-22'],[5,'1130'],[6,'PD-author'],[7,'1'.repeat(40)]]){
 const proof=danceFly.proof.slice()
 proof[i]=value
 assert.throws(()=>checkCommonsProof({...danceFly,proof}))
}
const mussel={id:45954,latin:'Dreissena polymorpha',slug:'27213686-shells-7-5',
 proof:['Dreissena polymorpha','Illustrated Index of British Shells Plate 07.jpg','Dreissenidae',
  'caption','col-37M79','1130','PD-old-100-expired','353251f7871e3136681f7fcea70a1a9ed82f8e9b'],
 url:'https://upload.wikimedia.org/wikipedia/commons/8/8b/Illustrated_Index_of_British_Shells_Plate_07.jpg'}
checkCommonsProof(mussel)
assert.equal(commonsURL(mussel),mussel.url)
assert.deepEqual(reviewedFigure(mussel),{left:174,top:784,width:307,height:340})
assert.ok(printLineage(mussel,[33208,6447]))
assert.ok(!printLineage(mussel,[33208,7898]))
assert.throws(()=>checkCommonsProof({...mussel,id:6579}))
for(const slug of ['27213686-shells-7-9','27213686-shells-7-0','27213686-shells-8-5','27213686-shells-7-5-extra']){
 assert.throws(()=>checkCommonsProof({...mussel,slug}))
}
for(const [i,value] of [[1,'Other plate.jpg'],[3,'title'],[4,'col-4C5P9'],[5,'1108'],[6,'PD Old'],[7,'0'.repeat(40)]]){
 const proof=mussel.proof.slice()
 proof[i]=value
 assert.throws(()=>checkCommonsProof({...mussel,proof}))
}
assert.throws(()=>commonsURL({...mussel,url:mussel.url.replace('upload.','thumb.').replace('/8/','/thumb/8/')+
 '/500px-Illustrated_Index_of_British_Shells_Plate_07.jpg'}))
const grayling={latin:'Prototroctes oxyrhynchus',slug:'99931322-clarke',
 proof:['Prototroctes oxyrhynchus','Southern Pacific fishes illustrations by F.E. Clarke 100 1.jpg',
  'Retropinnidae','caption','6200','-','PD-Art (PD-old-100)','971c7ea3d05d627f0a78598f8214e59de1c6e0b8'],
 url:'https://upload.wikimedia.org/wikipedia/commons/d/d7/Southern_Pacific_fishes_illustrations_by_F.E._Clarke_100_1.jpg'}
checkCommonsProof(grayling)
assert.equal(commonsURL(grayling),grayling.url)
assert.ok(printLineage(grayling,[33208,7898]))
assert.ok(!printLineage(grayling,[33208,6752]))
for(const [i,value] of [[1,'Other painting.jpg'],[2,'Rosaceae'],[3,'title'],[4,'col-123'],[6,'PD-author']]){
 const proof=grayling.proof.slice()
 proof[i]=value
 assert.throws(()=>checkCommonsProof({...grayling,proof}))
}
// Do not conflate the light tissue in the subject with a pencil study.
// Synthetic paper has a gray hairline, colored stem and wide neutral patch.
{
 const w=64,h=36,score=new Uint8Array(w*h),ink=new Uint8Array(w*h)
 const row=16*w
 for(let y=4;y<32;y++){
  const j=y*w
  score[j+6]=score[j+15]=score[j+27]=score[j+58]=90
  ink[j+15]=14
  ink[j+27]=45
  score.fill(68,j+35,j+50)
 }
 const before=score.slice(),all=score.slice()
 suppressStudies(score,ink,w,h,[-16,[0,0,.5,1],[.2,0,.84,1]])
 assert.equal(score[row+6],0)
 assert.equal(score[row+15],Math.round(90*(14/16-.38))) // overlap
 assert.equal(score[row+27],90)
 assert.equal(score[row+41],68)
 assert.equal(score[row+58],90)
 suppressStudies(all,ink,w,h,16)
 assert.equal(all[row+41],0)
 assert.equal(all[row+27],before[row+27])
 assert.equal(all[row+58],0)
}
// A crease across a full sheet is a review hint. Do not erase short
// markings or repair unregistered files by thresholding their colors.
{
 const w=500,h=604,buffer=Buffer.alloc(w*h*4,100)
 for(let j=3;j<buffer.length;j+=4)buffer[j]=255
 const draw=(start,end)=>{
  for(let x=start;x<end;x++){
   const y=Math.round(405+8*x/(w-1))
   const k=4*(y*w+x)
   buffer.fill(232,k,k+3)
  }
 }
 draw(0,100)
 assert.equal(findFold(buffer,w,h),null)
 draw(100,w)
 const found=findFold(buffer,w,h)
 assert.ok(found&&Math.abs(found.left-405)<=1&&Math.abs(found.right-413)<=1)
 const intact=Buffer.from(buffer)
 repairFold(buffer,w,h,'unlisted')
 assert.deepEqual(buffer,intact)
 const slug='17241671-curtis-56'
 assert.throws(()=>repairFold(buffer,w-1,h,slug),/resized sheet/)
 const alpha=4*(405*w+1)+3,edge=4*(405*w+2)
 buffer[alpha]=44
 buffer[edge-12*w]=11
 repairFold(buffer,w,h,slug)
 assert.equal(buffer[4*(409*w+250)],100)
 assert.equal(buffer[edge],232)
 assert.equal(buffer[alpha],44)
 assert.equal(buffer[0],100)
}
// A crease may also run down a landscape sheet. Follow the tilt from
// top to bottom and leave veins, high-contrast edges and alpha intact.
{
 const w=1280,h=997,buffer=Buffer.alloc(w*h*4,216)
 for(let j=3;j<buffer.length;j+=4)buffer[j]=255
 const at=y=>4*(y*w+Math.round(796+7*y/(h-1)))
 for(let y=0;y<h;y++)buffer.fill(45,at(y),at(y)+3)
 assert.equal(findFold(buffer,w,h),null)
 const line=findFold(buffer,w,h,true)
 assert.ok(line&&Math.abs(line.top-796)<=1&&Math.abs(line.bottom-803)<=1)
 const slug='9485269-curtis-140'
 assert.throws(()=>repairFold(buffer,h,w,slug),/resized sheet/)
 buffer[at(20)-20]=33
 buffer[at(21)+23]=78
 buffer[at(22)+3]=127
 buffer[at(23)+36]=45
 repairFold(buffer,w,h,slug)
 assert.equal(buffer[at(20)],45)
 assert.equal(buffer[at(21)],45)
 assert.equal(buffer[at(22)+3],127)
 assert.equal(buffer[at(23)+36],45)
 for(const y of [0,107,507,853,h-1])assert.equal(buffer[at(y)],216)
}
// The two creases in the Begonia sheet run at different angles. Check both
// repairs, including a contrasting edge and untouched pigment between folds.
{
 const w=989,h=1280,pixels=Buffer.alloc(w*h*4,204)
 for(let k=3;k<pixels.length;k+=4)pixels[k]=255
 const at=(x,y)=>4*(y*w+x)
 const strips=[[0,469],[w-1,453],[0,862],[w-1,858]]
 for(const [x,y] of strips)pixels.fill(55,at(x,y),at(x,y)+3)
 pixels[at(1,469)]=53
 pixels[at(1,460)]=120
 pixels[at(10,609)]=87
 repairFold(pixels,w,h,'17081682-curtis-134')
 for(const [x,y] of strips)assert.equal(pixels[at(x,y)],204)
 assert.equal(pixels[at(1,469)],53)
 assert.equal(pixels[at(10,609)],87)
}
// A historical Curtis name must resolve to the same reviewed scan and
// accepted species. A change to the license, key or source fails closed.
const norfolk=albumIndex('commons').get(183274)
checkCommonsProof(norfolk)
const thomeOnion=albumIndex('commons').get(4679)
checkCommonsProof(thomeOnion)
assert.equal(thomeOnion.slug,'9584-thome-124-b')
assert.equal(engravingSource('commons',thomeOnion).file,'magazine-9584.jpg')
assert.equal(magazinePrint(thomeOnion).width,1524)
assert.throws(()=>checkCommonsProof({...thomeOnion,slug:'9584-thome-124-a'}))
assert.throws(()=>checkCommonsProof({...thomeOnion,id:74900,latin:'Allium schoenoprasum'}))
assert.throws(()=>checkCommonsProof({...thomeOnion,proof:thomeOnion.proof.map((v,i)=>i===6?'PD Old':v)}))
const thomeEarlier=magazinePrint(albumIndex('commons').get(105301))
assert.equal(thomeEarlier.earlier,'Allium acutangulum')
assert.equal(thomeEarlier.author,'Schrad.')
assert.equal(thomeEarlier.old,'527519-1')
const orchidOne=albumIndex('commons').get(585882)
checkCommonsProof(orchidOne)
assert.equal(magazinePrint(orchidOne).earlier,'Oncidium concolor')
assert.equal(magazinePrint(orchidOne).old,'646981-1')
assert.equal(orchidOne.slug,'44094032-orchidalbum-1-1')
assert.throws(()=>checkCommonsProof({...orchidOne,slug:'44094032-orchidalbum-2-1'}))
assert.throws(()=>checkCommonsProof({...orchidOne,slug:'44094032-orchidalbum-1-2'}))
assert.throws(()=>checkCommonsProof({...orchidOne,proof:orchidOne.proof.map((v,i)=>i===6?'PD Old':v)}))
const orchid32=albumIndex('commons').get(123106)
assert.equal(magazinePrint(orchid32).earlier,'Epidendrum erubescens')
assert.equal(engravingSource('commons',orchid32).file,'magazine-3527659.jpg')
assert.throws(()=>checkCommonsProof({...orchid32,slug:'3527659-bateman-31'}))
assert.throws(()=>checkCommonsProof({...orchid32,proof:orchid32.proof.map((v,i)=>i===2?'Rosaceae':v)}))
const norfolkReview=magazinePrint(norfolk)
assert.equal(norfolkReview.earlier,'Hibiscus patersonius')
assert.equal(norfolkReview.old,'560617-1')
assert.equal(norfolkReview.width,500)
assert.equal(norfolkReview.digest,'c001b529e03866803e9fa27065aad4d6dc586804a71889b6ef6c24753cc895c0')
assert.throws(()=>checkCommonsProof({...norfolk,id:1234}))
assert.throws(()=>checkCommonsProof({...norfolk,slug:'17241672-curtis-21'}))
for(const [column,value] of [[1,'Lagunaria patersonia.jpg'],[3,'caption'],[4,'560617-1'],[6,'PD Old'],[7,'0'.repeat(40)]]){
 const proof=norfolk.proof.slice()
 proof[column]=value
 assert.throws(()=>checkCommonsProof({...norfolk,proof}))
}
// The bridled burrfish and lantern bass are separate, reviewed FMIB files.
const animalPrints=albumIndex('commons'),burrfish=animalPrints.get(241699),lanternBass=animalPrints.get(184441)
checkCommonsProof(burrfish)
assert.ok(printLineage(burrfish,[33208,7898]))
assert.ok(!printLineage(burrfish,[33208,6447]))
assert.equal(burrfish.slug,'42792172-porto-38160')
assert.deepEqual(reviewedFish(burrfish).box,{left:0,top:0,width:917,height:516})
assert.equal(reviewedFish(lanternBass).printed,'Prionodes baldwini')
assert.equal(reviewedFish(lanternBass).old,'114004')
assert.throws(()=>checkCommonsProof({...burrfish,id:184441}))
assert.throws(()=>checkCommonsProof({...burrfish,slug:'42792172-porto-38135'}))
const fishName=encodeURIComponent(burrfish.proof[1].replaceAll(' ','_'))
const fishURL='https://upload.wikimedia.org/wikipedia/commons/3/33/'+fishName
assert.equal(commonsURL({...burrfish,url:fishURL}),fishURL)
assert.throws(()=>commonsURL({...burrfish,url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/'+fishName+'/500px-'+fishName}))
for(const [column,value] of [[1,'Photo.jpg'],[2,'Tetraodontidae'],[3,'caption'],[4,'5070'],[6,'PD Old'],[7,'0'.repeat(40)]]){
 const proof=burrfish.proof.slice()
 proof[column]=value
 assert.throws(()=>checkCommonsProof({...burrfish,proof}))
}
const squirrelfish=animalPrints.get(47705),sapphire=animalPrints.get(146145)
assert.equal(reviewedFish(squirrelfish).printed,'Flammeo scythrops')
assert.equal(reviewedFish(sapphire).old,'-')
assert.equal(sapphire.slug,'42707759-samoa-39756')
assert.throws(()=>checkCommonsProof({...sapphire,slug:'42707759-hawaii-39756'}))
assert.throws(()=>checkCommonsProof({...squirrelfish,slug:'109936518-hawaii-42601'}))
assert.ok(![...animalPrints.values()].some(row=>/hawaii-(42607|42618|42620)$/.test(row.slug)),
 'Review the Hawaiian identification before using this name')
// The upper fish on plate 122 is B. Other figures share the sheet's tags.
{
 const sleeper=animalPrints.get(86228),wrasse=animalPrints.get(241295)
 checkCommonsProof(sleeper)
 assert.equal(sleeper.slug,'11733068-godeffroy-122b')
 assert.deepEqual(reviewedFish(sleeper).box,{left:222,top:40,width:875,height:447})
 assert.equal(reviewedFish(sleeper).printed,'Eleotris godeffroyi')
 assert.equal(reviewedFish(sleeper).old,'59832')
 assert.throws(()=>checkCommonsProof({...sleeper,slug:'11733068-godeffroy-122a'}))
 assert.throws(()=>checkCommonsProof({...sleeper,id:1129554,latin:'Amphiprion ephippium'}))
 assert.throws(()=>checkCommonsProof({...sleeper,proof:wrasse.proof}))
 checkCommonsProof(wrasse)
 assert.equal(reviewedFish(wrasse).old,'-')
 assert.equal(wrasse.slug,'11921568-godeffroy-marginatus')
 assert.throws(()=>checkCommonsProof({...wrasse,slug:'11921568-godeffroy-geoffroy'}))
}
// Reject partial and ambiguous butterfly figures before human review.
{
 const size={width:20,height:14,channels:4}
 const pixels=Buffer.alloc(20*14*4)
 for(let y=2;y<=11;y++)for(let x=1;x<=18;x++)
  if(y<6||x<4||x>15)pixels[(y*20+x)*4+3]=255
 assert.equal(wingOverlap(pixels,size),1)
 for(let y=0;y<14;y++)for(let x=10;x<20;x++)pixels[(y*20+x)*4+3]=0
 assert.ok(wingOverlap(pixels,size)<.795)
 assert.equal(wingOverlap(Buffer.alloc(pixels.length),size),0)
 const figure={box:[30,15,40,35],size:[38,30],bottom:48}
 const labels=[{text:'thetis',box:[.4,.49,.2,.04]}]
 const candidates=matchWings(['Lycaena thetis'],[figure],labels,100,100)
 assert.equal(candidates[0].ix,0)
 const historic=[{...labels[0],text:'minima'}]
 const names=['Cupido minimus']
 assert.deepEqual(matchWings(names,[figure],historic,100,100),[])
 const printed=new Map([[names[0],'minima']])
 assert.equal(matchWings(names,[figure],historic,100,100,printed)[0].name,names[0])
 assert.deepEqual(matchWings([...names,'Another minima'],[figure],historic,100,100,printed),[])
 printed.set(names[0],null)
 assert.deepEqual(matchWings(names,[figure],historic,100,100,printed),[])
 assert.equal(matchWings(['Lycaena thetis'],[{...figure,size:[18,30]}],labels,100,100).length,0)
 assert.equal(matchWings(['Lycaena thetis','Other thetis'],[figure],labels,100,100).length,0)
 assert.equal(matchWings(['Lycaena thetis'],[figure],[{...labels[0],text:'subthetis'}],100,100).length,0)
}
// A dark gutter on a page should disappear without erasing a white spot
// or making the painted interior of the wing depend on page brightness.
{
 const w=200,h=160,px=Buffer.alloc(w*h*4),key='1-seitz-shaded'
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4
  const field=Math.hypot((x-100)/62,(y-80)/32)<1
  const spot=Math.hypot(x-69,y-79)<4
  for(let c=0;c<3;c++)px[k+c]=spot?255:field?63-c:Math.round(144+76*x/w+22*y/h-5*c)
  px[k+3]=255
 }
 const {ink}=shadedPrint(px,w,h)
 assert.ok(ink[1]<6&&ink[w*h-1]<6&&ink[w*80+100]>112)
 assert.equal(wingFigures(px,w,h,45,1,.00064,true).length,1)
 try{
  beetleSettings.set(key,[22,2,'shaded'])
  const {matte}=beetleMask(px,w,h,key)
  for(let y=0;y<h;y++){
   assert.equal(matte[y*w+6],0)
   assert.equal(matte[y*w+w-7],0)
  }
  assert.equal(matte[w*79+69],255)
  assert.equal(px[4*(w*79+69)],255)
  assert.deepEqual(Array.from(px.slice(4*(w*80+100),4*(w*80+101))),[63,62,61,255])
  beetleSettings.set(key,[22,2,'shaded',['stroke',.5,.5,.61,.79]])
  assert.throws(()=>beetleMask(px,w,h,key),/antenna guide/)
 }finally{beetleSettings.delete(key)}
 const result=await wingDraft(key,false,()=>({overlap:.92}),true)
 assert.deepEqual(result.settings,[16,3,'shaded'])
 assert.ok(!beetleSettings.has(key))
}
// Retry page tint only. A partial wing must still stop the proposal.
{
 const key='1-seitz-draft-0',tried=[],edge='Ink touches the edge of the crop'
 const sample=await wingDraft(key,false,settings=>{
  assert.equal(beetleSettings.get(key),settings)
  tried.push([...settings])
  if(settings[0]<31)throw Error(edge)
  return {overlap:.94}
 })
 assert.deepEqual(tried,[[16,3],[22,2],[31,2]])
 assert.deepEqual(sample.settings,[31,2])
 assert.equal(sample.initialError,edge)
 assert.ok(!beetleSettings.has(key))
 let calls=0
 await assert.rejects(wingDraft(key,true,()=>{calls++;throw Error('Incomplete wing')}),/Incomplete wing/)
 assert.equal(calls,1)
 await assert.rejects(wingDraft(key,false,([level])=>{
  if(level===16)throw Error(edge)
  return {overlap:.81}
 }),/Recheck wings/)
 await assert.rejects(wingDraft(key,true,()=>{throw Error(edge)}),/Ink touches/)
 assert.ok(!beetleSettings.has(key))
}
// Volume 9 shares several species per sheet. A dark and a pale Delias
// from plate 54 must keep independent crops and the right plate number.
{
 const a=animalPrints.get(338170),b=animalPrints.get(338178),c=animalPrints.get(2839364)
 assert.equal(a.slug,'39583279-seitz-9-54-ennia')
 assert.equal(b.slug,'39583279-seitz-9-54-nysa')
 assert.equal(c.slug,'39593547-seitz-9-78-assarica')
 assert.equal(reviewedInsect(c).printed,'assarica')
 assert.equal(a.proof[7],b.proof[7])
 assert.notDeepEqual(reviewedInsect(a).box,reviewedInsect(b).box)
 assert.throws(()=>checkCommonsProof({...a,slug:b.slug}))
 assert.throws(()=>checkCommonsProof({...a,slug:a.slug.replace('-54-', '-55-')}))
 assert.throws(()=>checkCommonsProof({...c,proof:a.proof}))
}
// Both orange butterflies occur on plate 76. Never exchange their crops.
{
 const a=animalPrints.get(282396),b=animalPrints.get(282395)
 assert.equal(a.slug,'8971134-seitz-1-76-thetis')
 assert.equal(b.slug,'8971134-seitz-1-76-virgaureae')
 assert.equal(a.proof[7],b.proof[7])
 assert.notDeepEqual(reviewedInsect(a).box,reviewedInsect(b).box)
 assert.ok(printLineage(a,[33208,50557,7088]))
 assert.ok(!printLineage(a,[33208,50557,7041]))
 assert.throws(()=>checkCommonsProof({...a,slug:b.slug}))
 assert.throws(()=>checkCommonsProof({...b,slug:b.slug.replace('76','78')}))
 assert.throws(()=>checkCommonsProof({...a,proof:[...a.proof.slice(0,7),'0'.repeat(40)]}))
}
// An earlier spelling belongs to this one figure, even within a shared sheet.
{
 const a=animalPrints.get(596548),b=animalPrints.get(1107626)
 assert.equal(a.latin,'Cupido minimus')
 assert.equal(reviewedInsect(a).printed,'minima')
 assert.equal(reviewedInsect(b).printed,'lorquini')
 assert.equal(a.proof[7],b.proof[7])
 assert.notDeepEqual(reviewedInsect(a).box,reviewedInsect(b).box)
 assert.throws(()=>reviewedInsect({...a,slug:b.slug}))
 for(const line of fs.readFileSync('tools/seitz-inscriptions.tsv','utf8').trim().split('\n')){
  const [slug,label,status]=line.split('\t')
  const item=[...animalPrints.values()].find(q=>q.slug===slug)
  if(status==='hold')assert.equal(item,undefined)
  else if(item)assert.equal(reviewedInsect(item).printed,label)
 }
}
// Adults sharing a page have different figure keys, identities and crops.
{
 const sut=animalPrints.get(624255),bis=animalPrints.get(624225)
 assert.equal(reviewedInsect(sut).printed,'Rhantus bistriatus')
 assert.equal(reviewedInsect(bis).printed,'Rhantus adspersus')
 assert.equal(bis.latin,reviewedInsect(sut).printed)
 assert.throws(()=>checkCommonsProof({...sut,slug:bis.slug}))
 const jacFirst=animalPrints.get(141928),jacLast=animalPrints.get(148783)
 // A historical identification on one sheet conflicts with the modern
 // species of the same name. Keep the other reviewed figures available.
 const held='4359132-jacobson-37-2'
 assert.ok(![...animalPrints.values()].some(row=>row.slug===held))
 assert.throws(()=>reviewedInsect({id:2917887,slug:held,latin:'Buprestis aurulenta'}),/Unverified insect/)
 assert.equal(animalPrints.get(3918216).slug,'4359132-jacobson-37-19')
 assert.equal(jacFirst.slug,'4359080-jacobson-4-1')
 assert.equal(jacLast.slug,'4359080-jacobson-4-32')
 assert.equal(reviewedInsect(jacFirst).printed,'Carabus brandti')
 assert.equal(jacFirst.proof[7],jacLast.proof[7])
 assert.notDeepEqual(reviewedInsect(jacFirst).box,reviewedInsect(jacLast).box)
 assert.throws(()=>checkCommonsProof({...jacLast,slug:jacFirst.slug}))
 assert.throws(()=>checkCommonsProof({...jacLast,slug:'4359080-jacobson-4-31'}))
 assert.throws(()=>checkCommonsProof({...jacFirst,proof:jacFirst.proof.map((v,i)=>i===6?'PD-old-100-expired':v)}))
 const a=animalPrints.get(49409),b=animalPrints.get(1268768)
 assert.equal(a.slug,'7727226-reitter-1-2-1a')
 assert.equal(b.slug,'7727226-reitter-1-2-4c')
 assert.equal(a.proof[7],b.proof[7])
 assert.notDeepEqual(reviewedInsect(a).box,reviewedInsect(b).box)
 assert.equal(reviewedInsect(b).printed,'Calosoma auropunctatum')
 assert.ok(printLineage(a,[33208,50557,7041]))
 assert.ok(!printLineage(a,[33208,50557,7088]))
 assert.throws(()=>checkCommonsProof({...a,slug:b.slug}))
 assert.throws(()=>checkCommonsProof({...b,slug:b.slug.replace('4c','4a')}))
 for(const [column,value] of [[2,'Dytiscidae'],[4,'col-Q39D'],[5,'2073'],[7,'f'.repeat(40)]]){
  const proof=a.proof.slice()
  proof[column]=value
  assert.throws(()=>checkCommonsProof({...a,proof}))
 }
}
// A four-pixel band of cream mixed with dark ink along the wing edge.
// Preserve the interior white mark and the thin antenna above it.
{
 const w=118,h=92,px=Buffer.alloc(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const d=Math.min(x-12,106-x,y-22,76-y)
  const shade=x===57&&y>4&&y<=22?65:Math.max(0,Math.min(5,d+1))*35
  const spot=Math.hypot(x-38,y-46)<4||Math.hypot(x-80,y-45)<3
  const k=(y*w+x)*4
  for(let c=0;c<3;c++)px[k+c]=spot?255:[252,243,222][c]-shade
  px[k+3]=255
 }
 const key='1-seitz-proof'
 beetleSettings.set(key,[16,3,[38/w,46/h]])
 const {matte}=beetleMask(px,w,h,key)
 beetleSettings.delete(key)
 for(let x=12;x<16;x++){
  const i=w*50+x
  assert.ok(matte[i]>0&&matte[i]<255)
  assert.ok(matte[i]<matte[i+1])
  assert.ok(px[i*4]<100,'Printed edge kept a paper halo')
 }
 assert.equal(matte[50*w+11],0)
 assert.ok(matte[10*w+57]>120)
 assert.equal(matte[45*w+80],255)
 assert.equal(matte[46*w+38],255)
 assert.equal(px[4*(46*w+38)],255)
 // An unrelated caption glyph between two isolated antennae.
 const strokes=Buffer.from(px)
 const paint=(x,y)=>strokes.writeUInt32BE(0x482604ff,(y*w+x)*4)
 for(let x=40;x<=78;x++){
  if(x===59)continue
  paint(x,4+Math.round((19-Math.abs(x-59))*.93))
 }
 for(let x=62;x<66;x++)for(let y=4;y<10;y++)paint(x,y)
 const guides=['antennae',40/w,4/h,59/w,22/h,78/w,4/h]
 beetleSettings.set(key,[16,3,guides])
 const wing=beetleMask(Buffer.from(strokes),w,h,key)
 assert.equal(wing.matte[6*w+64],0,'No stray lettering')
 assert.equal(wing.matte[4*w+40],255)
 assert.equal(wing.matte[4*w+78],255)
 assert.equal(wing.matte[7*w+40],0,'Do not paint in a missing stroke')
 beetleSettings.set(key,[16,3,['antennae',.8,.1,.5,.3,.3,.1]])
 assert.throws(()=>beetleMask(strokes,w,h,key),/Recheck antenna/)
 beetleSettings.delete(key)
}
// A narrow break in a white stripe should neither empty the stripe nor
// allow its contents to spread onto the page. Proposals never edit the scan.
{
 const w=160,h=118,key='2-seitz-proof',px=Buffer.alloc(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const side=Math.min(x,w-1-x)
  const body=side>=15&&y>=22&&y<=95
  const stripe=side>=27&&side<=46&&y>=34&&y<=65
  const notch=(side>=31&&side<=43&&y<=29)||(side>=37&&side<=38&&y<=34)
  px.writeUInt32BE(body&&!stripe&&!notch?0x885215ff:0xfffce4ff,(w*y+x)*4)
 }
 const before=Buffer.from(px)
 beetleSettings.set(key,[10,3])
 const marks=suggestWingMarks(px,w,h,key)
 assert.deepEqual(px,before)
 assert.equal(marks.length,2)
 const i=47*w+34
 assert.equal(beetleMask(Buffer.from(px),w,h,key).matte[i],0)
 beetleSettings.set(key,[10,3,...marks])
 const saved=beetleMask(px,w,h,key).matte
 assert.equal(saved[i],255)
 assert.equal(saved[47*w+w-35],255)
 assert.equal(saved[12*w+37],0)
 assert.equal(saved[24*w+37],0,'Open end of the stripe must stay clear')
 assert.deepEqual(px.subarray(i*4,i*4+4),before.subarray(i*4,i*4+4))
 beetleSettings.set(key,[10,3,['wing',.5,.03,1]])
 assert.throws(()=>beetleMask(before,w,h,key),/open page/)
 beetleSettings.set(key,[10,3,marks[0],marks[0]])
 assert.throws(()=>beetleMask(before,w,h,key),/separate wing field/)
 beetleSettings.set(key,[10,3,['wing',.4,.5,7]])
 assert.throws(()=>beetleMask(before,w,h,key),/Invalid wing mark/)
 beetleSettings.delete(key)
}
// A black figure with fine legs on cream paper, adjacent ink and a white
// wing spot. Keep the spot, remove the adjacent ink and reject clipping.
{
 const w=144,h=180,px=Buffer.alloc(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const body=Math.hypot((x-72)/29,(y-95)/58)<1
  const ink=body||y===87&&x>23&&x<121||x>125&&x<132&&y>130&&y<153
  const spot=Math.hypot(x-60,y-81)<3||Math.hypot(x-80,y-105)<8
  px.writeUInt32BE(spot?0xffffffff:ink?0x47342aff:0xfdf7dcff,(y*w+x)*4)
 }
 const boxes=beetleBoxes(px,w,h,2*w,2*h)
 assert.ok(boxes.some(([x,y,width,height])=>x<48&&x+width>240&&y<74&&y+height>304))
 assert.throws(()=>beetleBoxes(px,w,h,w-1,h))
 // The page frame and a plate number must not move later figure labels.
 const samples=[[650,110,190,325],[50,130,180,300],[430,720,175,355],[0,0,1100,1750],[750,500,30,24]]
 assert.deepEqual(beetleRows(samples,1100,1750,[2,1]),[samples[1],samples[0],samples[2]])
 assert.throws(()=>beetleRows(samples,1100,1750,[2,2]),/count each row/)
 assert.throws(()=>beetleRows(samples,1100,1750,[3,0]),/Invalid row/)
 const retained=beetleEnclosures(px,w,h,'proof')
 assert.ok(retained.length>=2)
 const [gx,gy,action]=retained[0].guide
 assert.equal(action,'gap')
 assert.equal(px.readUInt32BE((Math.floor(gy*h)*w+Math.floor(gx*w))*4),0xffffffff)
 const {matte}=beetleMask(Buffer.from(px),w,h)
 assert.equal(matte[81*w+60],255)
 assert.equal(matte[105*w+80],255,'Keep reflections enclosed by the wing cases')
 assert.equal(matte[87*w+119],255)
 assert.equal(matte[88*w+119],0)
 assert.equal(matte[132*w+127],0)
 const reflection=Buffer.from(px)
 for(let y=47;y<=59;y++)for(let x=67;x<=77;x++)reflection.writeUInt32BE(0xffffffff,(y*w+x)*4)
 const before=beetleMask(Buffer.from(reflection),w,h)
 assert.equal(before.matte[53*w+72],0)
 beetleSettings.set('proof',[31,2,[.5,.295]])
 const after=beetleMask(reflection,w,h,'proof')
 assert.equal(after.matte[53*w+72],255)
 assert.equal(after.matte[31*w+72],0)
 assert.throws(()=>beetleMask(Buffer.from(px),w,h,'proof'),/outside an enclosed gap/)
 // A tiny patch of paper trapped between a folded leg and the body.
 const legs=Buffer.from(px)
 for(let y=80;y<=87;y++)for(let x=37;x<=44;x++)
  if(x===37||y===80)legs.writeUInt32BE(0x47342aff,(y*w+x)*4)
 beetleSettings.set('proof',[31,2,'open'])
 const cut=beetleMask(legs,w,h,'proof')
 assert.equal(cut.matte[84*w+40],0)
 assert.equal(cut.matte[84*w+37],255)
 assert.equal(cut.matte[105*w+80],255)
 beetleSettings.set('proof',[31,2,[.28,.47,'gap']])
 const marked=beetleMask(legs,w,h,'proof')
 assert.equal(marked.matte[84*w+40],0)
 assert.equal(marked.matte[105*w+80],255)
 assert.throws(()=>beetleMask(Buffer.from(px),w,h,'proof'),/Paper point outside/)
 beetleSettings.set('proof',[31,2,[.28,.47,'gap'],[.28,.47]])
 assert.throws(()=>beetleMask(legs,w,h,'proof'),/Conflicting paper/)
 beetleSettings.delete('proof')
 for(let x=0;x<=24;x++)px.writeUInt32BE(0x102030ff,(87*w+x)*4)
 assert.throws(()=>beetleMask(px,w,h),/edge of the crop/)
 assert.throws(()=>beetleMask(Buffer.alloc(w*h*4,255),w,h),/No beetle/)
}
// A segmented antenna goes past the first connected component. A guide
// can select the ink but must not paint in any of the paper in between.
{
 const w=180,h=210,px=Buffer.alloc(w*h*4,255),key='3-reitter-1-13-5'
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const body=x>=63&&x<=116&&y>=87&&y<=156
  const antenna=x===72&&y>=39&&y<87&&y%10<6
  const other=x===78&&y>=41&&y<=67
  if(body||antenna||other)px.writeUInt32BE(0x313225ff,(w*y+x)*4)
 }
 const crop=(...cuts)=>{
  beetleSettings.set(key,[31,1,'open',...cuts])
  return beetleMask(Buffer.from(px),w,h,key)
 }
 const guide=['stroke',72/w,90/h,72/w,68/h,72/w,40/h]
 assert.equal(crop().matte[42*w+72],0)
 const {matte,t}=crop(guide)
 assert.equal(t,40)
 assert.equal(matte[42*w+72],255)
 assert.equal(matte[48*w+72],0,'No bridge over missing ink')
 assert.equal(matte[42*w+78],0,'Adjacent ink must stay clear')
 assert.equal(crop(guide,[.37,62/h,.43,62/h]).matte[62*w+72],0,'Respect an explicit cut')
 assert.throws(()=>crop(['stroke',.4,.4,.6]),/Invalid stroke/)
 assert.throws(()=>crop(['stroke',.4,.4,0,.125]),/Invalid stroke/)
 assert.throws(()=>crop(['stroke',.4,.43,.4,.43]),/stroke length/)
 assert.throws(()=>crop(['stroke',.4,.25,.4,.44]),/start on the original/)
 assert.throws(()=>crop(['stroke',.4,.43,.2,.22]),/open paper/)
 assert.throws(()=>crop(['stroke',.4,.44,.4,.43]),/segmented ink/)
 beetleSettings.delete(key)
}
// A subject and scan must stay paired with the reviewed foreground.
const columbetta=animalPrints.get(176010)
assert.equal(columbetta.slug,'61100957-bresadola-2-71-046')
assert.deepEqual(reviewedFungus(columbetta),{width:1304,height:1717})
assert.ok(printLineage(columbetta,[4751,155619]))
assert.ok(!printLineage(columbetta,[33208,40674]))
assert.throws(()=>checkCommonsProof({...columbetta,slug:'61100957-bresadola-2-53-046'}))
assert.throws(()=>checkCommonsProof({...columbetta,id:304759}))
for(const [column,value] of [[1,'Tricholoma columbetta.jpg'],[3,'caption'],[4,'col-XXXX'],[5,'1130'],[7,'0'.repeat(40)]]){
 const proof=columbetta.proof.slice()
 proof[column]=value
 assert.throws(()=>checkCommonsProof({...columbetta,proof}))
}
const cinnabar=animalPrints.get(304808),blood=animalPrints.get(304759)
assert.match(cinnabar.slug,/-bresadola-13-645-092-1$/)
assert.match(blood.slug,/-bresadola-13-645-092-2$/)
assert.throws(()=>checkCommonsProof({...cinnabar,slug:blood.slug}))
const westernQuoll=animalPrints.get(63143),northernQuoll=animalPrints.get(9280)
assert.equal(westernQuoll.slug,'3067700-gould-1-51')
assert.equal(northernQuoll.slug,'1356276-gould-1-52')
assert.deepEqual(reviewedMammal(westernQuoll),{width:550,height:379})
assert.ok(printLineage(westernQuoll,[33208,40674]))
assert.ok(!printLineage(westernQuoll,[33208,7898]))
assert.throws(()=>checkCommonsProof({...westernQuoll,id:northernQuoll.id}))
assert.throws(()=>checkCommonsProof({...westernQuoll,slug:'3067700-gould-1-52'}))
for(const [column,value] of [[1,'Quoll photo.jpg'],[2,'Muridae'],[4,'mdd-1000149'],[6,'PD Old'],[7,'0'.repeat(40)]]){
 const proof=westernQuoll.proof.slice()
 proof[column]=value
 assert.throws(()=>checkCommonsProof({...westernQuoll,proof}))
}
// Keep public-domain originals and share-alike editions distinct across builds.
assert.equal(fs.readFileSync('docs/redoute-credits.md','utf8'),lilyCredits())
const lilies=albumIndex('lilies'),flax=lilies.get(13485)
assert.ok(lilies.size>=69)
assert.deepEqual(lilies.get(231032).proof.slice(1,4),['534207-1','Aletris fragrans','429537-1'])
assert.ok(!lilies.has(481099),'Unresolved yellow crocus')
assert.equal(flax.slug,'75325702-lilies-enhanced')
assert.equal(flax.latin,'Dianella ensifolia')
assert.equal(lilies.get(214842).slug,'14674391-lilies-4')
const flaxFile=encodeURIComponent(flax.proof[7].replaceAll(' ','_'))
const flaxURL='https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/'+flaxFile+'/1280px-'+flaxFile
assert.equal(lilyURL({...flax,url:flaxURL}),flaxURL)
for(const url of [flaxURL.replace('1280px','500px'),flaxURL.replace('thumb.wikimedia.org','example.org'),flaxURL+'?s=1'])
 assert.throws(()=>lilyURL({...flax,url}))
for(const change of [{slug:'75325702-lilies-1'},{id:214842},{latin:'Kniphofia pumila'}])
 assert.throws(()=>checkLilyProof({...flax,...change}))
for(const i of [0,1,2,3,4,5,6,7]){
 const proof=flax.proof.slice()
 proof[i]+='1'
 assert.throws(()=>checkLilyProof({...flax,proof}))
}
// Never substitute white for the paper between stems or remove a petal
// just because it shares a pixel value with the original printed page.
{
 const indexes=new Map()
 // Commons uses thumbnails of old illustrations as well as verified
 // higher resolution plates. The file type follows the original title.
 assert.equal(engravingSource('commons',animalPrints.get(4547)).file,'page-255452.jpg')
 assert.equal(engravingSource('commons',animalPrints.get(194251)).file,'page-998669.png')
 const hibiscus=engravingSource('commons',norfolk)
 assert.equal(hibiscus.file,'magazine-17241672.jpg')
 assert.deepEqual(hibiscus.scan,norfolkReview)
 assert.throws(()=>engravingSource('commons',burrfish),/botanical engraving/)
 for(const [slug,record] of engravingGaps){
  if(!indexes.has(record.album))indexes.set(record.album,albumIndex(record.album))
  const row=indexes.get(record.album).get(record.id)
  assert.equal(row?.slug,slug)
  assert.equal(checkedEngraving(record.album,row,record.source),record)
  if(record.album==='lilies')assert.equal(record.source,row.proof[5])
  if(record.album==='commons'){
   const {scan}=engravingSource(record.album,row)
   if(scan)assert.equal(record.source,scan.digest)
  }
 }
 const dutch=[]
 for(const {album,images} of readPacks('batava')){
  assert.equal(album,'batava')
  dutch.push(...Object.keys(images).map(Number))
 }
 assert.deepEqual(new Set(dutch),new Set(indexes.get('batava').keys()))
 assert.throws(()=>readPacks('unknown').next(),/Unknown album/)
 const moss=indexes.get('flora').get(39862),entry=checkedEngraving('flora',moss)
 assert.deepEqual(entry.boxes,[[0,0,100,39]])
 assert.equal(entry.count,50)
 assert.throws(()=>checkedEngraving('batava',moss),/Reassigned/)
 assert.throws(()=>checkedEngraving('flora',{...moss,id:1}),/Reassigned/)
 assert.throws(()=>checkedEngraving('flora',moss,'0'.repeat(64)),/Changed engraving source/)
 const sample=[39862,'flora',moss.slug,entry.source,5,50,1643,entry.digest,'0,0,100,39'].join('\t')
 assert.deepEqual(readEngravings(sample).get(moss.slug),entry)
 assert.throws(()=>readEngravings(sample.replace('flora\t'+moss.slug,'commons\t'+burrfish.slug)),/botanical engraving/)
 assert.throws(()=>readEngravings(sample+'\n'+sample),/unsorted/)
 for(const field of ['0,0,101,60','0,27,20,18','-2,0,40,20','1,2,,3','1,2,3,4,5','1,2,3,4.5'])
  assert.throws(()=>readEngravings(sample+'\t'+field),/bounds/)
 assert.throws(()=>readEngravings(sample.replace(entry.digest,'123')),/digest/)
 assert.throws(()=>readEngravings(sample.replace('1643','23')),/dimensions/)
 const rule={min:3,boxes:[[10,10,40,40]]}
 const withPin=sample+'\t+21,21,3'
 assert.deepEqual(readEngravings(withPin).get(moss.slug).pins,['21,21,3'])
 for(const bad of ['1,2','01,2,3','1,-1,3','1,2,0','1,2,3,4','21,21,3'])
  assert.throws(()=>readEngravings(withPin+'\t+'+bad),/engraving pin/)
 const pinned={...rule,pins:['21,21,3']},pierced=engravingPass(pinned,100,100)
 assert.equal(pierced.open([2211,2212,2213]),false)
 assert.equal(pierced.open([2121,2122,2221]),true)
 assert.equal(pierced.summary().count,1)
 for(const other of [[2121,2122,2221,2222],[2122,2123,2222]]){
  const stale=engravingPass(pinned,100,100)
  assert.equal(stale.open(other),false)
  assert.throws(()=>stale.summary(),/Unmatched engraving pin/)
 }
 const pass=engravingPass(rule,100,100)
 assert.equal(pass.open([7070,7071]),false)
 assert.equal(pass.open([4021,4121,4221]),false) // touches lower boundary
 assert.equal(pass.open([2121,2122,2221]),false)
 assert.equal(pass.open([4130,4131,4132]),true)
 const expected={...pass.summary(),slug:'test'}
 assert.equal(expected.count,1)
 assert.equal(expected.area,3)
 pass.verify(expected)
 const shifted=engravingPass(rule,100,100)
 shifted.open([4131,4132,4133])
 assert.throws(()=>shifted.verify(expected),/Changed engraving openings/)
}
// Paper between stems can be the same shade as a petal. Keep the
// decisions tied to reviewed accessions, exact openings and scan bounds.
{
 const index=albumIndex('walcott')
 for(const [slug,entry] of watercolorMasks){
  const row=index.get(entry.id)
  assert.equal(row.slug,slug)
  assert.match(reviewedWalcott(row),/^[0-9a-f]{64}$/)
 }
 const slug='1970.355.461-3-25879',row='3472\t'+slug+'\t'
 const gap='145,212,408'
 const sample=row+'preserve\t-\t'+gap
 assert.deepEqual(readWatercolorMasks(sample).get(slug).gaps,[gap])
 assert.throws(()=>readWatercolorMasks(sample+'\n'+sample),/order/)
 assert.throws(()=>readWatercolorMasks(sample+'\t'+gap),/openings/)
 for(const bad of ['invalid\t-','preserve\t-','soft\t-\t0,22,222','edge\t-\t12,800,7',
  'foliage\t38,0,,1,1','foliage\t35,0,0,1,1,1','foliage\t38,0,0.9,1,0.2','foliage\t-'])
  assert.throws(()=>readWatercolorMasks(row+bad))

 const w=64,h=64,n=w*h,px=Buffer.alloc(4*n)
 const matte=new Uint8Array(n),score=new Uint8Array(n)
 for(let j=0;j<n;j++)px.set([243,236,219,255],4*j)
 for(let y=6;y<58;y++)matte.fill(255,y*w+6,y*w+58)
 const twig=33*w+34,tint=twig+1
 px.set([52,111,40,255],twig*4)
 score[twig]=190
 px.set([214,204,185,255],tint*4)
 const region={span:55,left:.25,top:.25,right:.75,bottom:.75}
 separateFoliage(px,matte,score,w,h,region)
 assert.equal(matte[35*w+27],0,'Background among stems')
 for(const j of [12*w+31,52*w+31,31*w+10,31*w+55,twig])assert.equal(matte[j],255)
 assert.deepEqual([...px.subarray(4*twig,4*twig+4)],[52,111,40,255])
 assert.ok(matte[tint]>0&&matte[tint]<255&&px[4*tint]<214,'Partial ink coverage')
 assert.throws(()=>separateFoliage(px,matte.fill(255),score,w,h,region),/blank paper/)

 // Retain a diagonal line even when its last few pixels are translucent.
 // Do not join specks on opposite sides of consecutive scan lines.
 matte.fill(0)
 for(let i=0;i<8;i++)matte[6*w+4+i*(w+1)]=i<4?255:75
 matte.fill(255,w-2,w+2)
 matte.fill(40,17*w,17*w+9)
 clearGrains(matte,w,h,4)
 assert.equal(matte[6*w+4],255)
 assert.equal(matte[13*w+11],75)
 assert.equal(matte.filter(Boolean).length,8)
}
// Match the catalog title, current name and exact CC0 image together.
const bloodroot={id:3472,latin:'Sanguinaria canadensis',slug:'1970.355.461-3-25879',
 proof:['Sanguinaria canadensis','Bloodroot (Sanguinaria canadensis)','Papaveraceae','accepted',
 '673993-1','SACA13','CC0','SAAM-1970.355.461_3','673993-1']}
assert.match(reviewedWalcott(bloodroot),/^[0-9a-f]{64}$/)
assert.deepEqual(walcottAccount(bloodroot),[123,56])
assert.throws(()=>walcottAccount({...bloodroot,slug:'1970.355.672-2-26109'}),/Different plant/)
assert.equal(walcottURL(bloodroot),'https://ids.si.edu/ids/deliveryService?id=SAAM-1970.355.461_3&max=800')
assert.throws(()=>reviewedWalcott({...bloodroot,id:1}),/Reassigned/)
assert.throws(()=>walcottURL({...bloodroot,slug:'1970.355.461-3-25879&x=1'}))
assert.throws(()=>walcottURL({...bloodroot,slug:'1970.355.461-1-25879'}))
for(const [k,value] of [[0,'Sanguinaria alba'],[1,'Hybrid (Sanguinaria canadensis)'],[1,'Pine (Pinus sylvestris)'],
 [2,'Felidae'],[3,'homotypic'],[4,'673999-1'],[5,'../'],[6,'CC-BY'],[7,'SAAM-1970.355.460_3']]){
 const proof=bloodroot.proof.slice()
 proof[k]=value
 assert.throws(()=>checkWalcottProof({...bloodroot,proof}))
}
const waterlily={id:4419,latin:'Nymphaea odorata',slug:'1970.355.561-2-25840',
 proof:['Castalia odorata','American Waterlily (Castalia odorata)','Nymphaeaceae','homotypic',
 '171201-2','NYOD','CC0','SAAM-1970.355.561_2','49262-2']}
assert.ok(reviewedWalcott(waterlily))
checkWalcottProof(waterlily)
assert.equal(walcottAccount(waterlily),null)
assert.throws(()=>checkWalcottProof({...waterlily,latin:'Castalia odorata'}))
const sunfish={latin:'Acantharchus pomotis',slug:'1161739-raver',
 proof:['Acantharchus pomotis','Acantharchus pomotis.jpg','Centrarchidae','both','3357','-','PD US FWS','9f91ae6c471d4e619277fcca01e31f136cd3be1a'],
 url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Acantharchus_pomotis.jpg/500px-Acantharchus_pomotis.jpg'}
checkCommonsProof(sunfish)
assert.equal(commonsURL(sunfish),sunfish.url)
assert.throws(()=>checkCommonsProof({...sunfish,slug:'1161739-thome'}))
assert.throws(()=>checkCommonsProof({...sunfish,slug:'1161739-curtis-147'}))
for(const [i,value] of [[0,'Ameiurus melas'],[1,'Ameiurus melas.jpg'],[2,'Fabaceae'],[3,'category'],[4,'1234-8'],[6,'Unknown'],[7,'abcd']]){
 const proof=sunfish.proof.slice()
 proof[i]=value
 assert.throws(()=>checkCommonsProof({...sunfish,proof}))
}
for(const url of [sunfish.url.replace('thumb.wikimedia.org','example.com'),sunfish.url.replace('500px-','100px-'),sunfish.url.replace('93','a3')]){
 assert.throws(()=>commonsURL({...sunfish,url}))
}
// A source-specific checklist and a compatible local lineage are both required.
const crab={latin:'Pinnotheres pholadis',slug:'41709015-kawahara',
 proof:['Pinnotheres pholadis','Naturalis Biodiversity Center - RMNH.ART.13 - Pinnotheres pholadis - Kawahara Keiga - 1823 - 1829 - Siebold Collection - pencil drawing - water colour.jpeg',
 'Pinnotheridae','both','col-L2J3V','1108','PD-old-100-expired','b3d9f7f4b514c5cdaf75a9458055ac408060c97e']}
crab.url='https://upload.wikimedia.org/wikipedia/commons/7/79/'+crab.proof[1].replaceAll(' ','_')
checkCommonsProof(crab)
assert.equal(commonsURL(crab),crab.url)
assert.ok(printLineage(crab,[33208,6752]))
assert.ok(!printLineage(crab,[33208,8457]))
assert.ok(!printLineage(crab,[6752]))
assert.throws(()=>commonsURL({...crab,url:crab.url.replace('upload.wikimedia.org','example.com')}))
for(const [i,value] of [[1,crab.proof[1].replace('pholadis','pisum')],[1,'Pinnotheres pholadis.jpeg'],[4,'col-'],[5,'1000'],[6,'PD-author']]){
 const proof=crab.proof.slice()
 proof[i]=value
 assert.throws(()=>checkCommonsProof({...crab,proof}))
}
// A generic heading on a mounted insect cannot establish a species alone.
const tau={id:469311,slug:'56370442-wings',latin:'Aglia tau',
 proof:['Aglia tau','Aglia - Print - Iconographia Zoologica - Special Collections University of Amsterdam - UBAINV0274 056 06 0122.tif',
 'Saturniidae','inscription','col-65QZC','55434','PD-Art (PD-old-70-expired)','31b017e075a22402596705b202b3262d95aa4158']}
checkCommonsProof(tau)
assert.deepEqual(reviewedFigure(tau),{left:190,top:373,width:930,height:653})
assert.deepEqual(reviewedMount(tau),{heading:'Aglia',basis:'inscription',
 hash:'33ae7f9a58ff484716585c4dc0c16d332e20d0f51bde01a15b4225e84cb3998f'})
assert.ok(printLineage(tau,[33208,50557,7088]))
assert.ok(!printLineage(tau,[33208,50557]))
for(const [i,value] of [[1,tau.proof[1].replace('Aglia','Anartia')],[3,'caption'],[4,'col-3HVC2'],[5,'1010'],[7,'b'.repeat(40)]]){
 const proof=tau.proof.slice()
 proof[i]=value
 assert.throws(()=>checkCommonsProof({...tau,proof}))
}
assert.throws(()=>checkCommonsProof({...tau,id:681832}))
// A historical synonym is valid only on its own reviewed figure.
const moray={id:1405569,latin:'Gymnothorax tile',slug:'54964065-bleeker',
 proof:['Gymnothorax tile','Muraena tile - 1864 - Print - Iconographia Zoologica - Special Collections University of Amsterdam - UBA01 IZ15300084.tif',
 'Muraenidae','synonym','col-3HVH6','1010','PD-Art (PD-old-70-expired)','838c7b49e119add7de16b22c3339dccfef6dce6c']}
checkCommonsProof(moray)
assert.ok(printLineage(moray,[33208,7898,46660]))
assert.ok(!printLineage(moray,[33208,6752]))
assert.deepEqual(reviewedFigure(moray),{left:56,top:191,width:1091,height:392})
assert.deepEqual(reviewedMount(moray),{printed:'Muraena tile',earlier:'44L75',
 hash:'41b80d7252f39b1859dcfc9c3e78601d2f2914b1169a8605940fcbc3fa323b39'})
for(const [i,value] of [[1,moray.proof[1].replace('tile','fimbriata')],[3,'both'],[4,'col-3HVC2'],[5,'1108'],[6,'PD-author'],[7,'a'.repeat(40)]]){
 const proof=moray.proof.slice()
 proof[i]=value
 assert.throws(()=>checkCommonsProof({...moray,proof}))
}
assert.throws(()=>checkCommonsProof({...moray,id:473455}))
assert.throws(()=>checkCommonsProof({...moray,slug:'54964040-bleeker'}))
// The archival file is a TIFF. Only the reviewed first-page JPEG
// from that exact mount may be used for the cutout.
const mounted={latin:'Acanthonyx lunulatus',slug:'55444798-amsterdam',
 proof:['Acanthonyx lunulatus','Acanthonyx lunulatus - - Print - Iconographia Zoologica - Special Collections University of Amsterdam - UBAINV0274 006 01 0061.tif',
 'Epialtidae','both','col-64GFJ','1108','PD-Art (PD-old-70-expired)','b3077f3784c2aa8c469a8aa62eb70ab6a38643c1']}
const scanName=mounted.proof[1].replaceAll(' ','_')
mounted.url='https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/'+scanName+'/lossy-page1-1280px-'+scanName+'.jpg'
checkCommonsProof(mounted)
assert.equal(commonsURL(mounted),mounted.url)
assert.ok(printLineage(mounted,[33208,6752]))
assert.ok(!printLineage(mounted,[33208,8457]))
for(const slug of ['55444798-cooke','55444798-kawahara','55444799-amsterdam']){
 assert.throws(()=>checkCommonsProof({...mounted,slug}))
}
for(const [i,value] of [[1,mounted.proof[1].replace('Print','Study')],[3,'caption'],[4,'123'],[5,'1008'],[6,'PD-author']]){
 const proof=mounted.proof.slice()
 proof[i]=value
 assert.throws(()=>checkCommonsProof({...mounted,proof}))
}
for(const url of [mounted.url.replace('page1','page2'),mounted.url.replace('1280px','500px'),mounted.url.replace('0061','0062')]){
 assert.throws(()=>commonsURL({...mounted,url}))
}
const cap={latin:'Lactarius quietus',slug:'20039944-cooke',
 proof:['Lactarius quietus','Lactarius quietus-Cooke.jpg','Russulaceae','both','col-6NT22','2073','PD Old','48ad344d60c77de632dff97dbe5196041e081e27']}
checkCommonsProof(cap)
assert.ok(printLineage(cap,[4751,155619,5401]))
assert.ok(!printLineage(cap,[33208,6752]))
assert.ok(!printLineage(cap,[58023]))
for(const [i,value] of [[1,'Lactarius quietus-larger-Cooke.jpg'],[3,'title'],[5,'1108'],[6,'unchecked']]){
 const proof=cap.proof.slice()
 proof[i]=value
 assert.throws(()=>checkCommonsProof({...cap,proof}))
}
const crinum={latin:'Crinum latifolium',slug:'22993270-edwards-15',
 proof:['Crinum latifolium','Crinum latifolium 2.jpg','Amaryllidaceae','both','63951-1','-','PD Old','94b504dca16342908ab67a7180b66b22379320c0']}
checkCommonsProof(crinum)
assert.ok(printLineage(crinum,[58023,33090]))
assert.ok(!printLineage(crinum,[33208]))
for(const slug of ['22993270-edwards-14','22993270-edwards-34','8931442-edwards-28','55115913-sowerby']){
 assert.throws(()=>checkCommonsProof({...crinum,slug}))
}
const cashew={latin:'Anacardium occidentale',slug:'42632884-plantarum-1',
 proof:['Anacardium occidentale',
  'Plantarum indigenarum et exoticarum icones ad vivum coloratae, oder, Sammlung nach der Natur gemalter Abbildungen inn- und ausländlischer Pflanzen, für Liebhaber und Beflissene der Botanik (16089043552).jpg',
  'Anacardiaceae','caption','319068-2','ANOC','PD-scan (PD-anon-expired)','097b457f27a7d8f6e8517912c616804341ba9832']}
cashew.url='https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/'+
 encodeURIComponent(cashew.proof[1].replaceAll(' ','_'))+'/500px-thumbnail.jpg'
checkCommonsProof(cashew)
assert.ok(printLineage(cashew,[58023,33090]))
assert.equal(commonsURL(cashew),cashew.url)
assert.throws(()=>commonsURL({...cashew,url:cashew.url.replace('16089043552','16089043553')}))
assert.throws(()=>commonsURL({...cashew,url:cashew.url.replace('500px','300px')}))
assert.throws(()=>checkCommonsProof({...cashew,slug:'42632884-plantarum-7'}))
assert.throws(()=>checkCommonsProof({...cashew,slug:'42632884-curtis-1'}))
const oak={latin:'Quercus stellata',slug:'28967768-sylva',
 proof:['Quercus stellata','NAS-005 Quercus stellata.png','Fagaceae','both','216416-2','QUST',
  'Author died more than 100 years ago public domain images','c0182a40f1a7e6f4f73e1e11cbe9cb41f49e5a2f']}
checkCommonsProof(oak)
const orchid={latin:'Cymbidium lowianum',slug:'42764691-lindenia-1893',
 proof:['Cymbidium lowianum','Lindenia - Iconographie des Orchidees - plate 392.jpg','Orchidaceae',
  'caption','625076-1','-','PD-old-70-expired','9dbbab08fc578eea0278a6ebfd9cccbb4c116250']}
checkCommonsProof(orchid)
assert.throws(()=>checkCommonsProof({...orchid,slug:'42764691-lindenia-1899'}))
for(const [row,field,value] of [[orchid,2,'Rosaceae'],[orchid,1,'Different plate.jpg'],[orchid,6,'PD Old'],
 [oak,1,'NAS-005f Quercus stellata.png'],[oak,6,'PD Old'],
 [oak,3,'caption'],[cashew,1,'Cashew.jpg'],[cashew,6,'PD Old'],[cashew,3,'title']]){
 const proof=row.proof.slice()
 proof[field]=value
 assert.throws(()=>checkCommonsProof({...row,proof}))
}
const parsley={latin:'Aethusa cynapium',display:"Fool's parsley",slug:'18881050-1800-1-39',
 proof:['Aethusa cynapium','Aethusa cynapium','Apiaceae','checklist','837341-1','AECY2','Aethusa cynapium L.'],
 url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Aethusa_cynapium_—_Flora_Batava_—_Volume_v1.jpg/500px-Aethusa_cynapium_—_Flora_Batava_—_Volume_v1.jpg'}
assert.deepEqual(batavaSlug(parsley.slug),[18881050,1800,1,39])
assert.ok(batavaURL(parsley).includes('Aethusa_cynapium'))
checkDutchProof(parsley)
for(const slug of ['18881050-2024-1-39','18881050-1800-29-39','18881050-1800-1-0']){
 assert.throws(()=>checkDutchProof({...parsley,slug}))
}
for(const [i,invalid] of [[0,'Daucus carota'],[1,'Daucus carota'],[2,'Api'],[3,'new-name'],[4,'42'],[5,'Bad/1'],[6,'Daucus carota L.']]){
 const proof=parsley.proof.slice()
 proof[i]=invalid
 assert.throws(()=>checkDutchProof({...parsley,proof}))
}
for(const url of [parsley.url.replace('thumb.wikimedia.org','example.com'),parsley.url.replace('500px-','160px-'),
 parsley.url.replace('Aethusa','Daucus'),parsley.url.replace('v1.jpg','v3.jpg')]){
 assert.throws(()=>batavaURL({...parsley,url}))
}
const sourceSheet={A:'floradanica_0061.tif',F:'1763',H:'Botanik:Karplanter',J:'Materialet er fri af ophavsret',
 G:'Flora Danica Hft. 2, Tab. 61\n\nFigur 1\nLatinsk navn: Rubus chamaemorus L.\nLatinsk familienavn: Rosaceae'}
const plant=floraEntry(sourceSheet)
assert.equal(plant.latin,'Rubus chamaemorus')
assert.match(floraImage(plant.slug.slice(0,4)),/\/h02\/floradanica_0061\//)
assert.match(floraImage('s0121',1600),/\/suppl03\/floradanica_S0121\/full\/!1600,1600/)
assert.throws(()=>floraImage('s0181'))
assert.throws(()=>floraEntry({...sourceSheet,J:''}))
assert.throws(()=>floraEntry({...sourceSheet,A:'floradanica_0060.tif'}))
for(const G of [sourceSheet.G+'\nFigur 2\n',sourceSheet.G+'\nLatinsk navn: Rubus idaeus L.',
 sourceSheet.G.replace('chamaemorus','chamaemorus × arcticus'),sourceSheet.G.replace('L.','L. sensu lato')]){
 assert(floraEntry({...sourceSheet,G}).why)
}
const byName=new Map([[plant.latin,{latin:plant.latin,family:plant.family,id:57936}]])
const botany={taxa:{},accepted:{},usda:{}}
assert.equal(verifyPlant(plant,botany,byName).id,57936)
assert(verifyPlant({...plant,family:'Poaceae'},botany,byName).why)
assert(verifyPlant({...plant,sub:'alpinus'},botany,byName).why)
assert(verifyPlant(plant,botany,new Map([[plant.latin,null]])).why)
const citation={rank:'Species',authority:'L.',status:'Accepted',key:'1234-1',id:'1',accepted:'1',family:plant.family}
assert(verifyPlant(plant,{...botany,taxa:{[plant.latin]:[citation,citation]}},byName).why)
assert(verifyPlant(plant,{...botany,taxa:{[plant.latin]:[{...citation,status:'Synonym',homotypic:false}]}},new Map()).why)

const parent={...botany,taxa:{[plant.latin]:[citation]}}
const autonym=floraEntry({...sourceSheet,G:sourceSheet.G.replace('L.','L. ssp. chamaemorus')})
assert.equal(verifyPlant(autonym,parent,byName).method,'autonym')
assert(verifyPlant({...autonym,subAuthor:'Smith'},parent,byName).why)
assert(verifyPlant({...autonym,sub:'borealis'},parent,byName).why)
const variety=floraEntry({...sourceSheet,G:sourceSheet.G.replace('L.','L. var. chamaemorus')})
const varietyProof=verifyPlant(variety,parent,byName)
assert.equal(varietyProof.method,'variety')
checkPlantProof(varietyProof)
for(const v of ['var. arcticus','var. chamaemorus Smith','ssp. chamaemorus var. chamaemorus']){
 assert(floraEntry({...sourceSheet,G:sourceSheet.G.replace('L.','L. '+v)}).why)
}
assert(verifyPlant(variety,{...parent,taxa:{...parent.taxa,[variety.source]:[
 {rank:'Variety',family:plant.family,status:'Accepted',parent:'3'}]}},byName).why)
const older=floraEntry({...sourceSheet,H:'Botanik:Svampe',
 G:'Flora Danica Hft. 2, Tab. 61\n\nFigur 1\nLatinsk navn: -\nLange nomenklator: Spathularia flavida Pers.'})
const fungus=new Map([[older.latin,{id:33158,latin:older.latin,branch:[4751],family:'Cudoniaceae'}]])
const history={authorities:{33158:['Spathularia flavida Pers., 1797']}}
const linked=verifyPlant(older,history,fungus)
assert.equal(linked.method,'nomenclator')
checkPlantProof(linked)
assert(verifyPlant({...older,identity:'Spathularia flavida Fr.'},history,fungus).why)
assert(verifyPlant({...older,authorityGroup:'Mosser'},history,fungus).why)
assert(verifyPlant(older,botany,fungus).why)
assert(verifyPlant(older,{authorities:{33158:[...history.authorities[33158],'Spathularia flavida Fr.']}},fungus).why)

// Synthetic specimen metadata exercises rejection of fossil, captive,
// incorrectly named, and imprecise records without accessing any service.
const fish={id:1220767,latin:'Carinotetraodon travancoricus',order:'Tetraodontiformes',family:'Tetraodontidae'}
const match={usage:{type:'SCIENTIFIC',canonicalName:fish.latin,rank:'SPECIES',status:'ACCEPTED',key:'1245'},
 diagnostics:{matchType:'EXACT',confidence:100},synonym:false,
 classification:[['KINGDOM','Animalia'],['ORDER',fish.order],['FAMILY',fish.family],['SPECIES',fish.latin]].map(([rank,name])=>({rank,name}))}
assert.equal(specimenKey(fish,match),1245)
assert.equal(specimenKey(fish,{...match,synonym:true}),null)
assert.equal(specimenKey(fish,{...match,classification:match.classification.slice(0,2)}),null)
const voucher={kingdom:'Animalia',speciesKey:1245,taxonKey:1245,species:fish.latin,family:fish.family,order:fish.order,
 basisOfRecord:'PRESERVED_SPECIMEN',taxonRank:'SPECIES',taxonomicStatus:'ACCEPTED',occurrenceStatus:'PRESENT',
 license:'https://creativecommons.org/publicdomain/zero/1.0/',year:1982,countryCode:'IN',institutionCode:'TEST',
 key:123,datasetKey:'00000000-0000-0000-0000-000000000000',decimalLongitude:76.51,decimalLatitude:10.42,issues:[]}
assert(usableSpecimen(fish,1245,voucher))
for(const sample of [{locality:'Fish market'},{habitat:'aquarium'},{taxonKey:1246},{species:'Other name'},
 {basisOfRecord:'FOSSIL_SPECIMEN'},{license:'unknown'},{countryCode:''},{year:0},{informationWithheld:'protected'},
 {coordinateUncertaintyInMeters:100000},{issues:['COUNTRY_COORDINATE_MISMATCH']},{decimalLatitude:100}]){
 assert(!usableSpecimen(fish,1245,{...voucher,...sample}),JSON.stringify(sample))
}
assert.deepEqual(samples(fish,1245,[voucher,{...voucher,year:1998,key:456}]).map(r=>[r[2],r[3],r[5]]),[[76.5,10.5,1998]])

// Priority lists are generated from the real packed geography. Feed one
// straight back into the planner in an isolated folder without approving it.
assert.throws(()=>priorities(33208,{rank:'class'}),/genus, family or order/)
assert.throws(()=>priorities(33208,{limit:-1}),/positive limit/)
// A species without a ranked family would drop out of a family-only
// queue, even when every member of its genus still lacks a close plate.
const sampleRanks=[0,1,2,0,3,4]
for(const [line,rank,expected] of [
 [[1,2,3,4,5],'family-or-genus',4],[[1,2,3,5],'family-or-genus',2],
 [[1,2,3,5],'family',undefined],[[1,3,5],'family-or-genus',undefined],
 [[1,2,3,4,5],'genus',2],[[1,2,3,4,5],'order',5]
])assert.equal(priorityGroup(line,sampleRanks,rank),expected)
const candidates=priorities(33208,{limit:4})
const sources=JSON.parse(fs.readFileSync('map-coverage.json','utf8')).directSources
assert.equal(new Set(candidates.map(row=>row.group)).size,4)
assert.ok(candidates.every((row,i)=>row.rank==='family'&&row.records>0&&
 (!i||row.records<=candidates[i-1].records)&&Object.hasOwn(sources,row.evidence)))
const root=process.cwd(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'eon-studio-'))
try{
 process.chdir(tmp)
 // A proposed botanical print can never approve itself. Use a made-up sheet inside
 // the temporary studio, including a missing file and markup in a caption.
 {
  const input='magazine-candidates.json'
  const title='Example <stem>.jpg'
  const url='https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Example_%3Cstem%3E.jpg/500px-Example_%3Cstem%3E.jpg'
  const item={id:900000002,page:999999999,book:'curtis-64',kind:'jpg',width:500,title,url,
   latin:'Example leaf',family:'Exampleaceae',earlier:'-',old:'-',key:'888-1',
   basis:'caption',rights:'PD-Art (PD-old-70)',original:'3'.repeat(40)}
  const row=magazineCandidate(item)
  assert.throws(()=>magazinePrint(row),/Unverified/)
  const orchid={...item,book:'bateman-40',family:'Orchidaceae',title:'Example leaf.jpg',basis:'both',
   url:url.replaceAll('Example_%3Cstem%3E.jpg','Example_leaf.jpg')}
  const draftOrchid=magazineCandidate(orchid)
  assert.throws(()=>magazinePrint(draftOrchid),/Unverified/)
  for(const changes of [{book:'bateman-0'},{book:'bateman-41'},{family:'Rosaceae'},
    {rights:'PD-Art (PD-old-100)'},{latin:'Wrong name'},{basis:'title'}]){
   assert.throws(()=>magazineCandidate({...orchid,...changes}))
  }
  for(const changes of [{book:'reitter-1-2-1'},{book:'curtis-147'},{page:'../4'},{id:'900'},
    {width:540},{url:url+'?test'},{url:url.replace('thumb.wikimedia.org','localhost')},
    {url:url.replace('500px','600px')},{key:'-1'},{title:title+'\n'},{kind:'png'},
    {rights:'unknown'},{family:'Example'},{earlier:'Second leaf'}]){
   assert.throws(()=>magazineCandidate({...item,...changes}))
  }
  const preview=await sharp(Buffer.from('<svg width="500" height="600"><rect width="500" height="600" fill="#f6ecd6"/><ellipse cx="250" cy="270" rx="120" ry="180" fill="#347b34"/><path d="M250 390 V510" stroke="#46662c" stroke-width="12"/></svg>')).jpeg().toBuffer()
  fs.writeFileSync(row.file,preview)
  const original=url.replace('thumb.wikimedia.org','upload.wikimedia.org').replace('/thumb/','/').split('/500px-')[0]
  const full={...item,url:original}
  await assert.rejects(()=>decodeSheet(preview,{...magazineCandidate(full),item:full}),/Original scan changed/)
  await assert.rejects(()=>decodeSheet(preview,{...row,item:{...item,width:480}}),/dimensions/)
  const save=items=>fs.writeFileSync(input,JSON.stringify(items))
  save([item,item])
  assert.throws(()=>candidateList('.'),/Repeated source/)
  save([item,{...item,id:item.id+1,page:item.page-1},{...item,id:183274,page:item.page-2}])
  const options={studyProfiles:-15,pale:[0,0,1,1],faintLines:true}
  assert.throws(()=>trialPrint(row,{data:Buffer.alloc(0),info:{width:7,height:7}},options))
  for(const table of [studyProfiles,pale,faintLines])assert.ok(!table.has(row.slug))
  const report=await compare('.','drafts')
  assert.deepEqual([report.sheets,report.unavailable,report.proposals],[2,1,1])
  const data=file=>fs.readFileSync(path.join(report.folder,file),'utf8')
  const [first,missing]=JSON.parse(data('drafts.json'))
  assert.equal(first.proposal.split('\t').length,13)
  assert.equal(first.proposal.split('\t')[11],createHash('sha256').update(preview).digest('hex'))
  assert.ok(first.trials.some(t=>t.file)&&!missing.proposal)
  const html=data('index.html')
  assert.match(html,/Example &lt;stem&gt;/)
  assert.doesNotMatch(html,/<stem>/)
  assert.match(html,/Missing magazine-/)
  assert.ok(!html.includes(tmp))
  const albumTitle='R. Warner & B.S. Williams - The Orchid Album - volume 02 - plate 069 (1883).jpg'
  const sheet={...item,book:'orchidalbum-2-69',family:'Orchidaceae',title:albumTitle,
   url:url.replaceAll('Example_%3Cstem%3E.jpg',encodeURIComponent(albumTitle.replaceAll(' ','_'))),
   rights:'PD-scan (PD-old-70-expired)'}
  for(const changes of [{book:'orchidalbum-1-69'},{book:'orchidalbum-2-70'},{title:albumTitle.replace('1883','1882')},
   {family:'Rosaceae'},{rights:'PD Old'},{basis:'both'}])assert.throws(()=>magazineCandidate({...sheet,...changes}))
  // A new sheet or a cached discovery file cannot issue an untranscribed draft.
  save([sheet])
  const pending=await compare('.','drafts')
  assert.equal(pending.proposals,0)
  assert.match(fs.readFileSync(path.join(pending.folder,'index.html'),'utf8'),/--captions/)
  save([{...sheet,pendingCaption:false}])
  assert.equal((await compare('.','drafts')).proposals,1)
  for(const table of [studyProfiles,pale,faintLines])assert.ok(!table.has(row.slug))
  assert.throws(()=>magazinePrint(row),/Unverified/)
 }
 // A failed import leaves every unresolved pair available for review.
 {
  const prepared=new Map(),samples=[]
  for(const id of [1,2,3]){
   const latin='Sample <'+id+'>'
   const bytes=await sharp({create:{width:22,height:22,channels:4,background:{r:66+id,g:117,b:89,alpha:1}}}).webp({lossless:true}).toBuffer()
   const hash=createHash('sha256').update(bytes).digest('hex')
   const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
   fs.writeFileSync(id+'.webp',bytes)
   prepared.set(id,{id,latin,slug:'sheet-'+id,hash})
   samples.push(printSignature(data,info,latin,hash))
  }
  let report
  const save=pairs=>report=savePrintComparisons(pairs,prepared,'.','commons')
  assert.throws(()=>checkPrintReuse(samples,undefined,save),/possible duplicate.*compare-.*index\.html/)
  const html=fs.readFileSync(report,'utf8')
  assert.match(html,/Sample &lt;1&gt;/)
  assert.doesNotMatch(html,/Sample <1>/)
  assert.match(html,/radial-gradient/)
  const pairs=JSON.parse(fs.readFileSync(path.join(path.dirname(report),'pairs.json')))
  assert.equal(pairs.length,3)
  for(const {left,right} of pairs)for(const item of [left,right]){
   assert.deepEqual(item,prepared.get(item.id))
   assert.deepEqual(fs.readFileSync(path.join(path.dirname(report),item.id+'.webp')),fs.readFileSync(item.id+'.webp'))
  }
  fs.writeFileSync('1.webp','changed')
  assert.throws(()=>checkPrintReuse(samples,undefined,save),/Changed drawing/)
 }
 {
  const bytes=Buffer.from('cached scan fixture')
  const subject={page:1234,kind:'jpg',width:400,height:560,book:'test',latin:'Example',
   original:createHash('sha1').update(bytes).digest('hex')}
  fs.writeFileSync('original-1234.jpg',bytes)
  assert.deepEqual(originalFile(subject,tmp),bytes)
  assert.throws(()=>originalFile({...subject,page:'../outside'},tmp))
  assert.throws(()=>originalFile({...subject,original:'wrong'},tmp),/Changed source scan/)
  const marks=[[.3,.4]]
  assert.equal(checkDraft(subject,marks,tmp),false)
  const picture='1234-1.png'
  const png=await sharp({create:{width:8,height:8,channels:4,background:'#00112200'}}).png().toBuffer()
  const proposals=[{i:0,rejected:'Too small'},
   {i:1,picture,points:Array(10).fill([.25,.5]),sha256:createHash('sha256').update(png).digest('hex')},
   {i:2,rejected:'Too small'}]
  fs.writeFileSync('1234.json',JSON.stringify({...subject,marks,proposals}))
  assert.throws(()=>checkDraft(subject,marks,tmp),/Missing draft image/)
  fs.writeFileSync(picture,png)
  assert.ok(checkDraft(subject,marks,tmp))
  assert.throws(()=>checkDraft(subject,[[.5,.5]],tmp),/changed marks/)
  assert.throws(()=>checkDraft({...subject,book:'changed'},marks,tmp),/Changed book/)
  fs.appendFileSync(picture,'x')
  assert.throws(()=>checkDraft(subject,marks,tmp),/Changed draft image/)
 }
 for(const name of ['catalog.js','catalog-names-0.js','catalog-names-1.js','museum-index.js']){
  fs.symlinkSync(path.join(root,name),name)
 }
 const plates='assets/museum/plates.tsv'
 fs.mkdirSync('assets/museum/paintings',{recursive:true})
 fs.writeFileSync(plates,'')
 fs.writeFileSync('priority.tsv',priorityRows(candidates))
 const [proposed]=plan('prioritized',{input:'priority.tsv',branch:33208,grid:2})
 assert.deepEqual(JSON.parse(fs.readFileSync(proposed+'/plan.json','utf8')).cells.map(row=>row.id),candidates.map(row=>row.id))
 const name='Batrachostomus chaseni'
 const record={usage:{canonicalName:name,rank:'SPECIES',key:'6101172',status:'ACCEPTED',type:'SCIENTIFIC'},
  classification:[{rank:'CLASS',name:'Aves'}],diagnostics:{confidence:100,matchType:'EXACT'}}
 assert.deepEqual(gbifMatch(record,name),{key:'6101172',accepted:'6101172',canonicalName:name})
 assert.equal(gbifMatch(record,'Batrachostomus auritus'),null)
 const synonym={usage:{...record.usage,canonicalName:'Tauraco rossae',key:'11340758',status:'SYNONYM'},
  acceptedUsage:{canonicalName:'Musophaga rossae',type:'SCIENTIFIC',rank:'SPECIES',key:'2475214'},
  classification:[...record.classification,{rank:'SPECIES',key:'2475214'}],synonym:true,diagnostics:record.diagnostics}
 assert.equal(gbifMatch(synonym,'Tauraco rossae').accepted,'2475214')
 assert.equal(gbifMatch({...synonym,classification:record.classification},'Tauraco rossae'),null)
 assert.equal(gbifMatch({...synonym,synonym:false},'Tauraco rossae'),null)
 for(const patch of [
  {usage:{...record.usage,rank:'GENUS'}},{classification:[{rank:'CLASS',name:'Mammalia'}]},
  {usage:{...record.usage,status:'DOUBTFUL'}},{diagnostics:{confidence:100,matchType:'HIGHERRANK'}},
  {diagnostics:{confidence:90,matchType:'EXACT'}},{diagnostics:{confidence:100,matchType:'FUZZY'}}
 ])assert.equal(gbifMatch({...record,...patch},name,true),null)
 const proof='assets/museum/bird-names.tsv'
 const valid=fs.readFileSync(path.join(root,proof),'utf8').trimEnd().split('\n').find(r=>r.startsWith('3149464\t'))
 assert.ok(valid)
 fs.writeFileSync(proof,valid+'\n')
 assert.equal(birdEvidence().get(3149464).alternate,name)
 fs.writeFileSync(proof,valid+'\n'+valid+'\n')
 assert.throws(()=>birdEvidence(),/Duplicate/)
 fs.writeFileSync(proof,valid.replace(/\d+$/,'no-match')+'\n')
 assert.throws(()=>birdEvidence())
 fs.unlinkSync(proof)
 const bad='invalid.tsv'
 for(const text of ['6883','99883','10239','0','131567']){
  fs.writeFileSync(bad,text+'\n')
  assert.throws(()=>plan('blocked',{input:bad,grid:1}))
 }
 await assert.rejects(survey(10239),/cellular/)
 await assert.rejects(survey(131567,{limit:0}),/positive limit/)
 const deathstalkers=await survey(6882)
 assert.ok(deathstalkers.species>=6&&deathstalkers.waiting===0)
 const puffers=await survey(31031)
 assert.equal(puffers.records,puffers.binomials+puffers.otherNames)
 assert.equal(puffers.binomials,puffers.species+puffers.synonyms)
 assert.equal(puffers.waiting,0)
 const dir='jobs'
 plan(dir,{grid:2,branch:6855})
 plan(dir,{grid:2,branch:6855})
 const [first,second]=jobFolders(dir)
 const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
 const all=[first,second].flatMap(folder=>read(folder+'/plan.json').cells.map(c=>c.id))
 assert.equal(new Set(all).size,8)
 // Only reviewer-approved copy may become a public note. In particular,
 // never publish private drawing directions or attach a rejected note.
 const annotated=read(first+'/plan.json')
 const study={reference:'https://example.org/study?a=1&b=2',fieldNote:'Colours & markings.',form:'Adult male'}
 const reserved={reference:'https://example.org/other',fieldNote:'Pending review.',form:'Nymph'}
 for(const invalid of [{fieldNote:''},{fieldNote:'x'.repeat(301)},{fieldNote:'Hi\tthere'},{form:'Stage 1'},
  {reference:'http://example.org'},{reference:'https://user@example.org'},{reference:'https://'}]){
  assert.throws(()=>fieldNoteRow({id:all[0],...study,...invalid}),/Invalid/)
 }
 assert.throws(()=>fieldNoteRow({id:all[0],form:'Larva'}),/Invalid field note/)
 Object.assign(annotated.cells[0],study,{traits:'Private directions'})
 Object.assign(annotated.cells[1],reserved)
 const metaPath=first+'/plan.json'
 fs.writeFileSync(metaPath,JSON.stringify(annotated))
 fs.writeFileSync(notesPath,'')
 assert.throws(()=>checkTransparency(Buffer.from([255,255,255,69,255,255,255,255])),/transparent background/)
 checkTransparency(Buffer.from([0,0,0,0,255,255,255,255]))
 assert.equal(remaining(dir).awaitingRender,8)
 // A transparent neighbor should never hide a bad crop.
 const split=Buffer.alloc(4*96*48)
 for(let j=0;j<48*96;j++)if(j%96<48)split[j*4+3]=69
 checkTransparency(split)
 assert.equal(cellBackground(split,96,0,0,48,48),false)
 assert.equal(cellBackground(split,96,48,0,96,48),true)
 const renderer=path.resolve('fixture.cjs')
 fs.writeFileSync(renderer,'#!/usr/bin/env node\nprocess.stdout.write("invalid")\n',{mode:0o755})
 await assert.rejects(render(dir,renderer))
 assert.ok(!fs.existsSync(first+'/atlas.png'))
 const fixture=JSON.stringify(path.join(root,'assets/amber.png'))
 fs.writeFileSync(renderer,'#!/usr/bin/env node\nconst fs=require("node:fs")\n'+
  'const job=JSON.parse(fs.readFileSync(process.env.EON_PLAN))\n'+
  'if(process.env.EON_GRID!=="2"||fs.readFileSync(0,"utf8")!==job.prompt+"\\n")process.exit(9)\n'+
  'process.stdout.write(fs.readFileSync('+fixture+'))\n')
 assert.deepEqual(await render(dir,renderer),{created:2,retained:0})
 assert.deepEqual(await render(dir,renderer),{created:0,retained:2})
 assert.equal((await review(dir)).sheets,2)
 if(process.argv.includes('--browser'))await exerciseReview(dir+'/review.html')
 const markup=fs.readFileSync(dir+'/review.html','utf8')
 assert.ok(markup.includes('Adult male')&&markup.includes('Colours &amp; markings.'))
 const blank=read(dir+'/blank-review.json')
 assert.ok(blank.approvals.every(d=>d.ids.length===0))
 const file='approved.json'
 function run(entries){
  fs.writeFileSync(file,JSON.stringify({version:1,approvals:entries}))
  return apply(dir,file)
 }
 const [a,b]=blank.approvals
 await assert.rejects(run([{...a,ids:[all[4]]}]),/Unknown/)
 await assert.rejects(run([{...a,ids:[all[0]],digest:'stale'}]),/changed/)
 await assert.rejects(run([{...a,sheet:'../',ids:[all[0]]}]),/Invalid/)
 await assert.rejects(run([{...a,ids:[all[0]]},{...b,ids:[all[4]]}]),/Duplicate painting/)
 assert.equal(Object.keys(readPaintings()).length,0)
 const approved=[{...a,ids:[all[0]]},{...b,ids:[all[5]]}]
 const expectedNote=fieldNoteRow({id:all[0],...study})+'\n'
 const originalPlan=JSON.stringify(annotated)
 annotated.cells[0].fieldNote='Changed after review.'
 fs.writeFileSync(metaPath,JSON.stringify(annotated))
 await assert.rejects(run(approved),/changed/)
 fs.writeFileSync(metaPath,originalPlan)
 fs.writeFileSync(notesPath,expectedNote)
 await assert.rejects(run(approved),/conflicting field note/)
 assert.equal(fs.readFileSync(plates,'utf8'),'')
 assert.deepEqual(readPaintings(),{})
 fs.writeFileSync(notesPath,'')
 assert.deepEqual(await run(approved),{added:2,retained:0})
 assert.deepEqual(await run(approved),{added:0,retained:2})
 assert.equal(fs.readFileSync(notesPath,'utf8'),expectedNote)
 fs.writeFileSync(notesPath,expectedNote.replace('Adult male','Adult female'))
 await assert.rejects(run(approved),/Published note differs/)
 fs.writeFileSync(notesPath,expectedNote)
 assert.equal(Object.keys(readPaintings()).length,2)
 assert.equal(fs.readFileSync(plates,'utf8').trim().split('\n').length,2)
 let tsv=''
 const statsAfterApply=await survey(6855,{limit:4},chunk=>{tsv+=chunk})
 assert.equal(statsAfterApply.broader,0)
 assert.equal(statsAfterApply.waiting,statsAfterApply.genus+statsAfterApply.family)
 assert.ok(statsAfterApply.species>=59)
 assert.equal(tsv.match(/^# /gm).length,4)
 fs.writeFileSync('gaps.tsv',tsv)
 const [batch]=plan('from-gaps',{input:'gaps.tsv',branch:6855,grid:2})
 const cells=read(batch+'/plan.json').cells
 assert.equal(cells.length,4)
 assert.ok(cells.every(c=>c.id!==all[0]&&c.id!==all[5]&&tsv.includes('# '+c.latin+' · ')))
 const {rows,...stats}=remaining(dir)
 assert.deepEqual(stats,{sheets:2,total:8,covered:2,awaitingRender:0,awaitingReviewOrRetry:6})
 assert.deepEqual(rows.map(r=>Number(r.split('\t')[0])),all.filter((id,k)=>k!==0&&k!==5))
 fs.writeFileSync('redraw.tsv',rows.join('\n')+'\n')
 plan('retry',{input:'redraw.tsv',grid:2})
 assert.deepEqual(jobFolders('retry').map(f=>read(f+'/plan.json').grid),[2,1,1])
 const retryNote=read(jobFolders('retry')[0]+'/plan.json').cells[0]
 assert.equal(retryNote.id,all[1])
 for(const [key,value] of Object.entries(reserved))assert.equal(retryNote[key],value)
 assert.ok(!read(jobFolders('retry')[0]+'/plan.json').prompt.includes(reserved.fieldNote))
 fs.appendFileSync(first+'/labels.tsv','changed\n')
 await assert.rejects(run(approved),/Changed labels/)
 console.log('Batch renderer, checks, partial review, duplicate rejection and replay passed')
}finally{
 process.chdir(root)
 fs.rmSync(tmp,{recursive:true,force:true})
}
