// Direct file:// smoke test for local and single-file editions. No network.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'

mkdirSync('sources/museum',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 for(const [file,width,height] of [['index.html',390,844],['Eon.html',1366,850]]){
  if(process.argv[2]&&file!==process.argv[2])continue
  const context=await browser.newContext({offline:true,viewport:{width,height},isMobile:width<600,hasTouch:width<600})
  const page=await context.newPage(),errors=[]
  page.setDefaultTimeout(30000)
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)})
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
  // A standalone viewer can stay open for hundreds of museum visits.
  // Count actual context requests without retaining the canvases ourselves.
  await page.addInitScript(()=>{
   window.studioContexts=0
   const original=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    if(type==='webgl2'&&this.classList.contains('studioCanvas'))window.studioContexts++
    return original.call(this,type,...args)
   }
  })
  await page.goto(pathToFileURL(process.cwd()+'/'+file).href)
  await page.waitForFunction(()=>ready&&readyMap)
  const stats=await page.evaluate(()=>({
   direct:museumList.length,expected:museumList.filter(p=>p.tile>=museumOffset&&!p.credit).length,assets:Object.keys(museumLocal).length,
   links:document.querySelectorAll('#plateGrid').length
  }))
  assert(stats.direct>=21313&&!stats.links)
  // Match the CSS shadow space so the original gecko and tick don't
  // acquire a band of solid color around their silhouettes.
  assert.equal(await page.locator('#cutout').evaluate(el=>getComputedStyle(el).colorInterpolationFilters.toLowerCase()),'srgb')
  assert.equal(await page.evaluate(()=>!!document.querySelector('script[id^="album-bird-"]')),file==='Eon.html')
  assert.equal(stats.assets,file==='Eon.html'?stats.expected:0,'Unexpected initial set of local paintings')
  await page.click('#query');await page.click('#browsePlates')
  await page.waitForFunction(()=>document.querySelector('.plateArt[data-tile]'))
  assert.equal(await page.locator('.plateChoice').count(),12)
  assert.equal(await page.locator('.plateChoice .plateOrigin').count(),12)
  assert.equal(await page.innerText('[data-taxon="6883"] .plateOrigin'),'Eon · AI')
  assert.equal(await page.innerText('[data-taxon="8832"] .plateOrigin'),'Bird Album · AI')
  assert(await page.locator('#platePrev').isDisabled())
  await page.waitForTimeout(200)
  assert(await page.evaluate(()=>$('panel').scrollWidth<=$('panel').clientWidth+1))
  await page.screenshot({path:'sources/museum/gallery'+width+'.png'})
  assert.deepEqual(await page.evaluate(()=>{
   const onion=museumPortraits[4679][5],angular=museumPortraits[105301][5]
   const credit=museumCredit(angular)
   return [engravingInfo(onion).name,engravingInfo(angular).name,credit.includes('Allium acutangulum Schrad.'),
    credit.includes('527519-1'),credit.includes('527602-1')]
  }),['Thomé · Plate 124, fig. B','Thomé · Plate 126, fig. B',true,true,true])
  assert.equal(await page.evaluate(()=>engravingInfo(museumPortraits[141928][5]).name),'Georgiy Jacobson · Plate 4, fig. 1')
  for(const [id,no] of [[210675,3],[114447,9]]){
   const info=await page.evaluate(id=>engravingInfo(museumPortraits[id][5]),id)
   assert.equal(info.name,'Georgiy Jacobson · Plate 5, fig. '+no)
   assert.match(info.url,/curid=4359081$/)
  }
  for(const [book,term,min] of [['Georgiy Jacobson','Jacobson',134],['Thomé','Otto Wilhelm Thomé',10],['The Orchid Album','Warner and Williams',73],['Pieter Bleeker','Bleeker',12],['Amsterdam Lepidoptera','Amsterdam Lepidoptera',12],['Frank Edward Clarke','Te Papa',22],['Lindenia','Iconographie des Orchidées',14],['Plantarum indigenarum','Plantarum',58],['North American Sylva','North American Sylva',4],['Edwards’s Botanical Register','Botanical Register',60],['English Botany','Sowerby',7],['Atlas der Alpenflora','Anton Hartinger',87],['Flora de Filipinas','Blanco',167],['Flora Japonica','Flora Japonica',41],['Atlas des plantes de France','Masclef',7],['Plantae Asiaticae Rariores','Wallich',4]]){
   await page.fill('#plateQuery',term)
   assert.ok(await page.locator('.plateChoice').count()>=Math.min(12,min))
   assert.equal(await page.locator('.plateChoice .plateOrigin').first().innerText(),book)
  }
  for(const [term,id] of [['Giant vinegaroon','58767'],['Giant whipscorpion','58767'],['Burmese mantis','3484028'],['Pink velvet worm','1085567'],['Owl moth','119244'],['Teak defoliator','268502'],['Kamehameha butterfly','334116'],['Pulelehua','334116'],['Bright orange darter','1328963'],['Indian dartlet','2868013'],['Least tiger','2988744'],['Vanessa tameamea','334116'],['Mimene miltias','2943088'],['Relict longhorn beetle','1105317'],['Lesser glowworm','454571'],['Forest caterpillar hunter','287701'],['Callipogon relictus','1105317'],['Carabus cancellatus','114447'],['Tellervo assarica','2839364'],['Scarabaeus sacer','166335'],['Cicindela campestris','150234'],['Carabus brandti','141928'],['Carabus henningi','148783'],['Allium cepa','4679'],['Asphodelus luteus','49696'],['Aesculus hippocastanum','43364'],['Cattleya wallisii','482450'],['Dimorphorchis rohaniana','3792923'],['Dracula roezlii','440666'],['Phalaenopsis violacea','86509'],['Cattleya trianae','142280'],['Oncidium concolor','585882'],['Cattleya harpophylla','123208'],['Scarus altipinnis','544415'],['Calumia godeffroyi','86228'],['Two-spotted oak buprestid','324823'],['Big dipper firefly','7054'],['Japanese beetle','7064'],['Two-spot ladybird','7084'],['Ptiliola kunzei','1553862'],['Menesia bipunctata','1588236'],['Amara aenea','585988'],['Poecilus versicolor','293750'],['Cicindela maritima','176316'],['Perileptus areolatus','699803'],['Artorima erubescens','123106'],['Epidendrum erubescens','123106'],['Catasetum maculatum','2047793'],['Scutigera coleoptrata','29022'],['Scutigerella immaculata','146864'],['Silky sea cucumber','36321'],['Giant Amazon leech','6409'],['Kudzu bug','299257'],['Catasetum galeritum','1775375'],['Hyperacanthus amoenus','114480'],['Coelogyne mooreana','2720635'],['Coryanthes speciosa','493962'],['Phalaenopsis lowii','212401'],['Trichocentrum tigrinum','524248'],['Begonia cathayana','161527'],['Ipomoea mauritiana','85214'],['Hedychium flavum','4646'],['Hippeastrum aulicum','1234390'],['Leucochimona philemon','1704344'],['Anthocharis cethura','2680119'],['Hyphilaria parthenis','1108590'],['Grass jewel','282386'],['Zygaena cuvieri','287312'],['Mujina-no-shokudai','3065583'],['Drypetes roxburghii','28504'],['Musimbiti','112813'],['Bahama strongbark','43177'],['Buthotus judaicus','6863'],['Euscorpius flavicaudis','100976'],['Prothysana felderi','1141070'],['Marbled scorpion','89901'],['Domestic silk moth','7091'],['Turnip sawfly','37344'],['Red cotton stainer','191328'],['American burying beetle','64900'],['Scenedesmus obliquus','3088'],['Ettlia pseudoalveolaris','3102'],['Variable-leaved crestwort','3207'],['Grove earwort','41848'],['Hawthorn fly','189979'],['Giant needlefly','143742'],['Florida tailless whip scorpion','118542'],['Salmon lice','72036'],['Cornigamasus lunaris','99216'],['Oppiella nova','334625'],['Phthiracarus setosellus','229741'],['Black-ball sponge','467775'],['Intricate fairy shrimp','478651'],['Ridgeback prawn','64469'],['Kiwa hirsuta','496071'],['Western straight tuskshell','120452'],['Black-eyed squid','61755'],['Tropical leatherleaf slug','74076'],['Blackcurrant big bud mite','70325'],['California red scale','30082'],['Dark Jerusalem cricket','3680582'],['Ogeechee tupelo','16925'],['Malabar spinach','3589'],['Japanese umbrella pine','28979'],['Ballhead waterleaf','79360'],['Tuberous sword fern','32153'],['Garden nasturtium','4020'],['Monkey-puzzle tree','42754'],['Papaya','3649'],['Hong Kong cascade frog','109946'],['Reinwardt\'s flying frog','161706'],['Argus reed frog','39589'],['Plain grass frog','127654'],['Brown hare','9983'],['Cape hare','9981'],['Reeves\' muntjac','9886'],['Tree pangolin','358128'],['Beech marten','9659'],['Groundhog','9995'],['Malayan forest gecko','401524'],['Terciopelo','8722'],['Yellow-striped rock gecko','1521571'],['Southern dwarf chameleon','179890'],['Mexican tetra','7994'],['Rainbow darter','54319'],['Garra gotyla','203114'],['Okinawa rubble goby','498271'],['Black sea rod','47982'],['Purple tube sponge','177572'],['Hammerhead worm','66750'],['Southern conical pinwheel snail','69589'],['Bark cattle','50621'],['Discoid roach','6981'],['Antlion larva','50438'],['Shiitake','5353'],['Fairy ring mushroom','181124'],['Smoky bracket','5331'],['Common script lichen','71600'],['Green rock-posy','112044'],['Powdered fringe','116794'],['Rangoon creeper','3956'],['Piratebush','3962'],['Greater whipwort','13808'],['Indian heliotrope','248297'],['Big-eye amphipod','371514'],['Aztec scud','294128'],['Killer shrimp','191522'],['Well shrimp','111561'],['Bright river crab','166518'],['Longtail tadpole shrimp','58777'],['Common pygmy woodlouse','33330'],['Red swamp crayfish','6728'],['Amano shrimp','293153'],['Japanese swamp shrimp','274642'],['Giant freshwater prawn','79674'],['Zygaena carniolica','287238'],['Notodonta ziczac','988002'],['Sarbia damippe','2988914'],['Melanis hillapana','2049134'],['Lycaena dispar','580877'],['Xestia xanthographa','988049'],['Buprestis octoguttata','1553167'],['Polydrusus formosus','1342089'],['Melolontha melolontha','7061'],['Polyphylla fullo','1476581'],['Rhantus suturellus','624255'],['Rhantus bistriatus','624225'],['Diachromus germanus','1587454'],['Zabrus tenebrioides','272042'],['Armillaria mellea','47429'],['Lentinus tigrinus','5365'],['Amanita caesarea','67695'],['Hygrophorus penarius','445024'],['Potorous platyops','173935'],['Onychogalea unguifera','65626'],['Antechinomys laniger','60701'],['Dasyurus geoffroii','63143'],['Mesembriomys gouldii','337228'],['Sapphire damsel','146145'],['Chaetodon fremblii','358767'],['Bridled burrfish','241699'],['Doratonotus megalepis','700792'],['Ctenophora ornata','2881104'],['White Ermine','875880'],['French Red Underwing','1734873'],['Oplopanax horridus','182917'],['Echinopanax horridus','182917'],['Primula vittata','159014'],['Prunus sargentii','97308'],['Caladium pubescens','3774754'],['Cypripedium speciosum','53046'],['Cymbidium insigne','112609'],['Iris wilsonii','585829'],['Masdevallia deorsum','125426'],['Vanilla planifolia','51239'],['Hibiscus indicus','2862232'],['Cypripedium rothschildianum','53110'],['Cereus jamacaru','1574107'],['Nepenthes veitchii','122317'],['Ipomoea alatipes','197425'],['Cypripedium insigne','53096'],['Nymphaea elegans','299115'],['Hibiscus patersonius','183274'],['Narcissus triandrus','54862'],['Aletris fragrans','231032'],['Melanthium gramineum','279363'],['Epidendrum sinense','112615'],['Dianella ensifolia','13485'],['Kniphofia pumila','214842'],['Ixia maculata','3828888'],['Aglia tau','469311'],['Red-tipped Clearwing','301036'],['Geometra papilionaria','722665'],['Gymnothorax tile','1405569'],['Synaptura macrolepis','3352894'],['Echidna polyzona','876624'],['Twenty-plume Moth','753150'],['Melophagus ovinus','452749'],['Manchester moth','3692739'],['Leopard moth','1101072'],['Shore wainscot','3119763'],['Death\'s-head Hawk-moth','657993'],['Acherontia atropos','657993'],['Mythimna litoralis','3119763'],['Mymar pulchellum','3709235'],['Gryllotalpa gryllotalpa','656900'],['Ariadnaria borealis','1676536'],['Neptunea antiqua','167137'],['Dreissena polymorpha','45954'],['Patella ulyssiponensis','334708'],['Cepaea nemoralis','28835'],['Gulella bicolor','766212'],['Pinus taeda','3352'],['Packera pauciflora','34239'],['Nymphaea odorata','4419'],['Castalia odorata','4419'],['Galearis spectabilis','256339'],['Orchis spectabilis','256339'],['Lobelia cardinalis','76578'],['Sanguinaria canadensis','3472'],['Rhododendron catawbiense','257784'],['Vespa mandarinia','7446'],['Dasymutilla gloriosa','50628'],['Bombus affinis','309941'],['Amphidromus comes','3169674'],['Amastra albolabris','3169227'],['Tasmanian hairy cicada','139615'],['Spotted lanternfly','130591'],['Candy-striped leafhopper','236401'],['Chameleon grasshopper','999886'],['Desert locust','7010'],['Auckland tree wētā','1394545'],['Spotted-wing drosophila','28584'],['Elephant mosquito','53553'],['Comb-horned crane fly','2867261'],['Trypetoptera punctulata','305554'],['Black-headed cardinal beetle','295985'],['Anaspis maculata','295995'],['Japanese jewel beetle','543396'],['Kokia lanceolata','3832989'],['Phyllostegia variabilis','141781'],['Six-spot burnet','287375'],['Blastobasis adustella','1869501'],['Neomolgus littoralis','1879014'],['Phoenix damselfly','476809'],['Familiar bluet','78524'],['Orchesella villosa','48706'],['Acanthonyx lunulatus','1129383'],['Pisa armata','1732119'],['Rumina iamonae','3216623'],['Cyclophorus hirasei','75123'],['Leaf-nosed anole','1562751'],['Ctenodrilus serratus','40316'],['Sand mason worm','41793'],['Hypoplectrodes semicinctum','2939089'],['Prototroctes oxyrhynchus','2996152'],['Gabon squirrel galago','261731'],['Pygmy hippopotamus','56798'],['Pygmy rabbit','3370860'],['Sweet potato whitefly','7038'],['Fruit-tree borer','692631'],['Larder beetle','219542'],['False ladybird','295833'],['Giant bandicoot','1031279'],['Greater bilby','92651'],['Quenda','120743'],['Cymbidium lowianum','112613'],['Aerides lawrenceae','468856'],['Scalloped bonnethead','714305'],['Threespot waspfish','2057042'],['Bigspot minidartfish','3052865'],['West Indian bulimulus','318180'],['Plaited mitre','604252'],['Little-ribbed cardiomya','120369'],['Antilles pinktoe tarantula','2053167'],['Black katipo','260500'],['Mediterranean black widow','6925'],['Cobalt blue tarantula','2053133'],['Sydney funnel-web spider','6903'],['Diving bell spider','375087'],['Joro spider','2740835'],['Zebra jumping spider','243486'],['Lone Star tick','6943'],['Alectorobius kelleyi','471497'],['Nuttalliella namaqua','1029659'],['Ivy bee','338708'],['Casemaking clothes moth','41014'],['Black soldier fly','343691'],['Cycad weevil','122736'],['Roosterfish','173244'],['Kissing gourami','243708'],['Threetooth puffer','300227'],['Toothed seadevil','412630'],['Australian bass','45783'],['Paedocypris carbunculus','857642'],['Bembrops ocellatus','3352788'],['Engineer goby','390368'],['Cave gudgeon','308092'],['Gollum snakehead','2586744'],['Bowfin','7924'],['Chinese algae eater','154816'],['Fanfin anglerfish','181422'],['Thorny tinselfish','245699'],['New Zealand pygmy sleeper','1703788'],['Sciurus griseus','53278'],['Western grey squirrel','53278'],['Microsciurus mimulus','2749092'],['Long-tailed dunnart','3369714'],['Ozark cave fish','940464'],['Ropefish','27687'],['Tridentiger nudicervicus','3363770'],['Trapjaw anglerfish','412642'],['Bigmouth manefish','740692'],['Black arowana','55109'],['New Zealand rockling','546519'],['Giraffe catfish','390418'],['Bedotia geayi','206112'],['Fartet','3363530'],['Hemiodus gracilis','270556'],['Pacman catfish','490146'],['Reticulated hillstream loach','516038'],['Peters elephantnose fish','42645'],['Cave angelfish','2769383'],['Orange tree snake','292871'],['Madagascar leaf nosed snake','224554'],['Armadillo lizard','885517'],['Lagartija pintada','82663'],['Five-toed worm lizard','52188'],['Anops kingii','261486'],['Indian gharial','94835'],['Malayan gharial','184245'],['Marsh crocodile','184238'],['Litoria caerulea','30344'],['Megophrys nasuta','377254'],['Darwin\'s frog','43563'],['Yaku glass frog','2019459'],['javelina','9829'],['boto','9725'],['Bhulan','48752'],['Chinese river dolphin','118797'],['Kitti’s hog-nosed bat','208972'],['Mexican free-tailed bat','9438'],['Thomomys townsendii','10012'],['numbat','55782'],['forked veilwort','37399'],['European mole','9375'],['coypu','10157'],['common wombat','29139'],['Australian echidna','9261']]){
   await page.fill('#plateQuery',term)
   assert.equal(await page.getAttribute('.plateChoice','data-taxon'),id,term)
  }
  for(const [term,ids] of [
   ['brown hare',[9981,9983]],
   ['cave fish',[7994,940464,1843780,2291069,2769383]],
   ['lungfish',[7883,7886,7888,7892,27779,286788]],
   ['panrays',[596112,3362100]],
   ['moa',[8811,8813,8815,8818,147466,230980,239969,314500,693865]]
  ]){
   await page.fill('#plateQuery',term)
   const shown=await page.locator('.plateChoice').evaluateAll(nodes=>nodes.map(el=>+el.dataset.taxon))
   assert.deepEqual(shown.sort((a,b)=>a-b),ids,term)
   if(term==='cave fish'){
    assert.equal(await page.innerText('[data-taxon="7994"] .plateOrigin'),'Surface form · Eon · AI')
    assert.equal(await page.evaluate(()=>museumPortraits[7994][7]),'Surface form')
   }
  }
  for(const [term,group,min,excluded] of [['moths','Lepidoptera',40,'Papilionoidea'],['mite','Acari',8,'Ixodida'],
    ['fungus','Fungi',211],['fungi','Fungi',211],['lichen','lichens',9],['lichens','Fungi',9],
    ['sponge','Porifera',17],['sponges','Porifera',17],['octocorals','Octocorallia',23],
    ['millipedes','Diplopoda',3],['cnidarians','Cnidaria',221],['flatworms','Platyhelminthes',7],
    ['mollusk','Mollusca',869],['molluscs','Mollusca',869],['gastropods','Gastropoda',501],
    ['stonefly','Plecoptera',4],['stoneflies','Plecoptera',4],
    ['dragonflies','Epiprocta',8],['damselfly','Zygoptera',11],
    ['fly','Diptera',42],['true flies','Diptera',42],['flies','Diptera',42],
    ['cicadas','Cicadoidea',10],['spittlebugs','Cercopoidea',2],['leafhoppers','Cicadellidae',4],
    ['lanternflies','Fulgoridae',2],['planthoppers','Fulgoromorpha',5,'Mymaridae'],
    ['grasshoppers','Acrididae',9],['orthopterans','Orthoptera',13],
    ['hoverflies','Syrphidae',2],['crane fly','Tipuloidea',2],['mosquitoes','Culicidae',2],
    ['odonates','Odonata',19],['springtails','Collembola',13],['true crabs','Brachyura',153]]){
   await page.fill('#plateQuery',term)
   const n=await page.evaluate(({term,group,excluded})=>{
    const query=foldName(term)
    const hits=paintedCatalog().filter(p=>matchesPlate(p,query))
    return hits.every(p=>p.names.includes(foldName(group))&&(!excluded||!p.names.includes(foldName(excluded))))?hits.length:0
   },{term,group,excluded})
   assert.ok(n>=min,term+' returned '+n)
   assert.equal(await page.locator('.plateChoice').count(),Math.min(n,12))
  }
  await page.fill('#plateQuery','island shrews')
  const shrews=page.locator('.plateChoice')
  assert.equal(await shrews.count(),8)
  assert.ok((await shrews.locator('.plateOrigin').allTextContents()).every(s=>s.startsWith('Extinct · ')))
  // Show the stage of the painted animal without changing the historical map status.
  for(const [term,id,stage] of [
   ['Eastern willowfly',143729,'Female nymph'],['Ebony salmonfly',285953,'Nymph'],
   ['Giant roachfly',143758,'Adult'],['Margined sallfly',202406,'Adult']
  ]){
   await page.fill('#plateQuery',term)
   const button=page.locator('.plateChoice[data-taxon="'+id+'"]')
   assert.equal(await button.locator('.plateOrigin').textContent(),stage+' · Eon · AI')
   await button.click()
   await page.waitForFunction(id=>current.id===id&&!loadingJourney&&!panel.open,id)
   assert.ok(!await page.evaluate(()=>mapAt(current).historical))
   await page.click('#life')
   await page.getByRole('button',{name:'Enlarge plate'}).click()
   assert.ok((await page.locator('.printHeading small').textContent()).includes(stage))
   await page.keyboard.press('Escape')
   await page.waitForSelector('.printViewer',{state:'detached'})
   await page.getByRole('button',{name:'Browse museum plates'}).click()
  }
  // Keep the meaning of old records visible through the whole selection.
  for(const [term,id,history] of [['Prototroctes oxyrhynchus',2996152,'Extinct'],['Upland moa',8813,'Extinct'],['Brachylophosaurus',643745,'Extinct'],['Round Island burrowing boa',1542753,'Extinct'],['Tongan ground skink',1545933,'Historical records'],['horned crocodile',2793280,'Extinct'],['golden toad',3371960,'Extinct'],['baiji',118797,'Possibly extinct'],['Pacific mastodon',3383205,'Extinct'],['Socorro dove',115709,'Extinct in the wild'],['Huia',192211,'Historical records']]){
   await page.fill('#plateQuery',term)
   const choice=page.locator('.plateChoice[data-taxon="'+id+'"]')
   assert.ok((await choice.locator('.plateOrigin').textContent()).startsWith(history+' · '))
   await choice.click()
   await page.waitForFunction(id=>current.id===id&&!loadingJourney&&!panel.open,id)
   assert.equal(await page.evaluate(()=>mapAt(current).historical),history)
   assert.equal(await page.textContent('#formKind'),history)
   await page.click('#life')
   assert.ok((await page.locator('.studioMuseum .museumNote').textContent()).includes(history))
   await page.getByRole('button',{name:'Enlarge plate'}).click()
   assert.ok((await page.locator('.printHeading small').textContent()).includes(history))
   await page.keyboard.press('Escape')
   await page.waitForSelector('.printViewer',{state:'detached'})
   await page.getByRole('button',{name:'Browse museum plates'}).click()
  }
  for(const [term,id] of [['northern glass frog',356210],['Litoria aurea',8371],['annulated caecilian',320579],['two-toed amphiuma',8312]]){
   await page.fill('#plateQuery',term)
   assert.equal(await page.locator('.plateChoice[data-taxon="'+id+'"]').count(),1,term)
  }
  await page.fill('#plateQuery','buff-tip moth')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'753216')
  await page.fill('#plateQuery','wheel bug')
  await page.click('.plateChoice[data-taxon="72517"]')
  await page.waitForFunction(()=>current.id===72517&&!loadingJourney&&!panel.open)
  assert.deepEqual(await page.evaluate(()=>[form[6]?.kind,form[1]]),['species',10072517])
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .museumNote')
  assert.match(await page.innerText('.studioMuseum'),/Arilus cristatus/)
  assert.match(await page.innerText('.studioMuseum'),/stout teeth/)
  await page.getByRole('button',{name:'Browse museum plates'}).click()
  await page.fill('#plateQuery','Travancore tortoise')
  assert.equal(await page.locator('.plateChoice').count(),1)
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'260633')
  await page.fill('#plateQuery','Forsten’s tortoise')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'260613')
  for(const [term,expected] of [['Bipes',3],['worm lizards',8],['night lizards',2],['blind skinks',2]]){
   await page.fill('#plateQuery',term)
   assert.equal(await page.locator('.plateChoice').count(),expected,term)
  }
  for(const term of ['crocodilians','crocodylians','crocodilia']){
   await page.fill('#plateQuery',term)
   assert.equal(await page.evaluate(term=>paintedCatalog().filter(p=>matchesPlate(p,term)).length,term),28,term)
  }
  await page.fill('#plateQuery','scorpion')
  assert.equal(await page.evaluate(()=>paintedCatalog().filter(p=>matchesPlate(p,'scorpion')).every(p=>p.category==='Arachnids'&&p.names.includes('scorpiones'))),true)
  const count=()=>page.evaluate(()=>paintedCatalog().filter(p=>matchesPlate(p,foldName($('plateQuery').value))).length)
  assert.ok(await count()>=68)
  await page.fill('#plateQuery','ticks')
  assert.ok(await count()>=38)
  await page.fill('#plateQuery','Leiurus')
  assert.ok(await count()>=6)
  await page.fill('#plateQuery','death stalker')
  assert.ok(await page.locator('.plateChoice').count()>=6)
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'6883')
  await page.fill('#plateQuery','death stalker scorpion')
  assert.equal(await page.innerText('#plateStatus'),'1 plate')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'6883')
  await page.fill('#plateQuery','puffer fish')
  const spacedPuffers=await page.innerText('#plateStatus')
  await page.fill('#plateQuery','pufferfish')
  assert.equal(await page.innerText('#plateStatus'),spacedPuffers)
  assert.equal(await page.locator('.plateChoice').count(),12)
  assert(await page.locator('#plateNext').isEnabled())
  assert.ok(await count()>=191)
  await page.fill('#plateJump input','3')
  await page.click('#plateJump button')
  assert.match(await page.innerText('#plateStatus'),/^25–/)
  await page.fill('#plateQuery','Testudinidae')
  assert.ok(await count()>=69)
  await page.fill('#plateQuery','Lonesome George')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'106734')
  await page.fill('#plateQuery','Chelonoidis ephippium')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'1137937')
  assert.match(await page.innerText('.plateChoice'),/Shares plate with Chelonoidis duncanensis/)
  await page.fill('#plateQuery','Testudo werneri')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'101700')
  await page.fill('#plateQuery','blue tongued skink')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'71010')
  await page.fill('#plateQuery','Tetraodon nigroviridis')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'2608428')
  await page.fill('#plateQuery','Sphoeroides psittacus')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'679668')
  assert.match(await page.innerText('.plateChoice'),/Shares plate with Colomesus psittacus/)
  // Old scientific names keep their own map even when the artwork is shared.
  for(const [query,original,source,word,historical] of [
   ['Cirrhaea loddigesii',1577546,125097,'Cirrhaea dependens',null],
   ['Eucomis punctata',81749,3804943,'Eucomis comosa',null],
   ['Avicularia versicolor',446524,2053167,'Caribena',null],
   ['Misgolas hubbardi',196123,3398466,'Arbanitis rapax',null],
   ['Dinornis giganteus',147464,8818,'Poverty Bay','Extinct'],
   ['Dyaphorophyia blissetti',497058,3150343,'wattle-eye',null]
  ]){
   await page.fill('#plateQuery',query)
   const shared=page.locator('.plateChoice[data-taxon="'+source+'"]')
   assert.match(await shared.innerText(),/Shares plate with/)
   await shared.click()
   await page.waitForFunction(id=>current.id===id&&!loadingJourney&&!panel.open,original)
   assert.deepEqual(await page.evaluate(()=>[form[6].kind,form[6].source,mapAt(current).historical||null]),['synonym',source,historical])
   assert.equal(await page.textContent('#formKind'),historical?'Extinct · Species synonym':'Species synonym')
   await page.click('#life')
   await page.waitForSelector('.studioMuseum .synonymLink')
   assert.ok((await page.innerText('.studioMuseum')).includes(word))
   await page.getByRole('button',{name:'Browse museum plates'}).click()
  }
  await page.fill('#plateQuery','Norops dariense')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'323579')
  assert.match(await page.innerText('.plateChoice'),/Shares plate with Anolis cupreus/)
  await page.click('.plateChoice')
  await page.waitForFunction(()=>current.id===2919740&&!loadingJourney&&!panel.open)
  assert.deepEqual(await page.evaluate(()=>[form[6].kind,form[6].source,mapAt(current).type]),['synonym',323579,'archive'])
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .synonymLink')
  assert.match(await page.innerText('.studioMuseum'),/McCranie and Köhler/)
  await page.click('#close')
  await page.click('#query');await page.click('#browsePlates')
  await page.fill('#plateQuery','176185')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'31033')
  await page.click('.plateChoice')
  await page.waitForFunction(()=>current.id===176185&&!loadingJourney&&!panel.open)
  assert.deepEqual(await page.evaluate(()=>[form[6].kind,form[6].source]),['synonym',31033])
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .synonymLink')
  assert.match(await page.innerText('.studioMuseum'),/Fin color can differ/)
  assert.match(await page.getAttribute('.studioMuseum .synonymLink','href'),/fishcatget\.asp\?spid=37770/)
  await page.click('#close')
  await page.click('#query');await page.click('#browsePlates')
  await page.fill('#plateQuery','Asian longhorned tick')
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'44386')
  await page.fill('#plateQuery','no such plate here')
  assert.equal(await page.locator('.plateChoice').count(),0)
  assert(await page.locator('#plateNext').isDisabled())
  await page.fill('#plateQuery','')
  await page.click('#plateNext')
  assert(await page.locator('#platePrev').isEnabled())
  await page.selectOption('#plateGroup',{label:'Reptiles'})
  await page.fill('#plateQuery','yellow footed')
  assert.equal(await page.locator('.plateChoice').count(),1)
  assert.equal(await page.getAttribute('.plateChoice','data-taxon'),'101697')
  await page.click('.plateChoice')
  await page.waitForFunction(()=>current.id===101697&&!loadingJourney&&!panel.open)
  assert.equal(await page.evaluate(()=>form[6]?.kind),'species')
  assert.equal(await page.evaluate(()=>form[1]),10101697)
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .museumNote')
  assert.match(await page.innerText('.studioMuseum'),/Chelonoidis denticulatus/)
  const enlarge=async(latin,kind='img',width=0)=>{
   await page.getByRole('button',{name:'Enlarge plate'}).click()
   await page.waitForSelector('.printTools button:enabled')
   const art=page.locator('.printMedia '+kind)
   const heading=await page.innerText('.printHeading small')
   if(latin==='Iris persica')assert.doesNotMatch(heading,/ · AI/)
   else assert.match(heading,/ · AI$/)
   assert((await art.getAttribute(kind==='img'?'alt':'aria-label')).includes(latin))
   if(kind==='canvas')assert(await art.evaluate(el=>getComputedStyle(el).filter.includes('cutout')))
   if(width)assert.equal(await art.evaluate(el=>el.naturalWidth),width)
   const fit=await art.boundingBox()
   await page.click('.printTools button')
   const large=await art.boundingBox()
   assert(Math.abs(large.width/fit.width-2)<.08&&Math.abs(large.height/fit.height-2)<.08)
   await page.click('.printTools button')
   await page.keyboard.press('Escape')
   await page.waitForSelector('.printViewer',{state:'detached'})
  }
  await enlarge('Chelonoidis denticulatus')
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  assert.equal(await page.evaluate(()=>studioContexts),0,'Still plates should not allocate 3D contexts')
  await page.locator('.studioViewport').scrollIntoViewIfNeeded()
  const viewport=await page.locator('.studioViewport').boundingBox()
  const x=viewport.x+viewport.width/2,y=viewport.y+viewport.height/2
  await page.mouse.move(x,y);await page.mouse.down()
  await page.mouse.move(x+60,y+12,{steps:3});await page.mouse.up()
  await page.waitForFunction(()=>!document.querySelector('.studioCanvas').hidden)
  assert.equal(await page.evaluate(()=>studioContexts),1)
  assert.match(await page.innerText('.studioMuseum'),/Chelonoidis denticulatus/)
  await page.getByRole('button',{name:'Browse museum plates'}).click()
  await page.fill('#plateQuery','Felis catus')
  await page.click('.plateChoice[data-taxon="9685"]')
  await page.waitForFunction(()=>current.id===9685&&!loadingJourney&&!panel.open)
  const find=async(q,id)=>{
   await page.fill('#query',q)
   await page.waitForFunction(latin=>Array.from(hits.querySelectorAll('button')).some(b=>b.innerText.includes(latin)),id===94885?'Pantherophis guttatus':'Drosophila simulans')
   await page.press('#query','Enter')
   await page.waitForFunction(id=>current.id===id&&!loadingJourney,id)
  }
  await find('corn snake',94885)
  assert.equal(await page.evaluate(()=>form[1]),10094885)
  await find('Drosophila simulans',7240)
  assert.deepEqual(await page.evaluate(()=>[form[6].kind,form[6].source,form[4]]),['genus',7227,'Genus example'])
  await page.click('#life')
  assert.match(await page.innerText('.studioMuseum'),/Drosophila melanogaster/)
  assert.match(await page.innerText('.studioMuseum'),/Drosophila simulans/)
  // Halfway through an odd-length journey is a still checkpoint.
  // Scrub halfway between two paintings to exercise the shared 3D viewer.
  await page.locator('.studioRange').evaluate(s=>{
   const count=stages.filter(st=>st[1]!=null).length
   s.value=String(Math.round(500/(count-1)))
   s.dispatchEvent(new Event('input'))
  })
  await page.waitForFunction(()=>!document.querySelector('.studioCanvas').hidden)
  assert.equal(await page.evaluate(()=>studioContexts),1,'Changing species must reuse the studio context')
  await page.click('#close')
  await page.evaluate(()=>jump(250))
  assert.equal(await page.getAttribute('#life','data-match'),'historical')
  assert.equal(await page.evaluate(()=>gl.getError()),0)
  await page.goto(pathToFileURL(process.cwd()+'/'+file).href+'?view=museum&filter=7552')
  await page.waitForSelector('.plateChoice[data-taxon="7552"]')
  assert.equal(await page.locator('.plateChoice').count(),1)
  await page.click('.plateChoice')
  await page.waitForFunction(()=>current.id===7552&&!loadingJourney&&!panel.open)
  assert.equal(await page.evaluate(()=>form[6].source),7552)
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  await page.fill('#query','death stalker')
  await page.waitForFunction(()=>hits.querySelector('button')?.innerText.includes('Leiurus quinquestriatus'))
  await page.press('#query','Enter')
  await page.waitForFunction(()=>current.id===6883&&!loadingJourney)
  assert.equal(await page.innerText('#formName'),'Deathstalker scorpion')
  assert.equal(await page.evaluate(()=>form[6].kind),'species')
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .synonymLink')
  assert.match(await page.innerText('.studioMuseum'),/dark fifth tail segment/)
  assert.match(await page.getAttribute('.studioMuseum .synonymLink','href'),/^https:\/\/www\.sciencedirect\.com\//)
  await page.click('#close')
  await page.fill('#query','deathstalker')
  await page.waitForFunction(()=>hits.querySelector('button')?.innerText.includes('Leiurus quinquestriatus'))
  await page.fill('#query','pufferfish')
  await page.click('#matchingPlates')
  assert.equal(await page.inputValue('#plateQuery'),'pufferfish')
  await page.fill('#plateQuery','Panther puffer')
  assert.equal(await page.innerText('.plateChoice[data-taxon="98921"] .plateOrigin'),'Sea Album · AI')
  await page.click('.plateChoice[data-taxon="98921"]')
  await page.waitForFunction(()=>current.id===98921&&!loadingJourney)
  assert.deepEqual(await page.evaluate(()=>[form[6].kind,form[6].source]),['species',98921])
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .plateCredit')
  assert.equal(await page.locator('.studioMuseum .plateCredit a').first().getAttribute('href'),'https://seaalbum.com/en/species/takifugu-pardalis/')
  await enlarge('Takifugu pardalis','img',576)
  await page.getByRole('button',{name:'Browse museum plates'}).click()
  await page.fill('#plateQuery','Kawahara Keiga')
  assert.ok(Number((await page.innerText('#plateStatus')).match(/of ([\d,]+) plates/)[1].replaceAll(',',''))>=89)
  await page.fill('#plateQuery','Pinnotheres pholadis')
  await page.click('.plateChoice[data-taxon="2486895"]')
  await page.waitForFunction(()=>current.id===2486895&&!loadingJourney)
  assert.equal(await page.evaluate(()=>museumMedium(2486895)),'Watercolor')
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .plateCredit')
  const crab=page.locator('.studioMuseum .plateCredit')
  assert.match(await crab.innerText(),/Naturalis collection/)
  assert.match(await crab.innerText(),/World List of marine Brachyura/)
  assert.equal(await crab.getByText('Catalogue of Life').getAttribute('href'),'https://www.catalogueoflife.org/data/taxon/L2J3V')
  await page.getByRole('button',{name:'Browse museum plates'}).click()
  await page.fill('#plateQuery','Mordecai Cubitt Cooke')
  assert.ok(Number((await page.innerText('#plateStatus')).match(/of ([\d,]+) plates/)[1].replaceAll(',',''))>=20)
  await page.fill('#plateQuery','Lactarius quietus')
  await page.click('.plateChoice[data-taxon="111141"]')
  await page.waitForFunction(()=>current.id===111141&&!loadingJourney)
  assert.equal(await page.evaluate(()=>museumMedium(111141)),'Mycological print')
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .plateCredit')
  assert.match(await page.innerText('.studioMuseum .plateCredit'),/Species Fungorum Plus/)
  assert.equal(await page.locator('.studioMuseum .plateCredit').getByText('Catalogue of Life').getAttribute('href'),'https://www.catalogueoflife.org/data/taxon/6NT22')
  await page.getByRole('button',{name:'Browse museum plates'}).click()
  await page.fill('#plateQuery','Abeoforma whisleri')
  await page.click('.plateChoice[data-taxon="749232"]')
  await page.waitForFunction(()=>current.id===749232&&!loadingJourney)
  assert.equal(await page.evaluate(()=>form[6].kind),'species')
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .plateCredit')
  assert.match(await page.innerText('.studioMuseum'),/Arcadia Science/)
  assert.doesNotMatch(await page.innerText('.studioMuseum'),/AI illustration/)
  await page.click('#close')
  await page.evaluate(()=>openMuseum('Mandarin Duck'))
  await page.click('.plateChoice[data-taxon="8832"]')
  await page.waitForFunction(()=>current.id===8832&&!loadingJourney)
  assert.equal(await page.evaluate(()=>form[1]),10008832)
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .plateCredit')
  assert.match(await page.innerText('.studioMuseum'),/huashu-bird-sticker/)
  assert.match(await page.innerText('.studioMuseum'),/Sticker border removed/)
  await enlarge('Aix galericulata')
  assert.equal(await page.locator('.studioMuseum .plateCredit a').first().getAttribute('href'),'https://birdalbum.com/birds/mandarin-duck/')
  for(const [term,id,source] of [
   ['Rhantus bistriatus',624225,/Illustrated as Rhantus adspersus[\s\S]*Vol\. 1, plate 38, fig\. 8[\s\S]*Taxonomic Information System/],
   ['Leucochimona philemon',1704344,/A\. Seitz \(ed\.\) · Vol\. 5, plate 126[\s\S]*Original sheet/],
   ['Hyphilaria parthenis',1108590,/Printed label parthenias[\s\S]*Vol\. 5, plate 126/],
   ['Anthocharis cethura',2680119,/Printed label caethura[\s\S]*Vol\. 5, plate 28/],
   ['Tellervo assarica',2839364,/A\. Seitz \(ed\.\) · Vol\. 9, plate 78[\s\S]*The Macrolepidoptera of the World/],
   ['Cupido minimus',596548,/Printed label minima[\s\S]*A\. Seitz \(ed\.\) · Vol\. 1, plate 82[\s\S]*Original sheet/],
   ['Parnassius imperator',213944,/A\. Seitz \(ed\.\) · Vol\. 1, plate 16[\s\S]*The Macrolepidoptera of the World/],
   ['Zygaena erythrus',287316,/A\. Seitz \(ed\.\) · Vol\. 2, plate 4[\s\S]*The Macrolepidoptera of the World/],
   ['Lycaena thetis',282396,/A\. Seitz \(ed\.\) · Vol\. 1, plate 76[\s\S]*The Macrolepidoptera of the World[\s\S]*Global Lepidoptera Index/],
   ['Melolontha melolontha',7061,/E\. Reitter · Vol\. 2, plate 75, fig\. 1m[\s\S]*Fauna Germanica[\s\S]*World Scarabaeidae Database/],
   ['Polydrusus formosus',1342089,/Illustrated as Polydrosus sericeus[\s\S]*Vol\. 5, plate 154, fig\. 27a[\s\S]*World Entiminae Database/],
   ['Zabrus tenebrioides',272042,/E\. Reitter · Vol\. 1, plate 21, fig\. 10e[\s\S]*Fauna Germanica[\s\S]*Carabcat/],
   ['Tricholoma columbetta',176010,/Giacomo Bresadola · Vol\. 2, plate 71[\s\S]*Iconographia Mycologica[\s\S]*Species Fungorum Plus/],
   ['Cortinarius sanguineus',304759,/Giacomo Bresadola · Vol\. 13, plate 645, fig\. 2[\s\S]*Catalogue of Life/],
   ['Dasyurus geoffroii',63143,/John Gould · Vol\. 1, plate 51[\s\S]*Original scene[\s\S]*The Mammals of Australia[\s\S]*Mammal Diversity Database/],
   ['Antechinus flavipes',38775,/John Gould · Vol\. 1, plate 40[\s\S]*Original scene/],
   ['Onychogalea unguifera',65626,/John Gould · Vol\. 2, plate 53[\s\S]*Original scene/],
   ['Gomesa concolor',585882,/Illustrated as Oncidium concolor[\s\S]*The Orchid Album · Vol\. 1, plate 1[\s\S]*Kew[\s\S]*Earlier name/],
   ['Fische der Südsee',86228,/Illustrated as Eleotris godeffroyi[\s\S]*Fische der Südsee · Plate 122, fig\. B[\s\S]*FishBase/],
   ['Halichoeres marginatus',241295,/Fische der Südsee[\s\S]*Original illustration[\s\S]*FishBase/],
   ['Fishes of Samoa',146145,/Fishes of Samoa · FMIB 39756[\s\S]*FishBase/],
   ['Neoniphon aurolineatus',47705,/Illustrated as Flammeo scythrops[\s\S]*Shore Fishes of the Hawaiian Islands · FMIB 42601[\s\S]*FishBase/],
   ['The Fishes of Porto Rico',241699,/The Fishes of Porto Rico · FMIB 38160[\s\S]*Original illustration[\s\S]*FishBase/],
   ['Serranus baldwini',184441,/Illustrated as Prionodes baldwini[\s\S]*FMIB 38135[\s\S]*FishBase/],
   ['Trapezia flavopunctata',1055080,/Iconographia Zoologica[\s\S]*University of Amsterdam collection[\s\S]*Catalogue of Life[\s\S]*World List of marine Brachyura/],
   ['Hypoplectrodes semicinctum',2939089,/Frank Edward Clarke[\s\S]*Te Papa painting and credits[\s\S]*FishBase/],
   ['Tauraco rossae',119412,/Originally described as Musophaga rossae/],
   ['Palawan Frogmouth',3149464,/GBIF name record/],
   ['Pomatomus saltatrix',94948,/Illustrated as Pomatomus saltatrix/]
  ]){
   await page.click('#close')
   await page.evaluate(term=>openMuseum(term),term)
   await page.click('.plateChoice[data-taxon="'+id+'"]')
   await page.waitForFunction(id=>current.id===id&&!loadingJourney,id)
   assert.deepEqual(await page.evaluate(()=>[form[6].kind,form[6].source]),['species',id])
   assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
   await page.click('#life')
   await page.waitForSelector('.studioMuseum .plateCredit')
   assert.match(await page.innerText('.studioMuseum .plateCredit'),source)
  }
  await page.click('#close')
  await page.evaluate(()=>{
   openMuseum('Duane Raver')
   panel.close()
   openMuseum('Flora Danica')
  })
  await page.waitForFunction(()=>document.querySelector('.plateArt')?.style.backgroundImage?.includes('url('))
  await page.fill('#plateQuery','cloudberry')
  await page.click('.plateChoice[data-taxon="57936"]')
  await page.waitForFunction(()=>current.id===57936&&!loadingJourney&&form[6].source===57936)
  assert.equal(await page.evaluate(()=>form[6].kind),'species')
  assert(await page.evaluate(()=>isMuseumSheet(form[1])))
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .inspectPrint')
  assert.match(await page.innerText('.studioMuseum .plateCredit'),/Royal Danish Library.*Public domain/)
  await page.click('.inspectPrint')
  await page.waitForSelector('.printTools button:enabled')
  assert.equal(await page.innerText('#printHeading'),'Cloudberry')
  assert(await page.evaluate(()=>{
   const img=document.querySelector('.printMedia img'),canvas=document.createElement('canvas')
   canvas.width=canvas.height=96
   const ctx=canvas.getContext('2d')
   ctx.drawImage(img,0,0,96,96)
   const data=ctx.getImageData(0,0,96,96).data
   let clear=0,solid=0
   for(let i=3;i<data.length;i+=4){
    if(data[i]<24)clear++
    if(data[i]>=128)solid++
   }
   const sameBackground=['.printMedia','#life','.studioViewport'].map(sel=>getComputedStyle(document.querySelector(sel)).backgroundImage)
   return clear>96*96*.4&&solid>100&&new Set(sameBackground).size===1&&sameBackground[0].includes('radial-gradient')
  }),'Cloudberry should use a transparent specimen in all three views')
  assert.match(await page.getAttribute('.printMedia img','alt'),/Rubus chamaemorus/)
  assert.match(await page.getAttribute('.printTools a','href'),/^https:\/\/kb-images\.kb\.dk\/.*!1600,1600/)
  await page.click('.printTools button')
  assert.equal(await page.getAttribute('.printTools button','aria-pressed'),'true')
  assert(await page.evaluate(()=>{const el=document.querySelector('.printMedia');return el.scrollHeight>el.clientHeight}))
  await page.click('.printHeading button')
  await page.waitForSelector('.printViewer',{state:'detached'})
  await page.click('#close')
  await page.evaluate(()=>openMuseum('Smithsonian'))
  await page.waitForSelector('.plateChoice')
  assert(await count()>=287)
  const [labels,books]=await page.evaluate(()=>{
   const pairs=[],sources=[]
   for(const plate of paintedCatalog()){
    const credit=plate.credit
    if(credit?.[0]!=='walcott')continue
    const details=museumCredit(credit)
    if(credit[6]){
     const {account,plate:number}=engravingInfo(credit)
     if(!details.includes(account)||!details.includes('plate '+number))throw Error('Wrong book '+plate.latin)
     sources.push(account)
    }
    if(!credit[2])continue
    const old=foldName(credit[2])
    const accepted=foldName(plate.latin)
    if(!matchesPlate(plate,old)||!matchesPlate(plate,accepted)||
       !details.includes(credit[2])||!details.includes('names:'+credit[3])||
       !details.includes('names:'+credit[5]))throw Error('Broken Walcott link for '+plate.latin)
    pairs.push(plate.id)
   }
   return [pairs,sources]
  })
  assert(new Set(labels).size>=51)
  assert.equal(new Set(books).size,books.length)
  assert(books.length>=138)
  assert(books.includes('https://archive.org/details/NorthAmericanwiVWalc/page/n30/mode/1up'))
  await page.fill('#plateQuery','')
  await page.selectOption('#plateGroup',{label:'Mary Vaux Walcott'})
  assert(await count()>=287)
  await page.fill('#plateQuery','Sanguinaria canadensis')
  await page.click('.plateChoice[data-taxon="3472"]')
  await page.waitForFunction(()=>current.id===3472&&!loadingJourney&&form[6].source===3472)
  assert.equal(await page.evaluate(()=>museumMedium(3472)),'Botanical watercolor')
  assert(await page.evaluate(()=>isMuseumSheet(form[1])))
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .inspectPrint')
  assert.match(await page.innerText('.studioMuseum .plateCredit'),/Mary Vaux Walcott.*Smithsonian American Art Museum.*CC0/)
  await page.click('.inspectPrint')
  await page.waitForSelector('.printTools button:enabled')
  assert.match(await page.getAttribute('.printMedia img','alt'),/Sanguinaria canadensis/)
  assert.equal(await page.getAttribute('.printHeading a','href'),'https://archive.org/details/NorthAmericanwiIIWalc/page/n56/mode/1up')
  assert(await page.evaluate(()=>{const box=document.querySelector('.printViewer')
   return box.scrollHeight<=box.clientHeight+1&&box.scrollWidth<=box.clientWidth+1
  }))
  assert.equal(await page.getAttribute('.printTools a','href'),'https://americanart.si.edu/collections/search/artwork/?id=25879')
  await page.click('.printHeading button')
  await page.waitForSelector('.printViewer',{state:'detached'})
  await page.click('#close')
  await page.evaluate(()=>openMuseum('Flora Batava'))
  await page.waitForSelector('.plateChoice')
  assert(await count()>=123)
  await page.fill('#plateQuery','Aethusa cynapium')
  await page.click('.plateChoice[data-taxon="40954"]')
  await page.waitForFunction(()=>current.id===40954&&!loadingJourney&&form[6].source===40954)
  assert.equal(await page.evaluate(()=>form[6].kind),'species')
  assert(await page.evaluate(()=>isMuseumSheet(form[1])))
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .inspectPrint')
  assert.match(await page.innerText('.studioMuseum .plateCredit'),/Flora Batava.*Public domain/)
  assert.equal(await page.getAttribute('.studioMuseum .plateCredit a:has-text("KB copy")','href'),
   'https://galerij.kb.nl/kb.html#/nl/florabatava01/page/39')
  await page.click('.inspectPrint')
  await page.waitForSelector('.printTools button:enabled')
  assert.match(await page.getAttribute('.printMedia img','alt'),/Aethusa cynapium/)
  assert.equal(await page.getAttribute('.printTools a','href'),'https://commons.wikimedia.org/?curid=18881050')
  await page.click('.printTools button')
  assert.equal(await page.getAttribute('.printTools button','aria-pressed'),'true')
  await page.click('.printHeading button')
  await page.waitForSelector('.printViewer',{state:'detached'})
  await page.click('#close')
  for(const [term,min] of [['Redouté',73],['Pierre-Joseph Redouté',73],['Les Liliacées',69],['Rawpixel',59]]){
   await page.evaluate(t=>openMuseum(t),term)
   await page.waitForSelector('.plateChoice')
   assert(await count()>=min,term)
  }
  assert.match(await page.innerText('#plateCredits'),/Rawpixel[\s\S]*CC BY-SA 4.0/)
  const older=await page.evaluate(()=>paintedCatalog().filter(p=>p.credit?.[0]==='lilies'&&p.credit[2])
   .map(p=>[p.id,matchesPlate(p,foldName(p.credit[2]))]))
  assert.ok(older.length>=42)
  for(const [id,found] of older)assert.ok(found,'Missing original plant name for '+id)
  const [raw,changed,original]=await page.evaluate(()=>[13485,1007750,214842].map(k=>museumCredit(museumPortraits[k][5])))
  for(const term of ['Rawpixel','75325702','licenses/by-sa/4.0/','533828-1','removed paper'])
   assert.ok(raw.includes(term),term)
  for(const term of ['Antholyza cunonia','435851-1','437395-1'])assert.ok(changed.includes(term),term)
  for(const term of ['Veltheimia abyssinica','14674391','543445-1','Public domain'])assert.ok(original.includes(term),term)
  assert.doesNotMatch(original,/Rawpixel|BY-SA/)
  await page.evaluate(()=>openMuseum('Kniphofia pumila'))
  await page.waitForSelector('.plateChoice')
  assert.doesNotMatch(await page.innerText('#plateCredits'),/Rawpixel|BY-SA/)
  assert.equal(await page.evaluate(()=>museumMedium(214842)),'Botanical print')
  await page.evaluate(()=>openMuseum('University of Amsterdam'))
  await page.waitForSelector('.plateChoice')
  assert(await count()>=91)
  const origins=await page.evaluate(()=>Array.from(new Set(paintedCatalog()
   .filter(p=>matchesPlate(p,'amsterdam')).map(p=>plateOrigin(p.credit)))).sort())
  assert.deepEqual(origins,['Amsterdam Lepidoptera','Iconographia Zoologica','Pieter Bleeker'])
  const wingCredit=await page.evaluate(()=>museumCredit(museumPortraits[301036][5]))
  for(const term of ['University of Amsterdam','Iconographia Zoologica','/species/synanthedon-formicaeformis/','Sesiidae'])
   assert.ok(wingCredit.includes(term),term)
  assert.equal(await page.evaluate(()=>museumMedium(469311)),'Zoological illustration')
  await page.evaluate(()=>openMuseum('Pieter Bleeker'))
  await page.waitForSelector('.plateChoice')
  assert(await count()>=35)
  const fishCredit=await page.evaluate(()=>museumCredit(museumPortraits[1405569][5]))
  assert.match(fishCredit,/Illustrated as <i>Muraena tile<\/i>/)
  for(const path of ['?curid=54964065','/item/201809','/taxon/3HVH6','/taxon/44L75','/10.48580/d37v.v36'])
   assert.ok(fishCredit.includes(path),path)
  assert.equal(await page.evaluate(()=>museumMedium(876624)),'Hand-colored print')
  assert.ok(!await page.evaluate(()=>matchesPlate(paintedCatalog().find(p=>p.id===1156122),foldName('Ophichthys polyophthalmus'))))
  await page.evaluate(()=>openMuseum('John Curtis'))
  await page.waitForSelector('.plateChoice')
  assert(await count()>=245)
  const spearWing=await page.evaluate(()=>engravingInfo(museumPortraits[92596][5]))
  assert.equal(spearWing.name,'John Curtis · Vol. 8, plate 761')
  assert.equal(spearWing.url,'https://commons.wikimedia.org/?curid=14786734')
  const uk=await page.evaluate(()=>museumCredit(museumPortraits[3692739][5]))
  assert.match(uk,/www\.ukmoths\.org\.uk\/species\/euclemensia-woodiella\//)
  await page.fill('#plateQuery','')
  await page.selectOption('#plateGroup',{label:'British Entomology'})
  await page.fill('#plateQuery','Empis borealis')
  await page.click('.plateChoice[data-taxon="1403661"]')
  await page.waitForFunction(()=>current.id===1403661&&!loadingJourney&&form[6].source===1403661)
  assert.equal(await page.evaluate(()=>museumMedium(1403661)),'Hand-colored engraving')
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .inspectPrint')
  const insectCredit=await page.innerText('.studioMuseum .plateCredit')
  assert.match(insectCredit,/John Curtis · Vol\. 1, plate 18/)
  assert.match(insectCredit,/Systema Dipterorum/)
  await page.click('.inspectPrint')
  await page.waitForSelector('.printTools button:enabled')
  assert.equal(await page.getAttribute('.printTools a','href'),'https://commons.wikimedia.org/?curid=10735824')
  assert.equal(await page.innerText('.printHeading .printLocator'),'Vol. 1, plate 18')
  assert.ok(await page.evaluate(()=>{
   const header=document.querySelector('.printHeading'),ref=header.querySelector('.printLocator')
   const text=document.createRange()
   text.selectNodeContents(ref)
   return text.getClientRects().length===1&&header.scrollWidth<=header.clientWidth+1
  }),'Plate number split across lines or outside the header')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.printViewer',{state:'detached'})
  await page.click('#close')
  await page.evaluate(()=>openMuseum('British shells'))
  await page.waitForSelector('.plateChoice')
  assert(await count()>=191)
  await page.fill('#plateQuery','')
  await page.selectOption('#plateGroup',{label:'Illustrated Index of British Shells'})
  assert(await count()>=191)
  await page.fill('#plateQuery','zebra mussel')
  await page.click('.plateChoice[data-taxon="45954"]')
  await page.waitForFunction(()=>current.id===45954&&!loadingJourney&&form[6].source===45954)
  assert.equal(await page.evaluate(()=>museumMedium(45954)),'Hand-colored engraving')
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .inspectPrint')
  const shellCredit=await page.innerText('.studioMuseum .plateCredit')
  assert.match(shellCredit,/Sowerby II · Plate 7, fig\. 5/)
  assert.match(shellCredit,/MolluscaBase/)
  await page.click('.inspectPrint')
  await page.waitForSelector('.printTools button:enabled')
  assert.equal(await page.getAttribute('.printTools a','href'),'https://commons.wikimedia.org/?curid=27213686')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.printViewer',{state:'detached'})
  await page.click('#close')
  await page.evaluate(()=>openMuseum('Ariadnaria borealis'))
  await page.click('.plateChoice[data-taxon="1676536"]')
  await page.waitForFunction(()=>current.id===1676536&&!loadingJourney&&form[6].source===1676536)
  await page.click('#life')
  await page.click('.studioMuseum .inspectPrint')
  await page.waitForSelector('.printTools button:enabled')
  const plateSize=()=>page.evaluate(()=>{
   const img=document.querySelector('.printMedia img'),media=img.parentNode
   return Math.max(img.clientWidth/media.clientWidth,img.clientHeight/media.clientHeight)
  })
  const small=await plateSize()
  assert(small>.4&&small<.94,'Small engravings should open at a legible size')
  await page.click('.printTools button')
  assert(await plateSize()>1.98)
  await page.click('.printTools button')
  assert.equal(await plateSize(),small)
  await page.keyboard.press('Escape')
  await page.waitForSelector('.printViewer',{state:'detached'})
  await page.click('#close')
  await page.evaluate(()=>openMuseum('FMIB'))
  await page.waitForSelector('.plateChoice')
  assert(await count()>=45)
  await page.fill('#plateQuery','Godeffroy')
  assert(await count()>=7)
  await page.fill('#plateQuery','')
  await page.selectOption('#plateGroup',{label:'John Gould'})
  assert(await page.locator('.plateChoice').count()>=12)
  const collectionCount=async()=>Number((await page.innerText('#plateStatus')).match(/of (\d+) plates/)[1])
  assert(await collectionCount()>=28)
  await page.selectOption('#plateGroup',{label:'The Macrolepidoptera of the World'})
  assert(await collectionCount()>=217)
  const butterfly=await page.evaluate(()=>[museumMedium(282395),museumCredit(museumPortraits[282395][5])])
  assert.equal(butterfly[0],'Entomological print')
  assert.match(butterfly[1],/plate 76/)
  assert.match(butterfly[1],/curid=8971134/)
  await page.selectOption('#plateGroup',{label:'Fauna Germanica'})
  assert(await collectionCount()>=433)
  const groundBeetles=await page.evaluate(()=>[293750,1588622,795083,245858,1588627].map(id=>museumCredit(museumPortraits[id][5])))
  for(const [j,fig] of ['5c','9a','10a','12a','13a'].entries()){
   assert.ok(groundBeetles[j].includes('plate 17, fig. '+fig))
   assert.match(groundBeetles[j],/curid=127506/)
  }
  const beetle=await page.evaluate(()=>[museumMedium(1587454),museumCredit(museumPortraits[1587454][5])])
  const waterBeetles=await page.evaluate(()=>paintedCatalog().filter(row=>row.names.includes(foldName('Rhantus bistriatus'))).map(row=>row.id))
  assert.deepEqual(waterBeetles,[624225])
  assert.equal(beetle[0],'Entomological print')
  assert.match(beetle[1],/plate 25, fig\. 6b/)
  assert.match(beetle[1],/curid=127643/)
  assert.match(beetle[1],/data\/taxon\/3577W/)
  await page.selectOption('#plateGroup',{label:'Giacomo Bresadola'})
  assert(await collectionCount()>=110)
  const print=await page.evaluate(()=>[museumMedium(176010),museumCredit(museumPortraits[176010][5])])
  assert.equal(print[0],'Mycological print')
  assert.match(print[1],/iconographia_lt\.asp\?pn=02_03_046/)
  assert.match(print[1],/data\/taxon\/58DKN/)
  assert.doesNotMatch(print[1],/FishBase|Kew/)
  for(const id of [173935,2836924,2836925]){
   const status=await page.evaluate(taxon=>museumPortraits[taxon][7],id)
   assert.equal(status,'Extinct')
  }
  const extinctWallaby=await page.evaluate(()=>[museumPortraits[3370453][7],museumMedium(3370453)])
  assert.deepEqual(extinctWallaby,['Extinct','Zoological illustration'])
  const treeRat=await page.evaluate(()=>museumCredit(museumPortraits[337228][5]))
  assert.match(treeRat,/www\.mammaldiversity\.org\/taxon\/1003227\//)
  assert.doesNotMatch(treeRat,/FishBase|Kew/)
  await page.selectOption('#plateGroup',{label:'Shore Fishes of the Hawaiian Islands'})
  assert(await collectionCount()>=21)
  await page.selectOption('#plateGroup',{label:'Fishes of Samoa'})
  assert(await collectionCount()>=9)
  assert.equal(await page.locator('.plateChoice[data-taxon="146145"]').count(),1)
  await page.click('#close')
  await page.evaluate(()=>openMuseum('Duane Raver'))
  await page.waitForSelector('.plateChoice')
  assert(await count()>=25)
  await page.fill('#plateQuery','')
  await page.selectOption('#plateGroup',{label:'Duane Raver'})
  assert(await count()>=25)
  await page.fill('#plateQuery','alligator gar')
  await page.click('.plateChoice[data-taxon="7917"]')
  await page.waitForFunction(()=>current.id===7917&&!loadingJourney&&form[6].source===7917)
  assert.equal(await page.evaluate(()=>form[6].kind),'species')
  assert(await page.evaluate(async()=>!!await morphSurfaceCache.load(form[1])))
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .inspectPrint')
  assert.match(await page.innerText('.studioMuseum .plateCredit'),/Duane Raver.*Public domain/)
  await page.click('.inspectPrint')
  await page.waitForSelector('.printTools button:enabled')
  assert.equal(await page.getAttribute('.printTools a','href'),'https://commons.wikimedia.org/?curid=24859406')
  await page.click('.printTools button')
  assert(await page.evaluate(()=>{
   const el=document.querySelector('.printMedia')
   return el.scrollWidth>el.clientWidth&&el.scrollWidth<el.clientWidth*2.1
  }))
  await page.keyboard.press('Escape')
  await page.waitForSelector('.printViewer',{state:'detached'})
  await page.click('#close')
  await page.evaluate(()=>openMuseum('Peanut'))
  await page.selectOption('#plateGroup',{label:'Köhler'})
  await page.click('.plateChoice[data-taxon="3818"]')
  await page.waitForFunction(()=>current.id===3818&&!loadingJourney&&form[6].source===3818)
  assert.equal(await page.evaluate(()=>form[6].kind),'species')
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .inspectPrint')
  assert.match(await page.innerText('.studioMuseum .plateCredit'),/Köhler.*Public domain/)
  assert(await page.locator('.studioMuseum .plateCredit a[href*="powo.science.kew.org"]').count())
  await page.click('#close')
  await page.evaluate(()=>openMuseum('James Bateman'))
  assert(await count()>=9)
  const orchid32=await page.evaluate(()=>museumCredit(museumPortraits[123106][5]))
  for(const term of ['Epidendrum erubescens','James Bateman · Plate 32','3527659','20936-2','91529-2','Earlier name'])
   assert.ok(orchid32.includes(term),term)
  await page.fill('#plateQuery','Epidendrum erubescens')
  await page.selectOption('#plateGroup',{label:'James Bateman'})
  assert.equal(await page.locator('.plateChoice[data-taxon="123106"]').count(),1)
  await page.click('#close')
  await page.evaluate(()=>openMuseum('Curtis'))
  assert(await count()>=1145)
  const earlierCurtis=await page.evaluate(()=>paintedCatalog()
   .filter(p=>p.credit?.[0]==='commons'&&plateSource(p.credit)==='curtis'&&p.credit[5])
   .map(p=>[p.id,matchesPlate(p,foldName(p.credit[2]))]))
  assert.ok(earlierCurtis.length>=12)
  for(const [id,found] of earlierCurtis)assert.ok(found,'Missing historical Curtis name for '+id)
  const hibiscus=await page.evaluate(()=>museumCredit(museumPortraits[183274][5]))
  for(const term of ['Hibiscus patersonius','Curtis’s Botanical Magazine','17241672','561145-1','560617-1','Earlier name'])
   assert.ok(hibiscus.includes(term),term)
  await page.fill('#plateQuery','Persian iris')
  await page.selectOption('#plateGroup',{label:'Curtis’s Botanical Magazine'})
  await page.click('.plateChoice[data-taxon="292548"]')
  await page.waitForFunction(()=>!loadingJourney&&form[6]?.source===292548)
  await page.click('#life')
  await page.waitForSelector('.studioMuseum .inspectPrint')
  assert.match(await page.innerText('.studioMuseum .plateCredit'),/Curtis’s Botanical Magazine · Vol. 1/)
  await enlarge('Iris persica')
  await page.click('#close')
  await page.evaluate(()=>openMuseum('Leopard gecko'))
  await page.click('.plateChoice[data-taxon="481883"]')
  await page.waitForFunction(()=>!loadingJourney&&form[6]?.source===481883)
  await page.click('#life')
  await enlarge('Eublepharis macularius','canvas')
  assert.deepEqual(errors,[])
  console.log(file,width,stats,'gallery, search, correct identity, tilt, offline access and historical labels passed')
  await context.close()
 }
}finally{await browser.close()}
