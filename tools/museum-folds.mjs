// Scan old prints for a narrow fold across the page. A leaf vein or a
// caption can look similar locally, so use evidence across the whole width.
// Detection is advisory. Restoration requires a reviewed source and line.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'

export function findFold(px,w,h,vertical=false){
 assert.equal(px.length,w*h*4)
 if(w<120||h<120)return null
 // Read the luminance plane across the fold in either orientation.
 // Transpose this plane only. Leave the scan and its coordinates intact.
 if(vertical)[w,h]=[h,w]
 const columns=24,edges=new Float32Array(h*columns)
 const yStart=Math.ceil(h*.075),yEnd=Math.floor(h*.925)
 const luminance=new Uint16Array(w*h)
 for(let j=0;j<luminance.length;j++){
  const i=vertical?4*((j%w)*h+Math.floor(j/w)):4*j
  luminance[j]=px[i]+2*px[i+1]+px[i+2]
 }
 // Cap each pixel's vote. A strong outline spanning part of a sheet
 // should not outweigh a faint but continuous change in the paper.
 const span=Math.max(2,Math.round(h/320))*w
 for(let x=0;x<w;x++){
  const offset=Math.floor(x*columns/w)*h
  for(let y=yStart,j=w*y+x;y<yEnd;y++,j+=w){
   const above=luminance[j]-luminance[j-span],below=luminance[j]-luminance[j+span]
   const contrast=Math.max(-18,Math.min(18,(above+below)/8))
   // Favor a narrow ridge over its shoulders or a single change of tone.
   const paired=above*below>0?Math.sign(above)*Math.min(18,Math.abs(above)/4,Math.abs(below)/4):0
   edges[offset+y]+=(.55*contrast+.45*paired)*columns/w
  }
 }
 let best=null
 const tilt=Math.round(w*.03)
 for(let slope=-tilt;slope<=tilt;slope++){
  const starts=Array.from({length:columns},(_,i)=>i*h+Math.round(slope*((i+.5)/columns-.5)))
  for(let mid=yStart+tilt;mid<yEnd-tilt;mid++){
   let vote=0,light=0,dark=0
   for(const start of starts){
    const s=edges[start+mid]
    if(s>3)light++
    if(s< -3)dark++
    vote+=s
   }
   const support=vote>0?light:dark
   if(support<17)continue
   const score=Math.abs(vote)/columns*support/columns
   if(score>4&&(!best||score>best.score)){
    best={left:mid-slope/2,right:mid+slope/2,score,support}
   }
  }
 }
 if(vertical&&best)return {top:best.left,bottom:best.right,score:best.score,support:best.support}
 return best
}

