// Ten additional deeply researched featured journeys spanning living,
// human-transported/invasive and extinct species. Appended after redfoot so
// existing featured indices 0..4 remain stable.
Object.assign(refs,{
 trex:['AMNH · Tyrannosaurus rex','https://www.amnh.org/exhibitions/permanent/saurischian-dinosaurs/tyrannosaurus-rex'],
 yixian:['Xu et al. · Dilong & early tyrannosauroids','https://www.nature.com/articles/nature02855'],
 hellcreek:['USGS · Hell Creek Formation','https://ngmdb.usgs.gov/Geolex/UnitRefs/HellCreekRefs_1880.html'],
 mammoth:['Palkopoulou et al. · Wrangel Island mammoths','https://doi.org/10.1016/j.cub.2015.04.007'],
 moeritherium:['Smithsonian · Early proboscideans','https://naturalhistory.si.edu/research/paleobiology'],
 thylacine:['National Museum of Australia · Thylacine','https://www.nma.gov.au/defining-moments/resources/extinction-of-thylacine'],
 riversleigh:['Australian Museum · Riversleigh thylacinids','https://australian.museum/learn/australia-over-time/extinct-animals/thylacinus-cynocephalus/'],
 dodo:['Natural History Museum · The Dodo','https://www.nhm.ac.uk/discover/dodo-facts.html'],
 mauritius:['Hume · History of the Dodo','https://www.tandfonline.com/doi/abs/10.1080/08912960600639400'],
 polrat:['Matisoo-Smith & Robins · Pacific rat & human dispersal','https://www.pnas.org/doi/10.1073/pnas.0403120101'],
 python:['USGS · Burmese pythons in Florida','https://www.usgs.gov/faqs/how-have-burmese-pythons-spread-florida'],
 dorcas:['Dorcas et al. · Everglades mammal declines','https://www.pnas.org/doi/10.1073/pnas.1115226109'],
 canetoad:['Urban et al. · Australian cane toad invasion','https://doi.org/10.1098/rspb.2007.0185'],
 shark:['Shimada et al. · Great white shark origins','https://www.tandfonline.com/doi/full/10.1080/02724634.2014.946953'],
 sharktag:['Block et al. · Pelagic predator tracking','https://www.nature.com/articles/nature10082'],
 monarch:['Zhan et al. · Genetics of monarch migration','https://www.nature.com/articles/nature13812'],
 penguin:['Slack et al. · Early Paleocene penguins','https://doi.org/10.1093/molbev/msk001'],
 eocenePeng:['Thomas et al. · Fossil penguins & Antarctic cooling','https://www.pnas.org/doi/10.1073/pnas.1912925117']
})

const mkLine=rows=>[...rows,[131567,'group','cellular organisms']].map(([id,rank,latin])=>({id,rank,latin}))

