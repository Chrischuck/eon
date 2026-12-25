// Compile one pointer per supported branch, rather than a row per species.
// Rebuilding needs only the checked-in taxonomy, atlas and plate registry.
import {readFileSync,writeFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {paintingKey,paintingTile,readPaintings,notesPath,fieldNoteRow} from './museum-art.mjs'
import {taxonomy} from './taxonomy.mjs'
import {albums,albumIndex,readPacks,sha,nameLinks} from './museum-albums.mjs'
import {reviewedWalcott,walcottAccount} from './museum-walcott.mjs'
import {printLineage,reviewedMount,magazinePrint,reviewedFish,reviewedInsect} from './museum-commons.mjs'
import {printGroups} from './museum-batava.mjs'
import {historicGroups} from './museum-flora.mjs'

const read=file=>readFileSync(file,'utf8')
const upper=s=>s.charAt(0).toUpperCase()+s.slice(1)

// A reconstruction must never be the default for a living relative.
// Keep the human journey separate from automatic primate comparisons.
// The two contested Seychelles shell forms are illustrated for their own entries.
// The historical name Eresus cinnaberinus spans several species. Keep
// its composite illustration and the explanatory label together.
// Older catalogs list the black form of the katipō as a separate species.
const nameLabels=new Map([[175337,'Species complex'],[260500,'Black form']])
export const ownOnly=new Set([9606,174718,175474,...nameLabels.keys()])
// Keep the gallery, viewer and map in agreement without loading geography
// on each thumbnail. A historical record alone need not imply extinction.
const historyLabels=new Map()
for(const group of ['birds','mammals']){
 for(const line of read('assets/geography/former-'+group+'.tsv').trim().split('\n')){
  const [key,,source]=line.split('\t')
  ownOnly.add(+key)
  historyLabels.set(+key,source==='ioc'?'Historical records':'Extinct')
 }
}
for(const {id,status} of JSON.parse(read('assets/geography/studies.json'))){
 if(status==='EX'||status==='CR(PE)'||status==='historical')ownOnly.add(id)
 const label={EX:'Extinct',EW:'Extinct in the wild','CR(PE)':'Possibly extinct',historical:'Historical records'}[status]
 if(label)historyLabels.set(id,label)
}

// Explicit ties and broader examples. Each pair is checked against NCBI.
// Names, habitats, and perceived visual similarity never determine kinship.
const preferences=[
 [3379134,562],[1783272,1423],[2759,3039],[4751,5341],[33090,3055],[33208,252964],[33213,6359],
 [33317,6359],[2697495,6359],[1206795,6359],[6340,6359],[241806,3289],[8782,48849],
 [40674,9612],[2,562],[1239,1423],[201174,1902],[2157,2285],[1117,1178],[1224,562],[2763,2769],[554915,5775],
 [5878,5885],[2870,35122],[2836,35128],[4890,39407],[4892,4932],
 [7147,7370],[7399,7454],[7088,63976],[37572,13037],[6544,6579],[7705,2032702],
 [7625,7668],[6527,115943],[9721,9771],[9726,9739],[91561,9837],[9681,9694],
 [9688,9694],[9608,9612],[9443,9516],[9604,9598],[33554,9612],[904181,50047],
 [10066,10117],[9989,10117],[3745,74635],[4479,4577],[3803,3888],
 [5338,5341],[4210,4232],[7157,7160],[7458,7460],[9632,9644],
 [8509,8517],[8570,94885],[8560,36310],[8459,34903],[8487,50047],[8476,34903],[8465,8469],
 [7805,263686],[30483,263686],[6961,39274],[7041,49193],[7524,36150],[9850,9874],[9975,9986],
 [28725,56781],[9126,48849],[9214,435638],[6933,32264],[42241,2072580],
 [6893,45920],[32443,8168],[28738,69136],[730330,1387109],[6231,6239],[6157,79327],[6381,6398],[10190,10195],[6101,6131],
 [6142,6145],[215450,1051067],[7588,7604],[6658,35525],[6040,252964]
]
// These names describe the whole clade. They are search terms, never
// display names or evidence that an illustration depicts another species.
const cladeNames=new Map([
 [7777,['cartilaginous fishes','cartilaginous fish']],[119203,['sharks']],[117893,['rays']],[7858,['skates']],
 [117845,['panrays']],[7864,['chimaeras','ghost sharks']],[7745,['lampreys']],
 [7878,['lungfish','lungfishes']],[7894,['coelacanths']],[8808,['moa','moas']],
 [31031,['pufferfish','puffers','blowfish','blow fish','globefish']],[31034,['porcupinefish']],
 [6855,['scorpion','scorpions']],[6882,['deathstalkers']],[6893,['spiders']],[6935,['ticks']],
 [50622,['stonefly','stoneflies']],
 [6961,['odonates']],[2510002,['dragonfly','dragonflies']],[50488,['damselfly','damselflies']],
 [33367,['cicadas']],[30102,['leafhoppers']],[33366,['spittlebugs','froghoppers']],
 [33361,['planthoppers']],[38096,['lanternflies','lanternfly']],
 [6993,['orthopterans']],[7002,['grasshoppers']],
 [7147,['fly','flies','true fly','true flies']],[34680,['hoverfly','hoverflies']],
 [7157,['mosquito','mosquitoes']],[41829,['crane fly','crane flies']],
 [6933,[]],[7088,[]],[4751,['fungus']],
 [30001,['springtails']],[6752,['true crabs']],[6683,['decapods']],
 [6040,['sponges']],[6073,['cnidarians']],[6132,['octocorals']],[6157,['flatworms']],
 [6447,['mollusks','molluscs']],[6448,['gastropods']],[7553,['millipedes']],
 [8560,['geckos']],[8459,['turtles']],[8487,['tortoises']],[8570,['snakes']],
 [1294634,['crocodilians','crocodylians','crocodilia']],[8493,['crocodiles']],[1294637,['caimans']],
 [52185,['worm lizards','amphisbaenians']],[52187,['Mexican mole lizards']],[261508,['blind skinks']],
 [223784,['liolaemids']],[43602,['Madagascan iguanas']],[8536,['night lizards']],
 [8445,['caecilians']],[8293,['salamanders']],
 [8555,['monitor lizards']],[40248,['chameleons']],[66056,['skinks']],
 [30458,['owls']],[9223,['parrots']],[9231,['penguins']],[9242,['hummingbirds']],
 [57380,['hornbills']],[57381,['toucans']],[8937,['kingfishers']],
 [2778087,['island shrew','island shrews','West Indian shrew','West Indian island shrew']],
 [9632,['bears']],[9681,['cats']],[9397,['bats']],[9709,['seals']],
 [37572,['butterflies','butterfly']],[7041,['beetles']],[6638,['octopuses']],
 [4747,['orchids']],[9443,['primates']],[8342,['frogs']],[8292,['amphibians']]
])
const ranksText=['group','species','genus','family','order','class','phylum','kingdom','domain','subspecies','clade']

const groups=[[40674,'Mammals'],[8782,'Birds'],[8457,'Reptiles'],[8292,'Amphibians'],
  [7742,'Fishes'],[50557,'Insects'],[6854,'Arachnids'],[6447,'Mollusks'],[33208,'Other animals'],
  [33090,'Plants'],[4751,'Fungi'],[2,'Bacteria'],[2157,'Archaea'],[2759,'Other eukaryotes']]
export const museumCategory=ids=>groups.find(([key])=>ids.includes(key))?.[1]

export function compileMuseum({ranks,record,label,path}){
 const atlas=runInNewContext(read('form-rules.js')+'\n;namedArt')
 const portraits={},branches={},synonyms={},seen=new Set()
 // The World Spider Catalog's species LSIDs are separate from NCBI IDs.
 // These plates can be selected directly but never donated to an NCBI branch.
 const supplemental={}
 const mothNames=new Map()
 for(const row of read('assets/museum/moth-names.tsv').trim().split(/\r?\n/)){
  const [key,latin,common,...extra]=row.split('\t')
  const id=+key
  assert.ok(!extra.length&&/^\d+$/.test(key)&&ranks[id]===1&&!mothNames.has(id)&&
   label(id)===latin&&path(id).includes(7088)&&/^[A-Z][A-Za-z '’.-]{1,79}$/.test(common),
   'Inconsistent UKMoths name '+key)
  mothNames.set(id,common)
 }
 const otherNames=new Map()
 for(const line of read('assets/museum/aliases.tsv').trim().split(/\r?\n/)){
  const [key,...names]=line.split('\t')
  assert.match(key,paintingKey)
  const id=key.startsWith('wsc')?key:+key
  assert.ok(!otherNames.has(id)&&names.length&&names.every(n=>n&&n.length<=80&&!/[<>]/.test(n)),'Malformed name list '+key)
  otherNames.set(id,names)
 }
 // An accepted name can have a broader meaning than the selected one.
 // Share a Kew plate only for a reviewed name based on the same type.
 const sameType=new Map()
 for(const line of read('assets/geography/plant-names.tsv').trim().split(/\r?\n/)){
  const [old,former,,,ipni,accepted,,current,method]=line.split('\t')
  if(method==='homotypic')sameType.set(old,{ipni,former,accepted,current})
 }
 const kewPlates=new Map()
 for(const line of read('assets/museum/synonyms.tsv').trim().split(/\r?\n/)){
  const [old,former,key,accepted,source,context,...extra]=line.split('\t')
  assert.ok(!extra.length&&!synonyms[old]&&ranks[+old]===1&&label(+old)===former&&label(+key)===accepted,'Bad synonym '+old)
  const wattleSource='https://www.itis.gov/servlet/SingleRpt/SingleRpt?search_topic=TSN&search_value=1268610'
  const kewSource='https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:'
  if(source.startsWith(kewSource)){
   const pair=sameType.get(old)
   assert.ok(pair&&former===pair.former&&accepted===pair.accepted&&source===kewSource+pair.ipni&&context,
    'Check Kew species pair '+former)
   kewPlates.set(+key,pair.current)
  }else if(source!==wattleSource)assert.match(source,/^https:\/\/[a-zA-Z0-9.\-]+\/[a-zA-Z0-9.\/_\-]+(?:\?(?:spid|species)=\d+)?$/)
  if(context!==undefined)assert.ok(context.trim()&&context.length<=300&&!/[<>]/.test(context),'Bad name note '+old)
  // NCBI files the two names of the copper anole under different family
  // names. Keep the exception to the exact pair in the cited treatment.
  const copperAnole=+old===2919740&&+key===323579&&former==='Norops dariense'&&accepted==='Anolis cupreus'&&
   path(+old).includes(2024747)&&path(+key).includes(3843548)&&
   source==='https://reptile-database.reptarium.cz/Anolis/cupreus'&&!!context
  // The two wattle-eye genera share Platysteiridae, unranked here.
  // Accept the ITIS record only for this pair under that exact node.
  const wattleEye=+old===497058&&+key===3150343&&former==='Dyaphorophyia blissetti'&&accepted==='Platysteira blissetti'&&
   path(+old).includes(461255)&&path(+key).includes(461255)&&source===wattleSource&&!!context
  assert.ok(wattleEye||source!==wattleSource,'Wrong wattle-eye reference')
  assert.ok(copperAnole||wattleEye||path(+old).some(k=>ranks[k]===3&&path(+key).includes(k)),'Synonym outside family '+former)
  synonyms[old]=[+key,source,context||null,former]
  otherNames.set(+key,[...otherNames.get(+key)||[],former])
 }
 function add(id,tile,latin,display,credit){
  assert.ok(Number.isInteger(id)&&ranks[id]===1&&path(id).includes(131567),'Not a cellular species: '+id)
  assert.equal(label(id),latin,'Unexpected scientific name at '+id)
  assert.ok(!portraits[id]&&!seen.has(tile),'Duplicate species or painting: '+id+' / '+tile)
  assert.ok(display&&display.length<=80&&!/[<>]/.test(display),'Invalid name: '+id)
  seen.add(tile)
  const ids=path(id)
  const category=museumCategory(ids)
  assert.ok(category,'Missing gallery group for '+id)
  // The snapshot still calls the Sulawesi species the Travancore tortoise.
  // https://reptile-database.reptarium.cz/Indotestudo/travancorica
  const names=record(id).slice(1).filter(name=>id!==260613||name.toLowerCase()!=='travancore tortoise')
  names.push(...otherNames.get(id)||[])
  const family=ids.find(k=>ranks[k]===3)
  if(family)names.push(label(family))
  for(const key of ids)if(cladeNames.has(key))names.push(...cladeNames.get(key),label(key))
  // These common names describe the members left over after removing
  // a nested branch. Keep the scientific order searchable in its entirety.
  if(ids.includes(7088)&&!ids.includes(37572))names.push('moths')
  if(ids.includes(6933)&&!ids.includes(6935))names.push('mites')
  const terms=new Set([display.toLowerCase(),latin.toLowerCase()])
  const aliases=[]
  for(const name of names){
   const term=name?.toLowerCase()
   if(!term||terms.has(term))continue
   terms.add(term)
   aliases.push(name)
  }
  portraits[id]=[tile,latin,display,category]
  if(aliases.length||credit)portraits[id].push(aliases)
  if(credit)portraits[id].push(credit)
 }
 for(const [id,tile] of atlas){
  const [latin,common]=record(id)
  add(id,tile,latin,upper(common||otherNames.get(id)?.[0]||latin))
 }
 const paintings=readPaintings(),files=new Set(Object.keys(paintings))
 const localHashes=new Set(Object.values(paintings).map(b=>sha(Buffer.from(b,'base64'))))
 for(const row of read('assets/museum/plates.tsv').trim().split(/\r?\n/)){
  const [key,latin,display,...rest]=row.split('\t')
  assert.ok(!rest.length&&files.delete(key),'Missing image or malformed plate row: '+row)
  assert.match(key,paintingKey)
  if(key.startsWith('wsc')){
   const tile=paintingTile(key)
   assert.ok(!seen.has(tile)&&/^[A-Z][a-z]+ [a-z-]+$/.test(latin)&&display&&display.length<=80&&!/[<>]/.test(display),'Invalid WSC plate '+key)
   seen.add(tile)
   supplemental[key]=[tile,latin,display,'Arachnids',otherNames.get(key)||[]]
   continue
  }
  add(+key,paintingTile(key),latin,display)
 }
 assert.equal(files.size,0,'Unregistered plates: '+[...files].join(', '))
 let expected=0,found=0
 const linked=nameLinks()
 for(const album of albums)for(const row of albumIndex(album).values()){
  const {id,latin,display,slug,hash}=row
  assert.ok(!localHashes.has(hash),'Duplicate Eon artwork at '+id)
  const ids=path(id)
  const oldName=album==='flora'&&row.proof[3]==='nomenclator'
  const required={bird:8782,arcadia:2759,flora:oldName?2759:58023,
   batava:row.proof?.[3]==='authority'?2759:58023,commons:2759,walcott:58023,lilies:58023}[album]
  assert.ok(required?ids.includes(required):album==='sea'&&!ids.includes(8782)&&
   [33208,2763,2870,33090].some(k=>ids.includes(k)),'Outside collection '+latin)
  const credit=[album,slug],link=linked.get(id)
  if(album==='bird'){
   assert.ok(!ownOnly.has(id),'A living bird plate conflicts with a former distribution for '+latin)
   if(slug==='kauai-amakihi')assert.ok(id===570635&&link?.alternate==='Chlorodrepanis stejnegeri')
  }
  if(album==='commons'){
   const [,,family,,key,code]=row.proof
   assert.ok(!link&&ids.some(k=>ranks[k]===3&&label(k)===family),'Wrong print family for '+latin)
   assert.ok(printLineage(row,ids),'Wrong biological group for '+latin)
   const scan=slug.endsWith('-bleeker')?reviewedMount(row):null
   const magazine=magazinePrint(row),fish=reviewedFish(row),insect=reviewedInsect(row)
   // Historic identifications can be ambiguous outside a single sheet.
   // Include variant spellings in credits only, never in global name matching.
   const caption=slug.includes('-seitz-')?latin.split(' ')[1]:latin
   const original=insect&&insect.printed!==caption?insect.printed:fish&&fish.old!=='-'?fish.printed:magazine&&magazine.earlier!=='-'?magazine.earlier:scan&&scan.earlier!=='-'?scan.printed:
    {1162275:'Chaenobryttus gulosus',1664319:'Esox americanus americanus'}[slug.split('-')[0]]
   // Thomé's Allium acutangulum Schrad. has several homonyms. Preserve
   // the author from the checked caption in both the credit and the alias.
   const printed=original&&magazine?.author?original+' '+magazine.author:original
   credit.push(printed||null,key)
   if(code!=='-')credit.push(code)
   if(scan||magazine||fish||insect||slug.includes('-gould-')||slug.includes('-bresadola-')||slug.endsWith('-wings')){
    assert.ok(ids.some(k=>ranks[k]===2&&label(k)===latin.split(' ')[0]),'Wrong genus for '+latin)
   }
   if(magazine&&original){
    credit.push(null,magazine.old)
    otherNames.set(id,[...otherNames.get(id)||[],printed])
   }
   if(scan&&original){
    credit.push(scan.earlier)
    // The historical snake eel spelling is also the current name of a
    // swamp eel (3000920). Keep it in the credit only for that figure.
    if(original!=='Ophichthys polyophthalmus')otherNames.set(id,[...otherNames.get(id)||[],original])
   }
  }
  if(album==='lilies'){
   const [family,accepted,printed,earlier]=row.proof
   assert.ok(!link&&ids.some(k=>ranks[k]===3&&label(k)===family)&&
    ids.some(k=>ranks[k]===2&&label(k)===latin.split(' ')[0]),'Wrong Redouté family or genus for '+latin)
   credit.push(printed==='-'?null:printed,accepted)
   if(earlier!=='-'){
    credit.push(earlier)
    if(id===3804943)assert.ok(earlier==='535001-1'&&synonyms[81749]?.[0]===id&&synonyms[81749][3]===printed)
    else otherNames.set(id,[...otherNames.get(id)||[],printed])
   }
  }
  if(album==='walcott'){
   assert.ok(reviewedWalcott(row),'Unreviewed Smithsonian plate '+row.slug)
   const [printed,,family,method,key,code,,,printedKey]=row.proof
   assert.ok(!link&&ids.some(k=>ranks[k]===3&&label(k)===family)&&
    ids.some(k=>ranks[k]===2&&label(k)===latin.split(' ')[0]),'Wrong plant lineage for '+latin)
   if(method==='homotypic')otherNames.set(id,[...otherNames.get(id)||[],printed])
   credit.push(printed===latin?null:printed,key)
   if(code!=='-'||method==='homotypic')credit.push(code==='-'?null:code)
   if(method==='homotypic')credit.push(printedKey)
   const account=walcottAccount(row)
   if(account){
    while(credit.length<6)credit.push(null)
    credit.push(account)
   }
  }
  if(album==='batava'){
   const [indexed,title,family,method,key,code]=row.proof
   assert.ok(!link&&printGroups.some(k=>ids.includes(k))&&
    ids.some(k=>ranks[k]===3&&label(k)===family),'Wrong biological group for '+latin)
   assert.equal(method==='authority',!ids.includes(58023))
   credit.push(indexed===latin?null:indexed,method==='authority'?null:key,code==='-'?null:code)
   if(title!==latin)credit.push(title)
  }
  if(album==='flora'){
   const [catalogName,,family,method,key,code]=row.proof
   assert.ok(!link&&ids.some(k=>ranks[k]===3&&label(k)===family),'Wrong plant family for '+latin)
   if(method==='homotypic')otherNames.set(id,[...otherNames.get(id)||[],catalogName])
   if(oldName){
    assert.ok(historicGroups[row.proof[1]].some(k=>ids.includes(k)),'Wrong historical branch for '+latin)
    credit.push(null,null,null,row.proof[6])
   }else if(key!=='-'||code!=='-'){
    credit.push(catalogName===latin?null:catalogName,key==='-'?null:key)
    if(code!=='-')credit.push(code)
   }
  }
  if(link){
   assert.ok(link.album===album&&link.latin===latin,'Invalid collection name for '+id)
   if(latin!==link.alternate){
    otherNames.set(id,[...otherNames.get(id)||[],link.alternate])
    credit.push(link.alternate)
   }
   if(link.avibase){
    if(credit.length===2)credit.push(null)
    credit.push(link.accepted==='-'?link.protonym:link.accepted)
   }
   linked.delete(id)
  }
  const english=mothNames.get(id)
  if(english){
   assert.ok(album==='commons'&&(slug.includes('-insects-')||slug.endsWith('-wings'))&&credit.length===5)
   if(display!==latin)otherNames.set(id,[...otherNames.get(id)||[],english])
   credit.push(latin.toLowerCase().replace(' ','-'))
   mothNames.delete(id)
  }
  if(kewPlates.has(id)){
   const key=album==='lilies'?row.proof[1]:album==='commons'?row.proof[4]:null
   assert.equal(kewPlates.get(id),key,'Check Kew plate identity '+latin)
   kewPlates.delete(id)
  }
  add(id,10000000+id,latin,display===latin&&english||display,credit)
  expected++
 }
 assert.equal(kewPlates.size,0,'Missing plate for Kew synonym')
 assert.equal(mothNames.size,0,'Unmatched UKMoths name')
 assert.equal(linked.size,0,'Unlinked album names '+[...linked.keys()].join(', '))
 for(const {images} of readPacks())found+=Object.keys(images).length
 assert.equal(found,expected)
 for(const key of otherNames.keys())assert.ok(portraits[key]||supplemental[key],'Aliases for unregistered plate '+key)
 for(const [key,[target]] of Object.entries(synonyms))assert.ok(!portraits[key]&&portraits[target],'Synonym must resolve to one painted species '+key)
 for(const row of read(notesPath).trim().split(/\r?\n/)){
  const [id,note,source,form,...extra]=row.split('\t')
  assert.match(id,paintingKey)
  const plate=portraits[id]||supplemental[id]
  assert.ok(plate&&!plate[6]&&!extra.length&&note,'Invalid field note '+id)
  fieldNoteRow({id,fieldNote:note,reference:source,form})
  plate[4]??=[]
  plate[5]??=null
  plate[6]=[note,source]
  // Describe the individual shown, even if a different form led to this
  // search. The optional label shares the UI slot used by historic records.
  if(form!==undefined){
   assert.ok(!historyLabels.has(+id)&&!nameLabels.has(+id)&&!plate[7],'Conflicting specimen label '+id)
   plate[7]=form
  }
 }
 function put(node,source){
  assert.ok(portraits[source]&&!ownOnly.has(source)&&path(source).slice(1).includes(node),'Invalid donor '+source+' for '+node)
  // Unranked nodes below genus, family or order still identify closer kin.
  // Report the shared formal rank and retain the precise branch for selection.
  const rankNode=path(node).find(k=>ranks[k]>=2&&ranks[k]<=4)??node
  const rank=ranksText[ranks[rankNode]]
  const group=label(rankNode)
  assert.ok(group&&rank&&rank!=='species'&&rank!=='subspecies','Invalid shared taxon '+node)
  branches[node]=[source,rank,group]
  if(rankNode!==node)branches[node].push(label(node))
 }
 // Never cross the root of a domain. The closest usable branch wins even
 // when it lies between ranks. On a tie preserve Eon's original examples
 // before imported collections, then use the lowest eligible taxon ID.
 const priority=key=>portraits[key][5]?2:portraits[key][0]>=10000000?1:0
 for(const key of Object.keys(portraits).sort((a,b)=>priority(a)-priority(b)||a-b)){
  const id=+key
  if(ownOnly.has(id))continue
  for(const node of path(id).slice(1)){
   if(node===131567)break
   if(!branches[node]&&ranks[node]!==1&&ranks[node]!==9)put(node,id)
  }
 }
 for(const [id,source] of preferences)put(id,source)
 // Group words filter by the exact scientific branch in the gallery.
 // This prevents a search for "scorpion" from including scorpionfish.
 const clades={}
 for(const [node,words] of cladeNames){
  const group=label(node).toLowerCase()
  for(const word of [...words,group]){
   const term=word.replaceAll(' ','')
   clades[term]=group
   if(words.includes(word)&&term.endsWith('s')&&!/(?:ies|oes|us)$/.test(term))clades[term.slice(0,-1)]=group
  }
 }
 clades.octopus=clades.octopuses
 clades.moth=clades.moths='moths'
 clades.mite=clades.mites='mites'
 // Lichenization occurs in multiple fungal lineages. Only explicit
 // species tags in aliases.tsv qualify, including those called mosses.
 clades.lichen=clades.lichens='lichens'
 Object.assign(portraits,supplemental)
 for(const [id,label] of nameLabels)if(portraits[id]){
  assert.ok(portraits[id][6]&&!historyLabels.has(id),'A disputed name needs its own field note '+id)
  portraits[id][7]=label
 }
 for(const [id,label] of historyLabels)if(portraits[id])portraits[id][7]=label
 // A shared painting carries the status into both the gallery and viewer.
 for(const [id,[target]] of Object.entries(synonyms)){
  assert.equal(historyLabels.get(+id),historyLabels.get(target),'Different historical status for linked names '+id)
 }
 return '// Generated by node tools/museum-index.mjs from the packaged NCBI taxonomy and plate registry.\n'+
  'const museumClades='+JSON.stringify(clades)+'\nconst museumPortraits='+JSON.stringify(portraits)+'\nconst museumBranches='+JSON.stringify(branches)+'\nconst museumSynonyms='+JSON.stringify(synonyms)+'\n'
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const content=compileMuseum(taxonomy())
 writeFileSync('museum-index.js',content)
 console.log('Museum index:',Buffer.byteLength(content),'bytes')
}
