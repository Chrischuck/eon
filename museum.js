// Portable Eon.html inlines the collection. Local index.html opens the
// selected painting as a script because browsers block file:// pixel reads.
// Pages requests a WebP directly. Each ID is verified by the gallery index.
const museumLocal={}
const museumPending=new Map()
const museumOffset=10000000
const museumSources=new Map()
for(const [id,[tile]] of Object.entries(museumPortraits)){
 if(!id.startsWith('wsc'))namedArt.set(+id,tile)
 museumSources.set(tile,id.startsWith('wsc')?id:+id)
}
// An interval may use a present-day comparison only if the named species
// belongs to that branch. The audit checks the resolved tile, including
// pre-existing numeric assignments, against the full catalog.
for(const rule of formRules){
 if(rule[3]!=='member')continue
 const donor=museumBranches[rule[0]]?.[0]
 if(!donor||!namedArt.has(donor))throw Error('Missing museum comparison for '+rule[0])
 rule[3]=namedArt.get(donor)
}
function describeHistorical(stage){
 if(stage[6]||stage[0]===0)return stage
 const source=museumSources.get(stage[1])
 if(!source||source===stage[5]||!stage[4]?.toLowerCase().includes('comparison'))return stage
 const [,latin,label]=museumPortraits[source]
 const group=museumBranches[stage[5]]?.[2]||stage[2]
 const note='This living species illustrates '+group+'. The date refers to the group. Its ancient relatives may have looked different.'
 stage[6]={kind:'historical',source,shared:stage[5],latin,label,note}
 return stage
}
function museumURL(tile){
 const id=museumSources.get(tile)
 const plate=museumPortraits[id]
 if(!plate)return ''
 if(window.eonWeb)return eonWeb.base+'assets/museum/'+id+'.webp'
 const local=()=>museumLocal[id]?'data:image/webp;base64,'+museumLocal[id]:''
 if(museumLocal[id])return local()
 const album=plate[5]?.[0],part=id%128
 if(album){
  // In a single-file copy the packs are inert JSON. Parse only the packs
  // actually viewed, without an additional request or a giant JS literal.
  const pack=document.getElementById('album-'+album+'-'+part)
  if(pack){
   Object.assign(museumLocal,JSON.parse(pack.textContent))
   pack.remove()
   return local()
  }
 }
 const src='assets/museum/'+(album?'albums/'+album+'/'+part:'paintings/'+id)+'.js'
 if(!museumPending.has(src)){
  const promise=new Promise(resolve=>{
   const script=document.createElement('script')
   script.src=src
   script.onload=script.onerror=()=>{
    script.remove()
    museumPending.delete(src)
    resolve()
   }
   document.head.append(script)
  })
  museumPending.set(src,promise)
 }
 return museumPending.get(src).then(local)
}