const tRex={
 id:436495,common:'Tyrannosaurus rex',latin:'Tyrannosaurus rex',ref:'trex',art:88,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Archosauria Dinosauria Theropoda Coelurosauria Tyrannosauridae',
 line:mkLine([[436494,'genus','Tyrannosaurus'],[436493,'family','Tyrannosauridae'],[436492,'clade','Coelurosauria'],[436491,'clade','Theropoda'],[436489,'clade','Saurischia'],[436486,'clade','Dinosauria'],[8492,'clade','Archosauria'],[1329799,'clade','Archelosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Hell Creek · Laramidia',aim:[-106.5,47.5],zones:[[-106,47,8,6]],
 extinct:{ageMa:66,phase:6.2,yearLabel:'66 Ma · Chicxulub impact',cause:'End-Cretaceous mass extinction triggered by the Chicxulub asteroid impact.'},
 desc:'Apex predator of Late Cretaceous western North America (Laramidia). Its lineage ended abruptly 66 million years ago during the Chicxulub impact event.',
 area:'Late Cretaceous fossil occurrences center on western North America (Montana, South Dakota, Wyoming, Alberta). Extinct 66 Ma.'
}

const mammoth={
 id:37349,common:'Woolly mammoth',latin:'Mammuthus primigenius',ref:'mammoth',art:89,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Eutheria Proboscidea Elephantidae',
 line:mkLine([[37348,'genus','Mammuthus'],[9780,'family','Elephantidae'],[9779,'order','Proboscidea'],[311790,'group','Afrotheria'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Wrangel Island · Arctic Siberia',aim:[179.5,71.2],zones:[[179.5,71.2,4,2],[100,66,38,8],[-135,63,20,7]],
 extinct:{ageMa:0.004,yearLabel:'~4,000 years ago · Wrangel Island',cause:'Post-glacial warming, shrinking tundra steppe, human hunting on the mainland, and final isolation bottleneck on Wrangel Island.'},
 desc:'Adapted to the vast Ice Age mammoth steppe from Europe to Beringia. Mainland herds vanished near 11,000 years ago; a small isolated population persisted on Wrangel Island until about 4,000 years ago.',
 area:'Pleistocene mammoth steppe spanned Eurasia and northern North America. The final isolated population survived on Wrangel Island until ~4,000 years ago.'
}

const thylacine={
 id:9275,common:'Thylacine',latin:'Thylacinus cynocephalus',ref:'thylacine',art:91,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Metatheria Dasyuromorphia Thylacinidae',
 line:mkLine([[9274,'genus','Thylacinus'],[9273,'family','Thylacinidae'],[38608,'order','Dasyuromorphia'],[9263,'clade','Metatheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Tasmania · Hobart',aim:[147.33,-42.88],zones:[[146.8,-42.2,3,2.5]],
 extinct:{ageMa:0.00009,year:1936,yearLabel:'1936 CE · Beaumaris Zoo, Hobart',cause:'Intensive government bounty hunting, habitat clearance, introduced dogs, and disease.'},
 desc:'The largest known carnivorous marsupial of recent times — a classic example of convergent evolution with placental canids. Lost from mainland Australia ~3,000 years ago; the last known individual died in Hobart in 1936.',
 area:'Historically inhabited mainland Australia, New Guinea and Tasmania. Restricted to Tasmania before its extinction in 1936.'
}

const dodo={
 id:187135,common:'Dodo',latin:'Raphus cucullatus',ref:'dodo',art:92,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Archosauria Dinosauria Aves Columbiformes Raphidae',
 line:mkLine([[187134,'genus','Raphus'],[187131,'family','Raphidae'],[8929,'order','Columbiformes'],[3078114,'clade','Neoaves'],[8825,'group','Neognathae'],[8782,'class','Aves'],[436492,'clade','Coelurosauria'],[436491,'clade','Theropoda'],[436486,'clade','Dinosauria'],[8492,'clade','Archosauria'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Mauritius · Indian Ocean',aim:[57.55,-20.28],zones:[[57.55,-20.28,2.5,2]],
 extinct:{ageMa:0.000345,year:1681,yearLabel:'~1681 CE · Mauritius',cause:'Introduced pigs, rats, crab-eating macaques, deforestation, and hunting following Dutch sailing ship arrivals in 1598.'},
 desc:'A flightless island pigeon endemic to Mauritius. In less than a century after Dutch ships arrived in 1598 carrying invasive predators, the dodo disappeared.',
 area:'Endemic solely to the island of Mauritius in the Indian Ocean. Extinct circa 1681 CE.'
}

const polynesianRat={
 id:34854,common:'Polynesian rat',latin:'Rattus exulans',ref:'polrat',art:93,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Eutheria Glires Rodentia Muridae',
 line:mkLine([[10114,'genus','Rattus'],[10066,'family','Muridae'],[9989,'order','Rodentia'],[314147,'clade','Glires'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Island SE Asia & Pacific',aim:[-150,-16],zones:[[112,2,12,8],[168,-12,18,12],[-155,20,4,3],[-109,-27,2,2],[173,-39,5,6]],
 desc:'Carried across the vast Pacific Ocean aboard double-hulled Polynesian voyaging canoes over 3,000 years. Archaeological rat bones trace one of humanity’s greatest oceanic migrations.',
 area:'Native to Island Southeast Asia. Transported across Polynesia by Austronesian and Polynesian voyagers to Hawaiʻi, Rapa Nui, and Aotearoa.'
}

const burmesePython={
 id:176946,common:'Burmese python',latin:'Python bivittatus',ref:'python',art:94,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Lepidosauria Squamata Serpentes Pythonidae',
 line:mkLine([[37579,'genus','Python'],[34984,'family','Pythonidae'],[8570,'group','Serpentes'],[8509,'order','Squamata'],[8504,'class','Lepidosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Southeast Asia & South Florida',aim:[100,15],zones:[[99,16,12,10],[-80.9,25.5,2.5,2]],
 desc:'A giant constrictor native to Southeast Asia. Imported internationally by airplane for the exotic pet trade, released and escaped snakes established a breeding population in Florida’s Everglades.',
 area:'Native to tropical Southeast Asia. Established invasive population across the southern Florida Everglades following late 20th-century pet trade introductions.'
}

const caneToad={
 id:8386,common:'Cane toad',latin:'Rhinella marina',ref:'canetoad',art:95,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amphibia Anura Bufonidae',
 line:mkLine([[651667,'genus','Rhinella'],[8382,'family','Bufonidae'],[8342,'order','Anura'],[8292,'class','Amphibia'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'South America & Australia',aim:[145,-17],zones:[[-62,-4,18,16],[136,-16,14,7],[-157,21,2,2],[-66,18,2,1.5]],
 desc:'Native to South and Central America, intentionally shipped and flown to Puerto Rico, Hawaiʻi, and Queensland in the 1920s–1930s for sugar-cane beetle control — triggering one of the world’s fastest amphibian invasions.',
 area:'Native range covers northern South America to southern Texas. Introduced via ship and air to the Caribbean, Hawaiʻi and Australia.'
}

const greatWhite={
 id:13397,common:'Great white shark',latin:'Carcharodon carcharias',ref:'shark',art:96,
 tags:'Metazoa Bilateria Vertebrata Gnathostomata Chondrichthyes Selachii Lamniformes Lamnidae',
 line:mkLine([[13396,'genus','Carcharodon'],[3681280,'family','Lamnidae'],[30496,'order','Lamniformes'],[7778,'group','Elasmobranchii'],[7777,'class','Chondrichthyes'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Temperate & subtropical seas',aim:[-128,31],zones:[[-123,35,8,9],[20,-35,9,5],[142,-36,12,6],[-70,40,6,5]],
 desc:'A warm-bodied apex mackerel shark descended from ancient cartilaginous fishes over 400 million years old. Individuals routinely cross entire ocean basins between California, Hawaiʻi, South Africa, and Australia.',
 area:'Global temperate and subtropical coastal and pelagic seas.'
}

const monarch={
 id:13037,common:'Monarch butterfly',latin:'Danaus plexippus',ref:'monarch',art:97,
 tags:'Metazoa Bilateria Arthropoda Hexapoda Insecta Lepidoptera Nymphalidae Danainae',
 line:mkLine([[13036,'genus','Danaus'],[33415,'family','Nymphalidae'],[7088,'order','Lepidoptera'],[33392,'group','Endopterygota'],[7496,'group','Pterygota'],[50557,'class','Insecta'],[6960,'group','Hexapoda'],[197562,'clade','Pancrustacea'],[6656,'phylum','Arthropoda'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Americas & Pacific islands',aim:[-100,29],zones:[[-96,35,18,12],[-100.3,19.6,3,2.5],[-157,21,3,2],[150,-32,5,6],[174,-39,3,4]],
 desc:'Famous for multi-generational migrations spanning thousands of kilometers between Canada and central Mexico. In the 1800s, monarchs also dispersed across the Pacific and Atlantic alongside wind, flight, and milkweed-bearing ships.',
 area:'Native to the Americas; 19th-century expansions established populations across Hawaiʻi, Samoa, Australia, New Zealand, and the Azores.'
}

const emperorPenguin={
 id:9233,common:'Emperor penguin',latin:'Aptenodytes forsteri',ref:'penguin',art:98,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Archosauria Dinosauria Aves Sphenisciformes Spheniscidae',
 line:mkLine([[9232,'genus','Aptenodytes'],[9231,'family','Spheniscidae'],[9230,'order','Sphenisciformes'],[3078114,'clade','Neoaves'],[8825,'group','Neognathae'],[8782,'class','Aves'],[436492,'clade','Coelurosauria'],[436491,'clade','Theropoda'],[436486,'clade','Dinosauria'],[8492,'clade','Archosauria'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Antarctic sea ice',aim:[166,-76],zones:[[165,-75,18,4],[-40,-72,18,3],[45,-68,18,3]],
 desc:'Descended from flying avian dinosaurs whose Paleocene ancestors traded aerial wings for dense hydrofoil flippers. The largest living penguin breeds during the Antarctic winter directly on coastal sea ice.',
 area:'Circumpolar Antarctic fast-ice shelves and adjacent Southern Ocean waters.'
}

featured.push(tRex,mammoth,thylacine,dodo,polynesianRat,burmesePython,caneToad,greatWhite,monarch,emperorPenguin)

events.push(
 // T. rex & dinosaurs
 [240,'Early archosaurs','Upright reptile ancestors','Agile Triassic archosaurs set the stage for both crocodilians and dinosaurs.','trex',82,'Archosauria'],
 [150,'Feathered theropods','Bird-line dinosaurs','Jurassic theropods evolved insulating feathers and hollow bones long before powered flight.','trex',83,'Dinosauria'],
 [125,'Early tyrannosauroids','Yixian Formation · China','Small feathered tyrannosauroids like Dilong already sported protofeathers millions of years before T. rex.','yixian',null,'Tyrannosauridae'],
 [68,'Tyrannosaurus rex','Hell Creek · Laramidia','One of the largest land predators ever evolved dominated western North America in the final two million years of the Cretaceous.','hellcreek',88,'Tyrannosauridae'],
 // Mammoth & proboscideans
 [37,'Moeritherium','Eocene Egypt','Pig-sized amphibious early proboscideans lived in the lush coastal swamps of North Africa.','moeritherium',90,'Proboscidea'],
 [5,'Early mammoths','African origins','The genus Mammuthus emerged in Africa before dispersing northward into Eurasia and adapting to Ice Age cold.','mammoth',null,'Elephantidae'],
 [0.4,'Mammoth steppe','Siberia to Beringia','Woolly mammoths grazed a continuous glacial grassland stretching from Europe across Siberia into Alaska and Yukon.','mammoth',89,'Elephantidae'],
 [0.004,'Last mammoths','Wrangel Island · Arctic','Isolated by rising post-glacial seas, the final woolly mammoths survived on Wrangel Island until about 4,000 years ago.','mammoth',89,'Elephantidae'],
 // Thylacine & marsupials
 [100,'Gondwanan marsupials','Southern continents','Marsupials diversified across Cretaceous landmasses before radiating in isolation in Australia and South America.','riversleigh',null,'Metatheria'],
 [20,'Riversleigh thylacinids','Miocene Queensland','Ancient rainforests in northern Australia supported diverse early relatives of the modern thylacine.','riversleigh',86,'Thylacinidae'],
 [0.003,'Mainland disappearance','Australia · Holocene','Thylacines vanished from mainland Australia roughly 3,000 years ago, surviving only on predator-free Tasmania.','thylacine',null,'Thylacinidae'],
 [0.00009,'Extinction · 1936 CE','Beaumaris Zoo, Hobart','Decades of bounty hunting and habitat loss left the last known thylacine to die in captivity on September 7, 1936.','thylacine',91,'Thylacinidae'],
 // Dodo
 [40,'Early pigeons','Columbiformes diversification','Ancestors of pigeons and doves radiated across forests worldwide, eventually colonizing volcanic oceanic islands.','dodo',null,'Columbiformes'],
 [8,'Mauritius rises','Island isolation','Volcanic Mauritius offered abundant fruit and zero mammalian predators — allowing colonizing pigeons to lose flight.','mauritius',null,'Raphidae'],
 [0.000428,'Dutch arrival · 1598 CE','Mauritius','Dutch sailing ships reached Mauritius in 1598, introducing pigs, rats, and crab-eating macaques that ravaged ground nests.','mauritius',null,'Raphidae'],
 [0.000345,'Extinction · ~1681 CE','Mauritius','Less than a century after human arrival, the last widely accepted sighting of the dodo passed into history.','dodo',92,'Raphidae'],
 // Polynesian rat
 [55,'Early rodents','Eocene Glires','Small gnawing mammals radiated rapidly after the K-Pg extinction, developing ever-growing incisors.','polrat',102,'Glires'],
 [12,'Old World murids','Southeast Asia','True rats and mice diversified across Asian forests and islands before Rattus exulans evolved in Island SE Asia.','polrat',null,'Muridae'],
 [0.0033,'Lapita voyages','Polynesian canoes','Starting around 1300 BCE, Pacific voyagers carried Rattus exulans aboard double-hulled canoes across remote oceanic islands.','polrat',93,'Muridae'],
 // Burmese python
 [48,'Early pythons','Eocene constrictors','Powerful non-venomous constrictors radiated across Old World tropics after the extinction of non-avian dinosaurs.','python',null,'Pythonidae'],
 [15,'Asian forest pythons','Miocene Southeast Asia','Large ambush-hunting pythons flourished across Southeast Asian wetlands, rivers and grasslands.','python',94,'Pythonidae'],
 [0.000034,'Everglades breach · 1992','South Florida','Imported by airplane for the exotic pet trade, Burmese pythons established a breeding population in the Everglades after Hurricane Andrew.','dorcas',94,'Pythonidae'],
 // Cane toad
 [290,'Stem amphibians','Permian wetlands','Stout four-legged temnospondyls like Eryops dominated Paleozoic swamps long before modern frogs appeared.','canetoad',80,'Amphibia'],
 [200,'Early frogs','Early Jurassic leaps','Crown frogs and toads diversified around 200 Ma with elongated hind limbs and fused spine bones.','canetoad',81,'Anura'],
 [55,'South American toads','Paleogene Bufonidae · South America','Heavy-bodied warty toads with defensive parotoid poison glands originated near the Paleocene–Eocene boundary in South America.','canetoad',95,'Bufonidae'],
 [0.000091,'Australia release · 1935','Queensland','After intentional ship and air transport via Puerto Rico and Hawaiʻi, 102 cane toads were released in Gordonvale in 1935.','canetoad',95,'Bufonidae'],
 // Great white shark
 [420,'Early sharks','Silurian–Devonian seas','Cartilaginous skeletons and flexible jaws launched one of Earth’s most enduring vertebrate lineages.','shark',79,'Chondrichthyes'],
 [170,'Mesozoic sharks','Jurassic oceans','Modern lamniform and neoselachian shark body plans diversified alongside marine reptiles.','shark',null,'Elasmobranchii'],
 [11,'Broad-toothed ancestors','Miocene oceans','Cosmopolitodus hastalis, a likely close relative of great whites, hunted marine mammals worldwide.','shark',null,'Lamnidae'],
 [5,'Serrated apex predator','Pliocene Carcharodon','Carcharodon carcharias appeared with triangular serrated teeth, thriving as global ocean temperatures cooled.','sharktag',96,'Lamnidae'],
 // Monarch butterfly
 [320,'Winged insects','Carboniferous skies','Powered insect flight transformed terrestrial ecosystems over 150 million years before birds or bats.','monarch',77,'Hexapoda'],
 [100,'Butterflies & flowers','Cretaceous co-evolution','Early lepidopterans diversified in lockstep with flowering plants and nectar-feeding proboscises.','monarch',null,'Lepidoptera'],
 [20,'Milkweed specialists','Miocene Danainae','Ancestors of monarchs evolved tolerance to cardiac glycosides in milkweeds, gaining bright warning coloration.','monarch',97,'Danainae'],
 [0.00018,'Pacific crossing · 1840s','Hawaiʻi to Australia','Monarchs spread across Pacific islands and Australia in the mid-19th century as milkweed plants traveled with ships.','monarch',97,'Danainae'],
 // Emperor penguin
 [61,'Waimanu','Paleocene New Zealand','One of the oldest known penguins, Waimanu had already lost aerial flight and hunted fish with dense diving bones.','penguin',99,'Sphenisciformes'],
 [37,'Giant Eocene penguins','Southern Ocean cooling','As Antarctica cooled and circumpolar currents strengthened, penguin diversity surged across southern seas.','eocenePeng',99,'Sphenisciformes'],
 [4,'Antarctic sea ice','Pliocene Aptenodytes','Emperor penguins evolved thick insulating plumage, counter-current heat exchange and extreme winter breeding.','penguin',98,'Spheniscidae']
)

// Add curated local species for empty-search catalog discovery.
const catalogDiscover=[
 {latin:'Latimeria chalumnae',common:'Coelacanth',id:7897},
 {latin:'Limulus polyphemus',common:'Horseshoe crab',id:6850},
 {latin:'Ginkgo biloba',common:'Ginkgo',id:3311},
 {latin:'Panthera tigris',common:'Tiger',id:9694},
 {latin:'Alligator mississippiensis',common:'American alligator',id:8496},
 {latin:'Haliaeetus leucocephalus',common:'Bald eagle',id:52644},
 {latin:'Chelonia mydas',common:'Green sea turtle',id:8469},
 {latin:'Sequoiadendron giganteum',common:'Giant sequoia',id:99814}
]