const folds=new Map([
 ['17081682-curtis-134',[[989,1280,469,453,8],[989,1280,862,858,3]]], // Begonia cathayana
 ['43129102-edwards-26',[500,600,294,290,2]], // Fuchsia corymbiflora
 ['22993270-edwards-15',[500,586,359,363,2]], // Crinum latifolium
 ['12119727-curtis-138',[1280,976,804,818,4,'vertical']], // Brachychiton acerifolius
 ['12122136-curtis-138',[1280,986,777,762,4,'vertical']], // Chamaedorea glaucifolia
 ['12163786-curtis-137',[1280,1013,790,799,4,'vertical']], // Clusia grandiflora
 ['3804521-curtis-139',[1280,988,771,755,4,'vertical']], // Stanhopea jenischiana
 ['9594337-curtis-143',[1280,994,392,388,4,'vertical']], // Megacarpaea polyandra
 ['9626221-curtis-144',[1280,982,481,485,4,'vertical']], // Rhododendron orbiculare
 ['9658734-curtis-145',[1280,996,454,449,4,'vertical']], // Baikiaea insignis
 ['9485269-curtis-140',[1280,997,796,803,4,'vertical']], // Coelogyne brachyptera
 ['9484396-curtis-140',[1010,1280,823,841,4]], // Oplopanax horridus
 ['9520832-curtis-142',[994,1280,754,753,4]], // Rhododendron decorum
 ['9521227-curtis-142',[1005,1280,771,775,4]], // Pandanus furcatus
 ['9579788-curtis-143',[1056,1280,795,794,4]], // Amorphophallus yunnanensis
 ['9579849-curtis-143',[1010,1280,760,769,4]], // Anguloa cliftonii
 ['9586052-curtis-143',[1062,1280,803,815,4]], // Vanda luzonica
 ['9588720-curtis-143',[995,1280,809,819,4]], // Aesculus turbinata
 ['9590456-curtis-143',[1023,1280,357,371,4]], // Rhododendron cuffeanum
 ['9592881-curtis-143',[1015,1280,374,380,4]], // Otoglossum chiriquense
 ['9612184-curtis-144',[950,1280,440,443,4]], // Paeonia peregrina
 ['9618784-curtis-144',[1036,1280,383,396,4]], // Howea belmoreana
 ['9625002-curtis-144',[1046,1280,407,406,4]], // Styphnolobium japonicum
 ['12140688-curtis-137',[1005,1280,819,821,4]], // Rhododendron sutchuenense
 ['12166482-curtis-137',[1007,1280,828,822,4]], // Xanthosoma pubescens
 ['12114622-curtis-138',[1013,1280,831,818,4]], // Brunfelsia undulata
 ['12040460-curtis-139',[997,1280,814,824,4]], // Rhododendron wightii
 ['12048403-curtis-139',[963,1280,816,814,4]], // Chamaedorea linearis
 ['9471719-curtis-140',[985,1280,844,843,4]], // Hibiscus waimeae
 ['9473977-curtis-140',[983,1280,894,906,4]], // Gongora grossa
 ['29707229-curtis-128',[1005,1280,509,505,4]], // Streptocarpus goetzei
 ['12180551-curtis-136',[1008,1280,806,826,4]], // Rehmannia henryi
 ['12210029-curtis-136',[1009,1280,843,845,4]], // Rhododendron ungernii
 ['9658181-curtis-119',[997,1280,737,755,4]], // Cattleya iricolor
 ['3114816-curtis-123',[1017,1280,857,878,4]], // Renanthera storiei
 ['27327089-curtis-84',[1100,1280,151,183,4]], // Nepenthes veitchii
 ['9607652-curtis-95',[1020,1280,477,479,4]], // Cereus jamacaru
 ['8997498-curtis-99',[1043,1280,947,943,4]], // Passiflora insignis
 ['8942776-curtis-104',[956,1280,885,887,4]], // Lycoris squamigera
 ['9463358-curtis-105',[956,1280,469,465,4]], // Pescatoria coelestis
 ['17241671-curtis-56',[500,604,405,413,2]], // Hibiscus liliiflorus
 ['8655797-curtis-60',[1097,1280,505,498,4]], // Gongora atropurpurea
 ['3093048-curtis-63',[1044,1280,462,453,4]], // Brassia caudata
 ['5187189-curtis-63',[1044,1280,486,495,4]], // Peristeria pendula
 ['40603850-curtis-69',[1058,1280,325,327,4]], // Mandevilla splendens
 ['15496701-curtis-73',[1103,1280,899,892,4]], // Rhododendron javanicum
 ['9643563-curtis-66',[1038,1280,460,453,4]], // Schlumbergera russelliana
 ['8652954-curtis-59',[1118,1280,519,543,4]], // Pterostylis banksii
 ['9609151-curtis-68',[1057,1280,421,412,4]], // Cereus aethiops
 ['8658490-curtis-61',[772,1280,914,926,4]], // Bletia florida
 ['8626472-curtis-56',[1050,1280,492,490,4]] // Eulophia streptopetala
])

export function repairFold(paper,w,h,slug){
 const measured=folds.get(slug)
 if(!measured)return
 for(const strip of Array.isArray(measured[0])?measured:[measured])repairStrip(paper,w,h,slug,strip)
}

function repairStrip(paper,w,h,slug,measured){
 const [width,height,start,end,r,orientation='horizontal']=measured
 assert.ok(width===w&&height===h&&paper.length===w*h*4,'Review resized sheet '+slug)
 const vertical=orientation==='vertical'
 const length=vertical?h:w,across=vertical?1:w,along=vertical?w:1
 assert.ok(vertical||orientation==='horizontal','Review fold direction '+slug)
 assert.ok(Math.min(start,end)>r&&Math.max(start,end)+r+1<(vertical?w:h),'Fold reaches the edge '+slug)
 // Only bridge a measured strip where opposite sides match. Preserve
 // opacity, contrasting edges and any surface outside the strip.
 for(let i=0;i<length;i++){
  const at=Math.round(start+(end-start)*i/(length-1))
  const center=i*along+at*across
  const a=4*(center-(r+1)*across),b=4*(center+(r+1)*across)
  const delta=Math.max(...[0,1,2].map(k=>Math.abs(paper[a+k]-paper[b+k])))
  if(delta>=59||paper[a+3]!==255||paper[b+3]!==255)continue
  const strength=Math.min(1,(59-delta)/28)
  for(let dy=-r;dy<=r;dy++){
   const f=(dy+r+1)/(2*r+2),j=4*(center+dy*across)
   for(let k=0;k<3;k++){
    const blend=paper[a+k]*(1-f)+paper[b+k]*f
    paper[j+k]=Math.round(paper[j+k]*(1-strength)+blend*strength)
   }
  }
 }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const file of process.argv.slice(2)){
  const {data,info:{width,height}}=await sharp(file,{limitInputPixels:4096*4096})
   .toColourspace('srgb').resize(1280,1280,{fit:'inside',withoutEnlargement:true})
   .ensureAlpha().raw().toBuffer({resolveWithObject:true})
  for(const vertical of [false,true]){
   const fold=findFold(data,width,height,vertical)
   if(fold)console.log(JSON.stringify({file,width,height,...fold}))
  }
 }
}
