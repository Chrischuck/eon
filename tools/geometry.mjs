// Build compact, consistently ordered samples of a 3D relief for each portrait.
// The silhouette determines the front surface of rounded local cross sections.
// Relief depth is an artistic convention and conveys no anatomical measurement.
import fs from 'node:fs'
import {PNG} from 'pngjs'
const entries=[]
for(const [sheet,name] of ['specimens','amber','forms','branches','hominins','wildlife','lineages','journeys','clades','transitions','botany-fauna','wildlife-extra','mammals-extra','species-accurate','clades-accurate','diversity-plates','micro-and-icons','wildlife-plates-2','botany-inverts-2'].entries()){
 const {width,height,data}=PNG.sync.read(fs.readFileSync('assets/'+name+'.png'))
 const n=sheet<2?2:4,w=Math.floor(width/n),h=Math.floor(height/n)
 for(let i=0;i<n*n;i++){
  const x0=Math.round(width*(i%n)/n),y0=Math.round(height*Math.floor(i/n)/n)
  const index=(x,y)=>((y+y0)*width+x+x0)*4
  const field=new Float32Array(w*h),parts=[]
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const k=index(x,y),j=y*w+x
   if(data[k+3]<155)continue
   field[j]=Math.min(field[j-w]+1,field[j-1]+1,field[j-w-1]+1.414,field[j-w+1]+1.414)
   parts.push(j)
  }
  for(let i=parts.length-1;i>=0;i--){
   const j=parts[i]
   field[j]=Math.min(field[j],field[j+w]+1,field[j+1]+1,field[j+w+1]+1.414,field[j+w-1]+1.414)
  }
  const count=8192,buf=Buffer.alloc(count*6)
  let offset=0
  // Align horizontal mass, then local vertical mass. Keep neighborhoods
  // coherent as shoulders, tails and trunks move between body plans.
  function sample(list,n,axis){
   if(n>1){
    if(axis===0)list.sort((a,b)=>a%w-b%w||a-b)
    else list.sort((a,b)=>a-b)
    const half=Math.max(1,list.length>>1)
    sample(list.slice(0,half),n/2,1-axis)
    sample(list.length>1?list.slice(half):list,n/2,1-axis)
   }else{
    const j=list[list.length>>1],x=j%w,y=(j-x)/w,k=index(x,y)
    const depth=Math.min(1,field[j]/w*4)
    buf[offset++]=Math.round(x*255/w)
    buf[offset++]=Math.round(y*255/h)
    buf[offset++]=Math.round(255*Math.sqrt(depth*(2-depth)))
    for(let c=0;c<3;c++)buf[offset++]=data[k+c]
   }
  }
  if(parts.length>0)sample(parts,count,0)
  entries.push([+(parts.length/(w*h)).toFixed(4),buf.toString('base64')])
 }
}
fs.writeFileSync('portrait-geometry.js','const bodySurfaces='+JSON.stringify(entries)+';\n')
console.log(entries.length,Math.min(...entries.map(e=>e[0])),Math.max(...entries.map(e=>e[0])))
