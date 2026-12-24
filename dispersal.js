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
 },
 komodo:{
  title:'Australian giant monitor island-hopping',
  subtitle:'Pliocene dispersal to the Lesser Sundas · 4.5 – 0 Ma',
  units:'ma',startYear:-4.5,endYear:0,source:'komodo',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[145,-20,'Queensland, Australia','Ancestral giant monitor'],
  legs:[
   {from:[145,-20],to:[125,-9.5],start:-4.2,end:-2.6,mode:'swim',label:'Australia → Timor Sea corridor',note:'Pliocene fossils show giant varanid lizards evolved in Australia before swimming across narrowed Timor Sea channels toward the Lesser Sundas.'},
   {from:[125,-9.5],to:[121.2,-8.6],start:-2.3,end:-0.9,mode:'swim',label:'Island-hopping → Flores',note:'Powerful swimmers dispersed westward from Timor toward Flores as Pleistocene glacial cycles lowered sea levels.'},
   {from:[121.2,-8.6],to:[119.5,-8.5],start:-0.7,end:-0.05,mode:'land',label:'Komodo & Rinca refuge',note:'Rising seas isolated Varanus komodoensis on Komodo, Rinca, Gili Motang and western Flores.'}
  ]
 },
 capuchin:{
  title:'Transatlantic raft to South America',
  subtitle:'Paleogene crossing from West Africa · 36 – 0 Ma',
  units:'ma',startYear:-36,endYear:0,source:'capuchin',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-10,6,'West Africa','Ancestral anthropoid'],
  legs:[
   {from:[-10,6],to:[-35,-6],start:-35,end:-31,mode:'raft',label:'Transatlantic vegetation raft',note:'During the Eocene–Oligocene, a narrower Atlantic (~1,500 km) and South Equatorial Current carried small African primates on floating river-island mats to South America.'},
   {from:[-35,-6],to:[-65,-4],start:-26,end:-8,mode:'land',label:'Amazonia radiation',note:'With no native monkeys competing in South America, platyrrhine primates diversified across Amazonian canopies into capuchins, howlers, spider monkeys and marmosets.'},
   {from:[-65,-4],to:[-83,9.5],start:-5,end:-0.05,mode:'bridge',label:'Isthmus of Panama → Central America',note:'As the Isthmus of Panama rose, capuchins expanded northward into Central American rainforests.'}
  ]
 },
 darwinsfinch:{
  title:'Storm-blown flight to Galápagos',
  subtitle:'Ancestral tanager beak radiation · 2.6 – 0 Ma',
  units:'ma',startYear:-2.6,endYear:0,source:'darwinsfinch',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-79,-2,'Coastal South America','Ancestral tanager'],
  legs:[
   {from:[-79,-2],to:[-90.3,-0.6],start:-2.5,end:-1.8,mode:'wing',label:'Flight → Galápagos Islands',note:'A small flock of South American grassquit-like tanagers was blown roughly 1,000 km west across the Pacific to newly emerged volcanic islands.'},
   {from:[-90.3,-0.6],to:[-90.9,-0.7],start:-1.5,end:-0.05,mode:'wing',label:'Archipelago beak radiation',note:'Island isolation and shifting food niches drove rapid divergence into 17–18 finch species specialized for seeds, cactus flowers, insects and wood-boring grubs.'}
  ]
 },
 iiwi:{
  title:'Trans-Pacific flight to Hawaiʻi',
  subtitle:'Eurasian rosefinch → Hawaiian honeycreeper · 5.8 – 0 Ma',
  units:'ma',startYear:-5.8,endYear:0,source:'iiwi',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[135,44,'East Asia','Ancestral Eurasian rosefinch'],
  legs:[
   {from:[135,44],to:[-159.5,22.1],start:-5.7,end:-4.6,mode:'wing',label:'Trans-Pacific flight → Kauaʻi',note:'Genomics reveals Hawaiian honeycreepers descended from a single Eurasian rosefinch ancestor swept thousands of kilometers across the North Pacific to ancient Kauaʻi.'},
   {from:[-159.5,22.1],to:[-156.5,20.8],start:-4.2,end:-2.6,mode:'wing',label:'Oʻahu & Maui Nui radiation',note:'Following the Hawaiian volcanic hotspot conveyor belt, descendants radiated into over 50 species with wildly varied bills for nectar, seeds and bark insects.'},
   {from:[-156.5,20.8],to:[-155.5,19.6],start:-2.0,end:-0.05,mode:'wing',label:'Hawaiʻi Island nectar forests',note:'The vivid scarlet ʻiʻiwi evolved a deeply decurved bill matching the curved blossoms of native lobeliads and ʻōhiʻa lehua.'}
  ]
 },
 camel:{
  title:'Out of North America via Beringia',
  subtitle:'Bering Land Bridge → Central Asia · 7.5 – 0 Ma',
  units:'ma',startYear:-7.5,endYear:0,source:'camel',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-105,42,'Western North America','Ancestral camelid'],
  legs:[
   {from:[-105,42],to:[175,65],start:-7.2,end:-5.5,mode:'bridge',label:'Bering Land Bridge → Siberia',note:'Camelids originated and diversified in North America for 40 million years before crossing the Bering Land Bridge into Eurasia during the Late Miocene.'},
   {from:[175,65],to:[105,46],start:-5.2,end:-2.8,mode:'land',label:'Eurasian steppe corridor',note:'Early Old World camels migrated south across cold Siberian steppes into Central Asia, Arabia and North Africa.'},
   {from:[105,46],to:[96,42],start:-2.5,end:-0.05,mode:'land',label:'Gobi & Taklamakan deserts',note:'Fat-storing humps, broad sand-walking footpads and closable nostrils adapted wild Bactrian camels to extreme desert temperature swings.'}
  ]
 },
 kangaroo:{
  title:'Antarctic corridor to Australia',
  subtitle:'South America → West Antarctica → Australia · 55 – 0 Ma',
  units:'ma',startYear:-55,endYear:0,source:'kangaroo',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-68,-45,'Patagonia · South America','Ancestral marsupial'],
  legs:[
   {from:[-68,-45],to:[-110,-75],start:-54,end:-45,mode:'bridge',label:'Warm forested West Antarctica',note:'During the warm Eocene greenhouse, lush southern-beech forests covered Antarctica — forming a living land bridge linking South America and Australia.'},
   {from:[-110,-75],to:[146,-41],start:-43,end:-34,mode:'bridge',label:'Tasmania–Australia crossing',note:'Early marsupials reached Australia before the Southern Ocean fully opened and Antarctica froze over.'},
   {from:[146,-41],to:[134,-25],start:-30,end:-0.05,mode:'land',label:'Australian outback radiation',note:'As Australia drifted north and dried, kangaroos evolved energy-saving elastic hopping to cross vast open plains.'}
  ]
 },
 kiwi:{
  title:'Tasman Sea flight to Zealandia',
  subtitle:'Australia → Aotearoa · 52 – 0 Ma',
  units:'ma',startYear:-52,endYear:0,source:'kiwi',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[145,-30,'Eastern Australia · Gondwana','Flying palaeognath ancestor'],
  legs:[
   {from:[145,-30],to:[172,-42],start:-50,end:-40,mode:'wing',label:'Tasman Sea flight → Zealandia',note:'Ancient DNA shows kiwis are closest relatives of Madagascar’s extinct elephant birds — pointing to flying ancestors dispersing across southern oceans rather than strictly overland drift.'},
   {from:[172,-42],to:[168,-45.5],start:-35,end:-0.05,mode:'land',label:'Flightless nocturnal icon',note:'Free of terrestrial mammalian predators in New Zealand, kiwis shrank their wings and evolved whisker-like feathers, nostrils at the bill tip and massive eggs.'}
  ]
 },
 galapagostortoise:{
  title:'Humboldt Current raft to Galápagos',
  subtitle:'Floating giant tortoises · 3.6 – 0 Ma',
  units:'ma',startYear:-3.6,endYear:0,source:'galapagostortoise',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-80,-3,'Coastal South America','Ancestral Chelonoidis'],
  legs:[
   {from:[-80,-3],to:[-89.6,-1.1],start:-3.5,end:-2.4,mode:'raft',label:'Ocean drift → Española & San Cristóbal',note:'Buoyant South American tortoises can survive months at sea without food or fresh water — riding the Humboldt Current roughly 1,000 km west to colonize the oldest Galápagos islands.'},
   {from:[-89.6,-1.1],to:[-91.1,-0.6],start:-2.1,end:-0.05,mode:'raft',label:'Island-hopping radiation',note:'Successive oceanic hops onto Santa Cruz, Floreana and Isabela produced distinct dome-shelled and saddleback giant tortoise lineages.'}
  ]
 },
 tuatara:{
  title:'Marooned on Zealandia',
  subtitle:'Last living rhynchocephalian · 65 – 0 Ma',
  units:'ma',startYear:-65,endYear:0,source:'tuatara',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[150,-40,'Eastern Gondwana','Last rhynchocephalian lineage'],
  legs:[
   {from:[150,-40],to:[168,-43],start:-64,end:-45,mode:'drift',label:'Zealandia rifts into the Pacific',note:'As the submerged continent Zealandia pulled away from Gondwana, it carried the last surviving branch of Rhynchocephalia — a reptile order that once lived beside dinosaurs worldwide.'},
   {from:[168,-43],to:[174.1,-40.9],start:-40,end:-0.05,mode:'land',label:'Offshore island refuge',note:'Cool-adapted and able to live past 100 years, tuatara endure today on predator-free offshore islands of Aotearoa (New Zealand).'}
  ]
 },
 baobab:{
  title:'Floating seed pods from Madagascar',
  subtitle:'Indian Ocean pod rafting · 12.5 – 0 Ma',
  units:'ma',startYear:-12.5,endYear:0,source:'baobab',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[46,-19,'Madagascar','Ancestral Adansonia'],
  legs:[
   {from:[46,-19],to:[38,-10],start:-12,end:-8,mode:'raft',label:'Indian Ocean seed-pod raft',note:'Genomics points to Madagascar as the evolutionary cradle of baobabs; buoyant woody fruit pods floated across the Mozambique Channel to mainland Africa (and in another lineage, all the way to NW Australia).'},
   {from:[38,-10],to:[15,10],start:-7,end:-0.05,mode:'land',label:'Pan-African savanna spread',note:'Water-storing trunks up to 10 m wide and bat-pollinated flowers allowed Adansonia digitata to thrive across seasonally dry African savannas for millennia.'}
  ]
 },
 galpeng:{
  title:'Antarctic & Humboldt Current swim',
  subtitle:'New Zealand → Equatorial Galápagos · 22 – 0 Ma',
  units:'ma',startYear:-22,endYear:0,source:'galpeng',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[171,-45,'Zealandia · New Zealand','Ancestral penguin'],
  legs:[
   {from:[171,-45],to:[-72,-42],start:-21,end:-14,mode:'swim',label:'Antarctic Circumpolar Current',note:'Descended from ancient New Zealand diving penguins, early Spheniscus ancestors rode cold southern ocean currents eastward to coastal South America.'},
   {from:[-72,-42],to:[-78,-10],start:-12,end:-4.5,mode:'swim',label:'Humboldt Current north',note:'Nutrient-rich, frigid water surging northward along Chile and Peru carried cold-water penguins up toward the tropics.'},
   {from:[-78,-10],to:[-91.2,-0.5],start:-4.0,end:-0.05,mode:'swim',label:'Equatorial upwelling → Galápagos',note:'Riding the Cromwell Current’s chilly upwelling, Spheniscus mendiculus became the only penguin species living naturally on and north of the Equator.'}
  ]
 },
 pupfish:{
  title:'Pleistocene pluvial lakes to Devils Hole',
  subtitle:'Lake Manly & Amargosa River dry up · 60 ka – Present',
  units:'ka',startYear:-60,endYear:0,showLakes:true,source:'pupfish',
  formatYear:y=>y<=-0.5?Math.round(Math.abs(y))+' ka':'Present',
  native:[-116.82,36.25,'Lake Manly · Death Valley','Pleistocene pluvial megalake'],
  legs:[
   {from:[-116.82,36.25],to:[-116.22,35.88],start:-58,end:-22,mode:'lake',label:'Lake Manly → Lake Tecopa',note:'During wet Ice Age pluvials, Lake Manly filled Death Valley up to 180 meters deep and linked via the flowing Amargosa River to Lake Tecopa, Lake Mojave and Ash Meadows.'},
   {from:[-116.22,35.88],to:[-116.291,36.426],start:-20,end:-11,mode:'lake',label:'Lakes dry → Ash Meadows & Devils Hole',note:'As Earth warmed after the Last Glacial Maximum, Lake Manly, Lake Tecopa, Lake Mojave, Lake Lahontan and Lake Bonneville evaporated into salt pans — stranding pupfish in isolated desert springs.'},
   {from:[-116.291,36.426],to:[-116.288,36.428],start:-9,end:-0.2,mode:'land',label:'Devils Hole geothermal cavern',note:'Isolated inside a single 33 °C geothermal limestone cavern in Nevada with a sunlit algae shelf roughly 3 × 6 m, Cyprinodon diabolis endures in the smallest natural habitat of any vertebrate.'}
  ]
 }
}

