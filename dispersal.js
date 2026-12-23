// Unified main-timeline dispersal & outside-range expansion engine.
// Automatically expands the recent stretch of the timeline for curated
// dispersal species AND any catalog species with introduced regions outside
// its native range, zooming in and following animated transport arcs (canoes,
// sailing/cargo ships, airplanes, winged migration and overland spread).

const dispersals={
 polrat:{
  title:'Polynesian voyaging dispersal',
  subtitle:'Double-hulled canoes across the Pacific · 1300 BCE – 1280 CE',
  startYear:-1350,endYear:1350,source:'polrat',
  formatYear:y=>y<0?Math.abs(Math.round(y))+' BCE':Math.round(y)+' CE',
  native:[121,23.5,'Island SE Asia & Taiwan','Ancestral origin'],
  legs:[
   {from:[121,23.5],to:[149,-3],start:-1300,end:-1100,mode:'canoe',label:'Lapita sailing · Bismarck Archipelago',note:'Austronesian voyagers carried Pacific rats aboard outrigger and double-hulled canoes into Near Oceania (~1300 BCE).'},
   {from:[149,-3],to:[178,-18],start:-1060,end:-880,mode:'canoe',label:'Remote Oceania · Fiji',note:'Open-ocean voyages crossed hundreds of kilometers to establish settlements in Fiji (~900 BCE).'},
   {from:[178,-18],to:[-172,-13.8],start:-840,end:-680,mode:'canoe',label:'Tonga & Samoa',note:'Early Polynesian societies formed in Tonga and Samoa, bringing Rattus exulans as a food source and stowaway.'},
   {from:[-172,-13.8],to:[-149.5,-17.6],start:780,end:920,mode:'canoe',label:'Central Polynesia · Society Islands',note:'A remarkable renewed wave of long-distance voyaging carried canoes into Tahiti and the Society Islands.'},
   {from:[-149.5,-17.6],to:[-140,-9],start:940,end:1040,mode:'canoe',label:'Marquesas Islands',note:'Voyagers linked the Marquesas and Society archipelagos across equatorial winds.'},
   {from:[-140,-9],to:[-156,20.7],start:1060,end:1150,mode:'canoe',label:'Hawaiʻi',note:'Sailing north across the doldrums, Polynesian canoes introduced Rattus exulans to the Hawaiian Islands.'},
   {from:[-149.5,-17.6],to:[-109.3,-27.1],start:1170,end:1240,mode:'canoe',label:'Rapa Nui (Easter Island)',note:'One of Earth’s most remote inhabited islands received Pacific rats during Polynesian settlement.'},
   {from:[-149.5,-17.6],to:[174.5,-36.8],start:1260,end:1330,mode:'canoe',label:'Aotearoa (New Zealand)',note:'Polynesian settlers reached Aotearoa (~1280 CE), where kiore (Rattus exulans) became deeply interwoven with ecology and culture.'}
  ]
 },
 python:{
  title:'Global pet trade to the Everglades',
  subtitle:'Air cargo imports & Florida establishment · 1975 – 2026 CE',
  startYear:1975,endYear:2026,source:'python',
  native:[100.5,13.75,'Southeast Asia','Native range'],
  legs:[
   {from:[100.5,13.75],to:[-80.29,25.79],start:1979,end:1991,mode:'plane',label:'Exotic pet trade · Bangkok → Miami',note:'Tens of thousands of juvenile Burmese pythons were flown from Southeast Asia into Miami International Airport for the U.S. pet trade.'},
   {from:[-80.29,25.79],to:[-80.52,25.47],start:1992,end:1994,mode:'land',label:'Hurricane Andrew · 1992',note:'Hurricane Andrew destroyed a reptile breeding facility near Homestead, releasing snakes alongside ongoing pet releases.'},
   {from:[-80.52,25.47],to:[-80.93,25.32],start:1995,end:2003,mode:'land',label:'Everglades National Park · 2000',note:'By 2000, a self-sustaining breeding population was confirmed across Everglades marshes.'},
   {from:[-80.93,25.32],to:[-81.1,26.15],start:2004,end:2015,mode:'land',label:'Big Cypress & north spread',note:'Pythons expanded northward across Broward, Collier and Palm Beach wetlands, coinciding with steep drops in small mammal sightings.'},
   {from:[-81.1,26.15],to:[-80.4,26.9],start:2016,end:2026,mode:'land',label:'South Florida consolidation',note:'Warm subtropical habitats and abundant prey sustain one of the most impactful vertebrate invasions in North America.'}
  ]
 },
 canetoad:{
  title:'Biocontrol transport & invasion',
  subtitle:'Ships, aircraft & relentless overland march · 1920 – 2026 CE',
  startYear:1920,endYear:2026,source:'canetoad',
  native:[-53,4,'Northern South America','Native range'],
  legs:[
   {from:[-53,4],to:[-66.1,18.4],start:1920,end:1924,mode:'ship',label:'Shipped to Puerto Rico · 1920',note:'Cane toads were transported by ship from Barbados and northern South America to Puerto Rico to eat sugarcane beetles.'},
   {from:[-66.1,18.4],to:[-157.8,21.3],start:1932,end:1933,mode:'ship',label:'Puerto Rico → Hawaiʻi · 1932',note:'148 toads traveled by sea and rail to Oʻahu in 1932 to protect Hawaiian sugarcane plantations.'},
   {from:[-157.8,21.3],to:[145.78,-17.09],start:1935,end:1936,mode:'plane',label:'Hawaiʻi → Queensland · 1935',note:'102 Hawaiian toads were transported to Gordonvale, Queensland in 1935 and released directly into cane fields.'},
   {from:[145.78,-17.09],to:[139.5,-17.8],start:1945,end:1984,mode:'land',label:'Crossing Queensland',note:'Finding abundant food and few predators immune to their toxins, cane toads expanded steadily across northern Queensland.'},
   {from:[139.5,-17.8],to:[132.5,-12.8],start:1985,end:2002,mode:'land',label:'Kakadu & Northern Territory · 2001',note:'Longer-legged "invasion front" toads accelerated to roughly 50 km per year across tropical savannas.'},
   {from:[132.5,-12.8],to:[124.5,-16.5],start:2003,end:2026,mode:'land',label:'Kimberley, Western Australia',note:'Over 90 years after release, cane toads occupy more than 1.2 million km² across northern Australia.'}
  ]
 },
 tick:{
  title:'Global livestock & modern detection',
  subtitle:'Maritime livestock & air/sea introductions · 1885 – 2026 CE',
  startYear:1885,endYear:2026,source:'tick',
  native:[127,36.5,'East Asia','Native range'],
  legs:[
   {from:[127,36.5],to:[151,-30],start:1888,end:1904,mode:'ship',label:'Cattle ships → Australia',note:'Likely transported on imported cattle, Asian longhorned ticks became established along coastal eastern Australia.'},
   {from:[151,-30],to:[174.8,-36.8],start:1908,end:1924,mode:'ship',label:'New Zealand establishment',note:'Sea transport across the Tasman carried ticks onto North Island pastures around the turn of the 20th century.'},
   {from:[127,36.5],to:[-74.8,40.5],start:2008,end:2016,mode:'plane',label:'U.S. detection · New Jersey 2017',note:'First recognized in New Jersey in 2017 (exact arrival date and pathway unknown — global air/sea trade or pets suspected).'},
   {from:[-74.8,40.5],to:[-82.5,37.8],start:2017,end:2026,mode:'land',label:'Eastern U.S. spread',note:'Parthenogenetic females can establish new populations without a mate, speeding detection across more than 20 states.'}
  ]
 },
 dodo:{
  title:'Dutch arrival & island extinction',
  subtitle:'Sailing ships reach Mauritius · 1590 – 1681 CE',
  startYear:1590,endYear:1681,source:'mauritius',
  native:[57.55,-20.28,'Mauritius','Endemic island'],
  legs:[
   {from:[4.9,52.37],to:[18.4,-33.9],start:1595,end:1597,mode:'ship',label:'Dutch East Indies voyage · 1598',note:'Admiral Jacob van Neck’s fleet rounded southern Africa en route to the Spice Islands.'},
   {from:[18.4,-33.9],to:[57.55,-20.28],start:1598,end:1601,mode:'ship',label:'Landfall on Mauritius · 1598',note:'Dutch sailors arrived with pigs, rats and macaques — predators the fearless, ground-nesting dodo had never encountered.'},
   {from:[57.55,-20.28],to:[57.7,-20.4],start:1638,end:1681,mode:'land',label:'Rapid decline → ~1681 CE',note:'Habitat clearing, hunting and invasive egg-predators drove the dodo to extinction within roughly 83 years of first contact.'}
  ]
 },
 monarch:{
  title:'Oceanic hops & Great Migration',
  subtitle:'Winged migration & 19th-century ships · 1840 – 2026 CE',
  startYear:1840,endYear:2026,source:'monarch',
  native:[-100.3,19.6,'Central Mexico & N. America','Core migratory cycle'],
  legs:[
   {from:[-122.4,37.7],to:[-157.8,21.3],start:1840,end:1852,mode:'ship',label:'California → Hawaiʻi · 1840s',note:'Monarchs colonized Hawaiʻi shortly after milkweed plants were introduced on 19th-century sailing ships.'},
   {from:[-157.8,21.3],to:[-172,-13.8],start:1855,end:1867,mode:'ship',label:'Samoa & Tonga · 1860s',note:'Wind-assisted flights and shipborne milkweed fueled island-hopping across the tropical Pacific.'},
   {from:[-172,-13.8],to:[151.2,-33.8],start:1869,end:1873,mode:'wing',label:'Australia · 1871',note:'First recorded in Australia in 1871; thriving where ornamental milkweeds had already spread.'},
   {from:[151.2,-33.8],to:[174.7,-36.8],start:1874,end:1880,mode:'wing',label:'New Zealand · 1873',note:'Monarchs quickly crossed the Tasman Sea, becoming established across New Zealand’s North and South Islands.'},
   {from:[-100.3,19.6],to:[-79,43.7],start:1890,end:2026,mode:'wing',label:'Annual migration corridor',note:'Each spring and autumn, multi-generational monarch relays fly up to 4,800 km between Michoacán fir forests and southern Canada.'}
  ]
 },
 redfoot:{
  title:'Caribbean sailing introductions',
  subtitle:'South America to Antilles islands · 1600 – 2026 CE',
  startYear:1600,endYear:2026,source:'andes',
  native:[-56,-6,'Tropical South America','Native range'],
  legs:[
   {from:[-61,8],to:[-59.5,13.2],start:1640,end:1710,mode:'ship',label:'Sailing ships → Barbados',note:'Historic sea trade and sailors carrying live tortoises for food are linked to introduced Lesser Antilles populations.'},
   {from:[-59.5,13.2],to:[-61.2,13.2],start:1720,end:1800,mode:'ship',label:'St. Vincent & Grenadines',note:'Tortoises dispersed among neighboring Caribbean islands alongside maritime commerce.'},
   {from:[-61.2,13.2],to:[-64.9,18.3],start:1820,end:1900,mode:'ship',label:'U.S. Virgin Islands',note:'Human-introduced island populations remain distinct from mainland South American diversity.'}
  ]
 },
 mosquito:{
  title:'Used-tire trade global invasion',
  subtitle:'Shipping containers & air freight · 1978 – 2026 CE',
  startYear:1978,endYear:2026,source:'mosquito',
  native:[106,16,'Southeast Asia','Native tropical range'],
  legs:[
   {from:[106,16],to:[19.8,41.3],start:1978,end:1980,mode:'ship',label:'Albania · 1979',note:'First recorded establishment outside Asia occurred in Albania in 1979, linked to imported shipments carrying desiccation-resistant eggs.'},
   {from:[106,16],to:[-95.37,29.76],start:1982,end:1985,mode:'ship',label:'Houston, Texas · 1985',note:'Established populations appeared in Houston via international used-tire imports retaining rainwater and eggs.'},
   {from:[106,16],to:[-43.17,-22.9],start:1985.5,end:1987,mode:'ship',label:'Rio de Janeiro · 1986',note:'Discovered in Rio de Janeiro in 1986, seeding expansion across Brazil and South America.'},
   {from:[19.8,41.3],to:[12.5,42.5],start:1989,end:1992,mode:'ship',label:'Italy & Europe · 1990',note:'Reached Genoa and northern Italy in 1990 before spreading rapidly across Mediterranean Europe.'},
   {from:[-95.37,29.76],to:[-81.5,35.5],start:1994,end:2026,mode:'land',label:'North American expansion',note:'Domestic tire transport and warm summers propelled Aedes albopictus across the eastern and southern United States.'}
  ]
 },
 blackrat:{
  title:'Maritime trade ship dispersal',
  subtitle:'Ancient sea lanes to global ports · 300 BCE – 1850 CE',
  startYear:-300,endYear:1850,source:'blackrat',
  formatYear:y=>y<0?Math.abs(Math.round(y))+' BCE':Math.round(y)+' CE',
  native:[75,18,'South Asia','Native origin'],
  legs:[
   {from:[75,18],to:[39,21],start:-250,end:-100,mode:'ship',label:'Indian Ocean & Red Sea',note:'Ancient monsoon trade vessels carried Rattus rattus west from India toward the Arabian Peninsula and Red Sea ports.'},
   {from:[39,21],to:[12.5,41.9],start:-60,end:120,mode:'ship',label:'Roman Mediterranean · ~100 CE',note:'Grain ships feeding Roman cities established black rats across Mediterranean and western European ports.'},
   {from:[12.5,41.9],to:[-74,40],start:1495,end:1580,mode:'ship',label:'Transatlantic sailing · 1500s',note:'European exploration and colonial cargo ships carried black rats throughout the Americas and Caribbean.'},
   {from:[12.5,41.9],to:[151.2,-33.8],start:1780,end:1840,mode:'ship',label:'Australia & Oceania · 1788',note:'18th- and 19th-century sailing fleets introduced black rats to Australia and remote islands worldwide.'}
  ]
 },
 honeybee:{
  title:'Global pollination introductions',
  subtitle:'Shipborne hives across continents · 1620 – 1860 CE',
  startYear:1620,endYear:1860,source:'honeybee',
  native:[10,45,'Europe, Africa & W. Asia','Native range'],
  legs:[
   {from:[-0.1,51.5],to:[-76.7,37.2],start:1620,end:1630,mode:'ship',label:'Virginia Colony · 1622',note:'European colonists transported live straw skeps of Apis mellifera across the Atlantic to Virginia in 1622.'},
   {from:[-76.7,37.2],to:[-90,38.5],start:1650,end:1805,mode:'land',label:'Eastern North America',note:'Swarms spread ahead of and alongside farming settlements across eastern forests and the Mississippi Valley.'},
   {from:[-0.1,51.5],to:[151.2,-33.8],start:1815,end:1825,mode:'ship',label:'Sydney, Australia · 1822',note:'After earlier voyage failures, living colonies successfully landed in Sydney in 1822.'},
   {from:[151.2,-33.8],to:[174,-35.2],start:1838,end:1845,mode:'ship',label:'New Zealand · 1839',note:'Missionaries and settlers introduced honey bees to Northland, New Zealand in 1839.'},
   {from:[-90,38.5],to:[-122.4,37.8],start:1850,end:1860,mode:'ship',label:'California · 1853',note:'Shipped hives reached San Francisco in 1853, completing the establishment of honey bees across temperate North America.'}
  ]
 },
 achatinella:{
  title:'Pacific rafting to Oʻahu',
  subtitle:'Vegetation raft from ancestral Pacific rim · 5.2 – 0 Ma',
  units:'ma',startYear:-5.2,endYear:0,source:'achatinella',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[139,35,'Ancestral Pacific-rim lineage','Last continental ancestor'],
  legs:[
   {from:[139,35],to:[-159.5,22.1],start:-5.0,end:-3.8,mode:'raft',label:'Oceanic raft → Kauaʻi',note:'Scientists infer achatinellid snail ancestors crossed thousands of kilometers of open Pacific Ocean, likely aboard storm-uprooted vegetation mats or bird plumage.'},
   {from:[-159.5,22.1],to:[-158.0,21.45],start:-3.4,end:-1.6,mode:'raft',label:'Island-hopping → Oʻahu',note:'Descending from early Hawaiian colonizers, snails rafted or blew southeast onto the emerging Waiʻanae and Koʻolau volcanic ranges of Oʻahu.'},
   {from:[-158.0,21.45],to:[-157.85,21.38],start:-1.2,end:-0.05,mode:'land',label:'Mountain ridge radiation',note:'Isolated ridges across Oʻahu drove an explosion of colorful, gem-striped Achatinella tree snail species.'}
  ]
 },
 seycaecilian:{
  title:'Gondwanan ark to the Seychelles',
  subtitle:'Continental breakup from India · 65 – 0 Ma',
  units:'ma',startYear:-65,endYear:0,source:'seycaecilian',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[73,15,'India–Seychelles Gondwana','Last shared landmass'],
  legs:[
   {from:[73,15],to:[64,-2],start:-65,end:-52,mode:'drift',label:'Seychelles–India rift · 65 Ma',note:'Around the K–Pg boundary, the granitic Seychelles microcontinent rifted away from western India as the Deccan Traps erupted and the Indian Ocean opened.'},
   {from:[64,-2],to:[55.45,-4.68],start:-50,end:-30,mode:'drift',label:'Isolation on a granite ark',note:'Stranded atop ancient continental rock in the open Indian Ocean, indotyphlid caecilians evolved in isolation for tens of millions of years.'},
   {from:[55.45,-4.68],to:[55.5,-4.62],start:-25,end:-0.05,mode:'land',label:'Seychelles forest soils',note:'Hypogeophis rostratus and its relatives survive today in moist leaf litter and soils across the granitic Seychelles islands.'}
  ]
 },
 seyfrog:{
  title:'Ancient frog ark · Seychelles split',
  subtitle:'Sister to India’s purple frog · 65 – 0 Ma',
  units:'ma',startYear:-65,endYear:0,source:'seyfrog',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[76,10,'Western Ghats & Seychelles','Shared Gondwanan ancestor'],
  legs:[
   {from:[76,10],to:[65,-1],start:-65,end:-52,mode:'drift',label:'Split from Nasikabatrachus',note:'Sooglossid frogs share deepest kinship with India’s purple frog (Nasikabatrachus). Their ancestors diverged as India and the Seychelles pulled apart near 65 Ma.'},
   {from:[65,-1],to:[55.45,-4.68],start:-50,end:-25,mode:'drift',label:'Microcontinent isolation',note:'Unlike oceanic islands, the granitic Seychelles carried this living relic lineage across the expanding Indian Ocean.'},
   {from:[55.45,-4.68],to:[55.43,-4.65],start:-20,end:-0.05,mode:'land',label:'Cloud-forest refuges',note:'Tiny Sooglossus and Sechellophryne frogs endure in cool mist-fed boulder and moss habitats on Mahé, Silhouette and Praslin.'}
  ]
 },
 happyface:{
  title:'Aerial silk ballooning to Hawaiʻi',
  subtitle:'High-altitude wind currents across the Pacific · 4.8 – 0 Ma',
  units:'ma',startYear:-4.8,endYear:0,source:'happyface',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-118,34,'North American ancestor','Continental cobweb spider'],
  legs:[
   {from:[-118,34],to:[-159.5,22.1],start:-4.6,end:-3.5,mode:'balloon',label:'Silk ballooning → Kauaʻi',note:'Tiny juvenile Theridion spiders launched fine silk threads into jet-stream trade winds, crossing ~3,800 km of open ocean to Hawaiʻi.'},
   {from:[-159.5,22.1],to:[-158.0,21.45],start:-3.2,end:-2.2,mode:'balloon',label:'Oʻahu colonization',note:'Following the Hawaiian hotspot conveyor belt, lineages hopped southeast onto newly formed Oʻahu.'},
   {from:[-158.0,21.45],to:[-156.3,20.8],start:-1.9,end:-0.8,mode:'balloon',label:'Maui Nui',note:'Island populations evolved vibrant yellow, red and black "happy-face" abdominal polymorphisms that deter visual predators.'},
   {from:[-156.3,20.8],to:[-155.5,19.6],start:-0.6,end:-0.05,mode:'balloon',label:'Hawaiʻi Island',note:'The youngest island harbors the newest evolutionary branches of Theridion grallator beneath native ʻōhiʻa leaves.'}
  ]
 },
 mariguana:{
  title:'Humboldt Current raft to Galápagos',
  subtitle:'Oceanic vegetation raft · 9.5 – 0 Ma',
  units:'ma',startYear:-9.5,endYear:0,source:'mariguana',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-80,-2,'Coastal South America','Ancestral iguana'],
  legs:[
   {from:[-80,-2],to:[-90.3,-0.6],start:-9.2,end:-4.8,mode:'raft',label:'Vegetation raft → proto-Galápagos',note:'Storm-swept river mats carrying South American iguanas rode the cold Humboldt Current roughly 1,000 km west to ancient now-submerged Galápagos islands.'},
   {from:[-90.3,-0.6],to:[-91.0,-0.4],start:-4.4,end:-0.05,mode:'land',label:'Marine adaptation',note:'Diverging from Galápagos land iguanas, marine iguanas evolved flattened swimming tails, salt glands and blunt noses to graze sea algae.'}
  ]
 },
 lemur:{
  title:'Mozambique Channel raft to Madagascar',
  subtitle:'Ancient storm raft across 400 km of ocean · 55 – 0 Ma',
  units:'ma',startYear:-55,endYear:0,source:'lemur',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[39,-14,'East Africa','Ancestral strepsirrhine'],
  legs:[
   {from:[39,-14],to:[46,-17],start:-54,end:-44,mode:'raft',label:'Storm raft → Madagascar',note:'Paleogene equatorial currents carried a single founding lineage of small nocturnal primates from mainland Africa across the Mozambique Channel on uprooted floating vegetation.'},
   {from:[46,-17],to:[46.8,-23.5],start:-40,end:-0.05,mode:'land',label:'Madagascar radiation',note:'With no monkeys or apes competing on Madagascar, lemurs diversified into over 100 unique species including the iconic ring-tailed lemur.'}
  ]
 }
}