const museumAlbums={bird:'Bird Album',sea:'Sea Album',arcadia:'Arcadia Science',flora:'Flora Danica',batava:'Flora Batava',commons:'Wikimedia Commons',walcott:'Mary Vaux Walcott',lilies:'Les Liliacées'}
const printSources={
 seitz:'The Macrolepidoptera of the World',reitter:'Fauna Germanica',jacobson:'Georgiy Jacobson',bresadola:'Giacomo Bresadola',gould:'John Gould',porto:'The Fishes of Porto Rico',hawaii:'Shore Fishes of the Hawaiian Islands',samoa:'Fishes of Samoa',godeffroy:'Fische der Südsee',
 orchidalbum:'The Orchid Album',bateman:'James Bateman',wings:'Amsterdam Lepidoptera',bleeker:'Pieter Bleeker',amsterdam:'Iconographia Zoologica',lindenia:'Lindenia',plantarum:'Plantarum indigenarum',sylva:'North American Sylva',
 insects:'British Entomology',shells:'Illustrated Index of British Shells',sowerby:'English Botany',edwards:'Edwards’s Botanical Register',
 hartinger:"Atlas der Alpenflora",blanco:"Flora de Filipinas",
 japonica:"Flora Japonica",masclef:"Atlas des plantes de France",wallich:"Plantae Asiaticae Rariores",
 raver:'Duane Raver',clarke:'Frank Edward Clarke',kawahara:'Kawahara Keiga',cooke:'Mordecai Cubitt Cooke',thome:'Thomé',kohler:'Köhler',lindman:'Nordens Flora',curtis:'Curtis’s Botanical Magazine'
}
// Checklist credits for public-domain prints identified through CoL Base.
const printChecklists={
 1005:['Catalogue of Craneflies of the World','10.48580/d37p.v15','CC0'],
 1010:['FishBase','10.48580/d37v.v36','CC BY'],
 1021:['Orthoptera Species File','10.48580/d388.v60','CC BY'],
 1027:['World Scarabaeidae Database','10.48580/d38g.v189','CC BY'],
 1031:['Tineidae NHM','10.48580/d38l.v6','CC BY'],
 1032:['Cerambycidae database','10.48580/d38m','CC BY'],
 1037:['Vespidae','10.48580/d38s','CC BY'],
 1039:['WTaxa','10.48580/d38v.v16','CC BY'],
 1046:['Global Butterfly Information System','10.48580/d394.v8','CC BY'],
 1055:['Neuropterida Species of the World','10.48580/d39f.v11','CC BY'],
 1065:['Plecoptera Species File','10.48580/d39r.v51','CC BY'],
 1068:['Taxapad Ichneumonoidea','10.48580/d39v.v10','CC BY'],
 1101:['Systema Dipterorum','10.48580/d3bz','CC BY'],
 1103:['World Strepsiptera Database','10.48580/d3c3.v89','CC BY'],
 1120:['FADA Ephemeroptera','10.48580/d3cn.v7','CC BY'],
 1133:['Psocodea Species File','10.48580/d3d4.v50','CC BY'],
 1146:['Carabcat database','10.48580/d3dk.v11','CC BY'],
 1166:['World Entiminae Database','10.48580/d3f8.v62','CC BY'],
 1190:['The World of Jewel Beetles','10.48580/d3g3.v8','CC BY'],
 1204:['StaphBase','10.48580/d3gk','CC BY'],
 2141:['HymIS Pompilidae','10.48580/d4kv.v11','CC BY'],
 2207:['Alucitoidea','10.48580/d4n5.v90','CC0'],
 2362:['Catalogue of World Gelechiidae','10.48580/d4th.v223','CC0'],
 54937:['AntCat','10.48580/d49cf.v91','CC BY'],
 55353:['Sesiidae','10.48580/d49tr','CC BY'],
 55434:['Global Lepidoptera Index','10.48580/d49xk.v194','CC BY'],
 124661:['UCD','10.48580/d758p.v23','CC BY'],
 125101:['The World Odonata List','10.48580/d75rv.v53','CC BY'],
 185410:['Online Taxonomic Facility of Geometridae','10.48580/d9mhh.v27','CC BY'],
 219318:['World Catalogue of the Tortricidae','10.48580/dbzsq.v27','CC BY'],
 307245:["Háva's Catalogue",'10.48580/dgmcp','CC BY'],
 315660:['Blattodea Species File','10.48580/dgycv','CC BY'],
 1008:['The Reptile Database','10.48580/d37s.v34','CC BY'],
 1108:['World List of marine Brachyura','10.48580/d3c8.v99','CC BY'],
 1130:['MolluscaBase','10.48580/d3cz.v94','CC BY'],
 2073:['Species Fungorum Plus','10.48580/d4hj.v14','CC BY'],
 2144:['Integrated Taxonomic Information System','10.48580/d4ky.v125','CC0']
}
function plateSource(credit){
 return credit?.[0]==='commons'?credit[1].split('-')[1]:credit?.[0]||'eon'
}
function isMuseumSheet(tile){
 const album=typeof tile==='number'&&tile>=museumOffset&&museumPortraits[museumSources.get(tile)]?.[5]?.[0]
 return album==='flora'||album==='batava'||album==='commons'||album==='walcott'||album==='lilies'
}
function enhancedLily(credit){
 return credit?.[0]==='lilies'&&credit[1]?.endsWith('-enhanced')
}
function engravingInfo(credit){
 if(credit[0]==='lilies'){
  const [page,,volume]=credit[1].split('-')
  const name=enhancedLily(credit)?'Redouté · Rawpixel · CC BY-SA 4.0':'Redouté · Vol. '+volume+' · Public domain'
  return {name,url:'https://commons.wikimedia.org/?curid='+page}
 }
 if(credit[0]==='walcott'){
  const [accession,,id]=credit[1].split('-')
  const scan={name:accession,url:'https://americanart.si.edu/collections/search/artwork/?id='+id}
  if(credit[6]){
   const [plate,leaf]=credit[6],vol=['I','II','III','IV','V'][Math.floor((plate-1)/80)]
   scan.plate=plate
   scan.account='https://archive.org/details/NorthAmericanwi'+vol+'Walc/page/n'+leaf+'/mode/1up'
  }
  return scan
 }
 if(credit[0]==='commons'){
  const [id,key,v,figure,leaf,part]=credit[1].split('-')
  if(key==='seitz'){
   const name='A. Seitz (ed.) · Vol. '+v+', plate '+figure
   return {name,url:'https://commons.wikimedia.org/?curid='+id,volume:v}
  }
  if(key==='reitter'){
   const name='E. Reitter · Vol. '+v+', plate '+figure+', fig. '+leaf
   return {name,url:'https://commons.wikimedia.org/?curid='+id}
  }
  if(key==='bresadola'){
   const name=printSources[key]+' · Vol. '+v+', plate '+figure+(part?', fig. '+part:'')
   const index='https://www2.muse.it/bresadola/iconographia_lt.asp?pn='+v.padStart(2,'0')+'_03_'+leaf
   return {name,index,url:'https://commons.wikimedia.org/?curid='+id}
  }
  // The Lonchoptera scan is numbered 761 in the upper right. Its
  // archive filename says 161 and its catalogue caption says 768.
  const folio=id==='14786734'?'761':figure
  const name=key==='gould'?printSources.gould+' · Vol. '+v+', plate '+figure:
   ['porto','hawaii','samoa'].includes(key)?printSources[key]+' · FMIB '+v:
   key==='godeffroy'?printSources[key]+(/^\d/.test(v)?' · Plate '+v.replace(/([a-d])$/,s=>', fig. '+s.toUpperCase()):''):
   key==='orchidalbum'?printSources[key]+' · Vol. '+v+', plate '+figure:
   key==='thome'&&v?printSources.thome+' · Plate '+v+(figure?', fig. '+figure.toUpperCase():''):
   key==='jacobson'?printSources.jacobson+' · Plate '+v+', fig. '+figure:
   key==='bateman'?printSources.bateman+' · Plate '+v:
   key==='insects'?'John Curtis · Vol. '+v+', plate '+folio:
   key==='shells'?'G. B. Sowerby II · Plate '+v+', fig. '+figure:
   printSources[key]+(key==='lindenia'?' · '+v:v?' · Vol. '+v:'')
  return {name,url:'https://commons.wikimedia.org/?curid='+id}
 }
 if(credit[0]==='batava'){
  const [id,year,v,page]=credit[1].split('-')
  return {name:'Volume '+v+' · '+year,url:'https://commons.wikimedia.org/?curid='+id,
   index:'https://galerij.kb.nl/kb.html#/nl/florabatava'+v.padStart(2,'0')+'/page/'+page}
 }
 const [plate,year]=credit[1].split('-')
 const n=Number(plate.slice(-4)),sup=plate.startsWith('s')
 const issue=(sup?'suppl':'h')+String(Math.ceil(n/60)).padStart(2,'0')
 const url='https://kb-images.kb.dk/DAMJP2/online_master_arkiv/non-archival/DUP/floradanica/'+issue+
  '/floradanica_'+plate.toUpperCase()+'/full/!1600,1600/0/native.jpg'
 return {name:(sup?'Supplement, plate ':'Plate ')+n+' · '+year,url}
}
function museumMedium(id){
 const credit=museumPortraits[id]?.[5]
 if(credit?.[0]==='lilies')return 'Botanical print'
 if(credit?.[0]==='walcott')return 'Botanical watercolor'
 if(credit?.[0]==='commons')return {seitz:'Entomological print',reitter:'Entomological print',jacobson:'Entomological print',bresadola:'Mycological print',gould:'Zoological illustration',porto:'Color plate',hawaii:'Color plate',samoa:'Color plate',godeffroy:'Color plate',wings:'Zoological illustration',bleeker:'Hand-colored print',insects:'Hand-colored engraving',shells:'Hand-colored engraving',amsterdam:'Zoological print',kawahara:'Watercolor',clarke:'Watercolor',raver:'Fish illustration',cooke:'Mycological print'}[plateSource(credit)]||'Botanical print'
 if(museumPortraits[id]?.[5]?.[0]==='batava')return 'Botanical print'
 if(museumPortraits[id]?.[5]?.[0]==='flora')return 'Hand-colored engraving'
 return museumPortraits[id]?.[5]?.[0]==='arcadia'?'Scientific illustration':'AI illustration'
}
function museumAttribution(credit){
 const album=credit?.[0]
 if(!album)return ''
 if(album==='lilies')return engravingInfo(credit).name
 if(album==='walcott')return 'Mary Vaux Walcott · Smithsonian American Art Museum · CC0'
 if(album==='commons')return 'Wikimedia Commons · Public domain'
 if(album==='batava')return 'Flora Batava · Wikimedia Commons · Public domain'
 if(album==='flora')return 'Flora Danica · Royal Danish Library · Public domain'
 const name=museumAlbums[album]+(album==='bird'?' by Huashu':'')
 return name+' · '+(album==='arcadia'?'CC0':'CC BY 4.0')
}
function museumCredit(credit,summary=false){
 if(!credit)return ''
 const [album,slug,alternate,record]=credit
 const prefix=album==='commons'&&slug?.includes('-seitz-')?'Printed label':'Illustrated as'
 const also=alternate?prefix+' <i>'+esc(alternate)+'</i><br>':''
 const link=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>'
 if(album==='lilies'){
  const license=link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')
  const collection=link('https://www.biodiversitylibrary.org/bibliography/537',museumAlbums.lilies)
  const origin='Pierre-Joseph Redouté · '+collection
  const rights=enhancedLily(credit)?'Enhanced by Rawpixel · Eon cropped, removed paper, adjusted tones and resized · '+license:'Public domain'
  if(summary||!slug)return '<small class="plateCredit">'+origin+' · '+rights+'</small>'
  const scan=engravingInfo(credit),kew='https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'
  const sources=[link(scan.url,'Original and credits'),link(kew+record,'Kew')]
  if(credit[4])sources.push(link(kew+credit[4],'Earlier name'))
  return '<small class="plateCredit">'+also+origin+'<br>'+rights+'<br>'+sources.join(' · ')+'</small>'
 }
 if(album==='walcott'){
  const origin='Mary Vaux Walcott · Smithsonian American Art Museum, gift of the artist · '+
   link('https://creativecommons.org/publicdomain/zero/1.0/','CC0')
  if(summary||!slug)return '<small class="plateCredit">'+origin+'</small>'
  const scan=engravingInfo(credit),kew='https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'
  const sources=[link(scan.url,'Watercolor '+scan.name),link(kew+record,'Kew')]
  if(scan.account)sources.push(link(scan.account,'Walcott’s notes for plate '+scan.plate))
  if(credit[5])sources.push(link(kew+credit[5],'Earlier name'))
  if(credit[4])sources.push(link('https://plants.sc.egov.usda.gov/plant-profile/'+credit[4],'USDA name'))
  return '<small class="plateCredit">'+also+origin+'<br>'+sources.join(' · ')+'</small>'
 }
 if(album==='commons'){
  if(summary||!slug)return '<small class="plateCredit">Public-domain illustrations · Wikimedia Commons</small>'
  const print=engravingInfo(credit)
  const collection=plateSource(credit)
  const university='University of Amsterdam collection'
  const linkText={seitz:'Original sheet',reitter:'Original sheet',jacobson:'Original sheet',bresadola:'Original sheet',gould:'Original scene',porto:'Original illustration',hawaii:'Original illustration',samoa:'Original illustration',godeffroy:'Original illustration',insects:'Original sheet',shells:'Original sheet',amsterdam:university,bleeker:university,wings:university,kawahara:'Naturalis collection',clarke:'Te Papa painting and credits'}
  const sources=[link(print.url,linkText[collection]||'Original and credits')]
  if(collection==='bleeker'){
   sources.push(link('https://www.biodiversitylibrary.org/item/201809','Bleeker’s atlas'))
   if(credit[5])sources.push(link('https://www.catalogueoflife.org/data/taxon/'+credit[5],'Illustrated name'))
  }
  if(collection==='insects')sources.push(link('https://www.biodiversitylibrary.org/bibliography/8148',printSources.insects))
  if(collection==='wings')sources.push(link('https://www.allardpierson.nl/en/natural-history','Iconographia Zoologica'))
  if((collection==='insects'||collection==='wings')&&credit[5])sources.push(link('https://www.ukmoths.org.uk/species/'+credit[5]+'/','UKMoths'))
  if(collection==='shells')sources.push(link('https://archive.org/details/illustratedindex00sowe',printSources.shells+' (1859)'))
  if(collection==='seitz')sources.push(link('https://commons.wikimedia.org/wiki/Category:The_Macrolepidoptera_of_the_World_'+print.volume,printSources.seitz))
  if(collection==='jacobson')sources.push(link('https://commons.wikimedia.org/wiki/Category:Georgiy_Jacobson._Beetles_Russia_and_Western_Europe','Beetles of Russia and Western Europe'))
  if(collection==='reitter')sources.push(link('https://commons.wikimedia.org/wiki/Reitter_Fauna_Germanica','Fauna Germanica · K. G. Lutz'))
  if(collection==='bresadola')sources.push(link(print.index,'Iconographia Mycologica'))
  if(collection==='gould'){
   sources.push(link('https://doi.org/10.5962/bhl.title.112962','The Mammals of Australia'))
   sources.push(link('https://www.mammaldiversity.org/taxon/'+record.slice(4)+'/','Mammal Diversity Database'))
  }else if(record.startsWith('col-')){
   const [source,doi,rights]=printChecklists[credit[4]]
   sources.push(link('https://www.catalogueoflife.org/data/taxon/'+record.slice(4),'Catalogue of Life'))
   sources.push(link('https://doi.org/'+doi,esc(source))+' · '+rights)
  }else if(['kawahara','clarke','raver','porto','hawaii','samoa','godeffroy'].includes(collection))sources.push(link('https://www.fishbase.se/summary/'+record,'FishBase'))
  else{
   const kew='https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'
   sources.push(link(kew+record,'Kew'))
   if(['curtis','bateman','orchidalbum','thome'].includes(collection)&&credit[5])sources.push(link(kew+credit[5],'Earlier name'))
   if(credit[4])sources.push(link('https://plants.sc.egov.usda.gov/plant-profile/'+credit[4],'USDA name'))
  }
  return '<small class="plateCredit">'+also+esc(print.name)+' · Public domain<br>'+sources.join(' · ')+'</small>'
 }
 if(album==='batava'){
  const source=link('https://www.kb.nl/en/ontdekken-bewonderen/topstukken/flora-batava-bladerboeken','Flora Batava')
  const origin=source+' · Wikimedia Commons · Public domain'
  if(!slug||summary)return '<small class="plateCredit">'+origin+'</small>'
  const scan=engravingInfo(credit)
  const sources=[link(scan.url,scan.name+' and credits'),link(scan.index,'KB copy')]
  if(record)sources.push(link('https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'+record,'Kew'))
  if(credit[4])sources.push(link('https://plants.sc.egov.usda.gov/plant-profile/'+credit[4],'USDA name'))
  const caption=credit[5]?'Earlier name · <i>'+esc(credit[5])+'</i><br>':
   alternate?'Library identification · <i>'+esc(alternate)+'</i><br>':''
  return '<small class="plateCredit">'+caption+origin+'<br>'+sources.join(' · ')+'</small>'
 }
 if(album==='flora'){
  const library=link('https://loar.kb.dk/handle/1902/49102','Royal Danish Library')
  const origin='Flora Danica · '+library+' · Public domain'
  if(!slug||summary)return '<small class="plateCredit">'+origin+'</small>'
  const scan=engravingInfo(credit)
  const caption=credit[5]?'Lange’s identification · <i>'+esc(credit[5])+'</i><br>':
   alternate?'Library identification · <i>'+esc(alternate)+'</i><br>':''
  const sources=[link(scan.url,scan.name)]
  if(record)sources.push(link('https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'+record,'Kew'))
  if(credit[4])sources.push(link('https://plants.sc.egov.usda.gov/plant-profile/'+credit[4],'USDA name'))
  return '<small class="plateCredit">'+caption+origin+'<br>'+sources.join(' · ')+'</small>'
 }
 if(album==='arcadia'){
  const from=link('https://arcadia-science.github.io/organism-illustration-library/','Arcadia Science')
  const license=link('https://creativecommons.org/publicdomain/zero/1.0/','CC0')
  return '<small class="plateCredit">'+also+from+' · '+license+' · Resized for Eon</small>'
 }
 const license=link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')
 const species=slug&&slug!=='-'&&!summary
 if(album==='bird'){
  const from=link('https://birdalbum.com/'+(species?'birds/'+slug+'/':'developers/'),'Bird Album')
  const repo=link('https://github.com/alchaincyf/huashu-bird-sticker','huashu-bird-sticker')
  const names=link('https://doi.org/10.2173/avilist.v2026','AviList v2026')
  const evidence=!record?'':/^\d+$/.test(record)?' · '+link('https://www.gbif.org/species/'+record,'GBIF name record'):
   '<br>Originally described as <i>'+esc(record)+'</i> · '+link('https://doi.org/10.2173/avilist.v2025','AviList v2025')
  return '<small class="plateCredit">'+also+from+' by Huashu · '+repo+' · '+license+' · Sticker border removed and image resized for Eon'+
   (summary?'':'<br>Names from the AviList Core Team · '+names+' · CC BY 4.0'+evidence)+'</small>'
 }
 const from=link('https://seaalbum.com/en/'+(species?'species/'+slug+'/':'illustrations/'),'Sea Album (seaalbum.com)')
 return '<small class="plateCredit">'+also+from+' · '+license+' · Resized and shaded for Eon'+
  (summary?'':'<br>Names via Sea Album and '+link('https://www.marinespecies.org/','WoRMS')+' · CC BY 4.0')+'</small>'
}