// Clade-level biogeographic journeys keyed by exact NCBI taxon IDs in species.line.
// Unlocks peer-reviewed animated journeys across ~10,000+ catalog species automatically.
const cladeDispersals={
 // Madagascar endemic radiations (Mozambique Channel rafting)
 376915:dispersals.lemur, // Lemuriformes
 9369:{
  title:'Mozambique Channel raft to Madagascar',
  subtitle:'Tenrec colonization from Africa · 42 – 0 Ma',
  units:'ma',startYear:-42,endYear:0,source:'lemur',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[39,-14,'East Africa','Ancestral afrotherian'],
  legs:[
   {from:[39,-14],to:[46.2,-17.5],start:-40,end:-30,mode:'raft',label:'Storm raft → Madagascar',note:'A single Paleogene founding lineage of small insectivorous afrotherians crossed the Mozambique Channel on floating vegetation mats from East Africa.'},
   {from:[46.2,-17.5],to:[47,-20],start:-26,end:-0.05,mode:'land',label:'Adaptive radiation',note:'Free from mainland mammals, tenrecs converged on hedgehogs, shrews, moles and even otters across Madagascar.'}
  ]
 },
 379589:{
  title:'Mozambique Channel raft to Madagascar',
  subtitle:'Fossa & euplerid carnivoran arrival · 25 – 0 Ma',
  units:'ma',startYear:-25,endYear:0,source:'lemur',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[40,-15,'East Africa','Ancestral herpestid-like carnivoran'],
  legs:[
   {from:[40,-15],to:[46,-17.5],start:-24,end:-18,mode:'raft',label:'Storm raft → Madagascar',note:'Molecular clocks show all Madagascar carnivorans (fossa, fanaloka, Malagasy mongooses) descend from one mongoose-like ancestor that rafted from Africa.'},
   {from:[46,-17.5],to:[46.8,-21.5],start:-15,end:-0.05,mode:'land',label:'Malagasy apex predators',note:'In isolation, this single colonist diversified into Madagascar’s unique native carnivoran family (Eupleridae).'}
  ]
 },
 40248:{
  title:'Indian Ocean chameleon rafting',
  subtitle:'Madagascar → Africa, India & Seychelles · 48 – 0 Ma',
  units:'ma',startYear:-48,endYear:0,source:'lemur',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[46.5,-19,'Madagascar','Ancestral chameleon'],
  legs:[
   {from:[46.5,-19],to:[38,-10],start:-46,end:-36,mode:'raft',label:'Raft → East Africa',note:'Biogeographic reconstructions suggest early chameleons originated in Madagascar before dispersing by oceanic raft across the Mozambique Channel.'},
   {from:[38,-10],to:[74,14],start:-32,end:-18,mode:'raft',label:'Monsoon raft → India & Seychelles',note:'Subsequent ocean-current rafting carried chameleon lineages across the Indian Ocean to India, Socotra, the Comoros and Seychelles.'},
   {from:[38,-10],to:[12,35],start:-15,end:-0.05,mode:'land',label:'African & Mediterranean spread',note:'Overland expansion carried chameleons across tropical Africa and up to southern Europe and the Middle East.'}
  ]
 },
 // Transatlantic rafting to South America
 9479:dispersals.capuchin, // Platyrrhini (all New World monkeys)
 10139:{ // Caviidae
  title:'Transatlantic raft · Caviomorph rodents',
  subtitle:'West Africa → South America · 41 – 0 Ma',
  units:'ma',startYear:-41,endYear:0,source:'capuchin',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-8,8,'West Africa','Ancestral hystricomorph rodent'],
  legs:[
   {from:[-8,8],to:[-36,-6],start:-40,end:-34,mode:'raft',label:'Transatlantic vegetation raft',note:'Eocene fossils in Peruvian Amazonia (~41 Ma) confirm rodents crossed the narrower Paleogene Atlantic from Africa aboard storm-uprooted vegetation rafts.'},
   {from:[-36,-6],to:[-62,-16],start:-30,end:-0.05,mode:'land',label:'South American radiation',note:'Descendants diversified into guinea pigs, capybaras, chinchillas, agoutis, degus and New World porcupines.'}
  ]
 },
 // Pacific & Galápagos iconic avian/mollusk radiations
 48881:dispersals.darwinsfinch, // Geospiza
 87174:dispersals.darwinsfinch, // Camarhynchus
 48879:dispersals.darwinsfinch, // Certhidea
 48887:dispersals.darwinsfinch, // Platyspiza
 3036778:dispersals.iiwi, // Drepanis
 64800:dispersals.iiwi, // Himatione
 64803:dispersals.iiwi, // Loxops
 115910:dispersals.achatinella, // Achatinellidae
 145667:{ // Partulidae
  title:'Pacific rafting · Polynesian tree snails',
  subtitle:'Western Pacific → Remote Polynesia · 10 – 0 Ma',
  units:'ma',startYear:-10,endYear:0,source:'achatinella',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[145,-6,'Melanesia · Western Pacific','Ancestral partulid snail'],
  legs:[
   {from:[145,-6],to:[-172,-13.8],start:-9.5,end:-5.8,mode:'raft',label:'Oceanic raft → Samoa & Tonga',note:'Partulid snails dispersed thousands of kilometers eastward across the Pacific, likely aboard storm debris or hitchhiking on migratory birds.'},
   {from:[-172,-13.8],to:[-149.5,-17.6],start:-5.2,end:-2.0,mode:'raft',label:'Island-hopping → Society Islands',note:'Volcanic archipelagos from Tahiti to Moorea fostered explosive speciation across isolated valleys.'},
   {from:[-149.5,-17.6],to:[-140,-9],start:-1.6,end:-0.05,mode:'raft',label:'Marquesas & Austral Islands',note:'Distinct island radiations evolved live-bearing reproduction and striking shell polymorphisms.'}
  ]
 },
 // Seychelles & Zealandia Gondwanan relics
 8423:dispersals.seyfrog, // Sooglossidae
 1277735:dispersals.seycaecilian, // Indotyphlidae
 8505:dispersals.tuatara, // Sphenodontia
 8820:dispersals.kiwi, // Apterygidae
 // Classic Beringia & Great American Biotic Interchange mammals
 9788:{ // Equidae (start at 2.8 Ma so Equus caballus at 40/25/4 Ma stays in deep time!)
  title:'Bering Land Bridge · Equus dispersal',
  subtitle:'North America → Eurasia & Africa · 2.8 – 0 Ma',
  units:'ma',startYear:-2.8,endYear:0,source:'wolf',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-105,41,'North American plains','Ancestral Equus'],
  legs:[
   {from:[-105,41],to:[172,64],start:-2.7,end:-1.8,mode:'bridge',label:'Beringia crossing · ~2.6 Ma',note:'True single-toed Equus horses evolved in North America before crossing the Bering Land Bridge into Eurasia near the start of the Pleistocene.'},
   {from:[172,64],to:[45,42],start:-1.5,end:-0.05,mode:'land',label:'Eurasian & African savannas',note:'Old World lineages radiated into wild horses, Asiatic asses and African zebras.'}
  ]
 },
 9835:{ // Camelidae (camels + llamas)
  title:'Beringia & Panama · Camelid dispersal',
  subtitle:'North America → Asia & South America · 7.5 – 0 Ma',
  units:'ma',startYear:-7.5,endYear:0,source:'camel',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-105,42,'Western North America','Ancestral camelid'],
  legs:[
   {from:[-105,42],to:[105,46],start:-7.2,end:-5.0,mode:'bridge',label:'Bering Land Bridge → Asia',note:'Late Miocene camelids crossed Beringia into Eurasia and Africa, founding Bactrian camels and dromedaries.'},
   {from:[-105,42],to:[-72,-18],start:-3.2,end:-1.5,mode:'bridge',label:'Isthmus of Panama → Andes',note:'Pliocene relatives moved south across the rising Isthmus of Panama during the Great American Biotic Interchange.'},
   {from:[-72,-18],to:[-70,-16],start:-1.2,end:-0.05,mode:'land',label:'Deserts & Andean highlands',note:'Descendants survive today as camels in arid Eurasia/Africa and llamas, alpacas, guanacos and vicuñas in South America.'}
  ]
 },
 9780:{ // Elephantidae (start at 6.5 Ma so Loxodonta africana at 10 Ma stays in deep time!)
  title:'Out of Africa · Elephant family',
  subtitle:'Sinai corridor → Eurasia · 6.5 – 0 Ma',
  units:'ma',startYear:-6.5,endYear:0,source:'mammoth',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[35,2,'East Africa','Ancestral elephantid'],
  legs:[
   {from:[35,2],to:[58,28],start:-6.2,end:-3.5,mode:'bridge',label:'Sinai–Levantine corridor → Eurasia',note:'Modern elephantids originated in Africa before dispersing across the Levantine land bridge into Asia, Europe and eventually Beringia.'},
   {from:[58,28],to:[82,20],start:-3.0,end:-0.05,mode:'land',label:'African savannas & Asian forests',note:'Lineages diverged into forest-dwelling Asian elephants (Elephas) and savanna/forest African elephants (Loxodonta).'}
  ]
 },
 9608:{ // Canidae
  title:'Global canid dispersal',
  subtitle:'North America → Eurasia & South America · 7.5 – 0 Ma',
  units:'ma',startYear:-7.5,endYear:0,source:'wolf',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-105,43,'North America','Ancestral canid'],
  legs:[
   {from:[-105,43],to:[65,52],start:-7.2,end:-5.2,mode:'bridge',label:'Bering Land Bridge → Eurasia',note:'Evolving in North America for 30 million years, late Miocene canids crossed Beringia to colonize Eurasia and Africa.'},
   {from:[-105,43],to:[-60,-15],start:-3.0,end:-1.2,mode:'bridge',label:'Isthmus of Panama → South America',note:'When the Isthmus of Panama closed, foxes and wild dogs spread southward across the Andes and pampas.'},
   {from:[-60,-15],to:[-48,-18],start:-1.0,end:-0.05,mode:'land',label:'Global radiation',note:'Today canids inhabit every continent except Antarctica.'}
  ]
 },
 9632:{ // Ursidae
  title:'Beringia & Panama · Bear dispersal',
  subtitle:'Eurasia → North & South America · 5.5 – 0 Ma',
  units:'ma',startYear:-5.5,endYear:0,source:'wolf',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[20,48,'Eurasia','Ancestral bear'],
  legs:[
   {from:[20,48],to:[-135,62],start:-5.2,end:-3.5,mode:'bridge',label:'Bering Land Bridge → North America',note:'Multiple bear lineages crossed Beringia from Eurasia into North America during the Late Miocene and Pleistocene.'},
   {from:[-135,62],to:[-74,-8],start:-2.8,end:-1.2,mode:'bridge',label:'Panama → South America',note:'Short-faced bears crossed the Isthmus of Panama, leaving the Andean spectacled bear as South America’s sole living bear.'},
   {from:[-74,-8],to:[-76,-12],start:-1.0,end:-0.05,mode:'land',label:'Boreal, alpine & polar niches',note:'Bears adapted from bamboo forests and tropical Andes to Arctic sea ice.'}
  ]
 },
 38609:dispersals.kangaroo, // Diprotodontia
 38608:dispersals.kangaroo, // Dasyuromorphia
 9348:{ // Xenarthra
  title:'Great American Biotic Interchange',
  subtitle:'South America → Central & North America · 5.5 – 0 Ma',
  units:'ma',startYear:-5.5,endYear:0,source:'capuchin',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-62,-15,'South America','Isolated South American xenarthran'],
  legs:[
   {from:[-62,-15],to:[-79,8],start:-5.0,end:-2.6,mode:'raft',label:'Island-hopping across closing seaway',note:'Sloths and early xenarthrans dispersed north across emerging volcanic islands before the Central American Seaway fully closed.'},
   {from:[-79,8],to:[-98,30],start:-2.4,end:-0.05,mode:'bridge',label:'Isthmus of Panama crossing',note:'Once the land bridge completed ~2.8 Ma, armadillos, anteaters and giant ground sloths spread deep into North America.'}
  ]
 },
 38605:{ // Didelphimorphia
  title:'Northward march of the opossums',
  subtitle:'South America → Panama → North America · 4.0 – 0 Ma',
  units:'ma',startYear:-4.0,endYear:0,source:'kangaroo',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-64,-12,'South America','South American marsupial'],
  legs:[
   {from:[-64,-12],to:[-82,9],start:-3.5,end:-1.5,mode:'bridge',label:'Isthmus of Panama → Central America',note:'After evolving in isolation across Cenozoic South America, opossums walked north across the rising Panamanian land bridge.'},
   {from:[-82,9],to:[-86,36],start:-1.2,end:-0.05,mode:'land',label:'North American expansion',note:'The Virginia opossum remains North America’s only living native marsupial north of Mexico.'}
  ]
 },
 // Global avian & aquatic radiations
 9230:{ // Sphenisciformes
  title:'Southern Ocean penguin dispersal',
  subtitle:'Zealandia → Circumpolar currents · 25 – 0 Ma',
  units:'ma',startYear:-25,endYear:0,source:'penguin',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[171,-45,'Zealandia · New Zealand','Early Paleogene penguin'],
  legs:[
   {from:[171,-45],to:[-70,-52],start:-24,end:-14,mode:'swim',label:'Antarctic Circumpolar Current',note:'As the Southern Ocean opened and cooled, penguins surfed the Antarctic Circumpolar Current from New Zealand to Antarctica and South America.'},
   {from:[-70,-52],to:[18,-34],start:-12,end:-4,mode:'swim',label:'Benguela & Humboldt Currents',note:'Cold upwelling currents carried penguins to southern Africa, western South America and even the Equator.'},
   {from:[18,-34],to:[45,-48],start:-3.5,end:-0.05,mode:'swim',label:'Southern Ocean seas',note:'Today 18 living penguin species span subantarctic islands, Antarctic sea ice and cold tropical upwellings.'}
  ]
 },
 9242:{ // Trochilidae
  title:'From Europe to the Americas',
  subtitle:'Fossil Eurotrochilus → Andean radiation · 25 – 0 Ma',
  units:'ma',startYear:-25,endYear:0,source:'monarch',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[10,48,'Paleogene Europe','Fossil Eurotrochilus ancestor'],
  legs:[
   {from:[10,48],to:[-115,48],start:-24,end:-16,mode:'wing',label:'Eurasia → Beringia → North America',note:'Surprisingly, the oldest modern-looking hummingbird fossils come from Oligocene Europe (~30 Ma) — before the lineage crossed Beringia into the Americas.'},
   {from:[-115,48],to:[-74,-6],start:-14,end:-6,mode:'wing',label:'South America & Andean uplift',note:'Reaching South America ~22 Ma, hummingbirds vanished from Europe and exploded into ~360 species alongside Andean mountain flowers.'},
   {from:[-74,-6],to:[-82,10],start:-5,end:-0.05,mode:'wing',label:'Pan-American nectar specialists',note:'Re-invasions northward re-established hummingbirds across Central and North America and the Caribbean.'}
  ]
 },
 9223:{ // Psittaciformes
  title:'Gondwanan parrot dispersal',
  subtitle:'Australasia → South America & Africa · 48 – 0 Ma',
  units:'ma',startYear:-48,endYear:0,source:'kiwi',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[145,-32,'Australia–Zealandia Gondwana','Ancestral parrot'],
  legs:[
   {from:[145,-32],to:[-66,-22],start:-46,end:-32,mode:'wing',label:'Trans-Antarctic dispersal → South America',note:'Originating in Australasian Gondwana, ancestral parrots crossed warm southern forests and seas into South America.'},
   {from:[-66,-22],to:[22,-5],start:-28,end:-14,mode:'wing',label:'Indian Ocean hops → Asia & Africa',note:'Over-water flights established parrot radiations across Africa, Madagascar, India and Southeast Asia.'},
   {from:[22,-5],to:[105,12],start:-12,end:-0.05,mode:'wing',label:'Pantropical parrot radiation',note:'Nearly 400 living species range from snowy New Zealand alpine keas to Amazonian macaws.'}
  ]
 },
 8113:{ // Cichlidae
  title:'Gondwanan breakup · Cichlid fishes',
  subtitle:'South America, Africa, Madagascar & India · 65 – 0 Ma',
  units:'ma',startYear:-65,endYear:0,source:'seycaecilian',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[25,-10,'Gondwanan freshwater basins','Ancestral cichlid'],
  legs:[
   {from:[25,-10],to:[-58,-8],start:-64,end:-45,mode:'drift',label:'Gondwanan split & marine bridge',note:'Closely mirroring Gondwanan fragmentation (aided by salt-tolerant early lineages), cichlids separated across South America, Africa, Madagascar and India.'},
   {from:[-58,-8],to:[32,-6],start:-40,end:-15,mode:'land',label:'Riverine radiations',note:'Tropical rivers diversified cichlids into angelfish, discus, oscars and tilapias.'},
   {from:[32,-6],to:[33.5,-10],start:-12,end:-0.05,mode:'land',label:'East African Great Lakes',note:'Lakes Victoria, Tanganyika and Malawi drove the fastest vertebrate adaptive radiations ever documented.'}
  ]
 },
 // Iconic Gondwanan plant lineages
 69108:dispersals.baobab, // Adansonia
 26779:{ // Nothofagus (southern beeches)
  title:'Gondwanan forests · Southern beeches',
  subtitle:'Antarctica → Patagonia, Australia & Zealandia · 65 – 0 Ma',
  units:'ma',startYear:-65,endYear:0,source:'tuatara',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[-70,-65,'West Antarctica · Gondwana','Gondwanan beech forest'],
  legs:[
   {from:[-70,-65],to:[148,-40],start:-64,end:-40,mode:'drift',label:'Continental breakup · Gondwana',note:'Fossil pollen shows Nothofagus once carpeted warm Cretaceous and Paleogene Antarctica, uniting South America, Australia, New Zealand and New Caledonia.'},
   {from:[148,-40],to:[172,-43],start:-35,end:-0.05,mode:'land',label:'Southern temperate rainforests',note:'Today southern beeches survive as living relics of those ancient polar forests.'}
  ]
 },
 4328:{ // Proteaceae
  title:'Gondwanan flora · Proteaceae',
  subtitle:'Southern Africa, Australia & South America · 65 – 0 Ma',
  units:'ma',startYear:-65,endYear:0,source:'tuatara',
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[30,-35,'Southern Gondwana','Ancient Gondwanan flora'],
  legs:[
   {from:[30,-35],to:[138,-32],start:-64,end:-42,mode:'drift',label:'Breakup of Southern Gondwana',note:'Proteas, banksias, waratahs and macadamias trace back to ancient Gondwanan heathlands fragmented by opening southern oceans.'},
   {from:[138,-32],to:[116,-32],start:-35,end:-0.05,mode:'land',label:'Cape Floristic & Australian heaths',note:'Nutrient-poor sandy soils in South Africa’s Cape and southwestern Australia drove breathtaking floral diversity.'}
  ]
 }
}
// Link additional New World caviomorph rodent families to the transatlantic rodent raft
for(const cid of [10147,10150,10158,30646,10161,30649])cladeDispersals[cid]=cladeDispersals[10139]
cladeDispersals[28741]=dispersals.pupfish // Cyprinodon (all desert pupfishes)