const dynamicDispersalCache=new Map()

function greatCircleDeg(a,b){
 const r=Math.PI/180
 const x1=Math.cos(a[0]*r)*Math.cos(a[1]*r),y1=Math.sin(a[0]*r)*Math.cos(a[1]*r),z1=Math.sin(a[1]*r)
 const x2=Math.cos(b[0]*r)*Math.cos(b[1]*r),y2=Math.sin(b[0]*r)*Math.cos(b[1]*r),z2=Math.sin(b[1]*r)
 return Math.acos(Math.max(-1,Math.min(1,x1*x2+y1*y2+z1*z2)))/r
}

// Synthesize an illustrative outside-range spread sequence for ANY catalog
// species whose Kew/MDD checklist record lists introduced regions.
function buildRegionalDispersal(species,record){
 if(!record||typeof regions==='undefined')return null
 const [source,,home,away]=record
 if(!home?.length||!away?.length)return null
 const key=species.id+':'+home.length+':'+away.length
 if(dynamicDispersalCache.has(key))return dynamicDispersalCache.get(key)
 const r=Math.PI/180
 let sx=0,sy=0,sz=0
 for(const i of home){
  const [,x,y]=regions[i]
  sx+=Math.cos(x*r)*Math.cos(y*r);sy+=Math.sin(x*r)*Math.cos(y*r);sz+=Math.sin(y*r)
 }
 const homeCenter=[Math.atan2(sy,sx)/r,Math.asin(Math.max(-1,Math.min(1,sz/Math.hypot(sx,sy,sz))))/r]
 const candidates=away.map(i=>({name:regions[i][0],pt:[regions[i][1],regions[i][2]],dist:greatCircleDeg(homeCenter,[regions[i][1],regions[i][2]])}))
  .sort((a,b)=>a.dist-b.dist)
 // Pick up to 8 geographically well-spaced introduced destinations
 const picks=[]
 const step=Math.max(1,candidates.length/8)
 for(let i=0;i<candidates.length&&picks.length<8;i+=step)picks.push(candidates[Math.floor(i)])
 const startYear=1650,endYear=2026
 const span=350/picks.length
 const legs=picks.map((dest,i)=>{
  const s=Math.round(1660+i*span)
  const nextS=i+1<picks.length?Math.round(1660+(i+1)*span):2026
  const e=Math.min(2024,nextS-2,Math.round(s+Math.max(18,span*0.82)))
  const mode=dest.dist<=22?'land':(s>=1950&&dest.dist>30?'plane':'ship')
  return {
   from:homeCenter,to:dest.pt,start:s,end:e,mode,
   label:'Introduced · '+dest.name,
   note:dest.name+' is recorded as an introduced reporting area outside the native range ('+(source==='kew'?'Kew WCVP':'MDD')+' checklist). Exact route and arrival year are unrecorded.'
  }
 })
 const built={
  title:'Introduced beyond native range',
  subtitle:home.length+' native → '+away.length+' introduced reporting areas',
  startYear,endYear,source,dynamic:true,
  native:[homeCenter[0],homeCenter[1],regions[home[0]][0],'Native range center'],
  legs
 }
 dynamicDispersalCache.set(key,built)
 return built
}

