// Source raster from NASA Earth Observatory, Blue Marble Next Generation, July 2004.
// https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x10800.jpg
import sharp from 'sharp'
import fs from 'node:fs'
const source='sources/bmng.jpg',size=512,pad=4,edge=size+2*pad
const width=32*size,height=width/2
const image=()=>sharp(source,{limitInputPixels:false})
await image().resize(4096,2048).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('assets/blue-marble.jpg')
const pixels=await image().resize(width,height).removeAlpha().raw().toBuffer()
const tiles=[]
for(let y=0;y<height;y+=size)for(let x=0;x<width;x+=size){
 const buf=Buffer.alloc(edge*edge*3)
 for(let row=0;row<edge;row++){
  const start=Math.min(height-1,Math.max(0,y+row-pad))*width
  // Repeat across the date line and include real neighboring texels for filtering.
  for(let col=0;col<edge;){
   const from=(x+col-pad+width)%width,n=Math.min(edge-col,width-from)
   pixels.copy(buf,(row*edge+col)*3,(start+from)*3,(start+from+n)*3)
   col+=n
  }
 }
 const bytes=await sharp(buf,{raw:{width:edge,height:edge,channels:3}}).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toBuffer()
 tiles.push('data:image/jpeg;base64,'+bytes.toString('base64'))
}
fs.writeFileSync('terrain-tiles.js','const detailTiles='+JSON.stringify(tiles.slice(0,256))+';\n')
fs.writeFileSync('terrain-south.js','detailTiles.push(...'+JSON.stringify(tiles.slice(256))+');\n')
console.log(tiles.length)