// Remote island/archipelago index mapped to exact regions.js entries (TDWG + Natural Earth)
const islandCatalog={
 128:{name:'Hawaiʻi',from:[-120,34],fromName:'Pacific rim · Americas',ageMa:5.0,kind:'volcanic',chain:[[-159.5,22.1,'Kauaʻi'],[-158.0,21.45,'Oʻahu'],[-156.4,20.8,'Maui Nui'],[-155.5,19.6,'Hawaiʻi Island']]},
 112:{name:'Galápagos',from:[-80,-2],fromName:'Coastal South America',ageMa:4.5,kind:'volcanic'},
 184:{name:'Madagascar',from:[39,-14],fromName:'East Africa',ageMa:45,kind:'continental'},
 486:{name:'Madagascar',from:[39,-14],fromName:'East Africa',ageMa:45,kind:'continental'},
 292:{name:'Seychelles',from:[73,14],fromName:'Western India · Gondwana',ageMa:65,kind:'continental'},
 433:{name:'Seychelles',from:[73,14],fromName:'Western India · Gondwana',ageMa:65,kind:'continental'},
 245:{name:'New Zealand',from:[148,-33],fromName:'Eastern Australia · Gondwana',ageMa:45,kind:'continental'},
 246:{name:'New Zealand',from:[148,-33],fromName:'Eastern Australia · Gondwana',ageMa:45,kind:'continental'},
 462:{name:'New Zealand',from:[148,-33],fromName:'Eastern Australia · Gondwana',ageMa:45,kind:'continental'},
 238:{name:'New Caledonia',from:[151,-26],fromName:'Eastern Australia · Zealandia',ageMa:37,kind:'continental'},
 535:{name:'New Caledonia',from:[151,-26],fromName:'Eastern Australia · Zealandia',ageMa:37,kind:'continental'},
 72:{name:'Canary Is.',from:[-9.5,31],fromName:'Northwest Africa',ageMa:14,kind:'volcanic'},
 185:{name:'Madeira',from:[-9.5,33],fromName:'Iberia & NW Africa',ageMa:12,kind:'volcanic'},
 24:{name:'Azores',from:[-9.2,38.7],fromName:'Iberia · Europe',ageMa:8,kind:'volcanic'},
 87:{name:'Cape Verde',from:[-17,15],fromName:'West Africa',ageMa:12,kind:'volcanic'},
 570:{name:'Cape Verde',from:[-17,15],fromName:'West Africa',ageMa:12,kind:'volcanic'},
 181:{name:'Mauritius',from:[47,-18],fromName:'Madagascar',ageMa:8,kind:'volcanic'},
 479:{name:'Mauritius',from:[47,-18],fromName:'Madagascar',ageMa:8,kind:'volcanic'},
 270:{name:'Réunion',from:[47,-19],fromName:'Madagascar',ageMa:5,kind:'volcanic'},
 272:{name:'Rodrigues',from:[57.6,-20.2],fromName:'Mauritius & Madagascar',ageMa:6,kind:'volcanic'},
 74:{name:'Comoros',from:[40.5,-13],fromName:'East Africa',ageMa:8,kind:'volcanic'},
 562:{name:'Comoros',from:[40.5,-13],fromName:'East Africa',ageMa:8,kind:'volcanic'},
 7:{name:'Aldabra',from:[47,-13],fromName:'Madagascar & East Africa',ageMa:6,kind:'volcanic'},
 298:{name:'Socotra',from:[49,15],fromName:'Southern Arabia',ageMa:20,kind:'continental'},
 388:{name:'Saint Helena',from:[13,-14],fromName:'Southwest Africa',ageMa:14,kind:'volcanic'},
 18:{name:'Ascension',from:[-10,6],fromName:'West Africa',ageMa:6,kind:'volcanic'},
 319:{name:'Tristan da Cunha',from:[18,-34],fromName:'Southern Africa',ageMa:6,kind:'volcanic'},
 104:{name:'Falkland Is.',from:[-66,-49],fromName:'Patagonia · South America',ageMa:25,kind:'continental'},
 391:{name:'Falkland Islands',from:[-66,-49],fromName:'Patagonia · South America',ageMa:25,kind:'continental'},
 293:{name:'South Georgia',from:[-62,-55],fromName:'Tierra del Fuego',ageMa:10,kind:'volcanic'},
 386:{name:'South Georgia',from:[-62,-55],fromName:'Tierra del Fuego',ageMa:10,kind:'volcanic'},
 152:{name:'Kerguelen',from:[28,-33],fromName:'Southern Africa',ageMa:15,kind:'volcanic'},
 105:{name:'Fiji',from:[147,-7],fromName:'New Guinea · Melanesia',ageMa:12,kind:'volcanic'},
 539:{name:'Fiji',from:[147,-7],fromName:'New Guinea · Melanesia',ageMa:12,kind:'volcanic'},
 281:{name:'Samoa',from:[178,-17.8],fromName:'Fiji · Melanesia',ageMa:6,kind:'volcanic'},
 383:{name:'American Samoa',from:[178,-17.8],fromName:'Fiji · Melanesia',ageMa:6,kind:'volcanic'},
 439:{name:'Samoa',from:[178,-17.8],fromName:'Fiji · Melanesia',ageMa:6,kind:'volcanic'},
 326:{name:'Tonga',from:[178,-17.8],fromName:'Fiji · Melanesia',ageMa:8,kind:'volcanic'},
 408:{name:'Tonga',from:[178,-17.8],fromName:'Fiji · Melanesia',ageMa:8,kind:'volcanic'},
 76:{name:'Cook Is.',from:[-172,-14],fromName:'Samoa · Polynesia',ageMa:6,kind:'volcanic'},
 464:{name:'Cook Islands',from:[-172,-14],fromName:'Samoa · Polynesia',ageMa:6,kind:'volcanic'},
 286:{name:'Society Is.',from:[-172,-14],fromName:'Western Polynesia',ageMa:5,kind:'volcanic'},
 199:{name:'Marquesas',from:[-149.4,-17.7],fromName:'Central Polynesia',ageMa:5.5,kind:'volcanic'},
 329:{name:'Tubuai Is.',from:[-149.4,-17.7],fromName:'Central Polynesia',ageMa:5.5,kind:'volcanic'},
 96:{name:'Easter Is.',from:[-130,-24],fromName:'Southeastern Polynesia',ageMa:4,kind:'volcanic'},
 263:{name:'Pitcairn Is.',from:[-149.4,-17.7],fromName:'Society Islands',ageMa:5,kind:'volcanic'},
 389:{name:'Pitcairn Islands',from:[-149.4,-17.7],fromName:'Society Islands',ageMa:5,kind:'volcanic'},
 342:{name:'Vanuatu',from:[147,-7],fromName:'New Guinea · Melanesia',ageMa:10,kind:'volcanic'},
 375:{name:'Vanuatu',from:[147,-7],fromName:'New Guinea · Melanesia',ageMa:10,kind:'volcanic'},
 299:{name:'Solomon Is.',from:[147,-6],fromName:'New Guinea',ageMa:12,kind:'volcanic'},
 428:{name:'Solomon Islands',from:[147,-6],fromName:'New Guinea',ageMa:12,kind:'volcanic'},
 198:{name:'Marianas',from:[125,13],fromName:'Philippines · Western Pacific',ageMa:8,kind:'volcanic'},
 380:{name:'Northern Mariana Islands',from:[125,13],fromName:'Philippines · Western Pacific',ageMa:8,kind:'volcanic'},
 82:{name:'Caroline Is.',from:[126,7],fromName:'Philippines · New Guinea',ageMa:10,kind:'volcanic'},
 148:{name:'Juan Fernández Is.',from:[-72,-33.5],fromName:'Central Chile',ageMa:5,kind:'volcanic'},
 248:{name:'Ogasawara-shoto',from:[139,35],fromName:'Japan · East Asia',ageMa:8,kind:'volcanic'},
 224:{name:'Norfolk Is.',from:[153,-28],fromName:'Eastern Australia',ageMa:4,kind:'volcanic'},
 597:{name:'Norfolk Island',from:[153,-28],fromName:'Eastern Australia',ageMa:4,kind:'volcanic'},
 85:{name:'Chatham Is.',from:[173,-41],fromName:'New Zealand',ageMa:4,kind:'volcanic'},
 154:{name:'Kermadec Is.',from:[176,-37],fromName:'New Zealand',ageMa:4,kind:'volcanic'},
 361:{name:'Christmas I.',from:[107,-7],fromName:'Java · Sunda Shelf',ageMa:6,kind:'volcanic'},
 65:{name:'Cocos (Keeling) I.',from:[102,-5],fromName:'Sumatra · SE Asia',ageMa:5,kind:'volcanic'},
 54:{name:'Chagos Archipelago',from:[77,9],fromName:'India & Sri Lanka',ageMa:8,kind:'volcanic'},
 186:{name:'Maldives',from:[77,9],fromName:'India & Sri Lanka',ageMa:6,kind:'volcanic'},
 483:{name:'Maldives',from:[77,9],fromName:'India & Sri Lanka',ageMa:6,kind:'volcanic'},
 29:{name:'Bermuda',from:[-76,35],fromName:'Eastern North America',ageMa:5,kind:'volcanic'},
 393:{name:'Bermuda',from:[-76,35],fromName:'Eastern North America',ageMa:5,kind:'volcanic'},
 86:{name:'Cuba',from:[-81,25],fromName:'Central America & Florida',ageMa:25,kind:'continental'},
 556:{name:'Cuba',from:[-81,25],fromName:'Central America & Florida',ageMa:25,kind:'continental'},
 145:{name:'Jamaica',from:[-83,14],fromName:'Central America',ageMa:15,kind:'volcanic'},
 505:{name:'Jamaica',from:[-83,14],fromName:'Central America',ageMa:15,kind:'volcanic'},
 267:{name:'Puerto Rico',from:[-72,18],fromName:'Greater Antilles',ageMa:20,kind:'continental'},
 384:{name:'Puerto Rico',from:[-72,18],fromName:'Greater Antilles',ageMa:20,kind:'continental'},
 25:{name:'Bahamas',from:[-80.5,25.5],fromName:'Florida & Cuba',ageMa:6,kind:'volcanic'},
 591:{name:'The Bahamas',from:[-80.5,25.5],fromName:'Florida & Cuba',ageMa:6,kind:'volcanic'},
 133:{name:'Iceland',from:[-6,58],fromName:'Northern Europe',ageMa:14,kind:'volcanic'},
 514:{name:'Iceland',from:[-6,58],fromName:'Northern Europe',ageMa:14,kind:'volcanic'},
 316:{name:'Tasmania',from:[145,-37.5],fromName:'Southeastern Australia',ageMa:12,kind:'continental'},
 302:{name:'Sri Lanka',from:[79,10],fromName:'Southern India',ageMa:10,kind:'continental'},
 422:{name:'Sri Lanka',from:[79,10],fromName:'Southern India',ageMa:10,kind:'continental'},
 314:{name:'Taiwan',from:[117,24],fromName:'Mainland East Asia',ageMa:8,kind:'continental'},
 414:{name:'Taiwan',from:[117,24],fromName:'Mainland East Asia',ageMa:8,kind:'continental'},
 306:{name:'Sulawesi',from:[116,0],fromName:'Borneo · Sunda Shelf',ageMa:20,kind:'continental'},
 261:{name:'Philippines',from:[117,18],fromName:'Asian mainland & Sunda',ageMa:18,kind:'volcanic'},
 449:{name:'Philippines',from:[117,18],fromName:'Asian mainland & Sunda',ageMa:18,kind:'volcanic'}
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

function buildCladeDispersal(species){
 if(!species||species.extinct||!species.line?.length)return null
 for(const t of species.line){
  if(Object.hasOwn(cladeDispersals,t.id))return cladeDispersals[t.id]
 }
 return null
}

function buildIslandDispersal(species,record){
 if(!species||species.extinct||!record||typeof regions==='undefined')return null
 const [source,,home,away]=record
 if(!home?.length||home.length>3||away?.length)return null
 if(!home.every(i=>Object.hasOwn(islandCatalog,i)))return null
 const key='isl:'+species.id
 if(dynamicDispersalCache.has(key))return dynamicDispersalCache.get(key)
 const isl=islandCatalog[home[0]]
 const dest=[regions[home[0]][1],regions[home[0]][2]]
 const ids=new Set((species.line||[]).map(t=>t.id))
 let mode='raft',modeTitle='Oceanic vegetation raft'
 if(ids.has(6893)){mode='balloon';modeTitle='Aerial silk ballooning'}
 else if(ids.has(8782)||ids.has(9397)||ids.has(7496)){mode='wing';modeTitle='Long-distance flight'}
 else if(ids.has(9721)||ids.has(9705)||ids.has(7777)||ids.has(7898)||ids.has(6605)){mode='swim';modeTitle='Ocean current swim'}
 else if(isl.kind==='continental'&&isl.ageMa>=20&&(ids.has(8292)||ids.has(8457)||ids.has(33090)||ids.has(6447))){mode='drift';modeTitle='Continental ark isolation'}
 const a=isl.ageMa
 let legs
 if(isl.chain?.length){
  const n=isl.chain.length
  const crossStart=Number((-a*0.96).toFixed(2)),crossEnd=Number((-a*0.72).toFixed(2))
  legs=[{
   from:isl.from,to:[isl.chain[0][0],isl.chain[0][1]],start:crossStart,end:crossEnd,mode,
   label:modeTitle+' → '+isl.chain[0][2],
   note:'Inferred biogeographic pathway based on island endemism in '+isl.name+' and '+mode+' dispersal traits of this lineage. Exact ancestral route and timing are estimated.'
  }]
  const remSpan=(a*0.66)/Math.max(1,n-1)
  for(let i=1;i<n;i++){
   const s=Number((-a*0.68+(i-1)*remSpan).toFixed(2))
   const e=Number(Math.min(-0.05,s+remSpan*0.80).toFixed(2))
   if(s>legs[legs.length-1].end){
    legs.push({
     from:[isl.chain[i-1][0],isl.chain[i-1][1]],to:[isl.chain[i][0],isl.chain[i][1]],start:s,end:Math.max(Number((s+0.05).toFixed(2)),e),
     mode:mode==='drift'?'land':mode,
     label:'Island-hopping → '+isl.chain[i][2],
     note:'Following the '+isl.name+' island chain, endemic lineages diversified sequentially across newly formed islands.'
    })
   }
  }
 }else{
  legs=[
   {from:isl.from,to:dest,start:Number((-a*0.95).toFixed(2)),end:Number((-a*0.45).toFixed(2)),mode,
    label:modeTitle+' → '+isl.name,
    note:'Inferred biogeographic pathway based on island endemism in '+isl.name+' ('+(source==='kew'?'Kew WCVP':source==='ioc'?'IOC World Bird List':'checklist')+') and '+mode+' dispersal traits of this lineage.'},
   {from:dest,to:[dest[0]+0.25,dest[1]-0.15],start:Number((-a*0.35).toFixed(2)),end:-0.05,mode:'land',
    label:isl.name+' endemic radiation',
    note:'Geographic isolation on '+isl.name+' fostered unique island-endemic adaptations and speciation.'}
  ]
 }
 const built={
  title:'Island-endemic arrival · '+isl.name,
  subtitle:'Inferred '+mode+' pathway from '+isl.fromName+' · '+a+' – 0 Ma',
  units:'ma',startYear:-a,endYear:0,source,dynamic:true,inferred:true,
  formatYear:y=>y<=-0.01?Math.abs(y).toFixed(1)+' Ma':'Present',
  native:[isl.from[0],isl.from[1],isl.fromName,'Inferred ancestral region'],
  legs
 }
 dynamicDispersalCache.set(key,built)
 return built
}

const dispersalById={34854:'polrat',176946:'python',8386:'canetoad',44386:'tick',187135:'dodo',13037:'monarch',50047:'redfoot',7160:'mosquito',10117:'blackrat',7460:'honeybee',115943:'achatinella',8450:'seycaecilian',356330:'seyfrog',233488:'happyface',51208:'mariguana',9447:'lemur',61221:'komodo',9516:'capuchin',48883:'darwinsfinch',3149790:'iiwi',9837:'camel',9321:'kangaroo',8822:'kiwi',66189:'galapagostortoise',8508:'tuatara',69109:'baobab',156760:'galpeng',69136:'pupfish'}
function activeDispersal(s=current){
 if(!s||isVirus(s)||isHuman())return null
 // A native-range disjunction cannot be dated from introduced checklist rows.
 if(relativesByRef.has(s.ref))return null
 const key=dispersals[s.ref]?s.ref:dispersalById[s.id]
 if(key&&dispersals[key])return dispersals[key]
 if(s===current&&regional&&regional[2]?.length&&regional[3]?.length)return buildRegionalDispersal(s,regional)
 const clade=buildCladeDispersal(s)
 if(clade)return clade
 if(s===current&&regional&&regional[2]?.length&&!regional[3]?.length)return buildIslandDispersal(s,regional)
 return null
}

// Unified timeline window: splices [startAge -> endAge] into the right tail of
// the main timeline scrubber with exact round-trip invertibility.
const dispersalSpan=0.28
function dispersalWindow(s=current){
 const d=activeDispersal(s)
 if(!d)return null
 const startAge=d.units==='ma'?Math.abs(d.startYear):d.units==='ka'?Math.abs(d.startYear)/1000:Math.max(1e-6,(2026-d.startYear)/1e6)
 const endAge=s.extinct?s.extinct.ageMa:d.units==='ma'?Math.abs(d.endYear):d.units==='ka'?Math.abs(d.endYear)/1000:Math.max(0,(2026-d.endYear)/1e6)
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
 return deg<4?3.25:deg<10?2.45:deg<18?1.95:deg<55?1.55:1.30
}

// Compute continuous camera aim + automatic zoom-in along the dispersal path
function dispersalCamera(a=age){
 // A historic introduction can end far from the native distribution.
 // Return Follow to the species map when playback reaches the present.
 if(a===0&&!current.extinct&&current.aim)return null
 const win=inDispersalWindow(a)
 if(!win)return null
 const d=win.d,yr=dispersalYearAt(a,win)
 const wFrac=clamp01((win.startAge-a)/Math.max(1e-9,win.startAge-win.endAge))
 const activeLeg=d.legs.find(l=>yr>=l.start&&yr<=l.end)
 let aim=d.native.slice(0,2),legZoom=1.35,displayLeg=activeLeg||null
 if(activeLeg){
  const t=clamp01((yr-activeLeg.start)/Math.max(1e-6,activeLeg.end-activeLeg.start))
  aim=slerpGeo(activeLeg.from,activeLeg.to,t)
  legZoom=dispersalZoomFor(activeLeg)
 }else{
  const prev=d.legs.findLast(l=>l.end<yr)
  const next=d.legs.find(l=>l.start>yr)
  if(prev&&next){
   const t=clamp01((yr-prev.end)/Math.max(1e-6,next.start-prev.end))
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
 }else if(mode==='swim'){
  // Sleek marine swimmer / flipper silhouette with turquoise current wake
  ctx.strokeStyle='rgba(86,224,255,0.8)';ctx.lineWidth=1.1
  ctx.beginPath();ctx.moveTo(-12,-4);ctx.quadraticCurveTo(-8,-6.5,-4,-5);ctx.moveTo(-12,4);ctx.quadraticCurveTo(-8,6.5,-4,5);ctx.stroke()
  ctx.fillStyle='#d8f4ff';ctx.strokeStyle='#082636';ctx.lineWidth=0.95
  ctx.beginPath();ctx.moveTo(10.5,0);ctx.quadraticCurveTo(3,-4.2,-6.5,-2.2);ctx.lineTo(-10,-5.2);ctx.lineTo(-8.2,0);ctx.lineTo(-10,5.2);ctx.lineTo(-6.5,2.2);ctx.quadraticCurveTo(3,4.2,10.5,0);ctx.closePath();ctx.fill();ctx.stroke()
  ctx.fillStyle='#0d3a4f';ctx.beginPath();ctx.ellipse(2,0,2.6,1.1,0,0,Math.PI*2);ctx.fill()
 }else if(mode==='bridge'){
  // Warm golden-ochre land-bridge causeway chevron with trail markers
  ctx.fillStyle='#e8b86d';ctx.strokeStyle='#2e1c08';ctx.lineWidth=1
  ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(1,6.5);ctx.lineTo(-3,4.2);ctx.lineTo(-10,4.2);ctx.lineTo(-8,0);ctx.lineTo(-10,-4.2);ctx.lineTo(-3,-4.2);ctx.lineTo(1,-6.5);ctx.closePath();ctx.fill();ctx.stroke()
  ctx.fillStyle='#fff2cf';ctx.beginPath();ctx.arc(-4.5,0,1.2,0,Math.PI*2);ctx.arc(-0.5,0,1.2,0,Math.PI*2);ctx.arc(3.5,0,1.2,0,Math.PI*2);ctx.fill()
 }else if(mode==='lake'){
  // Iridescent turquoise desert pupfish / freshwater swimmer with pale aqua wake
  ctx.strokeStyle='rgba(154,236,255,0.85)';ctx.lineWidth=1.0
  ctx.beginPath();ctx.moveTo(-11,-3.5);ctx.quadraticCurveTo(-7,-5.5,-3,-4.5);ctx.moveTo(-11,3.5);ctx.quadraticCurveTo(-7,5.5,-3,4.5);ctx.stroke()
  ctx.fillStyle='#4fd2ff';ctx.strokeStyle='#072536';ctx.lineWidth=0.95
  ctx.beginPath();ctx.moveTo(8.5,0);ctx.quadraticCurveTo(2,-4.4,-4.8,-2.0);ctx.lineTo(-8.8,-4.5);ctx.lineTo(-7.2,0);ctx.lineTo(-8.8,4.5);ctx.lineTo(-4.8,2.0);ctx.quadraticCurveTo(2,4.4,8.5,0);ctx.closePath();ctx.fill();ctx.stroke()
  ctx.fillStyle='#d8f7ff';ctx.beginPath();ctx.ellipse(2.5,-0.5,1.2,0.8,0,0,Math.PI*2);ctx.fill()
 }else{
  ctx.fillStyle='#72e4ff';ctx.strokeStyle='#072630';ctx.lineWidth=1.2
  ctx.beginPath();ctx.arc(0,0,4.8,0,Math.PI*2);ctx.fill();ctx.stroke()
 }
 ctx.restore()
}

function drawDispersalRoutes(ctx,size,px,dot){
 if(observing||age===0&&!current.extinct&&current.aim)return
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
  const progress=clamp01((yr-leg.start)/Math.max(1e-6,leg.end-leg.start))
  const stepsN=28
  const isIcon=['canoe','ship','plane','wing','raft','balloon','drift','swim','bridge','lake'].includes(leg.mode)
  const color=leg.mode==='canoe'?'#ffda97':leg.mode==='plane'?'#7ee8ff':leg.mode==='ship'?'#9ad1ff':leg.mode==='wing'?'#ffaa48':leg.mode==='raft'?'#7be08a':leg.mode==='balloon'?'#fff1a8':leg.mode==='drift'?'#f2a866':leg.mode==='swim'?'#56e0ff':leg.mode==='bridge'?'#e8b86d':leg.mode==='lake'?'#4fd2ff':'#ff8a6b'
  ctx.strokeStyle=color;ctx.lineWidth=(progress<1?2.3:1.55)*px
  ctx.globalAlpha=age===0&&!current.extinct?0.72:1.0
  if(leg.mode==='plane'||leg.mode==='balloon')ctx.setLineDash([5*px,4*px])
  else if(leg.mode==='raft')ctx.setLineDash([7*px,3*px])
  else if(leg.mode==='swim')ctx.setLineDash([6*px,3*px])
  else if(leg.mode==='bridge')ctx.setLineDash([4*px,2.5*px])
  else if(leg.mode==='lake')ctx.setLineDash([5*px,3*px])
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
    const targetAge=d.units==='ma'?Math.max(win.endAge,Math.abs(leg.end)):d.units==='ka'?Math.max(win.endAge,Math.abs(leg.end)/1000):Math.max(win.endAge,(2026-leg.end)/1e6)
    registerHit({x:tx,y:ty,r:11*px,kind:'dispersal',title:leg.label,sub:formatDispersalYear(d,leg.start)+'–'+formatDispersalYear(d,leg.end),action:()=>jump(targetAge)})
   }
  }
  if(progress>0.01&&progress<0.999&&lastP){
   const angle=prevP?Math.atan2(lastP[1]-prevP[1],lastP[0]-prevP[0]):0
   drawTransportIcon(ctx,isIcon?leg.mode:'land',lastP[0],lastP[1],angle,px*1.15)
  }
 }
 ctx.restore()
}