const dispersalById={34854:'polrat',176946:'python',8386:'canetoad',44386:'tick',187135:'dodo',13037:'monarch',50047:'redfoot',7160:'mosquito',10117:'blackrat',7460:'honeybee',115943:'achatinella',8450:'seycaecilian',356330:'seyfrog',233488:'happyface',51208:'mariguana',9447:'lemur'}
function activeDispersal(s=current){
 if(!s||isVirus(s)||isHuman())return null
 const key=dispersals[s.ref]?s.ref:dispersalById[s.id]
 if(key&&dispersals[key])return dispersals[key]
 if(s===current&&regional&&regional[2]?.length&&regional[3]?.length)return buildRegionalDispersal(s,regional)
 return null
}

// Unified timeline window: splices [startAge -> endAge] into the right tail of
// the main timeline scrubber with exact round-trip invertibility.
const dispersalSpan=0.28
function dispersalWindow(s=current){
 const d=activeDispersal(s)
 if(!d)return null
 const startAge=d.units==='ma'?Math.abs(d.startYear):Math.max(1e-6,(2026-d.startYear)/1e6)
 const endAge=s.extinct?s.extinct.ageMa:d.units==='ma'?Math.abs(d.endYear):Math.max(0,(2026-d.endYear)/1e6)
 const startPos=s.extinct?0.66:1-dispersalSpan
 const endPos=s.extinct?0.92:1
 const deepEndPos=after+(1-after)*(1-Math.cbrt(startAge/recoveryAge))
 const deepScale=startPos/deepEndPos
 return {d,startAge,endAge,startPos,endPos,deepScale}
}

