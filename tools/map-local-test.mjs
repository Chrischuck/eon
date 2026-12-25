// Regression checks for the two offline editions. Exercise a failed file
// load, two simultaneous consumers and a retry without an HTTP server.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {statSync} from 'node:fs'

assert(statSync('map-index.js').size<4096)
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 for(const [file,width,height] of [['index.html',390,844],['Eon.html',1366,850]]){
  const standalone=file==='Eon.html'
  const context=await browser.newContext({viewport:{width,height},offline:true,isMobile:!standalone})
  const page=await context.newPage()
  const requests=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{
   if(/^https?:/i.test(r.url()))errors.push(r.url())
   if(/\/assets\/geography\/maps\//.test(r.url()))requests.push(r.url().split('/').pop())
  })
  await page.goto(pathToFileURL(resolve(file)).href)
  await page.waitForFunction(()=>typeof readyMap!=='undefined'&&readyMap&&mapAt(current)?.type==='gard'&&!loadingJourney)
  assert.deepEqual(requests,[])
  assert.equal(await page.locator('script[id^="eon-map-"]').count(),standalone?1024:0)
  assert.equal(await page.evaluate(()=>mapIndex.gecko[0]),'gard')
  if(!standalone){
   // Simulate a missing script without renaming a file in the checkout.
   assert(await page.evaluate(async()=>{
    const append=document.head.append
    document.head.append=function(node){
     if(node.src?.endsWith('/maps/'+(6883%1024)+'.js'))queueMicrotask(()=>node.onerror())
     else return append.call(this,node)
    }
    try{await bucket(mapIndex,6883);return false}
    catch(e){return /Missing local map file/.test(e.message)&&!mapScripts.size}
    finally{document.head.append=append}
   }))
  }
  assert(await page.evaluate(async()=>{
   const [a,b]=await Promise.all([bucket(mapIndex,6883),bucket(mapIndex,6883)])
   return a===b&&a[0]==='study'&&!mapScripts.size&&mapIndex[6883%1024]===undefined
  }))
  assert.deepEqual(requests,standalone?[]:[6883%1024+'.js'])
  await page.fill('#query','Leiurus quinquestriatus')
  await page.press('#query','Enter')
  await page.waitForFunction(()=>current?.id===6883&&!loadingJourney&&mapAt(current)?.type==='study')
  assert.deepEqual(await page.evaluate(()=>current.aim),[32.7,26.2])
  assert.equal(await page.evaluate(()=>mapAt(current).other?.type),'grid')
  assert.deepEqual(requests,standalone?[]:[6883%1024+'.js','0.js'])
  await page.fill('#query','Canthigaster punctata')
  await page.press('#query','Enter')
  await page.waitForFunction(()=>current?.id===3052905&&!loadingJourney&&mapAt(current)?.other?.type==='aquatic')
  assert.deepEqual(requests,standalone?[]:[6883%1024+'.js','0.js',3052905%1024+'.js'])
  // Keep the selected taxon visible when Kew files its regions under
  // another species name. These are regions, not occurrence coordinates.
  for(const [id,latin,accepted,ref,key,home,away,scope] of [
   [81749,'Eucomis punctata','Eucomis comosa','535001-1','534992-1',2,0,'same type'],
   [3763,'Geum borisii','Geum coccineum','725190-1','725216-1',5,2,'narrower range']
  ]){
   await page.fill('#query',latin)
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current?.id===id&&!loadingJourney,id)
   const data=await page.evaluate(()=>{
    const view=mapAt(current)
    return [current.latin,view.type,view.points.every(p=>p.region),
     view.points.filter(p=>!p.introduced).length,view.points.filter(p=>p.introduced).length,
     current.aim,view.points[0].name]
   })
   assert.deepEqual(data,[latin,'plantName',true,home,away,id===81749?[20.8,-29.82]:[20.09,41.08],
    id===81749?'Cape Provinces':'Albania'])
   await page.click('#records')
   const section=page.locator('.locationRecords')
   const details=await section.innerText()
   assert.ok(details.includes(scope)&&details.includes(accepted)&&details.includes('Native region'))
   assert.equal(details.includes('Introduced region'),!!away)
   assert.equal(await section.locator('a[href$="names:'+key+'"]').count(),1)
   assert.equal(await section.locator('a[href$="names:'+ref+'"]').count(),1)
   assert.equal(await section.locator('.switchMap').count(),0)
   await page.click('#close')
  }
  // A database can file a species under a name that NCBI now lists
  // as a synonym. Check both kinds of water report and the alternate view.
  for(const [id,latin,alias,source,code] of [
   [51182,'Yssichromis fusiformis','Haplochromis fusiformis','FishBase',6741],
   [87988,'Cymbula adansonii','Patella adansonii','SeaLifeBase',105504],
   [6772,'Leptuca pugilator','Uca pugilator','SeaLifeBase',27224]
  ]){
   await page.fill('#query',latin)
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current?.id===id&&!loadingJourney,id)
   if(id===6772){
    await page.click('#records')
    await page.click('.switchMap')
   }
   await page.waitForFunction(()=>mapAt(current)?.type==='aquatic')
   const [target,desc]=await page.evaluate(()=>[current.latin,current.desc])
   assert.equal(target,latin)
   assert(desc.includes(alias)&&desc.includes(source))
   await page.click('#records')
   const section=page.locator('.locationRecords')
   assert((await section.innerText()).includes('NCBI lists '+alias+' as a synonym'))
   assert.equal(await section.locator('a[href$="wwwtax.cgi?id='+id+'"]').count(),1)
   assert.equal(await section.locator('a[href$="/summary/'+code+'"]').count(),1)
   await page.click('#close')
  }
  // Taxonomic disagreements can hide usable cells. Check the direct
  // name, the name published by WoRMS and a microbial lineage.
  for(const [query,id,word,code] of [
   ['Mediorhynchus grandis',60536,'Gigantorhynchidae','3YPK8'],
   ['Parartemia zietziana',91572,'Australasia','75R4D'],
   ['Cambarincola holti',60936,'Hoffman, 1963','Q976'],
   ['Mindarus victoria',441617,'Country of type specimen','43J8P'],
   ['Peroryctes broadbentii',1031279,'Goldie River'],
   ['Peroryctes raffrayanus',65628,'Hides Ridge'],
   ['Echymipera davidi',3369954,'Kiriwina Island'],
   ['Echymipera echinista',3369955,'Iamega']
  ]){
   await page.fill('#query',query)
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current?.id===id&&!loadingJourney,id)
   const layer=await page.evaluate(()=>mapAt(current))
   assert.equal(layer.type,code?'catalogue':'study')
   if(id===65628){
    assert.deepEqual(layer.points.map(p=>[p.x,p.y,p.region]),[[133.1,-.95,true],[142.85,-6.1,true]])
   }else if(!code){
    assert(layer.points.every(p=>p.x>=142&&p.x<=152&&p.y>=-10&&p.y<=-8))
    assert.equal(layer.points.length,id===1031279?4:1)
   }
   await page.click('#records')
   const section=page.locator('.locationRecords')
   const copy=await section.innerText()
   assert(copy.includes(word),query+' '+copy.slice(0,220))
   if(code){
    assert(copy.includes('authorship')&&!copy.includes('as a synonym'))
    if(id===91572){
     assert(copy.includes('New Guinea')&&copy.includes('ITIS region'))
     assert.deepEqual([layer.points[0].x,layer.points[0].y],[145,-17])
    }
    assert.equal(await section.locator('a[href$="/taxon/'+code+'"]').count(),1)
    assert.equal(await section.locator('a[href$="wwwtax.cgi?id='+id+'"]').count(),1)
   }
   await page.click('#close')
  }
  for(const [query,id,aim,aphia,code,alias] of [
   ['Perknaster aurantiacus',655534,[-56.5,-63.5],234941,'4F655'],
   ['Lucilina pectinoides',3199423,[78.5,8.5],386300,'3WC4Z'],
   ['Nemadactylus monodactylus',76919,[-9.5,-40.5],281654,'4668N',true],
   ['Gobio baliki',2570536,[31.5,40.5],1493574,'D5F4F'],
   ['Leptolyngbya ectocarpi',1202,[57.5,-20.5],615645]
  ]){
   await page.fill('#query',query)
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current?.id===id&&!loadingJourney,id)
   const [target,type,points]=await page.evaluate(()=>[current.aim,mapAt(current).type,mapAt(current).points])
   assert.deepEqual(target,aim)
   assert(type==='ocean'&&points.length>0&&points.length<=12)
   await page.click('#records')
   const section=page.locator('.locationRecords')
   const copy=await section.innerText()
   assert(copy.includes('OBIS')&&copy.includes('one-degree'))
   assert(await section.locator('a[href$="taxdetails&id='+aphia+'"]').count()>0)
   if(code){
    assert.equal(await section.locator('a[href$="/taxon/'+code+'"]').count(),1)
    assert.equal(await section.locator('a[href$="wwwtax.cgi?id='+id+'"]').count(),1)
   }
   if(id===2570536)assert(points.length===1&&copy.includes('Büyük Melen'))
   if(alias)assert(copy.includes('NCBI lists '+query+' as a synonym'))
   await page.click('#close')
  }
  for(const [id,latin,alias,key,prior] of [
   [34830,'Galago alleni','Sciurocheirus alleni','4VNCG'],
   [49494,'Canistrum giganteum','Wittrockia gigantea','5C2RT'],
   [56798,'Hexaprotodon liberiensis','Choeropsis liberiensis','MKXM8','grid'],
   [53278,'Hesperosciurus griseus','Sciurus griseus','4VNDB'],
   [9111,'Anthropoides virgo','Grus virgo','CNWNW','grid'],
   [2771001,'Nikomiklukha maculifrons','Sarimissus maculifrons','9F2GY']
  ]){
   await page.fill('#query',alias)
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current?.id===id&&!loadingJourney,id)
   assert.equal(await page.evaluate(()=>current.latin),latin)
   if(prior){
    assert.equal(await page.evaluate(()=>mapAt(current)?.type),prior)
    await page.click('#records')
    await page.click('.switchMap')
   }
   await page.waitForFunction(()=>mapAt(current)?.type==='catalogue')
   assert.equal(await page.evaluate(()=>mapAt(current).alias),alias)
   await page.click('#records')
   const section=page.locator('.locationRecords')
   assert((await section.innerText()).includes('NCBI lists '+alias+' as a synonym'))
   if(id===2771001)assert.match(await section.innerText(),/Country of type specimen/)
   assert.equal(await section.locator('a[href$="wwwtax.cgi?id='+id+'"]').count(),1)
   assert.equal(await section.locator('a[href$="/taxon/'+key+'"]').count(),1)
   await page.click('#close')
  }
  await page.fill('#query','Videnoida pellucida')
  await page.press('#query','Enter')
  await page.waitForFunction(()=>current?.id===3226893&&!loadingJourney)
  assert.deepEqual(await page.evaluate(()=>[mapAt(current).type,current.aim,mapAt(current).points[0].region]),
   ['inventory',[120.82,23.59],true])
  await page.click('#records')
  await page.waitForSelector('.locationRecords')
  assert.match(await page.innerText('#inside'),/TaiBIF.*t0028499/)
  assert.doesNotMatch(await page.innerText('#inside'),/Videnoida pellucida · Videnoida pellucida/)
  await page.click('#close')
  await page.fill('#query','Amynthas lini')
  await page.press('#query','Enter')
  await page.waitForFunction(()=>current?.id===351234&&!loadingJourney)
  assert.equal(await page.evaluate(()=>mapAt(current).type),'grid')
  await page.click('#layers')
  await page.click('.switchMap')
  assert.deepEqual(await page.evaluate(()=>[mapAt(current).type,current.aim]),['inventory',[120.82,23.59]])
  await page.click('#records')
  await page.click('.switchMap')
  assert.equal(await page.evaluate(()=>mapAt(current).type),'grid')
  assert.equal(await page.evaluate(()=>panel.open),false)
  for(const [name,id,aim,expected,status,line] of [
   ['Mastigoproctus giganteus',58767,[-99.2473,18.9727],'Published localities','',/Cuernavaca/],
   ['Acromantis indica',3484028,[98.51,16.69],'Published regions','',/Vientiane/],
   ['Opisthopatus roseus',1085567,[29.7,-30.53],'Published regions','',/Ngele/],
   ['Physopelta gutta',209986,[103.78,1.29],'Published localities','',/Kent Ridge/],
   ['Sierraperla cora',143758,[-121.48526,40.11138],'Published localities','',/Black Butte Spring/],
   ['Pteronarcys princeps',285953,[-122.3269,41.3281],'Published localities','',/Cultus Lake/],
   ['Phosphaenus hemipterus',454571,[16.8,48.8],'Published localities','',/Wolfville/],
   ['Trematodes tenebrioides',1290879,[115.5,50.07],'Published localities','',/Barun-Torey/],
   ['Hoplia paupera',3918008,[47,43],'Published regions','',/Ili Valley/],
   ['Carabus guerini',135256,[80.02,45.22],'Published regions','',/Dzungarian/],
   ['Carabus gebleri',148803,[84.27,49.74],'Published regions','',/Zmeinogorsk/],
   ['Carabus eous',220169,[77.6,42.02],'Published regions','',/Barskoon/],
   ['Carabus kaufmanni',220187,[75.07,41.21],'Published regions','',/Angelini/],
   ['Eurybia dardus',1704331,[-73.63,4.16],'Published localities','',/61 km/],
   ['Euselasia hieronymi',1704336,[-90.4,15.5],'Published regions','',/Myselasia hieronymi/],
   ['Euselasia teleclus',1704337,[-70.3,-3.78],'Published localities','',/Amacayacu/],
   ['Leucochimona aequatorialis',1704315,[-77,5.4],'Published regions','',/Chocó/],
   ['Leucochimona philemon',1704344,[-58.9,5],'Published regions','',/Suriname/],
   ['Euselasia eusepus',2249981,[-73.26,4.86],'Published localities','',/Monopamba/],
   ['Euselasia thucydides',2249986,[-43.18,-22.51],'Published localities','',/Petrópolis/],
   ['Mesosemia rhodia',2250008,[-47.8,-15.66],'Published localities','',/Vianópolis/],
   ['Euselasia venezolana',1704338,[-73.7,4.1],'Published localities','',/Villavicencio/],
   ['Chamaelimnas tircis',2854912,[-41.5,-12.5],'Published regions','',/Mato Grosso/],
   ['Hemiodopsis gracilis',270556,[-60.7,-3.2],'Published regions','',/Hemiodus gracilis/],
   ['Crenichthys baileyi',28760,[-115.16,37.55],'Published regions','',/Moapa/],
   ['Liobagrus kingi',262081,[102.68,24.82],'Published regions','',/Dianchi/],
   ['Lophiosilurus alexandri',490146,[-44.36,-14.1],'Published regions','',/Rio Doce/],
   ['Telmatherina celebensis',270534,[121.51,-2.77],'Published regions','',/Towuti/],
   ['Apricaphanius iberus',3363530,[.73,40.69],'Published regions','',/Ebro Delta/],
   ['Cryptotora thamicola',2769383,[98.2,19.5],'Published regions','',/Pang Mapha/],
   ['Typhlias pearsei',1843780,[-88.5,20.5],'Published regions','',/Yucatán/],
   ['Astroblepus pholeter',2291069,[-77.8,-.9],'Published regions','',/Napo/],
   ['Electrophorus electricus',8005,[-55.1,4.3],'Published regions','',/Guiana Shield/],
   ['Trichogenes longipinnis',585400,[-44.8,-23.3],'Published regions','',/Ubatuba/],
   ['Bembrops ocellatus',3352788,[-60.63,9.78],'Published regions','',/off eastern Venezuela/],
   ['Microdesmus africanus',3357579,[12.46,-6.04],'Published regions','',/Congo estuary/],
   ['Paedocypris carbunculus',857642,[111.63,-2.66],'Published regions','',/Pangkalan Bun/],
   ['Parioglossus caeruleolineatus',3359132,[129.45,28.29],'Published regions','',/mangrove roots/],
   ['Hypancistrus zebra',1747994,[-52.2,-3.2],'Published regions','',/Altamira/],
   ['Echymipera kalubu',42733,[130.8,-.23],'Published regions','',/Waigeo/],
   ['Lipotes vexillifer',118797,[117.8,30.96],'Possibly extinct','Possibly extinct',/Tongling/],
   ['Laonastes aenigmamus',340180,[104.85,17.55],'Published regions','',/Minh Hóa/],
   ['Megatherium americanum',2546660,[-59.1,-34.56],'Extinct','Extinct',/Luján/],
   ['Mammut pacificus',3383205,[-117.04,33.68],'Extinct','Extinct',/Diamond Valley Lake/],
   ['Mammut americanum',39053,[-73.93,41.79],'Extinct','Extinct',/Hyde Park/],
   ['Madagascarophis lolo',1898127,[49.12,-12.94],'Published regions','',/Ankarana/],
   ['Bolyeria multocarinata',1542753,[57.78,-19.85],'Extinct','Extinct',/1975/],
   ['Chioninia coctei',161960,[-24.68,16.65],'Extinct','Extinct',/Raso/],
   ['Leiocephalus eremitus',3148246,[-75.01,18.41],'Extinct','Extinct',/Navassa/],
   ['Leiocephalus herminieri',3148247,[-61.02,14.66],'Extinct','Extinct',/Martinique/],
   ['Tachygyia microlepis',1545933,[-175.2,-21.18],'Historical records','Historical records',/Critically Endangered/],
   ['Liolaemus pictus',82663,[-72.1,-39.25],'Published regions','',/Chiloé/],
   ['Phymaturus palluma',109441,[-69.764,-32.847],'Published regions','',/Punta de Vacas/],
   ['Ctenoblepharys adspersa',167112,[-76.26,-13.86],'Published regions','',/Paracas/],
   ['Oplurus cuvieri',44151,[46.83,-16.3],'Published regions','',/Ankarafantsika/],
   ['Chalarodon madagascariensis',44147,[45.32,-22.56],'Published regions','',/Isalo/],
   ['Dibamus tropcentr',3146346,[109.18,11.73],'Published regions','',/Núi Chúa/],
   ['Crocodylus johnstoni',184234,[132.27,-14.47],'Published regions','',/Katherine/],
   ['Athalia rosae',37344,[-1.6,52.5],'Published regions','',/Ireland/],
   ['Belisarius xambeui',61904,[2.5,42.1],'Published regions','',/Eastern Pyrenees/],
   ['Nicrophorus americanus',64900,[-95.5,35.6],'Published regions','',/Nantucket.*Reintroduced/],
   ['Tarchon felderi',1141070,[-82.5,8.7],'Published regions','',/Loreto, Peru/],
   ['Latrodectus atritus',260500,[173.96,-39.11],'Published regions','',/Te Kaha/],
   ['Avicularia versicolor',446524,[-61.22,14.82],'Published regions','',/Le Prêcheur/],
   ['Misgolas robertsi',196125,[150.73,-34.63],'Published regions','',/Willow Vale/],
   ['Stasimopus robertsi',1046832,[28.17,-25.7],'Published regions','',/Pretoria|Gauteng/],
   ['Alectorobius kelleyi',471497,[-74.68,40.17],'Published regions','',/Newark/],
   ['Tomistoma schlegelii',184245,[103.6,-1.4],'Published regions','',/Sumatra/],
   ['Voay robustus',2793280,[44.705,-22.315],'Extinct','Extinct',/Ampoza/],
   ['Dicamptodon aterrimus',294758,[-115.36,46.67],'Published regions','',/Haugan/],
   ['Neblinaphryne mayeri',3098648,[-66.01,0.8],'Published regions','',/Pico da Neblina/],
   ['Pristimantis mutabilis',1602214,[-78.73,-0.01],'Published regions','',/Gralarias/],
   ['Pelobatrachus nasuta',377254,[103.81,1.36],'Published regions','',/Singapore/],
   ['Pelodryas caerulea',30344,[146.2,-19.5],'Published regions','',/Queensland/],
   ['Barbodes resinus',3352600,[124.29,8],'Extinct','Extinct',/Agus River/],
   ['Barbodes truncatulus',3352603,[124.25,7.88],'Extinct','Extinct',/Lake Lanao/],
   ['Aerva sericea',3741198,[-157.5,20.9],'Historical records','Historical records',/identification has been questioned/],
   ['Delissea subcordata',360850,[-158.01,21.5],'Historical records','Historical records',/Delissea waianaeensis/],
   ['Prototroctes oxyrhynchus',2996152,[171.112,-42.95],'Extinct','Extinct',/Hokitika River in 1889/],
   ['Rheobatrachus silus',326985,[152.87,-26.67],'Extinct','Extinct',/Kondalilla/],
   ['Rheobatrachus vitellinus',3372576,[148.63,-21.03],'Extinct','Extinct',/Eungella/],
   ['Incilius periglenes',3371960,[-84.79,10.31],'Extinct','Extinct',/Monteverde/],
   ['Macrauchenia patachonica',1566623,[-67.72,-49.3],'Extinct','Extinct',/San Julián/],
   ['Euclemensia woodiella',3692739,[-2.28,53.52],'Extinct','Extinct',/Kersal Moor[\s\S]*1829/],
   ['Palaeopropithecus maximus',1597978,[46.73,-18.9],'Extinct','Extinct',/Ampasambazimba/],
   ['Paramylodon harlani',2546661,[-118.36,34.06],'Extinct','Extinct',/Rancho La Brea/],
   ['Glossotherium robustum',2591764,[-58.43,-34.6],'Extinct','Extinct',/Buenos Aires/],
   ['Notiomastodon platensis',2885232,[-44.1,-18.47],'Extinct','Extinct',/Lapa do Caetano/],
   ['Nesophontes hemicingulus',3370395,[-79.75,19.75],'Extinct','Extinct',/Spot Bay/],
   ['Nesophontes longirostris',3370397,[-75.64,19.93],'Extinct','Extinct',/Daiquirí/],
   ['Mylodon darwinii',48784,[-72.62,-51.57],'Extinct','Extinct',/Milodón/],
   ['Nothrotheriops shastensis',136416,[-114,36],'Extinct','Extinct',/Rampart Cave/],
   ['Elasmodontomys obliquus',2779815,[-66.41,18.23],'Extinct','Extinct',/Puerto Rico/],
   ['Chelonoidis abingdonii',106734,[-90.75,.59],'Extinct','Extinct',/Lonesome George/],
   ['Dipsochelys hololissa',174718,[55.647,-4.363],'Conservation history','',/Cousine/],
   ['Dipsochelys daudinii',175475,[55.5,-4.6],'Extinct','Extinct',/possible region of origin/],
   ['Chelonoidis ephippium',2804498,[-90.66,-.61],'Published regions','',/Pinzón/]
  ]){
   await page.fill('#query',name)
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current?.id===id&&!loadingJourney&&mapAt(current)?.type==='study',id)
   assert.deepEqual(await page.evaluate(()=>[current.aim,mapAt(current).key,mapAt(current).historical]),[aim,expected,status])
   await page.click('#records')
   await page.waitForSelector('.locationRecords')
   const details=await page.innerText('#inside .locationRecords')
   assert.match(details,line)
   assert.ok(details.includes(expected))
   if([3352788,3357579,857642,3359132].includes(id)){
    assert.doesNotMatch(details,/river basin reference/i)
    assert.equal(await page.locator('.switchMap').count(),0)
   }
   if(id===118797){
    assert.match(details,/2006/)
    assert.match(details,/survival remains unconfirmed/)
    assert.equal(await page.evaluate(()=>regional),null)
   }
   if(status&&status!=='Conservation history')assert.equal(await page.locator('.switchMap').count(),0)
   if([28760,270534,3363530].includes(id)){
    assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['aquatic','grid'])
   }
   if(id===262081)assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['basin','archive'])
   if(id===2769383)assert.equal(await page.evaluate(()=>mapAt(current).other?.type),'basin')
   if(id===1843780)assert.equal(await page.evaluate(()=>mapAt(current).other?.type),'archive')
   if([2291069,8005,585400,490146].includes(id)){
    assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['basin','grid'])
   }
   if(id===1898127)assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['gard'])
   if(id===3146346)assert.equal(await page.evaluate(()=>mapAt(current).other?.type),'archive')
   if([82663,109441,167112,44151,44147].includes(id)){
    assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['gard','archive'])
    assert.equal(await page.locator('.switchMap').count(),2)
   }
   if([37344,61904,64900,1141070].includes(id)){
    assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['archive'])
    for(const [type,count] of [['archive',id===37344?3:1],['study',{37344:4,61904:3,64900:9,1141070:8}[id]]]){
     await page.locator('.switchMap').click()
     await page.waitForFunction(t=>!panel.open&&mapAt(current).type===t,type)
     assert.equal(await page.evaluate(()=>mapAt(current).points.length),count)
     assert.ok(await page.evaluate(()=>following&&current.aim[0]===mapAt(current).points[0].x))
     await page.click('#records')
     await page.waitForSelector('.locationRecords')
    }
   }
   if([1290879,3918008,135256,148803,220169,220187].includes(id)){
    assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['catalogue'])
   }
   if(id===3484028)assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['archive'])
   if(id===143758){
    assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['grid','catalogue','type'])
    for(const [index,type] of [[0,'grid'],[1,'catalogue'],[2,'type'],[0,'study']]){
     assert.equal(await page.locator('.switchMap').count(),3)
     await page.locator('.switchMap').nth(index).click()
     await page.waitForFunction(t=>!panel.open&&mapAt(current).type===t,type)
     await page.click('#records')
     await page.waitForSelector('.locationRecords')
    }
   }
   if([58767,1085567,209986].includes(id)){
    assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['grid','catalogue'])
    assert.equal(await page.evaluate(()=>mapAt(current).points.length),id===58767?3:1)
    if(id===58767)assert.match(details,/before the split/)
   }
   if([454571,184245].includes(id)){
    assert.deepEqual(await page.evaluate(()=>mapAt(current).alternatives.map(m=>m.type)),['archive','catalogue'])
    assert.equal(await page.evaluate(()=>mapAt(current).points.length),id===454571?9:4)
    assert.equal(await page.locator('.switchMap').count(),2)
    for(const [index,type] of [[0,'archive'],[1,'catalogue'],[0,'study']]){
     await page.locator('.switchMap').nth(index).click()
     await page.waitForFunction(t=>!panel.open&&mapAt(current).type===t,type)
     await page.click('#records')
     await page.waitForSelector('.locationRecords')
    }
   }
   if(id===82663){
    for(const [index,type] of [[0,'gard'],[1,'archive'],[0,'study']]){
     await page.locator('.switchMap').nth(index).click()
     await page.waitForFunction(t=>!panel.open&&mapAt(current).type===t,type)
     assert.ok(await page.evaluate(()=>following&&current.aim[0]===mapAt(current).points[0].x))
     if(type==='gard')assert.ok(await page.evaluate(()=>mapAt(current).outlines.length))
     await page.click('#records')
     await page.waitForSelector('.locationRecords')
    }
   }
   if(id===184234)assert.equal(await page.evaluate(()=>mapAt(current).other?.type),'aquatic')
   if(id===2793280)assert.equal(await page.evaluate(()=>mapAt(current).other?.type),undefined)
   if(id===1747994){
    assert.equal(await page.evaluate(()=>mapAt(current).other?.type),'basin')
    assert.match(details,/Xingu/)
   }
   await page.click('#close')
  }
  for(const [name,id,aim,sites,source] of [
   ['Phyllostegia rockii',141779,[-156.35,20.82],['Maui'],'454159-1'],
   ['Phyllostegia variabilis',141781,[-178.32,28.43],['Kure Atoll','Midway Atoll','Laysan'],'454163-1']
  ]){
   await page.fill('#query',name)
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current?.id===id&&!loadingJourney&&mapAt(current)?.type==='past',id)
   assert.deepEqual(await page.evaluate(()=>{
    const m=mapAt(current)
    return [current.aim,m.key,m.historical,m.points.map(p=>p.name)]
   }),[aim,'Historical records','Historical records',sites])
   await page.click('#records')
   const panel=page.locator('#inside .locationRecords')
   await panel.waitFor()
   const text=await panel.innerText()
   assert.match(text,/former native range/)
   assert.doesNotMatch(text,/Extinct|Introduced|Where relatives/)
   assert.equal(await panel.locator('a[href$=":names:'+source+'"]').count(),1)
   assert.equal(await page.locator('.switchMap').count(),0)
   await page.click('#close')
  }
  assert.deepEqual(errors,[])
  console.log(file,'verified first frame, local maps and concurrent requests',requests)
  await context.close()
 }
}finally{await browser.close()}
