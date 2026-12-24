import fs from 'node:fs'
import {readMapPacks} from './map-packs.mjs'
import {readPaintings} from './museum-art.mjs'
import {readPacks} from './museum-albums.mjs'
const text=p=>{
 const source=fs.readFileSync(p,'utf8')
 return p==='museum.js'?source.replace('const museumLocal={}',()=>'const museumLocal='+JSON.stringify(readPaintings())):source
}
const inline=p=>'data:'+(p.endsWith('woff2')?'font/woff2':'image/png')+';base64,'+fs.readFileSync(p).toString('base64')
const css=text('style.css').replace(/assets\/[a-z]+.woff2/g,p=>inline(p))
let html=text('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
const sheets=['specimens','amber','forms','branches','hominins','wildlife','lineages','journeys','clades','transitions','botany-fauna','wildlife-extra','mammals-extra','species-accurate','clades-accurate','diversity-plates','micro-and-icons','wildlife-plates-2','botany-inverts-2'].map(name=>inline('assets/'+name+'.png'))
// Write each script separately. Do not concatenate the entire portable
// collection into one enormous JavaScript string or evaluate every image.
const pending='Eon.html.'+process.pid+'.tmp'
const fd=fs.openSync(pending,'wx')
try{
 const write=value=>fs.writeFileSync(fd,value)
 let cursor=0
 for(const match of html.matchAll(/<script src="(.*?)"><\/script>/g)){
  write(html.slice(cursor,match.index))
  if(match[1]==='map-index.js')for(const [i,part] of readMapPacks().entries()){
   write('<script type="application/octet-stream" id="eon-map-'+i+'">'+part+'</script>')
  }
  if(match[1]==='museum.js')for(const {album,bucket,images} of readPacks()){
   write('<script type="application/json" id="album-'+album+'-'+bucket+'">'+JSON.stringify(images)+'</script>')
  }
  const script=text(match[1]).replace(/^const illustrations=.*$/m,()=>'const illustrations='+JSON.stringify(sheets))
  write('<script>');write(script);write('</script>')
  cursor=match.index+match[0].length
 }
 write(html.slice(cursor))
 fs.closeSync(fd)
 fs.renameSync(pending,'Eon.html')
}catch(error){
 try{fs.closeSync(fd)}catch{}
 fs.rmSync(pending,{force:true})
 throw error
}
fs.mkdirSync('previews',{recursive:true})
for(const name of ['Red-footed tortoise','Dolloff cave spider','Disjunct distribution']){
 const preview='previews/'+name+'.html'
 if(fs.existsSync(preview)&&fs.statSync(preview).ino===fs.statSync('Eon.html').ino)continue
 const tmp=preview+'.'+process.pid+'.tmp'
 fs.linkSync('Eon.html',tmp)
 fs.renameSync(tmp,preview)
}