function dispersalYearAt(a,win){
 const frac=clamp01((win.startAge-a)/Math.max(1e-9,win.startAge-win.endAge))
 return interpolate(win.d.startYear,win.d.endYear,frac)
}

function inDispersalWindow(a=age){
 if(observing)return null
 const win=dispersalWindow()
 if(!win)return null
 return a<=win.startAge+1e-9&&a>=win.endAge-1e-9?win:null
}

function formatDispersalYear(d,y){
 return d.formatYear?d.formatYear(y):String(Math.round(y))
}

function slerpGeo(a,b,t){
 const r=Math.PI/180
 const x1=Math.cos(a[0]*r)*Math.cos(a[1]*r),y1=Math.sin(a[0]*r)*Math.cos(a[1]*r),z1=Math.sin(a[1]*r)
 const x2=Math.cos(b[0]*r)*Math.cos(b[1]*r),y2=Math.sin(b[0]*r)*Math.cos(b[1]*r),z2=Math.sin(b[1]*r)
 const dot=Math.max(-1,Math.min(1,x1*x2+y1*y2+z1*z2))
 const omega=Math.acos(dot)
 if(omega<1e-4)return a
 const s=Math.sin(omega),w1=Math.sin((1-t)*omega)/s,w2=Math.sin(t*omega)/s
 const x=w1*x1+w2*x2,y=w1*y1+w2*y2,z=w1*z1+w2*z2
 return [Math.atan2(y,x)/r,Math.asin(Math.max(-1,Math.min(1,z)))/r]
}

