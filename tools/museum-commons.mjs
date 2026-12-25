// Each item retains its original file identifier and the name evidence
// used for the taxonomic join. No remote code or image URLs enter the app.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {outlines} from './museum-outlines.mjs'
import {beetleSettings,strokeGuide,wingMark} from './museum-beetles.mjs'

const plantRights=['PD-old-100-expired','PD-old-95-expired','PD-old-90-expired','PD-old-80-expired',
 'PD-old-70-expired','PD-scan (PD-old-auto-expired)','PD-Art (PD-old-auto-expired)','PD Old']
const plantarumTitle="Plantarum indigenarum et exoticarum icones ad vivum coloratae, oder, Sammlung nach der Natur gemalter Abbildungen inn- und ausländlischer Pflanzen, für Liebhaber und Beflissene der Botanik"
const fishRights=['PD US FWS','PD US Government','PD US NOAA','PD-author']
// The split of Florida bass and largemouth bass changed the application
// of the name. The older illustration does not distinguish those concepts.
// https://myfwc.com/news/all-news/florida-bass-224/
// The Rubus plate also shows a second species with its own designation.
const unresolved=new Set(['Micropterus salmoides','Rubus fruticosus'])
// The same Curtis engraving of Pleurothallis picta was assigned to two
// different Acianthera species. Both source pages remain outside the atlas.
// Other ambiguous historical determinations need independent confirmation.
const heldPages=new Map([
 [42654827,'flowering stems cover a large earthenware pot'],
 [42654462,'left leaf clipped by the scan'],
 [42632046,'half the root mass outside the engraving'],
 [28967760,'oak leaf clipped by the frame'],
 [28991381,'leaves cropped on both sides of the frame'],
 [55115913,'uncolored study crosses the flowering branch'],
 [8931500,'flower tips cut off on both edges of the scan'],
 [8931442,'overlapping bulb, leaf and inflorescence sections'],
 [2406749,'monochrome print only'],[43120129,'separate growth stages on overlapping vines'],
 // The two scans use one engraving with different accepted names.
 [9530345,'conflicting Alyssum identification'],[42714405,'conflicting Alyssum identification'],
 [9554769,'blossoms at edge of crop'],[9554770,'flower head cut off at top of sheet'],
 // The same plate was assigned to two different magnolias.
 [5744572,'conflicting magnolia identification'],[925197,'conflicting magnolia identification'],
 [5744568,'conflicting magnolia identification'],
 // These sheets show a frond segment and a separate black and white study.
 [6593150,'frond segment only'],[1605466,'frond segment only'],[6593166,'frond segment only'],
 [2957944,'conflicting orchid identification'],[8751840,'conflicting orchid identification'],
 [43020826,'fruit sections without the parent plant'],
 [8782112,'caption reports a historical misidentification'],
 [37526332,'historical homonym needs review'],
 [10866938,'verify the corrected determination in volume 110'],
 [9444961,'verify the corrected determination in volume 104'],
 // The chamber and inflorescence on the first plate are shown in pieces.
 // The two Curcuma plates truncate their leaves at the engraved border.
 [6607951,'sectioned inflorescence'],[10567471,'cropped foliage'],[10572898,'cropped foliage'],
 // Caps cropped at the left or right edge, or covered by a section.
 [20026073,'incomplete milkcap'],[20043718,'incomplete milkcap'],
 [20048352,'incomplete milkcap'],[20208831,'incomplete brittlegill'],
 [41709016,'figures too small to isolate'],
 [41711845,'unresolved identification of a river shark'],
 [41725815,'Australian species on a Japanese collection sheet'],
 [41733162,'review the Japanese sawtail identification'],
 [41736022,'different species named in the title and catalog caption']
])
// Each mounted clipping needs visual review. Different figures can sit
// on the same page, with manuscript text touching a leg or an antenna.
// Pin the exact page, taxon and reviewed JPEG used by the cutout.
const mountedPrints=new Map([
 [55444692,['Pirimela denticulata','c4c986855670e4044506aa524ac2d221f9424b88b21d7788506bdfb8a1cca3a8']],
 [55444798,['Acanthonyx lunulatus','64fe4c697cd37f981b29e07ec319ba1e161160f766bd4cd9d1d05bbf8dbdd3fe']],
 [55444805,['Aethra scruposa','be99acd21bca848e7a2762a4d7822a55e8a7f6d70650edead36b1be5747ac617']],
 [55444806,['Pisa armata','a328179654f7af6303afb5dcbda802848145b1cc2d97caaca43fdafc7257f651']],
 [55444950,['Calappa granulata','5d863ec45530c3a6762661db92d6ec2bcd97ee84a53a6d61311ea19c00ea354b']],
 [55678854,['Domecia hispida','dbd219b0de1a2679caf49e47d8969d232a601181eff1de5aa9a790f2049dc4ec']],
 [55678856,['Trapezia flavopunctata','e103f398fa4860007d3a1060adb2bfc1c8a3a8cc84fcfa67c2c9847e609858ed']],
 [55679570,['Doclea ovis','3330db210c970115e1c542525c1e2d68d1b5c2514e6c959c054e50c017b0a3a1']]
])
export function clippingDigest(slug){
 const entry=mountedPrints.get(Number(slug.split('-')[0]))
 assert.ok(slug.endsWith('-amsterdam')&&entry,'Unreviewed mounted print '+slug)
 return entry[1]
}
const binomial=/^[A-Z][a-z]+ [a-z][a-z-]+$/
// Several separately identified adults or shells can share one scan.
export function commonsFigureKey(slug){
 return /-(shells|reitter|jacobson|seitz)-/.test(slug)?slug:slug.split('-')[0]
}
export function commonsSlug(slug){
 const match=/^([1-9]\d{2,9})-(raver|clarke|seitz-[12359]-[1-9]\d{0,2}-[a-z]{2,32}|jacobson-[1-9]\d?-[1-9]\d?|reitter-[1-5]-[1-9]\d{0,2}-[1-9]\d?[a-z]?|bresadola-(?:[1-9]|1[0-6])-[1-9]\d{0,2}-\d{3}(?:-[1-9])?|gould-[1-3]-[1-9]\d?|(?:porto-38|hawaii-42|samoa-39)\d{3}|godeffroy-(?:[1-9]\d{1,2}[a-d]?|[a-z]{3,30})|kawahara|amsterdam|bleeker|wings|cooke|sylva|orchidalbum-(?:[1-9]|1[01])-[1-9]\d{0,2}|bateman-(?:[1-9]|[1-3]\d|40)|lindenia-189[2-6]|plantarum-[1-6]|sowerby|insects-[1-8]-[1-9]\d{0,2}[ab]?|shells-(?:[1-9]|1\d|2[0-4])-(?:[1-9]|[1-3]\d|4[0-8])|edwards-(?:1[5-9]|2\d|3[0-3])|hartinger|blanco|japonica|masclef|wallich|thome(?:-[1-9]\d{0,2}(?:-[ab])?)?|kohler|lindman|curtis-([1-9]|[1-9]\d|1[0-3]\d|14[0-6]))$/.exec(slug)
 assert.ok(match,'Unrecognized collection record '+slug)
 assert.ok(!heldPages.has(+match[1]),'Held for review '+slug)
 return match[2]
}
// A numbered sheet can contain several species, duplicates of the same
// species, sex differences, larvae and uncolored anatomical diagrams.
const beetleScans=new Map(),butterflyScans=new Map()
// A caption can use a modern name for a plate with an older inscription.
// Resolve only that one sheet. A held label must never acquire a crop.
const inscriptions=new Map()
for(const line of fs.readFileSync(new URL('./seitz-inscriptions.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)){
 const [slug,label,status,...extra]=line.split('\t')
 assert.ok(!extra.length&&!inscriptions.has(slug)&&/^seitz-/.test(commonsSlug(slug)))
 assert.ok(/^[a-z]{2,32}$/.test(label)&&!slug.endsWith('-'+label))
 assert.ok(status==='approved'||status==='hold')
 inscriptions.set(slug,status==='approved'?label:null)
}
const butterflySources=new Set([1046,55353,55434,185410,219318])
const beetleSources=new Set([1027,1032,1039,1146,1166,1190,1204,2144,307245])
const jacobsonCaptions=new Map()
for(const line of fs.readFileSync(new URL('./jacobson-captions.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)){
 const [slug,printed,status,...rest]=line.split('\t')
 assert.ok(!rest.length&&commonsSlug(slug).startsWith('jacobson-')&&!jacobsonCaptions.has(slug)&&binomial.test(printed))
 assert.ok(status===undefined||status==='hold','Unrecognized figure status '+slug)
 jacobsonCaptions.set(slug,status==='hold'?null:printed)
}
for(const [collection,records,publishers] of [
 ['reitter',beetleScans,beetleSources],
 ['jacobson',beetleScans,beetleSources],
 ['seitz',butterflyScans,butterflySources]
]){
 const wings=collection==='seitz'
 const file=new URL('./'+collection+'-reviewed.tsv',import.meta.url)
 const ids=new Set(),locations=new Set(),pages=new Map(),figures=new Set()
 for(const line of fs.readFileSync(file,'utf8').trimEnd().split(/\r?\n/)){
  const [id,slug,latin,family,key,basis,rights,original,width,height,title,code,printed,
   x,y,w,h,profile,...extra]=line.split('\t')
  const book=commonsSlug(slug),[page]=slug.split('-')
  const place=[original,x,y,w,h].join(',')
  assert.ok(!extra.length&&book.startsWith(collection+'-')&&!ids.has(id)&&!locations.has(place)&&!figures.has(book))
  assert.match(id,/^[1-9]\d{0,9}$/)
  assert.match(original,/^[a-f0-9]{40}$/)
  if(collection==='jacobson'){
   assert.equal(printed,jacobsonCaptions.get(slug),'Check caption for '+slug)
   assert.equal(printed,latin)
   assert.equal(title,'Georgiy Jacobson - Beetles Russia and Western Europe - plate '+book.split('-')[1].padStart(2,'0')+'.jpg')
   assert.ok(+width>=1500&&+height>=1800&&['PD Old','PD-Art (PD-old-70)'].includes(rights))
  }else if(wings){
   const epithet=latin.split(' ')[1]
   assert.equal(epithet,book.split('-')[3])
   assert.equal(printed,inscriptions.has(slug)?inscriptions.get(slug):epithet,'Check inscription for '+slug)
   if(book.startsWith('seitz-9-')){
    const printedNumber=/^Seitz9FaunaIndoAustralicaPlate(\d{2,3})(?: - [A-Za-z]+)?\.(?:jpg|JPG)$/.exec(title)
    assert.ok(printedNumber&&+printedNumber[1]===+book.split('-')[2]&&+printedNumber[1]<=177)
    assert.ok(['PD-old-70-expired','PD Old'].includes(rights))
   }else{
    assert.equal(rights,'PD Old')
    assert.ok(title.endsWith('.jpg'))
   }
   assert.ok(+width>=1500)
  }else assert.match(printed,/^[A-Z][a-z]+ (?:[1-9]\d?)?[a-zäöü-]+(?: [a-z]+)?$/)
  assert.ok(binomial.test(latin)&&/^[A-Z][a-z]+idae$/.test(family)&&/^col-[A-Z0-9]{2,12}$/.test(key))
  assert.ok(String(+code)===code&&publishers.has(+code)&&basis==='caption')
  if(collection==='reitter')assert.ok(['PD Old','PD-old-100-expired','Author died more than 70 years ago public domain images'].includes(rights))
  assert.ok(/\.(jpg|png)$/i.test(title))
  assert.ok([width,height,x,y,w,h].every(v=>/^(0|[1-9]\d{0,3})$/.test(v)))
  assert.ok(+width>=820&&+height>=1150&&+width<=4000&&+height<=5500&&+w>=100&&+h>=130)
  assert.ok(+x+ +w<=+width&&+y+ +h<=+height)
  const crop=JSON.parse(profile)
  assert.ok(Array.isArray(crop)&&crop.length>=2&&crop.length<=(wings?24:14))
  const [level,gap,...cuts]=crop
  assert.ok(Number.isInteger(level)&&level>=(wings?10:15)&&level<=100&&[1,2,3].includes(gap))
  if(wings&&cuts[0]==='shaded')cuts.shift()
  else if(cuts[0]==='open')cuts.shift()
  for(const cut of cuts){
   assert.ok(Array.isArray(cut))
   if(cut[0]==='stroke'){
    strokeGuide(cut)
   }else if(cut[0]==='wing'){
    assert.ok(wings)
    wingMark(cut)
   }else if(cut[0]==='antennae'){
    assert.ok(wings&&cut.length===7&&cut.slice(1).every(n=>Number.isFinite(n)&&n>0&&n<1))
   }else if(cut.length===4){
    assert.ok(cut.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
    assert.ok(cut[0]!==cut[2]||cut[1]!==cut[3])
   }else{
    assert.ok(cut.length===2||cut.length===3&&cut[2]==='gap')
    assert.ok(cut.slice(0,2).every(v=>Number.isFinite(v)&&v>0&&v<1))
   }
  }
  const sheet=[original,width,height,title,rights,book.split('-').slice(1,-1).join('-')]
  if(pages.has(page))assert.deepEqual(pages.get(page),sheet)
  pages.set(page,sheet)
  const proof=[latin,title,family,basis,key,code,rights,original]
  const box={left:+x,top:+y,width:+w,height:+h}
  records.set(slug,{id:+id,proof,printed,width:+width,height:+height,box})
  beetleSettings.set(slug,crop)
  ids.add(id);locations.add(place);figures.add(book)
 }
}
export function reviewedInsect(row){
 const wings=row.slug.includes('-seitz-')
 if(!wings&&!/-(reitter|jacobson)-/.test(row.slug))return null
 const scan=(wings?butterflyScans:beetleScans).get(row.slug)
 assert.ok(scan&&row.id===scan.id&&row.latin===scan.proof[0],'Unverified insect '+row.slug)
 assert.deepEqual(row.proof,scan.proof,'Changed insect print '+row.slug)
 return scan
}

// Require the approved photograph of the page and the matching guide
// before extracting an individual from an illustrated scene or sheet.
function readOutlines(name,collection){
 const records=new Map(),ids=new Set(),sheets=new Set()
 const file=new URL('./'+name+'-reviewed.tsv',import.meta.url)
 const fungus=collection==='bresadola'
 for(const line of fs.readFileSync(file,'utf8').trimEnd().split(/\r?\n/)){
  const [id,slug,latin,family,key,basis,rights,original,width,height,title,...extra]=line.split('\t')
  const book=commonsSlug(slug)
  const [,volume,plate,leaf,part='0']=book.split('-')
  const sheet=fungus?volume+'-'+plate+'-'+part:book
  assert.ok(!extra.length&&book.startsWith(collection+'-')&&!ids.has(id)&&!sheets.has(sheet))
  assert.ok(outlines.has(slug)&&binomial.test(latin))
  assert.match(id,/^[1-9]\d{0,9}$/)
  assert.match(original,/^[a-f0-9]{40}$/)
  assert.ok([width,height].every(n=>/^[1-9]\d{2,3}$/.test(n)&&+n>=(fungus?500:300)&&+n<=4096))
  if(fungus){
   assert.ok(+leaf>0&&+leaf<200)
   assert.equal(+volume,Math.ceil(+plate/50))
   assert.match(key,/^col-[A-Z0-9]{2,12}$/)
   assert.match(family,/^[A-Z][a-z]+aceae$/)
   assert.equal(basis,'both')
   assert.match(rights,/^Author died more than [89]0 years ago public domain images$/)
   assert.match(title,/\.png$/)
  }else{
   assert.ok(['both','caption'].includes(basis))
   assert.match(key,/^mdd-[1-9]\d{6}$/)
   assert.match(family,/^[A-Z][a-z]+idae$/)
   assert.ok(['PD-old-100-expired','Author died more than 100 years ago public domain images'].includes(rights))
   assert.match(title,/\.jpg$/i)
  }
  const proof=[latin,title,family,basis,key,fungus?'2073':'-',rights,original]
  records.set(slug,{id:+id,proof,width:+width,height:+height})
  ids.add(id);sheets.add(sheet)
 }
 return records
}
const mammalScans=readOutlines('mammals','gould')
const fungusScans=readOutlines('bresadola','bresadola')
function checkedOutline(row,scans,collection){
 const scan=scans.get(row.slug)
 assert.ok(scan&&row.id===scan.id&&row.latin===scan.proof[0],'Unverified '+collection+' '+row.slug)
 assert.deepEqual(row.proof,scan.proof,'Changed '+collection+' print '+row.slug)
 return {width:scan.width,height:scan.height}
}
export function reviewedMammal(row){
 return row.slug.includes('-gould-')?checkedOutline(row,mammalScans,'mammal'):null
}
export function reviewedFungus(row){
 return row.slug.includes('-bresadola-')?checkedOutline(row,fungusScans,'fungus'):null
}

// Each illustration was checked against the fish named in the scan. The
// caption and FishBase synonym may differ from the accepted binomial.
const fishScans=new Map(),fishIDs=new Set()
for(const line of fs.readFileSync(new URL('./fishes-reviewed.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)){
 const [id,slug,latin,family,key,printed,old,basis,rights,original,width,height,x,y,w,h,title,...extra]=line.split('\t')
 const book=commonsSlug(slug)
 assert.ok(!extra.length&&!fishScans.has(slug)&&!fishIDs.has(id))
 assert.ok(binomial.test(latin)&&binomial.test(printed))
 assert.match(family,/^[A-Z][a-z]+idae$/)
 assert.match(id,/^[1-9]\d{0,9}$/)
 assert.match(key,/^[1-9]\d{0,6}$/)
 assert.match(original,/^[a-f0-9]{40}$/)
 assert.ok([width,height,x,y,w,h].every(v=>/^(0|[1-9]\d{0,3})$/.test(v)))
 assert.ok(+width<=4096&&+height<=4096&&+w>=240&&+h>=110&&+x+ +w<=+width&&+y+ +h<=+height)
 if(printed===latin)assert.equal(old,'-')
 else assert.match(old,/^[1-9]\d{0,7}$/)
 assert.equal(basis,printed===latin?'both':'synonym')
 const locator=book.split('-')[1]
 if(book.startsWith('godeffroy-')){
  if(/^\d/.test(locator)){
   const sheet=/^JournalMuseumGodo?effroyHeft[IVX]+FischederSudseeHeft[IVX0-9]+Taf(\d+)\.jpg$/.exec(title)
   assert.ok(sheet&&sheet[1]===locator.replace(/[a-d]$/,'')&&['PD Old','PD-old-70-expired'].includes(rights))
  }else{
   assert.ok(rights==='PD-scan (PD-old-70)'&&printed===latin&&locator===latin.split(' ')[1])
   assert.ok(title===latin+'.jpg'||title===latin+'1.jpg')
   assert.deepEqual([x,y,w,h],['0','0',width,height])
  }
 }else{
  assert.ok(/^(porto|hawaii|samoa)-/.test(book)&&rights==='PD-UWASH-FMIB')
  assert.ok(title.startsWith('FMIB '+locator+' '+printed+' ')&&title.endsWith('.jpeg'))
  assert.deepEqual([x,y,w,h],['0','0',width,height])
 }
 const proof=[latin,title,family,basis,key,'-',rights,original]
 const box={left:+x,top:+y,width:+w,height:+h}
 fishScans.set(slug,{id:+id,proof,printed,old,width:+width,height:+height,box})
 fishIDs.add(id)
}
export function reviewedFish(row){
 if(!/-(porto|hawaii|samoa|godeffroy)-/.test(row.slug))return null
 const scan=fishScans.get(row.slug)
 assert.ok(scan&&row.id===scan.id&&row.latin===scan.proof[0],'Unverified fish '+row.slug)
 assert.deepEqual(row.proof,scan.proof,'Changed fish print '+row.slug)
 const {printed,old,width,height,box}=scan
 return {printed,old,width,height,box:{...box}}
}

// Reviewed botanical sheets bind their source, rights, names and exact scan.
// Keep both Kew identifiers together with the approved reproduction.
const thomeFigures=new Map()
for(const line of fs.readFileSync(new URL('./thome-figures.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)){
 const [slug,latin,caption,author,...extra]=line.split('\t')
 assert.ok(commonsSlug(slug).startsWith('thome-')&&!thomeFigures.has(slug))
 assert.ok(binomial.test(latin)&&binomial.test(caption)&&author&&!extra.length)
 thomeFigures.set(slug,{latin,caption,author})
}
const magazineRights=['PD-Art (PD-old-70)','PD-Art (PD-old-100)']
const magazineScans=new Map(),magazineIDs=new Set()
function validateMagazine({id,slug,latin,family,key,earlier,old,basis,rights,original,width,title}){
 assert.ok([latin,family,key,earlier,old,basis,rights,original,title].every(v=>typeof v==='string'&&!/[\t\r\n]/.test(v)))
 const book=commonsSlug(slug)
 assert.ok(title)
 const orchid=book.startsWith('orchidalbum-')
 const thome=book.startsWith('thome-')
 if(thome){
  const figure=thomeFigures.get(slug)
  assert.ok(figure&&figure.latin===latin&&figure.caption===(earlier==='-'?latin:earlier),'Wrong Thomé figure '+slug)
  assert.ok(/^Illustration .+[.]jpg$/.test(title)&&basis==='caption')
  assert.equal(rights,'PD-old-100-expired')
  assert.ok(/^\d{4}$/.test(width)&&+width>=1280&&+width<=2048)
 }else if(orchid){
  const [,v,n]=book.split('-')
  const year=[1882,1883,1884,1885,1886,1887,1888,1889,1891,1893,1897][+v-1]
  assert.ok(+n>48*(+v-1)&&+n<=48*v)
  assert.equal(title,'R. Warner & B.S. Williams - The Orchid Album - volume '+v.padStart(2,'0')+' - plate '+n.padStart(3,'0')+' ('+year+').jpg')
  assert.equal(family,'Orchidaceae')
  assert.equal(rights,'PD-scan (PD-old-70-expired)')
  assert.equal(basis,'caption')
  assert.ok(+width===1280||+width===500)
 }else if(book.startsWith('bateman-')){
  assert.equal(family,'Orchidaceae')
  assert.equal(rights,'PD-Art (PD-old-70)')
  assert.ok(basis==='both'&&title.startsWith(latin)&&/\.jpg$/i.test(title))
  assert.ok(+width===500||+width===1280)
 }else assert.ok(book.startsWith('curtis-'))
 assert.ok(/^[1-9]\d{0,9}$/.test(id)&&binomial.test(latin))
 assert.match(family,/^[A-Z][a-z]+aceae$/)
 assert.match(key,/^\d+-\d+$/)
 if(earlier==='-')assert.equal(old,'-')
 else assert.ok(binomial.test(earlier)&&earlier!==latin&&/^\d+-\d+$/.test(old)&&old!==key)
 if(!orchid&&!thome)assert.ok(magazineRights.includes(rights)&&['title','caption','both'].includes(basis))
 assert.match(original,/^[a-f0-9]{40}$/)
 if(!thome)assert.ok(/^\d{3,4}$/.test(width)&&(+width===1280||+width>=270&&+width<=500))
 return [latin,title,family,basis,key,'-',rights,original]
}
for(const line of fs.readFileSync(new URL('./magazine-reviewed.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)){
 const [id,slug,latin,family,key,earlier,old,basis,rights,original,width,digest,title,...extra]=line.split('\t')
 const proof=validateMagazine({id,slug,latin,family,key,earlier,old,basis,rights,original,width,title})
 assert.ok(!extra.length&&!magazineScans.has(slug)&&!magazineIDs.has(id))
 assert.match(digest,/^[a-f0-9]{64}$/)
 magazineScans.set(slug,{id:+id,proof,earlier,old,width:+width,digest})
 magazineIDs.add(id)
}
export function magazinePrint(row){
 const scan=magazineScans.get(row.slug)
 if(!scan&&!/-(bateman|orchidalbum|thome)-/.test(row.slug)&&!(row.slug.includes('-curtis-')&&magazineRights.includes(row.proof[6])))return null
 assert.ok(scan&&row.id===scan.id&&row.latin===scan.proof[0],'Unverified botanical print '+row.slug)
 assert.deepEqual(row.proof,scan.proof,'Changed botanical print '+row.slug)
 const {earlier,old,width,digest}=scan
 const figure=thomeFigures.get(row.slug)
 return figure?{earlier,old,width,digest,author:figure.author}:{earlier,old,width,digest}
}

// Bind each reviewed crop to the original scan, species and checklist entry.
// Different Sowerby figures can share a sheet. Each Curtis plate contributes
// just one insect, even when there are several life stages or views.
const figures=new Map(),taxa=new Set(),sheets=new Map(),regions=new Set()
function reviewFigures(file,collection){
 const shell=collection==='shells',fish=collection==='bleeker',mounted=fish||collection==='wings'
 for(const line of fs.readFileSync(new URL(file,import.meta.url),'utf8').trimEnd().split(/\r?\n/)){
  const [id,slug,name,key,original,...box]=line.split('\t')
  const [page,,volume,number]=slug.split('-')
  const book=commonsSlug(slug)
  let print
  if(fish){
   const [printed,earlier,hash]=box.splice(0,3)
   assert.match(printed,binomial)
   assert.match(hash,/^[a-f0-9]{64}$/)
   if(printed===name)assert.equal(earlier,'-')
   else assert.match(earlier,/^[A-Z0-9]{2,12}$/)
   print={printed,earlier,hash}
  }else if(mounted){
   const [heading,basis,epithet,hash]=box.splice(0,4)
   assert.match(hash,/^[a-f0-9]{64}$/)
   assert.match(heading,/^[A-Z][a-z]+(?: [a-z]+)?$/)
   assert.ok(['caption','inscription'].includes(basis))
   const old={'Arctia festiva':'hebe','Rapala iarbus':'jarbas','Phocides pigmalion':'pygmalion'}
   assert.equal(epithet,old[name]||name.split(' ')[1])
   print={heading,basis,hash}
  }
  assert.ok((mounted?book===collection:book.startsWith(collection+'-'))&&!figures.has(slug))
  assert.ok(/^[1-9]\d{0,9}$/.test(id)&&!taxa.has(id)&&binomial.test(name))
  assert.match(original,/^[a-f0-9]{40}$/)
  assert.match(key,/^col-[A-Z0-9]{2,12}$/)
  const label=mounted?slug:shell?'shells-'+volume:'insects-'+number
  const sheet=page+'-'+original,crop=page+'-'+box.join('-')
  assert.ok(!sheets.has(label)||shell&&sheets.get(label)===sheet)
  assert.ok(!regions.has(crop)&&box.length===4&&box.every(s=>/^[1-9]\d{0,3}$/.test(s)))
  const [left,top,width,height]=box.map(Number)
  assert.ok(Math.min(width,height)>=50&&Math.max(width,height)<=(mounted?3500:shell?1280:2000))
  if(mounted)assert.ok(left+width<=1280&&top+height<=3500)
  else assert.ok(left+width<=(shell?1600:2400)&&top+height<=(shell?2600:4000))
  sheets.set(label,sheet)
  regions.add(crop)
  taxa.add(id)
  figures.set(slug,{id:+id,name,key,original,print,box:{left,top,width,height}})
 }
}
reviewFigures('./sowerby-reviewed.tsv','shells')
reviewFigures('./curtis-reviewed.tsv','insects')
reviewFigures('./bleeker-reviewed.tsv','bleeker')
reviewFigures('./wings-reviewed.tsv','wings')
export function reviewedMount(row){
 reviewedFigure(row)
 const print=figures.get(row.slug).print
 assert.ok(print,'Not a reviewed mounted print')
 return {...print}
}
export function reviewedFigure(row){
 const fig=figures.get(row.slug)
 assert.ok(fig&&fig.id===row.id&&fig.name===row.latin&&fig.key===row.proof[4]&&fig.original===row.proof[7],
  'Unverified figure '+row.slug)
 return {...fig.box}
}

const publishers={1008:8457,1108:6752,2144:6683}
const insectSources=new Set([1005,1021,1031,1032,1037,1039,1055,1065,1068,1101,1103,1120,1133,1146,
 1190,1204,2141,2144,2207,2362,54937,55353,55434,124661,125101,185410,219318,307245,315660])
export function printLineage(row,ids){
 const book=commonsSlug(row.slug),[,,,,key,code]=row.proof
 if(butterflyScans.has(row.slug))return butterflySources.has(+code)&&key.startsWith('col-')&&ids.includes(50557)&&ids.includes(7088)
 if(beetleScans.has(row.slug))return beetleSources.has(+code)&&key.startsWith('col-')&&ids.includes(50557)&&ids.includes(7041)
 if(mammalScans.has(row.slug))return key.startsWith('mdd-')&&ids.includes(33208)&&ids.includes(40674)
 if(book.startsWith('insects-'))return insectSources.has(+code)&&key.startsWith('col-')&&ids.includes(33208)&&ids.includes(50557)
 if(book.startsWith('shells-'))return code==='1130'&&key.startsWith('col-')&&ids.includes(33208)&&ids.includes(6447)
 if(book==='wings')return ['1046','55353','55434','185410','219318'].includes(code)&&key.startsWith('col-')&&
  ids.includes(33208)&&ids.includes(50557)&&ids.includes(7088)
 if(book==='bleeker')return code==='1010'&&key.startsWith('col-')&&ids.includes(7898)
 if(book==='amsterdam')return key.startsWith('col-')&&['1108','2144'].includes(code)&&ids.includes(33208)&&ids.includes(publishers[code])
 if(book==='cooke'||fungusScans.has(row.slug))return code==='2073'&&ids.includes(4751)&&ids.includes(155619)
 if(book==='kawahara'&&key.startsWith('col-'))return ids.includes(33208)&&ids.includes(publishers[code])
 if(book==='raver'||book==='clarke'||book==='kawahara'||fishScans.has(row.slug))return [7898,7777,7878,7745].some(k=>ids.includes(k))
 return ids.includes(58023)
}
export function checkCommonsProof(row){
 const book=commonsSlug(row.slug)
 const plantarum=book.startsWith('plantarum-')
 assert.ok(row.proof?.length===8&&row.proof.every((k,i)=>typeof k==='string'&&k.length&&k.length<=(plantarum&&i===1?210:190)&&!/[\t<>\n\r]/.test(k)))
 const [name,title,family,basis,key,code,rights,original]=row.proof
 assert.ok(name===row.latin&&binomial.test(name)&&!unresolved.has(name))
 assert.ok((book==='wings'?/\.tiff?$/.test(title):book==='amsterdam'||book==='bleeker'?title.endsWith('.tif'):/\.(jpg|jpeg|png)$/i.test(title))&&!/[\\/#|]/.test(title),'Unexpected Commons file title '+title)
 assert.ok(['title','caption','both'].includes(basis)||(book==='bleeker'||fishScans.has(row.slug))&&basis==='synonym'||book==='wings'&&basis==='inscription')
 const description=book==='cooke'?title.replace(/-+Cooke(?=[.-])/,' Cooke'):title
 if(basis==='title'||basis==='both')assert.ok(new RegExp('(?<![a-z-])'+name+'(?![a-z-])','i').test(description))
 assert.match(original,/^[a-f0-9]{40}$/)
 if(reviewedFish(row)||reviewedMammal(row)||reviewedFungus(row)||reviewedInsect(row))return
 if(book.startsWith('shells-')){
  assert.equal(title,'Illustrated Index of British Shells Plate '+book.split('-')[1].padStart(2,'0')+'.jpg')
  assert.equal(basis,'caption')
  assert.match(family,/^[A-Z][a-z]+idae$/)
  assert.equal(code,'1130')
  assert.equal(rights,'PD-old-100-expired')
  reviewedFigure(row)
 }else if(book.startsWith('insects-')){
  const [,volume,number]=book.split('-')
  assert.equal(title,'Britishentomologyvolume'+volume+'Plate'+number+'.jpg')
  assert.equal(basis,'caption')
  assert.match(family,/^[A-Z][a-z]+idae$/)
  assert.ok(String(+code)===code&&insectSources.has(+code))
  assert.ok(['PD Old','Author died more than 100 years ago public domain images'].includes(rights))
  reviewedFigure(row)
 }else if(book==='wings'){
  const scan=reviewedMount(row)
  assert.equal(scan.basis,basis)
  assert.ok(title.startsWith(scan.heading+' - '))
  assert.match(title.slice(scan.heading.length),/^ - (- )?Print - Iconographia Zoologica - Special Collections University of Amsterdam - UBAINV0274 \d{3} \d{2} \d{4}( \(P II, Tab III\))?\.tiff?$/)
  assert.match(family,/^[A-Z][a-z]+idae$/)
  assert.ok(['1046','55353','55434','185410','219318'].includes(code))
  assert.ok(['PD-Art (PD-old-70-expired)','PD-Art (PD-old-100-expired)'].includes(rights))
 }else if(book==='bleeker'){
  const {printed,earlier}=reviewedMount(row)
  assert.equal(basis,earlier==='-'?'both':'synonym')
  assert.ok(title.startsWith(printed+' - '))
  assert.match(title.slice(printed.length),/^ - (1864|1866-1872|1873-1876|1876-1877) - Print - Iconographia Zoologica - Special Collections University of Amsterdam - UBA01 IZ\d{8}\.tif$/)
  assert.match(family,/^[A-Z][a-z]+idae$/)
  assert.equal(code,'1010')
  assert.ok(['PD-Art (PD-old-70-expired)','PD-Art (PD-old-auto-expired)'].includes(rights))
 }else if(book==='amsterdam'){
  const lead=name+' - - Print - Iconographia Zoologica - Special Collections University of Amsterdam - UBAINV0274 '
  assert.ok(title.startsWith(lead)&&/^\d{3} \d{2} \d{4}\.tif$/.test(title.slice(lead.length)))
  assert.equal(basis,'both')
  assert.match(family,/^[A-Z][a-z]+idae$/)
  assert.match(key,/^col-[A-Z0-9]{2,12}$/)
  assert.ok(['1108','2144'].includes(code))
  assert.equal(rights,'PD-Art (PD-old-70-expired)')
  assert.equal(mountedPrints.get(parseInt(row.slug))?.[0],name)
  assert.match(clippingDigest(row.slug),/^[a-f0-9]{64}$/)
 }else if(book==='cooke'){
  assert.ok(title.includes('Cooke')&&basis==='both')
  assert.match(family,/^[A-Z][a-z]+aceae$/)
  assert.match(key,/^col-[A-Z0-9]{2,12}$/)
  assert.equal(code,'2073')
  assert.ok(['PD Old','PD-old-100','PD-old-70-expired','Author died more than 100 years ago public domain images'].includes(rights))
 }else if(book==='raver'||book==='clarke'||book==='kawahara'){
  assert.match(family,/^[A-Z][a-z]+idae$/)
  if(book==='kawahara'){
   assert.match(title,/^Naturalis Biodiversity Center - RMNH\.ART\.\d+ - .+ - Kawahara Keiga - 1823 - 1829 - Siebold Collection - pencil drawing - water colour\.jpeg$/)
   assert.equal(rights,'PD-old-100-expired')
   if(key.startsWith('col-')){
    assert.match(key,/^col-[A-Z0-9]{2,12}$/)
    assert.ok(Object.hasOwn(publishers,code))
    return
   }
  }else if(book==='clarke'){
   assert.ok(['PD-Art (PD-old-100)','PD-old-100'].includes(rights))
   assert.ok(basis==='both'||basis==='caption'&&/^Southern Pacific fishes illustrations by F[.]E[.] Clarke \d+(?: \d+)?[.]jpg$/.test(title))
  }else assert.ok(fishRights.includes(rights))
  assert.match(key,/^[1-9]\d{0,6}$/)
  assert.equal(code,'-')
 }else{
  assert.match(family,/^[A-Z][a-z]+aceae$/)
  assert.match(key,/^\d+-\d+$/)
  assert.ok(code==='-'||/^[A-Z0-9]{2,14}$/.test(code))
  if(plantarum){
   assert.equal(rights,'PD-scan (PD-anon-expired)')
   assert.ok(basis==='caption'&&title.startsWith(plantarumTitle)&&/^ \(\d{10,11}\)\.jpg$/.test(title.slice(plantarumTitle.length)))
  }else if(book.startsWith('lindenia-')){
   assert.equal(family,'Orchidaceae')
   assert.equal(rights,'PD-old-70-expired')
   assert.ok(basis==='caption'&&/^Lindenia - Iconographie des Orchidees - plate \d{3}\.jpg$/.test(title))
  }else if(book==='sylva'){
   assert.equal(rights,'Author died more than 100 years ago public domain images')
   assert.ok(basis==='both'&&/^NAS-\d{3} /.test(title)&&title.slice(8)===name+'.png')
  }else if(!magazinePrint(row))assert.ok(plantRights.includes(rights))
 }
}
// Drafts use the same path, rights and name checks as the ledger. They
// cannot authorize an import. Only magazinePrint reads the approved set.
export function magazineCandidate(item){
 const {id,page,book,kind,url,width,latin}=item
 assert.ok([id,page,width].every(Number.isSafeInteger)&&['jpg','png'].includes(kind))
 const slug=page+'-'+book
 const proof=validateMagazine({...item,slug})
 assert.ok(!new URL(url).search&&(kind==='png'?/\.png$/i:/\.jpe?g$/i).test(item.title))
 const row={id,latin,slug,proof,file:'magazine-'+page+'.'+kind,url}
 return {...row,url:checkedURL(row,{width})}
}
export function commonsURL(row){
 return checkedURL(row,magazinePrint(row))
}
function checkedURL(row,magazine){
 const url=new URL(row.url)
 const thumb=url.origin==='https://thumb.wikimedia.org'
 const name=row.proof[1].replaceAll(' ','_')
 // Long Commons filenames use the generic thumbnail suffix. Keep the
 // complete title check on the path and permit this only for Plantarum.
 const plantarum=commonsSlug(row.slug).startsWith('plantarum-')
 const mounted=/-(amsterdam|bleeker|wings)$/.test(row.slug)
 if(reviewedFish(row)||reviewedMammal(row)||reviewedFungus(row)||reviewedInsect(row))assert.ok(!thumb,'Original print required')
 if(thomeFigures.has(row.slug))assert.ok(!thumb,'Expected the original Thomé scan')
 else if(magazine)assert.ok(thumb?magazine.width>=500:magazine.width<=500)
 const suffix=mounted?'lossy-page1-1280px-'+name+'.jpg':plantarum?'500px-thumbnail.jpg':(magazine?.width||500)+'px-'+name
 const seq=decodeURIComponent(url.pathname).split('/')
 const head=thumb?'/wikipedia/commons/thumb':'/wikipedia/commons'
 const offset=thumb?4:3
 assert.ok((thumb||url.origin==='https://upload.wikimedia.org')&&!url.username&&!url.password&&!url.hash&&
  seq.length===(thumb?8:6)&&seq.slice(0,offset).join('/')===head&&
  /^[0-9a-f]$/.test(seq[offset])&&/^[0-9a-f]{2}$/.test(seq[offset+1])&&
  seq[offset]===seq[offset+1][0]&&seq[offset+2]===name&&(thumb?seq[7]===suffix:!plantarum&&!mounted)&&
  (!/-(kawahara|clarke)$/.test(row.slug)&&(!figures.has(row.slug)||mounted)||!thumb),
  'Unverified public file '+row.slug+' '+name)
 return url.href
}

export function printMatches(dir,{ranks,label,path:ancestors,record},already,previous){
 const data=JSON.parse(fs.readFileSync(path.join(dir,'metadata.json'),'utf8'))
 for(const collection of ['shells','insects','bleeker','wings','magazine','fishes','mammals','mycology','beetles','seitz']){
  const file=path.join(dir,collection+'.json')
  if(!fs.existsSync(file))continue
  const extra=JSON.parse(fs.readFileSync(file,'utf8'))
  assert.ok(extra.every(x=>collection==='beetles'?beetleScans.has(x.page+'-'+x.book):
   collection==='seitz'?butterflyScans.has(x.page+'-'+x.book):
   collection==='mycology'?fungusScans.has(x.page+'-'+x.book):
   collection==='mammals'?mammalScans.has(x.page+'-'+x.book):
   collection==='fishes'?fishScans.has(x.page+'-'+x.book):
   collection==='magazine'?magazineScans.has(x.page+'-'+x.book):
   ['wings','bleeker'].includes(collection)?x.book===collection:x.book.startsWith(collection+'-')))
  data.push(...extra)
 }
 const rows=[],seen=new Set(),reasons={},skipped=[],pages=new Set()
 const reject=(item,why)=>{
  reasons[why]=(reasons[why]||0)+1
  skipped.push({name:item.latin,page:item.page,why})
 }
 // Prefer the first verified print. Preserve an existing review when
 // additional sources contain another illustration of the same subject.
 for(const item of data){
  const {id,book,page,latin,title,basis,family,key,code,rights,original,url,kind}=item
  const slug=page+'-'+book,figure=/^(shells|insects)-/.test(book)
  const source=commonsFigureKey(slug)
  assert.ok(Number.isSafeInteger(page)&&!pages.has(source))
  pages.add(source)
  if(figure&&!figures.has(slug)){reject(item,'figure awaiting review');continue}
  if(book==='amsterdam'&&!mountedPrints.has(page)){reject(item,'mounted print awaiting review');continue}
  if(heldPages.has(page)){reject(item,heldPages.get(page));continue}
  if(already.has(id)){reject(item,'existing Eon plate');continue}
  if(unresolved.has(latin)){reject(item,'historical species concept needs review');continue}
  if(seen.has(id)||previous.has(id)&&previous.get(id).slug!==slug){
   reject(item,'another scan for this species');continue
  }
  const line=ancestors(id)
  assert.ok(ranks[id]===1&&latin===label(id)&&line.some(k=>ranks[k]===3&&label(k)===family))
  assert.ok(kind==='jpg'||kind==='png')
  const common=((['raver','clarke','kawahara'].includes(book)||fishScans.has(slug))&&record(id)[1])||item.common||record(id)[1]||latin
  assert.ok(common.length<=80&&!/[\\<>\u0000-\u001f]/.test(common))
  const row={id,latin,display:common[0].toUpperCase()+common.slice(1),file:(magazineScans.has(slug)?'magazine-':['amsterdam','bleeker','wings'].includes(book)?'amsterdam-':book==='clarke'?'clarke-':mammalScans.has(slug)||fungusScans.has(slug)||beetleScans.has(slug)||butterflyScans.has(slug)||fishScans.has(slug)||figure||book==='kawahara'||book==='cooke'&&new URL(url).hostname==='upload.wikimedia.org'?'original-':'page-')+page+'.'+kind,
   slug,proof:[latin,title,family,basis,key,code,rights,original],url}
  checkCommonsProof(row)
  assert.ok(printLineage(row,line),'Wrong biological group for '+latin)
  commonsURL(row)
  rows.push(row)
  seen.add(id)
 }
 return {rows,reasons,skipped}
}