// Both the WASM worker and the full-catalog audit supply leaf-first paths.
// No name matching and no traversal into the lineage of a virus's host.
function presentMatch(id,ids){
 const has=k=>ids instanceof Set?ids.has(k):ids.includes(k)
 if(has(10239)||!has(131567))return ['gap',null]
 if(namedArt.has(id))return ['species',namedArt.get(id),id,id]
 if(museumSynonyms[id]){
  const [source]=museumSynonyms[id]
  return ['synonym',namedArt.get(source),id,source]
 }
 for(const shared of ids){
  const entry=museumBranches[shared]
  if(!entry)continue
  const [source,rank]=entry
  const kind=['genus','family','order'].includes(rank)?rank:'group'
  return [kind,namedArt.get(source),shared,source]
 }
 return ['gap',null]
}

function museumStage(s,id,ids){
 const [kind,tile,shared,source]=s.plateKey
  ?['species',museumPortraits[s.plateKey][0],s.plateKey,s.plateKey]
  :presentMatch(id,ids)
 if(tile==null)return null
 const exact=kind==='species'
 const painted=museumPortraits[source]
 const branch=museumBranches[shared]
 const label=exact?(s.common?title(s):painted[2]):painted[2]
 const plate={kind,shared,source,latin:painted[1],label,microbe:ids.has(2)||ids.has(2157)}
 if(kind==='synonym'){
  const [,reference,context]=museumSynonyms[id]
  plate.note=context||s.latin+' is an older name for '+painted[1]+'. This plate shows the same species.'
  plate.reference=reference
  const role=painted[7]?painted[7]+' · Species synonym':'Species synonym'
  return [0,tile,label,plate.note,role,id,plate]
 }
 if(exact){
  const desc=s.desc||'An illustration of '+painted[1]+'. Individuals, life stages and markings can vary.'
  return [s.extinct?.ageMa||0,tile,label,desc,painted[7]||(s.extinct?'Last known form':'Selected species'),id,plate]
 }
 const [,rank,group,closer]=branch
 const role=rank[0].toUpperCase()+rank.slice(1)+' example'
 const link=closer?'the '+closer+' within the '+rank+' '+group:'the '+rank+' '+group
 const caution=kind==='group'||kind==='order'?'This broad comparison may look very different from the selected species.':'Features may differ.'
 plate.note='This species and '+s.latin+' both belong to '+link+'. '+caution
 const desc='The painting shows '+painted[1]+'. '+plate.note
 return [0,tile,label,desc,role,shared,plate]
}