function dispersalZoomFor(leg){
 if(!leg)return 1.32
 const deg=greatCircleDeg(leg.from,leg.to)
 return deg<18?1.95:deg<55?1.55:1.30
}

// Compute continuous camera aim + automatic zoom-in along the dispersal path
function dispersalCamera(a=age){
 const win=inDispersalWindow(a)
 if(!win)return null
 const d=win.d,yr=dispersalYearAt(a,win)
 const wFrac=clamp01((win.startAge-a)/Math.max(1e-9,win.startAge-win.endAge))
 const activeLeg=d.legs.find(l=>yr>=l.start&&yr<=l.end)
 let aim=d.native.slice(0,2),legZoom=1.35,displayLeg=activeLeg||null
 if(activeLeg){
  const t=clamp01((yr-activeLeg.start)/Math.max(0.01,activeLeg.end-activeLeg.start))
  aim=slerpGeo(activeLeg.from,activeLeg.to,t)
  legZoom=dispersalZoomFor(activeLeg)
 }else{
  const prev=d.legs.findLast(l=>l.end<yr)
  const next=d.legs.find(l=>l.start>yr)
  if(prev&&next){
   const t=clamp01((yr-prev.end)/Math.max(0.01,next.start-prev.end))
   aim=slerpGeo(prev.to,next.from,smooth(0,1,t))
   legZoom=interpolate(dispersalZoomFor(prev),dispersalZoomFor(next),t)
   displayLeg=prev
  }else if(prev){
   aim=prev.to
   legZoom=a===0?1.25:dispersalZoomFor(prev)
   displayLeg=prev
  }else if(next){
   aim=d.native.slice(0,2)
   legZoom=1.45
  }
 }
 // Ease zoom smoothly in at window entry and gently back out at Present Day
 const rampIn=smooth(0,0.12,wFrac)
 const z=a===0&&!current.extinct?1.22:interpolate(1.0,legZoom,rampIn)
 return {aim,zoom:z,leg:displayLeg,year:yr,win}
}

