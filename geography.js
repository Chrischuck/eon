// The catalog stores evidence, never an inferred range polygon. A hollow
// marker for a relative must always travel with the identity of its donor.
const localMaps=new WeakMap()
let mapLookupPromise
const mapAt=s=>s&&localMaps.get(s)
const geographicSources={
 biosample:['European Nucleotide Archive · sample reports','https://www.ebi.ac.uk/ena/browser/home'],
 archive:['European Nucleotide Archive · sample geography','https://www.gbif.org/dataset/d8cd16ba-bb74-4420-821e-083f2bac17c2'],
 environmental:['European Nucleotide Archive · environmental samples','https://www.gbif.org/dataset/583d91fe-bbc0-4b4a-afe1-801f88263016'],
 catalogue:['Catalogue of Life · 2026 Base','https://doi.org/10.48580/dgzzv'],
 cluster:['iBOL · Occurrence dataset, July 2026','https://doi.org/10.15468/inygc6'],
 fishingAreas:['FAO · Major fishing areas','https://www.fao.org/cwp-on-fishery-statistics/handbook/general-concepts/main-water-areas/en/'],
 offshore:['VLIZ · Marine Regions v12, adapted · CC BY 4.0','https://doi.org/10.14284/632'],
 waters:['June 2026 tables · C. Boettiger','https://source.coop/cboettig/fishbase'],
 ocean:['OBIS · Marine species grids','https://products.obis.org/dataset/10-5281-zenodo-19392660'],
 nc:['CC BY-NC 4.0','https://creativecommons.org/licenses/by-nc/4.0/'],
 cube:['M. Trekels · Global Biodiversity Data Cube','https://doi.org/10.5281/zenodo.18474988'],
 occurrences:['GBIF · Museum specimens','https://www.gbif.org/occurrence/search?basis_of_record=PRESERVED_SPECIMEN']
}
const reportingCountry=new Intl.DisplayNames(['en'],{type:'region',fallback:'code'})
function mapDirectory(){
 if(!mapLookupPromise){
  mapLookupPromise=bucket(mapIndex,0).then(([encoded,areas,checklists])=>({
   bits:Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),
   areas,checklists
  })).catch(error=>{mapLookupPromise=null;throw error})
 }
 return mapLookupPromise
}
function mapKey(s,bits){
 const supported=id=>!!(bits[id>>3]&(1<<(id&7)))
 if(supported(s.id))return s.id
 return s.line?.find(t=>supported(t.id))?.id
}
function mapCell(code){
 const i=code-1
 return [i%360-179.5,Math.floor(i/360)-89.5]
}
function cellName(x,y){
 return Math.abs(y)+'°'+(y>=0?'N':'S')+' '+Math.abs(x)+'°'+(x>=0?'E':'W')
}
function cubeCountry(index){
 if(!index)return ''
 return reportingCountry.of(String.fromCharCode(65+Math.floor((index-1)/26),65+(index-1)%26))
}
// Negative deltas use a low sign bit. Subdivide long edges once, when
// selecting a species, so rotation never draws a chord across the globe.
function outlineRing(text){
 let offset=0,x=0,y=0
 const points=[]
 function delta(){
  let n=0,k=0,group
  do{
   group=text.charCodeAt(offset++)-63
   if(!(group>=0&&group<64)||k>15)throw Error('Invalid range outline')
   n|=(group&31)<<k;k+=5
  }while(group>=32)
  return (n>>>1)^-(n&1)
 }
 while(offset<text.length){
  x+=delta();y+=delta()
  if(Math.abs(x)>18000||Math.abs(y)>9000)throw Error('Invalid range coordinates')
  points.push([x/100,y/100])
 }
 if(points.length<3)throw Error('Short range outline')
 const result=[]
 for(let i=0;i<points.length;i++){
  const [a,b]=points[i],[c,d]=points[(i+1)%points.length]
  const dx=(c-a+540)%360-180,dy=d-b
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/2.5))
  result.push(points[i])
  for(let k=1;k<steps;k++)result.push([a+dx*k/steps,b+dy*k/steps])
 }
 return result
}
// Comparison records follow the fixed fields of the primary source.
// Keep the same order when switching, so the first view is always easy to find.
const mapWidths={study:6,archive:2,voucher:2,grid:3,ocean:3,catalogue:3,gard:4,basin:4}
function alternateLayers(data){
 const width=mapWidths[data[0]]
 return data.length>width?data.slice(width):[]
}
function readLocations(data,areas,checklists){
 const primary=readLayer(data,areas,checklists)
 if(data.length>mapWidths[data[0]]){
  const views=[primary,...alternateLayers(data).map(extra=>readLayer(extra,areas,checklists))]
  for(const view of views){
   view.alternatives=views.filter(other=>other!==view)
   view.other=view.alternatives[0]
  }
 }
 return primary
}
// ITIS geographic divisions can extend well beyond the named country.
// These are regional reference points, never additional occurrences.
// https://itis.gov/data_definition.html (Geographic_Division)
const itisAreas={
 Australia:['Australasia',145,-17],
 'Southern Asia':['South, East and Southeast Asia',103,22],
 'Europe and northern Asia outside China':['Europe, West and northern Asia',48,50],
 Oceania:['Pacific islands',171,-12],
 'Middle America':['Mexico and Central America',-93,17]
}
function readLayer(data,areas,checklists){
 const [type,a,b,sources,sites,status]=data
 const placeFor=key=>typeof key==='string'?[key,...areas[key]]:regions[key]
 if(type==='gard'){
  const cite=['Roll & Meiri · GARD 1.7 · '+a,'https://doi.org/10.5061/dryad.9cnp5hqmb']
  const outlines=sources.map(outlineRing)
  const points=b.map(([x,y,name],i)=>({x,y,name:name||cellName(x,y),region:true,cite,
   detail:'Range reference '+(i+1)+' · '+cellName(x,y)}))
  const place=[...new Set(points.map(p=>p.name))].slice(0,2).join(' and ')
  const area=(outlines.length?'Shading follows the 2022 GARD range. Boundaries are simplified and names may have changed since publication. ':
   'The mapped area is too small for a reliable outline at this scale. ')+
   'Diamonds locate selected parts of the range. They do not mark sightings or imply continuous occupancy.'
  return {type,key:outlines.length?'Published range':'Range reference',place,points,outlines,credits:[cite],
   desc:'The Global Assessment of Reptile Distributions maps this species around '+place+'. '+area,area}
 }
 if(type==='basin'){
  const cite=['Tedesco and colleagues · Global freshwater fish database','https://doi.org/10.6084/m9.figshare.c.3739145']
  const points=a.map(([x,y,name,status])=>({x,y,name:name+' basin',region:true,cite,
   introduced:!!status,detail:status?'Introduced in this drainage':'Native to this drainage'}))
  const count=b+sources
  const place=points.length===1?points[0].name:count+' river basins'
  const distribution=[b&&b+' native',sources&&sources+' introduced'].filter(Boolean).join(' and ')
  const example=points[0].name
  return {type,key:'River basins',points,place,credits:[cite],
   desc:'Freshwater checklists record this species in the '+example+
    (count>1?' and '+(count-1)+' other '+(count===2?'drainage':'drainages'):'')+'. '+
    'The matched records cover '+distribution+' '+(count===1?'basin':'basins')+'.',
   area:'Diamonds mark representative locations within river basins. The fish may live in just one stream in a large drainage. Blue indicates an introduction.'+
    (count>points.length?' Showing '+points.length+' of '+count+' matching basins.':'')}
 }
 if(type==='plantName'){
  const [,older,latin,accepted,method,native,introduced]=data
  const url='https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'
  const cite=['Kew · '+latin,url+accepted]
  const list=(ids,away)=>ids.map(id=>{
   const [name,x,y]=regions[id]
   return {name,x,y,region:true,cite,introduced:away,detail:away?'Introduced region':'Native region'}
  })
  const points=list(native,false).concat(list(introduced,true))
  const place=points.length===1?points[0].name:points.length+' botanical regions'
  const scope=method==='homotypic'?'Both names refer to the same type specimen or illustration.':
   'Kew groups the selected name with this species. Other treatments may give it a narrower range.'
  const area='Kew reports these regions under '+latin+'. '+scope+' Gold diamonds mark native regions and blue diamonds mark introductions. Each marker represents a region. Its position is approximate.'
  const names=points.slice(0,3).map(p=>p.name).join(', ')
  const rest=points.length-3
  const desc='Kew accepts the name '+latin+'. Its published range includes '+names+(rest>0?' and '+rest+' more '+(rest===1?'region':'regions'):'')+'. '+scope
  return {type,key:'Kew · Name match',place,desc,area,points,credits:[cite,['Name history',url+older],['Kew · WCVP 16',refs.kew[1]]]}
 }
 if(type==='past'&&a.startsWith('kew:')){
  const entry=['Kew · Plants of the World Online','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'+a.slice(4)]
  const source=['World Checklist of Vascular Plants 16','https://doi.org/10.34885/egs6-cp24']
  const points=b.map(([x,y,name])=>({x,y,name,cite:entry,region:true,detail:'Former native area'}))
  const place=points.length===1?points[0].name:points.length+' former areas'
  const historical='Historical records'
  const area='Kew records a former native range here. Each square marks a region or island. The plant may survive elsewhere, and its current status may have changed.'
  return {type,key:historical,historical,place,points,credits:[entry,source],area,
   desc:'Kew records this plant in '+points.map(p=>p.name).join(', ')+'. The checklist flags a loss in this region. Its global status is uncertain from this record alone.'}
 }
 if(type==='past'){
  const mammal=/^1\d{6}$/.test(a)
  const source=mammal?['Mammal Diversity Database · '+a,'https://www.mammaldiversity.org/taxon/'+a+'/']:
   a==='avilist'?['AviList 2026','https://doi.org/10.2173/avilist.v2026']:
    ['IOC World Bird List 15.2','https://www.worldbirdnames.org/classification/extinct-birds/']
  const points=b.map(([x,y,name])=>({x,y,name,cite:source,region:true}))
  const place=points.length===1?points[0].name:points.length+' former areas'
  const historical=a==='ioc'?'Historical records':'Extinct'
  const desc=source[0].split(' · ')[0]+' lists a former distribution that includes '+
   points.slice(0,3).map(p=>p.name).join(', ')+(points.length>3?' and other areas':'')+'.'
  return {type,key:historical,place,points,credits:[source],historical,desc,
   area:'Squares locate historical reporting areas. A regional reference can be far from the original locality.'+
    (a==='ioc'?' This checklist also covers birds whose extinction remains uncertain.':'')}
 }
 if(type==='ants'){
  const cite=['GABI · Guénard and colleagues','https://antmaps.org/about.html']
  const points=a.map(([x,y,name,id])=>({x,y,name,region:true,cite,
   detail:'GABI_'+String(id).padStart(8,'0')}))
  const place=points.length===1?points[0].name:points.length+' reporting areas'
  return {type,key:'Ant distribution',points,place,credits:[cite,
   ['Nathan · regional data and polygons','https://doi.org/10.5061/dryad.jm63xsjh6']],
   desc:'Ant records include '+points.slice(0,3).map(p=>p.name).join(', ')+(points.length>3?' and other regions':'')+'. Open Records for the underlying record numbers.',
   area:'Diamonds represent regions in the Global Ant Biodiversity Informatics checklist. Each marker has an example source record. It can be far from the original collection site.'}
 }
 if(type==='inventory'){
  const credits=[],notes=[]
  const points=a.map(([id,code])=>{
   const [label,url,license,region,note]=checklists[id]
   const [name,x,y]=placeFor(region)
   const cite=[label+' · '+code+' · '+license,url]
   credits.push(cite);notes.push(note)
   return {x,y,name,region:true,detail:'Checklist region',cite}
  })
  return {type,points,credits,key:'Regional checklist',desc:notes.join(' '),
   place:points.length===1?points[0].name:points.length+' reporting areas',
   area:'Diamonds identify the regions covered by these lists. A diamond does not locate a sighting or outline the occupied habitat.'}
 }
 if(type==='type'){
  const [code,taxon,alias]=Array.isArray(a)?a:[a]
  const [place,x,y]=placeFor(b)
  const [publisher,url,license]=checklists[sources]
  const cite=[publisher+' · '+license,url]
  const credits=[geographicSources.catalogue,[alias||'Taxon '+code,'https://www.catalogueoflife.org/data/taxon/'+code],cite,
   ['ICZN · type locality','https://code.iczn.org/types-in-the-species-group/article-76-type-locality/']]
  if(alias)credits.push(['NCBI · name history','https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+taxon])
  const [label,meaning]={
   holotype:['Holotype','The original description fixed one specimen as the reference for this name.'],
   lectotype:['Lectotype','A later researcher chose this specimen from the original series to serve as the reference for the name.'],
   neotype:['Neotype','This specimen was designated as a new reference for the name when the original material was believed lost.'],
   type:['Type specimen','This specimen serves as a reference for the name.']
  }[sites]
  const prefix=alias?'The checklist uses the name '+alias+'. ':''
  return {type,key:'Type specimen country',place,credits,alias,
   points:[{x,y,name:place,region:true,detail:label+' · country only',cite}],
   desc:prefix+'The catalogue lists '+place+' as the country of the '+label.toLowerCase()+'. '+meaning,
   area:prefix+meaning+' The diamond marks the reported country. The exact collection site and the species’ current range may differ.'}
 }
 if(type==='catalogue'){
  const oneType=b[0][1]===3
  const [code,taxon,alias,local,listed,author,publisher]=Array.isArray(a)?a:[a]
  const meanings=['Reported region','Native','Introduced','Country of type specimen']
  const credits=[geographicSources.catalogue,[alias||'Taxon '+code,'https://www.catalogueoflife.org/data/taxon/'+code]]
  if(alias||author)credits.push(['NCBI · name history','https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+taxon])
  const refs=new Map()
  let identity=''
  if(author){
   const [name,url,license]=checklists[publisher]
   refs.set(publisher,[name+' · '+license,url])
   credits.push(refs.get(publisher))
   const difference=local==='-'||listed==='-'?'One or both catalogues omit a family for this species.':
    'NCBI places this species in '+local+' and the Catalogue of Life lists it in '+listed+'.'
   identity=difference+' The scientific name, authorship ('+author.replace(/^\((.+)\)$/,'$1')+'), phylum and at least one of class or order agree. '
  }
  const divisions=b.some(([,,id])=>id===2144)
  const springtails=b.some(([,status,id])=>id===2130&&status!==3)
  if(springtails)credits.push(['Springtail regions','https://collembola.org/loc/regions.htm'])
  if(divisions)credits.push(['ITIS · geographic divisions','https://itis.gov/data_definition.html'])
  const points=b.map(([key,status,id])=>{
   const place=placeFor(key)
   const [name,x,y]=id===2144&&Object.hasOwn(itisAreas,place[0])?itisAreas[place[0]]:place
   if(id&&!refs.has(id)){
    const [label,url,license]=checklists[id]
    refs.set(id,[label+' · '+license,url])
   }
   return {x,y,name,region:true,detail:id===2144&&!status?'ITIS region':id===2130&&!status?'Biogeographic region':meanings[status],introduced:status===2,cite:refs.get(id)||credits[1]}
  })
  const place=points.length===1?points[0].name:points.length+' reporting areas'
  const desc=oneType?'The type specimen for this name was collected in '+place+'. This documents the origin of that specimen.':
    'The Catalogue of Life reports '+points.slice(0,3).map(p=>p.name).join(', ')+(points.length>3?' and '+(points.length-3)+' more areas':'')+'. Open Records for the regional sources.'
  const area=oneType?'The diamond locates the country associated with the type specimen. Its present distribution may differ.':
    'Diamonds mark selected regions listed in taxonomic checklists. Blue diamonds indicate introductions. A reference point within a region does not show the extent of occupancy.'
  const scope=divisions?'The ITIS regions are broad. '+(points.some(p=>p.name==='Australasia')?
    'Australasia includes Australia, New Guinea, New Zealand and nearby island groups. ':'')+
    'A region alone cannot establish which countries the species inhabits. ':springtails?
    'The springtail checklist places this species somewhere in each named region. The marker is a guide to the region. The actual site may be far away. ':''
  return {type,points,place,credits,alias,author,divisions,key:oneType?'Type specimen':divisions?'ITIS regions':springtails?'Biogeographic regions':'Checklist distribution',
   desc:(alias?'The checklist uses the name '+alias+'. ':'')+desc,
   area:(alias?'NCBI lists '+alias+' as a synonym of this species. The Catalogue of Life uses that name for these records. ':identity)+scope+area}
 }
 if(type==='aquatic'){
  const fish=a>0,db=fish?'FishBase':'SeaLifeBase'
  const [taxon,alias]=sources||[]
  const cite=[db+' · '+(alias?alias+' · ':'')+(fish?'Froese & Pauly':'Palomares & Pauly'),
   (fish?'https://www.fishbase.se/summary/':'https://www.sealifebase.se/summary/')+Math.abs(a)]
  let coastal=false,inland=false,broad=false
  const points=b.map(key=>{
   if(typeof key==='string'&&key[0]==='@'){
    const [x,y,label,code]=areas[key]
    const sector=key.includes('/')
    coastal||=sector
    broad||=!sector
    return {x,y,name:sector?'Waters off '+label:label,region:true,cite,
     detail:(sector?'Offshore reference':'Broad ocean region')+' · FAO '+code}
   }
   inland=true
   const [name,x,y]=placeFor(key)
   return {x,y,name,region:true,cite,detail:'Fresh water · country or territory'}
  })
  const place=points.length===1?points[0].name:points.length+' regions'
  const credits=[cite,geographicSources.waters,geographicSources.nc]
  if(alias)credits.splice(1,0,['NCBI · name history','https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+taxon])
  if(coastal||broad)credits.push(geographicSources.fishingAreas)
  if(coastal)credits.push(geographicSources.offshore)
  const detail=[inland&&'Freshwater markers locate countries or territories.',
   coastal&&'Offshore markers lie inside the reported coastal waters and fishing area.',
   broad&&'A fishing area alone may span much of an ocean.'].filter(Boolean).join(' ')
  return {type,points,place,credits,key:'Native waters',
   desc:db+(alias?' uses the name '+alias+' and':'')+' lists native records for '+points.slice(0,3).map(p=>p.name.replace(/^Waters off /,'waters off ')).join(', ')+
     (points.length>3?' and other regions':'')+'. Open Records to see the reporting areas.',
   area:(alias?'NCBI lists '+alias+' as a synonym of this species. '+db+' uses that name for these records. ':'')+
    'Diamonds represent selected regions where this species is reported as native. '+detail+
    ' The exact habitat, present occupancy and range boundary are uncertain.'}
 }
 if(type==='ocean'){
  const [aphia,taxon,alias,code,source,note,reference]=Array.isArray(a)?a:[a]
  const cite=['WoRMS · AphiaID '+aphia,'https://www.marinespecies.org/aphia.php?p=taxdetails&id='+aphia]
  const credits=[geographicSources.ocean,cite,geographicSources.nc]
  if(source){
   const [label,url,license]=checklists[source]
   credits.push([label+' · '+license,url],['Catalogue of Life · '+code,'https://www.catalogueoflife.org/data/taxon/'+code],
    ['NCBI · name history','https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+taxon])
  }
  const points=b.map(code=>{
   const [x,y]=mapCell(code%65536),year=code>>>18
   const source=['','OBIS','GBIF','OBIS and GBIF'][(code>>>16)&3]
   return {x,y,name:cellName(x,y),cite,year,detail:source+(year?' · dated record':' · date unknown')}
  })
  const place=points.length===1?points[0].name:points.length+' survey cells'
  if(reference)credits.push(['Distribution review',reference])
  const evidence=source?'The scientific name, author and year match an entry in the Catalogue of Life that links to this WoRMS record. ':''
  return {type,key:'OBIS records',points,place,credits,alias,registry:!!source,
   desc:(alias?'The marine grid uses the name '+alias+'. ':'')+
    'OBIS records include a cell around '+points[0].name+'. Open Records for the locations and available dates.',
   area:(alias?'NCBI lists '+alias+' as a synonym of this species. ':'')+(note?note+' ':'')+evidence+
    'Gold dots mark one-degree cells in the OBIS species grid. Cell centres can fall on land or in another body of water. Dates refer to the most recent record in a sampled hexagon. Some records are historical or introduced. Current occupancy is uncertain.'}
 }
 if(type==='cluster'||type==='material'||type==='tagged'){
  const points=b.map(([region,cell,year,process])=>{
   const [name,lon,lat]=placeFor(region)
   const [x,y]=cell?mapCell(cell):[lon,lat]
   return {x,y,year,name,region:!cell,cite:['BOLD record · '+process,'https://portal.boldsystems.org/record/'+process]}
  })
  const place=points.length===1?points[0].name:points.length+' collection areas'
  const areasText=points.slice(0,3).map(p=>p.name).join(', ')+(points.length>3?' and other areas':'')
  if(type!=='cluster'){
   const code=type==='tagged'
   return {type,points,place,key:code?'Specimen label':'Collected specimens',credits:[geographicSources.cluster],
    desc:'The iBOL collection lists '+a+' from '+areasText+'.'+(code?' The label is provisional.':''),
    area:(code?'A specimen code identifies sampled material. Its status as a separate species is unresolved. ':
     'These samples match the published scientific name, genus and family. ')+
     'Dots locate one-degree collection cells. Diamonds show reporting areas. A collection does not establish the full range.'}
  }
  const cite=['BOLD · '+a,'https://portal.boldsystems.org/bin/'+a]
  return {type,points,place,key:'Barcode cluster',credits:[cite,geographicSources.cluster],
   desc:'Samples in the '+a+' barcode cluster were recorded in '+areasText+'.',
   area:'A barcode cluster groups similar specimens and can span more than one species. Points mark one-degree collection cells. Diamonds locate whole reporting areas.'}
 }
 if(type==='checklist'){
  const cite=['AviList 2026 · '+b+' · '+sources,'https://doi.org/10.2173/avilist.v2026']
  const points=sites.map(([x,y,name])=>({x,y,name,region:true,cite}))
  return {type,points,place:a,key:'Checklist regions',credits:[cite],
   desc:'AviList lists this bird as '+b+'. The map highlights '+points.map(p=>p.name).join(', ')+'.',
   area:'Diamonds mark selected parts of the checklist distribution. They represent regions and do not identify individual sightings.'}
 }
 if(type==='study'){
  const overview=status==='region',recovery=status==='recovery'
  const points=sites.map(([x,y,name,credit])=>({x,y,name,cite:sources[credit],region:overview||recovery}))
  const historical=status==='EW'?'Extinct in the wild':status==='EX'?'Extinct':status==='CR(PE)'?'Possibly extinct':status==='historical'?'Historical records':''
  return {type,points,place:a,desc:b,credits:sources,historical,
   key:historical||(recovery?'Conservation history':overview?'Published regions':'Published localities'),
   area:status==='CR(PE)'||status==='historical'?'Hollow squares mark past records. They do not establish whether the species survives today.':
    historical?'Hollow squares mark historical localities or regions. Where the origin is uncertain, the record explains why. Living collections are excluded.':
    recovery?'These areas document the history of a conservation program. A release does not establish a self-sustaining wild population.':
    overview?'Diamonds identify regions covered by the source. Individual sightings and precise range boundaries are not shown.':
    'Gold markers locate the published study areas approximately. The full range may extend beyond these places.'}
 }
 if(type==='museum'){
  // A country on a specimen label may include coastal waters. Never use
  // the museum's address or present an area reference as a collecting site.
  const credits=[],seen=new Set()
  let identity=''
  if(b){
   const [code,taxon,local,listed,author,publisher,rank,group]=b
   const [name,url,license]=checklists[publisher]
   credits.push(['NCBI · name history','https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id='+taxon],
    ['Catalogue of Life · '+code,'https://www.catalogueoflife.org/data/taxon/'+code],
    [name+' · '+license,url])
   identity=' NCBI places this species in '+local+'. GBIF and the Catalogue of Life place it in '+listed+
    '. The scientific name, author and year ('+author.replace(/^\((.+)\)$/,'$1')+'), phylum and '+
    (rank===4?'order ':'class ')+group+' agree in NCBI and the Catalogue of Life.'
  }
  const points=a.map(([anchor,year,source,number,occurrence])=>{
   const [name,x,y]=placeFor(anchor)
   if(!seen.has(source)){
    const [credit,url,license]=checklists['museum:'+source]
    credits.push([credit+' · '+license,url])
    seen.add(source)
   }
   return {x,y,name,year,region:true,detail:'Specimen · '+number,
    cite:['GBIF record '+occurrence,'https://www.gbif.org/occurrence/'+occurrence]}
  })
  const names=points.map(p=>p.name)
  const place=names.length<=2?names.join(' and '):names[0]+' and '+(names.length-1)+' other areas'
  return {type,points,place,credits,key:'Collection areas',
   desc:names.length===1?'A museum specimen has a collection record from '+place+'. Its present range is uncertain.':
    'Museums hold specimens from '+place+'. Their labels give clues to where the species has lived. Its present range is uncertain.',
   area:'Each diamond marks an area on a specimen label. Coastal waters may be included. Dates show when specimens were collected. These records do not establish the exact site or present range.'+identity}
 }
 let key,area,points,credits=[]
 if(type==='voucher'){
  key='Museum specimens'
  area='These preserved specimens document past collections. Points are rounded to half a degree. A specimen alone cannot establish present occupancy or origin.'
  points=a.map(([x,y,iso,year,institution,occurrence,dataset])=>({
   x,y,name:reportingCountry.of(iso),year,
   cite:[institution+' · GBIF '+occurrence,'https://www.gbif.org/occurrence/'+occurrence],
   dataset:['Collection dataset','https://www.gbif.org/dataset/'+dataset]
  }))
 }else if(type==='grid'){
  key='Recorded occurrences'
  area='Each point marks the center of a one-degree cell with a reported occurrence. The year is one sample from that cell. Reports may include introductions or errors and cannot define a range boundary.'
  credits=[geographicSources.cube]
  points=b.map(value=>{
   const [x,y]=mapCell(value%65536),year=Math.floor(value/67108864)
   const country=cubeCountry(Math.floor(value/65536)%1024)
   return {x,y,year,name:country||cellName(x,y),
    cite:['GBIF · '+year+' records','https://www.gbif.org/occurrence/search?taxon_key='+a+'&year='+year+'&has_coordinate=true&decimal_longitude='+
      (x-.5)+','+(x+.5)+'&decimal_latitude='+(y-.5)+','+(y+.5)]}
  })
 }else if(type==='archive'){
  const countries=a.some(r=>!r[1])
  key=countries?'Sample origins':'Collection cells'
  area='These are collection areas reported with archived biological samples. Diamonds locate whole regions. Dots mark one-degree collection cells. Neither establishes a native range or a wild population today.'
  credits=[...new Set(a.map(row=>row[4]===2?geographicSources.biosample:row[4]===1?geographicSources.environmental:geographicSources.archive))]
  points=a.map(([region,cell,year,accession])=>{
   const named=placeFor(region)
   const [x,y]=cell?mapCell(cell):named.slice(1,3)
   return {x,y,year,name:named?.[0]||cellName(x,y),region:!cell,
    cite:['ENA · '+accession,'https://www.ebi.ac.uk/ena/browser/view/'+accession]}
  })
 }else if(type==='area'){
  const [name,x,y]=regions[b]
  return {type,key:'Reporting area',place:name,points:[{x,y,name,region:true,cite:refs[a]}],credits}
 }else throw Error('Unknown map source '+type)
 const names=[...new Set(points.map(p=>p.name))]
 const more=n=>n===1?'one other area':n+' other areas'
 const place=names.length<=2?names.join(' and '):names[0]+' and '+more(names.length-1)
 const count=points.length
 const desc=(type==='voucher'?'Museum collections document ':type==='grid'?'Occurrence reports cover ':'Archived samples come from ')+
  (names.length<=3?names.join(', '):names.slice(0,3).join(', ')+', and '+more(names.length-3))+
  '. Open Records to explore '+(count===1?'the source.':'all '+count+' map references.')
 return {type,key,place,desc,area,points,credits}
}

function interpretLocations(s,key,data,areas,checklists){
 if(data[0]==='link'){
  const [,id,latin,url,record,caveat]=data
  const result=readLocations(record,areas,checklists)
  return {...result,other:null,outlines:null,type:'link',key:caveat?'Related name':'Linked name',related:latin,
   desc:'These records use the name '+latin+'. '+(caveat||'Open Records for the documented name history.'),
   area:'These locations are reported under '+latin+'. '+(caveat||result.area),
   credits:[['Name history',url],...result.credits],points:result.points.map(p=>({...p,donor:latin,id}))}
 }
 if(data[0]!=='context')return readLocations(data,areas,checklists)
 const group=s.line.find(t=>t.id===key)
 const rank=group.rank[0].toUpperCase()+group.rank.slice(1)
 const points=data[1].map(([id,latin,row])=>{
  const loc=readLocations(row,areas,checklists)
  return {...loc.points[0],id,donor:latin,via:loc.credits[0],
   attribution:loc.type==='aquatic'||loc.alias||loc.registry||loc.author||loc.divisions?loc.credits.slice(1):null}
 })
 const one=points.length===1
 const desc=(one?'The map shows a record for '+points[0].donor:'The map shows records for '+points.length+' other species')+
  ' in '+group.latin+'. The range of '+s.latin+' is still uncertain.'
 return {type:'context',key:rank+' records',place:group.latin,related:group.latin,desc,points,credits:[],
  area:'Hollow rings show documented locations for '+(one?'a relative':'relatives')+' in '+group.latin+'. They give geographic context only. The selected species may live elsewhere.'}
}
// A curated journey can carry a much more specific location than the
// species checklist. Keep its description, source, and camera target intact.
function hasJourneyMap(s){
 return !!(s.extinct||s.zones||s.aim&&featured.includes(s))
}
async function speciesMap(s,region){
 if(isVirus(s))return null
 if(hasJourneyMap(s)){
  if(s.ref!=='gecko'&&s.ref!=='redfoot')return null
  const data=s.ref==='gecko'&&mapIndex.gecko||await bucket(mapIndex,s.id||featuredTaxon[s.ref])
  return data?.[0]==='gard'?readLayer(data):null
 }
 if(!s.id)return null
 const {bits,areas,checklists}=await mapDirectory()
 const key=mapKey(s,bits)
 if(region&&key!==s.id)return null
 if(!key)throw Error('Missing map entry for '+s.id)
 const data=await bucket(mapIndex,key)
 return interpretLocations(s,key,data,areas,checklists)
}
function applyMap(s,record){
 localMaps.set(s,record)
 if(hasJourneyMap(s))return
 const p=record.points[0]
 // Keep one active reference. Bookmarks store the taxon, never the source
 // as executable markup. A new selection always resolves the current data.
 refs.mapRecord=record.credits[0]||p.cite
 Object.assign(s,{place:record.place,desc:record.desc,area:record.area,ref:'mapRecord',aim:[p.x,p.y]})
}
function mapCaption(s,region){
 const data=mapAt(s)
 if(s.extinct)return 'Extinct · historical range'
 if(data?.related)return data.type==='link'?'Name reference · '+data.related:'Related species · '+data.points.length+(data.points.length===1?' record':' records')
 if(data?.historical==='Historical records')return data.key
 if(data?.type==='plantName')return data.key+' · '+data.place
 if(data?.type==='gard'||data?.type==='basin')return data.key
 if(data)return data.key+(data.historical?' · historical range':data.points.length>1?' · '+data.points.length+(data.type==='grid'||data.type==='ocean'||data.type==='voucher'?' records':' areas'):'')
 if(region){
  const total=region[2].length+region[3].length
  return total>1?region[0]==='ioc'?'Breeding distribution':'Reporting areas':region[0]==='ioc'?'Breeding region · '+s.place:'Reporting area · '+s.place
 }
 if(s.zones||s.aim)return 'Approximate range'
 return s.mapError?'Retry map records':'Locating records…'
}
function visitLocation(p){
 panel.close()
 ranges=true
 setFollowing(false)
 jump(0)
 panTo(p.x,p.y)
 $('key').textContent=(p.donor?p.donor+' · ':'')+p.name+(p.year?' · '+p.year:'')
}
function layerSwitch(container,record){
 if(!record?.alternatives||record!==mapAt(current))return
 for(const next of record.alternatives)row(container,'Show '+next.key.toLowerCase(),next.place,()=>{
  panel.close();ranges=true
  applyMap(current,next)
  if(stages.at(-1)?.[0]===0)stages.at(-1)[3]=current.desc
  steps=fillSteps(current);routeForSpecies()
  setFollowing(true);jump(0)
 },'↗').classList.add('switchMap')
}
function mapRecords(container,record){
 const heading=record.historical==='Historical records'?record.historical:record.historical?record.historical+' · historical range':
  record.type==='context'?'Where relatives were recorded':record.key
 const src=([name,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url).replaceAll('"','&quot;')+'">'+esc(name)+' ↗</a>'
 const section=document.createElement('section')
 section.className='locationRecords'
 // Keep evidence and uncertainty visible when the panel covers the globe summary.
 section.innerHTML='<h3>'+esc(heading)+'</h3>'+
  (record.type==='study'?'<p>'+esc(record.desc)+'</p>':'')+'<p>'+esc(record.area)+'</p>'
 if(record.credits.length)section.insertAdjacentHTML('beforeend','<p>'+record.credits.map(src).join(' · ')+'</p>')
 for(const point of record.points){
  const {x,y,name,year,cite,donor,dataset,via}=point
  const date=year?' · '+year:''
  const detail=point.detail||(point.region?'Region reference':record.type==='study'?'Approximate location':name===cellName(x,y)?'Collection cell':cellName(x,y))
  row(section,name+date,donor?donor+' · '+detail:detail,()=>visitLocation(point),'Locate')
  if(cite&&!record.credits.includes(cite)){
   const sources=[cite,dataset,via,...(point.attribution||[])].filter((entry,i,all)=>entry&&all.indexOf(entry)===i)
   section.insertAdjacentHTML('beforeend','<small>'+sources.map(src).join(' · ')+'</small>')
  }
 }
 container.append(section)
 layerSwitch(container,record)
}
// Group only symbols that overlap at this zoom. The anchor remains a real
// record. Zooming in separates the points without moving them off their sites.
function locationClusters(points,dot,px){
 const clusters=[],radius=16*px,square=radius*radius
 for(const point of points){
  const [x,y,z]=dot(point.x,point.y)
  if(z<0)continue
  // Keep the first overlapping record as the anchor. Avoid allocating
  // a callback or taking a square root for each pair on dense maps.
  let hit
  for(let i=0;i<clusters.length;i++){
   const c=clusters[i],dx=c.x-x
   if(dx<=-radius||dx>=radius)continue
   const dy=c.y-y
   if(dx*dx+dy*dy<square){hit=c;break}
  }
  if(hit)hit.points.push(point)
  else clusters.push({x,y,points:[point]})
 }
 return clusters
}
// Clip each closed path to the visible hemisphere. The off-screen part
// follows the limb of the globe, never a straight line across the planet.
function drawMappedRange(ctx,px,dot,rings,color){
 const c=ctx.canvas.width/2,r=c*2*zoom/2.32
 const crossing=(a,b)=>{
  const t=a[2]/(a[2]-b[2])
  return Math.atan2(a[1]+t*(b[1]-a[1])-c,a[0]+t*(b[0]-a[0])-c)
 }
 ctx.save()
 ctx.beginPath()
 for(const ring of rings){
  const pts=ring.map(([x,y])=>dot(x,y))
  const first=pts.findIndex(p=>p[2]>=0)
  if(first<0)continue
  let prev=pts[first],exit=0
  ctx.moveTo(prev[0],prev[1])
  for(let i=1;i<=pts.length;i++){
   const point=pts[(first+i)%pts.length]
   if(prev[2]>=0&&point[2]<0){
    exit=crossing(prev,point)
    ctx.lineTo(c+r*Math.cos(exit),c+r*Math.sin(exit))
   }else if(point[2]>=0){
    if(prev[2]<0){
     const entry=crossing(prev,point)
     ctx.arc(c,c,r,exit,entry,Math.sin(entry-exit)<0)
    }
    ctx.lineTo(point[0],point[1])
   }
   prev=point
  }
  ctx.closePath()
 }
 ctx.lineJoin='round';ctx.lineWidth=3*px
 ctx.fillStyle=color+'50';ctx.strokeStyle='#17203391'
 ctx.fill('evenodd');ctx.stroke()
 ctx.lineWidth=1.35*px;ctx.strokeStyle=color+'fa'
 ctx.stroke();ctx.restore()
}
function drawLocationRecords(ctx,px,dot,record,secondary=false){
 const gold=secondary?'#76efff':'#ffd17b'
 if(record.outlines?.length)drawMappedRange(ctx,px,dot,record.outlines,gold)
 const related=record.type==='context'||record.type==='link'
 const mainColor=related&&!secondary?'#d7b9ff':gold
 ctx.save()
 const pad=16*px,right=ctx.canvas.width+pad,bottom=ctx.canvas.height+pad
 for(const {x:u,y:v,points} of locationClusters(record.points,dot,px)){
  if(u< -pad||v< -pad||u>right||v>bottom)continue
  const p=points[0],count=points.length,d=5.2*px
  const color=!secondary&&!related&&points.every(p=>p.introduced)?'#9ae4ff':mainColor
  ctx.beginPath()
  ctx.strokeStyle=color;ctx.lineWidth=1.6*px
  ctx.shadowBlur=4*px;ctx.shadowColor='#07111d'
  if(count>1){
   ctx.arc(u,v,9*px,0,Math.PI*2)
   ctx.fillStyle='#101a28';ctx.fill()
  }else if(record.historical)ctx.rect(u-d,v-d,d*2,d*2)
  else if(related)ctx.arc(u,v,d,0,Math.PI*2)
  else if(p.region){
   ctx.moveTo(u,v-d);ctx.lineTo(u+d,v);ctx.lineTo(u,v+d);ctx.lineTo(u-d,v);ctx.closePath()
  }else{
   ctx.arc(u,v,4.8*px,0,Math.PI*2)
   ctx.fillStyle=gold;ctx.strokeStyle='#55350f';ctx.fill()
  }
  ctx.shadowBlur=0
  if(count===1&&(p.region||record.historical||related)){
   ctx.save();ctx.strokeStyle='#0a1528c9';ctx.lineWidth=3.6*px;ctx.stroke();ctx.restore()
  }
  ctx.stroke()
  if(count>1){
   ctx.fillStyle=color;ctx.font='bold '+10*px+'px sans-serif'
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(count),u,v+.5*px)
  }
  const text=count>1?count+' nearby records':p.name+(p.year?' · '+p.year:'')
  const sub=count===1&&p.donor||record.key
  const subject=secondary?partner:current
  registerHit({x:u,y:v,r:13*px,kind:secondary?'partner':'location',title:text,
   sub:secondary?title(subject)+' · '+sub:sub,action:()=>{
    openPanel(text,'<p>'+esc(title(subject))+'</p>')
    mapRecords(inside,{...record,points})
   }})
 }
 ctx.restore()
}
