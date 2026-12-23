import fs from 'node:fs'
import {readPaintings} from './museum-art.mjs'
const text=p=>{
 const source=fs.readFileSync(p,'utf8')
 return p==='museum.js'?source.replace('const museumLocal={}',()=>'const museumLocal='+JSON.stringify(readPaintings())):source
}
const inline=p=>'data:'+(p.endsWith('woff2')?'font/woff2':'image/png')+';base64,'+fs.readFileSync(p).toString('base64')
const css=text('style.css').replace(/assets\/[a-z]+.woff2/g,p=>inline(p))
let html=text('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
const sheets=['specimens','amber','forms','branches','hominins','wildlife','lineages','journeys','clades','transitions','botany-fauna','wildlife-extra','mammals-extra','species-accurate','clades-accurate','diversity-plates','micro-and-icons','wildlife-plates-2','botany-inverts-2'].map(name=>inline('assets/'+name+'.png'))
html=html.replace(/<script src="(.*?)"><\/script>/g,(_,p)=>'<script>'+text(p).replace(/^const illustrations=.*$/m,()=>'const illustrations='+JSON.stringify(sheets))+'</script>')
// Two local entry points share the same bytes. Replace our generated preview
// atomically so a rebuild also updates it after moving the project.
fs.writeFileSync('Eon.html',html)
fs.mkdirSync('previews',{recursive:true})
const preview='previews/Red-footed tortoise.html'
if(!fs.existsSync(preview)||fs.statSync(preview).ino!==fs.statSync('Eon.html').ino){
 const tmp=preview+'.'+process.pid+'.tmp'
 fs.linkSync('Eon.html',tmp)
 fs.renameSync(tmp,preview)
}