function drawTransportIcon(ctx,mode,x,y,angle,px){
 ctx.save()
 ctx.translate(x,y);ctx.rotate(angle);ctx.scale(px,px)
 ctx.shadowBlur=6;ctx.shadowColor='#08121d'
 if(mode==='plane'){
  ctx.fillStyle='#ffffff';ctx.strokeStyle='#0e2738';ctx.lineWidth=1
  ctx.beginPath()
  ctx.moveTo(11,0)
  ctx.lineTo(2,1.8);ctx.lineTo(-2,10);ctx.lineTo(-4.5,9.5);ctx.lineTo(-2.5,1.8)
  ctx.lineTo(-8,1.5);ctx.lineTo(-10.5,4.8);ctx.lineTo(-12,4.4);ctx.lineTo(-10.2,0)
  ctx.lineTo(-12,-4.4);ctx.lineTo(-10.5,-4.8);ctx.lineTo(-8,-1.5)
  ctx.lineTo(-2.5,-1.8);ctx.lineTo(-4.5,-9.5);ctx.lineTo(-2,-10);ctx.lineTo(2,-1.8)
  ctx.closePath();ctx.fill();ctx.stroke()
 }else if(mode==='canoe'){
  ctx.strokeStyle='#ffda97';ctx.fillStyle='#c98e46';ctx.lineWidth=1.1
  ctx.beginPath();ctx.moveTo(11,-3);ctx.quadraticCurveTo(0,-5,-11,-3);ctx.quadraticCurveTo(0,-1.5,11,-3);ctx.fill()
  ctx.beginPath();ctx.moveTo(11,3);ctx.quadraticCurveTo(0,5,-11,3);ctx.quadraticCurveTo(0,1.5,11,3);ctx.fill()
  ctx.beginPath();ctx.moveTo(-4,-3);ctx.lineTo(-4,3);ctx.moveTo(3,-3);ctx.lineTo(3,3);ctx.stroke()
  ctx.fillStyle='#fff2d2'
  ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(-7,-9);ctx.quadraticCurveTo(-2,-2,-5,0);ctx.closePath();ctx.fill()
 }else if(mode==='ship'){
  ctx.fillStyle='#d8e6f0';ctx.strokeStyle='#152b3b';ctx.lineWidth=1
  ctx.beginPath()
  ctx.moveTo(11,0);ctx.lineTo(4,4.2);ctx.lineTo(-10,4);ctx.lineTo(-9,-4);ctx.lineTo(4,-4.2);ctx.closePath()
  ctx.fill();ctx.stroke()
  ctx.fillStyle='#ffca72'
  ctx.beginPath();ctx.moveTo(3,-4);ctx.lineTo(-5,-4);ctx.lineTo(-3,4);ctx.lineTo(3,4);ctx.closePath();ctx.fill()
 }else if(mode==='wing'){
  ctx.fillStyle='#ff9a2e';ctx.strokeStyle='#1a1208';ctx.lineWidth=1
  ctx.beginPath();ctx.moveTo(2,0);ctx.quadraticCurveTo(7,-10,-2,-9);ctx.quadraticCurveTo(-6,-5,-1,0);ctx.fill();ctx.stroke()
  ctx.beginPath();ctx.moveTo(2,0);ctx.quadraticCurveTo(7,10,-2,9);ctx.quadraticCurveTo(-6,5,-1,0);ctx.fill();ctx.stroke()
  ctx.fillStyle='#1b120b';ctx.beginPath();ctx.ellipse(0,0,5,1.2,0,0,Math.PI*2);ctx.fill()
 }else if(mode==='raft'){
  // Floating emerald vegetation & driftwood mat with subtle white wake
  ctx.strokeStyle='rgba(210,245,255,0.75)';ctx.lineWidth=1.1
  ctx.beginPath();ctx.moveTo(-12,-4);ctx.quadraticCurveTo(-7,-8,-2,-7);ctx.moveTo(-12,4);ctx.quadraticCurveTo(-7,8,-2,7);ctx.stroke()
  ctx.fillStyle='#7c532d';ctx.strokeStyle='#2a1a0b';ctx.lineWidth=0.9
  ctx.beginPath();ctx.roundRect(-8,-4.5,16,9,2.5);ctx.fill();ctx.stroke()
  ctx.beginPath();ctx.moveTo(-7,-1.5);ctx.lineTo(7,-1.5);ctx.moveTo(-7,1.5);ctx.lineTo(7,1.5);ctx.stroke()
  ctx.fillStyle='#4f9d5a'
  ctx.beginPath();ctx.arc(-2,-2,3.4,0,Math.PI*2);ctx.arc(3,0.8,3.0,0,Math.PI*2);ctx.arc(1,-3.2,2.4,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#79cf77'
  ctx.beginPath();ctx.arc(2.5,-1,1.6,0,Math.PI*2);ctx.fill()
 }else if(mode==='balloon'){
  // Billowing silver silk threads carrying a tiny golden spider
  ctx.strokeStyle='rgba(240,248,255,0.9)';ctx.lineWidth=1.1
  ctx.beginPath();ctx.moveTo(0,2);ctx.quadraticCurveTo(6,-5,12,-8);ctx.moveTo(0,2);ctx.quadraticCurveTo(2,-8,6,-11);ctx.moveTo(0,2);ctx.quadraticCurveTo(-6,-5,-10,-7);ctx.stroke()
  ctx.fillStyle='#ffd24c';ctx.strokeStyle='#3a1e08';ctx.lineWidth=0.9
  ctx.beginPath();ctx.arc(0,3.2,3.4,0,Math.PI*2);ctx.fill();ctx.stroke()
  ctx.fillStyle='#d93f2e'
  ctx.beginPath();ctx.arc(-1,2.6,0.7,0,Math.PI*2);ctx.arc(1,2.6,0.7,0,Math.PI*2);ctx.fill()
 }else if(mode==='drift'){
  // Tectonic microcontinent ark chevron
  ctx.fillStyle='#e6b273';ctx.strokeStyle='#2c1808';ctx.lineWidth=1
  ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-2,6.5);ctx.lineTo(-9,3.5);ctx.lineTo(-5,0);ctx.lineTo(-9,-3.5);ctx.lineTo(-2,-6.5);ctx.closePath();ctx.fill();ctx.stroke()
  ctx.fillStyle='#5c9d62';ctx.beginPath();ctx.ellipse(-1,0,4.2,2.8,0,0,Math.PI*2);ctx.fill()
 }else{
  ctx.fillStyle='#72e4ff';ctx.strokeStyle='#072630';ctx.lineWidth=1.2
  ctx.beginPath();ctx.arc(0,0,4.8,0,Math.PI*2);ctx.fill();ctx.stroke()
 }
 ctx.restore()
}