function taxonURL(id){
 return String(id).startsWith('wsc')
  ?'https://wsc.nmbe.ch/lsid/urn:lsid:nmbe.ch:spidersp:'+id.slice(3).padStart(6,'0')
  :'https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+id
}
function museumNote(stage){
 const plate=stage?.[6]
 if(!plate)return ''
 const id=plate.source
 const name=plate.latin
 const role=plate.kind==='species'?museumPortraits[id]?.[7]||'Species plate':stage[4]
 const color=plate.microbe?' Cell colors are illustrative.':''
 const print=isMuseumSheet(stage[1])
 const field=plate.kind==='species'&&museumPortraits[id]?.[6]
 const reference=field?' <a class="synonymLink" target="_blank" rel="noopener noreferrer" href="'+esc(field[1])+'">Species reference ↗</a>':plate.reference?' <a class="synonymLink" target="_blank" rel="noopener" href="'+esc(plate.reference)+'">Name history ↗</a>':''
 const text=plate.kind==='species'
  ?(field?.[0]||(print?'Adapted from a published illustration. Open the original to compare details and colors.':'An artist’s interpretation of the selected species. Colors and proportions are illustrative.'))
  :plate.note+color
 return '<aside class="museumNote"><div>'+esc(role)+' · '+museumMedium(id)+'</div>'+
  '<a target="_blank" rel="noopener" href="'+taxonURL(id)+'">'+esc(name)+' ↗</a><p>'+esc(text)+reference+'</p>'+museumCredit(museumPortraits[id]?.[5])+
  '<button type="button" class="pillBtn inspectPrint" data-print="'+stage[1]+'">Enlarge plate</button></aside>'
}