function drawDispersalRoutes(ctx,size,px,dot){
 if(observing)return
 const win=dispersalWindow()
 if(!win||age>win.startAge+1e-9)return
 const d=win.d
 const yr=dispersalYearAt(Math.max(win.endAge,age),win)
 ctx.save()
 const [nx,ny,nz]=dot(d.native[0],d.native[1])
 if(nz>0){
  ctx.strokeStyle='#ffca72';ctx.fillStyle='#ffca7238';ctx.lineWidth=1.8*px
  ctx.beginPath();ctx.arc(nx,ny,10*px,0,Math.PI*2);ctx.fill();ctx.stroke()
  ctx.fillStyle='#fff3c6';ctx.beginPath();ctx.arc(nx,ny,3.8*px,0,Math.PI*2);ctx.fill()
  registerHit({x:nx,y:ny,r:13*px,kind:'origin',title:d.native[2],sub:d.native[3],action:()=>jump(win.startAge)})
 }
 for(const leg of d.legs){
  if(yr<leg.start)continue
  const progress=clamp01((yr-leg.start)/Math.max(0.01,leg.end-leg.start))
  const stepsN=28
  const isOcean=['canoe','ship','plane','wing','raft','balloon','drift'].includes(leg.mode)
  const color=leg.mode==='canoe'?'#ffda97':leg.mode==='plane'?'#7ee8ff':leg.mode==='ship'?'#9ad1ff':leg.mode==='wing'?'#ffaa48':leg.mode==='raft'?'#7be08a':leg.mode==='balloon'?'#fff1a8':leg.mode==='drift'?'#f2a866':'#ff8a6b'
  ctx.strokeStyle=color;ctx.lineWidth=(progress<1?2.3:1.55)*px
  ctx.globalAlpha=age===0&&!current.extinct?0.72:1.0
  if(leg.mode==='plane'||leg.mode==='balloon')ctx.setLineDash([5*px,4*px])
  else if(leg.mode==='raft')ctx.setLineDash([7*px,3*px])
  else ctx.setLineDash([])
  ctx.beginPath()
  let started=false,lastP=null,prevP=null
  for(let i=0;i<=stepsN;i++){
   const f=i/stepsN*progress
   const pt=slerpGeo(leg.from,leg.to,f)
   const [u,v,z]=dot(pt[0],pt[1])
   if(z<0){started=false;continue}
   if(!started){ctx.moveTo(u,v);started=true}else ctx.lineTo(u,v)
   prevP=lastP;lastP=[u,v]
  }
  ctx.stroke();ctx.setLineDash([])
  ctx.globalAlpha=1
  if(progress>=1){
   const [tx,ty,tz]=dot(leg.to[0],leg.to[1])
   if(tz>0){
    ctx.fillStyle=color;ctx.strokeStyle='#07131e';ctx.lineWidth=1.1*px
    ctx.beginPath();ctx.arc(tx,ty,4.2*px,0,Math.PI*2);ctx.fill();ctx.stroke()
    const targetAge=Math.max(win.endAge,(2026-leg.end)/1e6)
    registerHit({x:tx,y:ty,r:11*px,kind:'dispersal',title:leg.label,sub:formatDispersalYear(d,leg.start)+'–'+formatDispersalYear(d,leg.end),action:()=>jump(targetAge)})
   }
  }
  if(progress>0.01&&progress<0.999&&lastP){
   const angle=prevP?Math.atan2(lastP[1]-prevP[1],lastP[0]-prevP[0]):0
   drawTransportIcon(ctx,isOcean?leg.mode:'land',lastP[0],lastP[1],angle,px*1.15)
  }
 }
 ctx.restore()
}
