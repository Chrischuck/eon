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
 eocenePeng:['Thomas et al. · Fossil penguins & Antarctic cooling','https://www.pnas.org/doi/10.1073/pnas.1912925117'],
 mosquito:['Azar et al. · Oldest fossil mosquito in Lebanese amber','https://doi.org/10.1016/j.cub.2023.10.047'],
 blackrat:['Aplin et al. · Multiple evolutionary histories of Rattus rattus','https://doi.org/10.1371/journal.pone.0026357'],
 honeybee:['Han et al. · Out-of-Africa origins of honey bees','https://doi.org/10.1186/1471-2148-12-94'],
 wolf:['Bergström et al. · Origins and legacy of Ice Age wolves','https://doi.org/10.1038/s41586-022-04824-9'],
 orca:['Morin et al. · Orca global phylogenomics','https://doi.org/10.1101/gr.102954.109'],
 komodo:['Hocknull et al. · Australian origins of Komodo dragons','https://doi.org/10.1371/journal.pone.0007241'],
 axolotl:['Smith et al. · Axolotl genome & neoteny','https://doi.org/10.1038/nature25458'],
 smilodon:['Meachen et al. · Rancho La Brea saber-toothed cats','https://doi.org/10.1126/sciadv.abo2883'],
 achatinella:['Holland & Hadfield · Hawaiian tree snail colonization','https://doi.org/10.1098/rspb.2004.2877'],
 seycaecilian:['San Mauro et al. · Gondwanan caecilian biogeography','https://doi.org/10.1093/molbev/msu109'],
 seyfrog:['Biju & Bossuyt · Nasikabatrachus & Sooglossidae split','https://doi.org/10.1038/nature02019'],
 happyface:['Gillespie et al. · Hawaiian Theridion grallator evolution','https://doi.org/10.1038/sj.hdy.6800116'],
 mariguana:['Rassmann · Galápagos iguana divergence','https://doi.org/10.1006/mpev.1996.0384'],
 lemur:['Yoder & Yang · Madagascar lemur rafting origins','https://doi.org/10.1111/j.0014-3820.2004.tb01604.x'],
 capuchin:['Bond et al. · Eocene primates of South America','https://doi.org/10.1038/nature14120'],
 darwinsfinch:['Lamichhaney et al. · Evolution of Darwin’s finches','https://doi.org/10.1038/nature14181'],
 iiwi:['Lerner et al. · Multilocus resolution of Hawaiian honeycreepers','https://doi.org/10.1016/j.cub.2011.09.039'],
 camel:['Rybczynski et al. · Mid-Pliocene Arctic camel','https://doi.org/10.1038/ncomms2516'],
 kangaroo:['Meredith et al. · Australidelphian marsupial phylogeny','https://doi.org/10.1016/j.ympev.2008.05.039'],
 kiwi:['Mitchell et al. · Ancient DNA & kiwi–elephant bird kinship','https://doi.org/10.1126/science.1251981'],
 galapagostortoise:['Poulakakis et al. · Galápagos giant tortoise biogeography','https://doi.org/10.1111/jbi.12041'],
 tuatara:['Gemmell et al. · The tuatara genome','https://doi.org/10.1038/s41586-020-2561-9'],
 baobab:['Wan et al. · Rise of baobab trees in Madagascar','https://doi.org/10.1038/s41586-024-07447-4'],
 galpeng:['Cole et al. · Genomic history of penguins','https://doi.org/10.1038/s41467-022-31508-9'],
 pupfish:['Martin et al. · Devils Hole pupfish genomics & Pleistocene pluvial refugia','https://doi.org/10.1098/rspb.2015.2334']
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

const tigerMosquito={
 id:7160,common:'Asian tiger mosquito',latin:'Aedes albopictus',ref:'mosquito',art:105,
 tags:'Metazoa Bilateria Arthropoda Hexapoda Insecta Pterygota Diptera Culicidae Aedes',
 line:mkLine([[53541,'subgenus','Stegomyia'],[7158,'genus','Aedes'],[1056966,'tribe','Aedini'],[43817,'subfamily','Culicinae'],[7157,'family','Culicidae'],[7147,'order','Diptera'],[33392,'group','Endopterygota'],[7496,'group','Pterygota'],[50557,'class','Insecta'],[6960,'group','Hexapoda'],[197562,'clade','Pancrustacea'],[6656,'phylum','Arthropoda'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'SE Asia · global invasion',aim:[106,16],zones:[[105,15,16,12],[-88,34,12,8],[12,43,8,5],[-45,-22,7,6]],
 desc:'Native to Southeast Asian forest edges, this distinctive black-and-white mosquito spread worldwide in the late 20th century inside rainwater-filled used tires shipped by container.',
 area:'Native to tropical and subtropical Southeast Asia; now established across Europe, the Americas and Africa.'
}

const blackRat={
 id:10117,common:'Black rat',latin:'Rattus rattus',ref:'blackrat',art:171,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Eutheria Glires Rodentia Muridae Rattus',
 line:mkLine([[10114,'genus','Rattus'],[39107,'subfamily','Murinae'],[10066,'family','Muridae'],[337687,'superfamily','Muroidea'],[9989,'order','Rodentia'],[314147,'clade','Glires'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'South Asia · global ports',aim:[75,18],zones:[[76,20,12,10],[12,43,14,7],[-75,22,12,14],[145,-30,10,8]],
 desc:'Originating in South Asia, the agile climbing ship rat rode ancient Indian Ocean, Roman Mediterranean and transatlantic sailing ships to become one of humanity’s oldest global commensals.',
 area:'Native to South Asia; introduced globally along historical maritime trade routes.'
}

const honeyBee={
 id:7460,common:'Western honey bee',latin:'Apis mellifera',ref:'honeybee',art:107,
 tags:'Metazoa Bilateria Arthropoda Hexapoda Insecta Pterygota Hymenoptera Apidae Apis',
 line:mkLine([[7459,'genus','Apis'],[83321,'tribe','Apini'],[70987,'subfamily','Apinae'],[7458,'family','Apidae'],[3042114,'clade','Anthophila'],[34735,'superfamily','Apoidea'],[7434,'clade','Aculeata'],[7399,'order','Hymenoptera'],[33392,'group','Endopterygota'],[7496,'group','Pterygota'],[50557,'class','Insecta'],[6960,'group','Hexapoda'],[197562,'clade','Pancrustacea'],[6656,'phylum','Arthropoda'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Europe, Africa & global',aim:[10,45],zones:[[12,45,22,12],[20,-2,18,22],[-92,38,24,10],[146,-30,10,8]],
 desc:'A social pollinator descending from Cretaceous bees that co-evolved with flowering plants. Human colonists carried wooden and straw hives across the oceans to nearly every continent.',
 area:'Native to Europe, Africa and western Asia; introduced worldwide for honey and crop pollination.'
}

const grayWolf={
 id:9612,common:'Gray wolf',latin:'Canis lupus',ref:'wolf',art:68,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Eutheria Carnivora Canidae Canis',
 line:mkLine([[9611,'genus','Canis'],[9608,'family','Canidae'],[379584,'suborder','Caniformia'],[33554,'order','Carnivora'],[314145,'clade','Laurasiatheria'],[1437010,'clade','Boreoeutheria'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Northern Hemisphere',aim:[60,55],zones:[[-112,56,28,12],[45,56,42,10],[115,52,22,10]],
 desc:'The largest wild member of the dog family, tracing back to Eocene North American canids. Ice Age gray wolves gave rise to domestic dogs through partnership with Paleolithic hunter-gatherers.',
 area:'Broad Holarctic distribution across tundra, boreal forests and temperate highlands of North America and Eurasia.'
}

const orca={
 id:9733,common:'Orca',latin:'Orcinus orca',ref:'orca',art:116,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Eutheria Artiodactyla Cetacea Delphinidae',
 line:mkLine([[9732,'genus','Orcinus'],[9726,'family','Delphinidae'],[9722,'parvorder','Odontoceti'],[9721,'infraorder','Cetacea'],[2653789,'clade','Whippomorpha'],[91561,'order','Artiodactyla'],[314145,'clade','Laurasiatheria'],[1437010,'clade','Boreoeutheria'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Global oceans',aim:[-126,50],zones:[[-126,50,12,8],[8,65,16,8],[160,-62,25,8],[-60,-52,14,8]],
 desc:'Earth’s largest oceanic dolphin — a toothed whale descended from Paleocene land-walking artiodactyls. Distinct vocal cultures hunt fish, seals and even baleen whales across every ocean.',
 area:'Cosmopolitan across all oceans from polar pack ice to tropical waters.'
}

const komodoDragon={
 id:61221,common:'Komodo dragon',latin:'Varanus komodoensis',ref:'komodo',art:118,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Lepidosauria Squamata Varanidae',
 line:mkLine([[8556,'genus','Varanus'],[8555,'family','Varanidae'],[1329920,'clade','Varanoidea'],[1330544,'clade','Paleoanguimorpha'],[8509,'order','Squamata'],[8504,'class','Lepidosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Lesser Sunda Islands',aim:[119.5,-8.5],zones:[[119.5,-8.5,2.2,1.2]],
 desc:'The world’s heaviest living lizard. Fossils in Queensland show Komodo-sized monitor lizards evolved in Australia before dispersing westward to Flores and Komodo during the Pliocene.',
 area:'Endemic to a small cluster of Indonesian islands including Komodo, Rinca, Gili Motang and western Flores.'
}

const axolotl={
 id:8296,common:'Axolotl',latin:'Ambystoma mexicanum',ref:'axolotl',art:161,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amphibia Caudata Ambystomatidae',
 line:mkLine([[8295,'genus','Ambystoma'],[8294,'family','Ambystomatidae'],[30367,'suborder','Salamandroidea'],[8293,'order','Caudata'],[8292,'class','Amphibia'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Xochimilco · Central Mexico',aim:[-99.1,19.26],zones:[[-99.1,19.26,1.2,1]],
 desc:'A critically endangered aquatic salamander famous for keeping external feathery gills throughout adulthood (neoteny) and regenerating lost limbs, heart tissue and parts of its brain.',
 area:'Wild populations restricted exclusively to remnant canals of Lake Xochimilco near Mexico City.'
}

const smilodon={
 id:13266,common:'Saber-toothed cat',latin:'Smilodon fatalis',ref:'smilodon',art:119,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Eutheria Carnivora Felidae',
 line:mkLine([[13265,'genus','Smilodon'],[2927071,'group','Felidae incertae sedis'],[9681,'family','Felidae'],[379583,'suborder','Feliformia'],[33554,'order','Carnivora'],[314145,'clade','Laurasiatheria'],[1437010,'clade','Boreoeutheria'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Rancho La Brea · Americas',aim:[-118.36,34.06],zones:[[-118,34,12,8],[-70,-18,12,18]],
 extinct:{ageMa:0.01,yearLabel:'~10,000 years ago · End Pleistocene',cause:'Loss of Ice Age megafaunal prey (bison, horses and ground sloths) combined with rapid post-glacial warming and human expansion.'},
 desc:'An ambush-hunting felid with 18 cm serrated canine teeth and heavily muscled forelimbs. Thousands of skeletons preserved in Los Angeles’ Rancho La Brea Tar Pits reveal social behavior and healed injuries.',
 area:'Pleistocene woodlands and savannas across North and western South America. Extinct ~10,000 years ago.'
}

featured.push(tigerMosquito,blackRat,honeyBee,grayWolf,orca,komodoDragon,axolotl,smilodon)

const oahuTreeSnail={
 id:115943,common:'Oʻahu tree snail',latin:'Achatinella mustelina',ref:'achatinella',art:138,
 tags:'Metazoa Bilateria Mollusca Gastropoda Stylommatophora Achatinellidae',
 line:mkLine([[115911,'genus','Achatinella'],[115910,'family','Achatinellidae'],[216365,'suborder','Orthurethra'],[6527,'order','Stylommatophora'],[120490,'clade','Eupulmonata'],[6448,'class','Gastropoda'],[6447,'phylum','Mollusca'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Oʻahu · Hawaiian Islands',aim:[-158.0,21.45],zones:[[-158.0,21.45,1.2,0.9]],
 desc:'Endemic to the misty mountain ridges of Oʻahu. Their ancestors crossed thousands of kilometers of open Pacific Ocean aboard storm-tossed rafts or birds before radiating into jewel-like island tree snails.',
 area:'Endemic to the Waiʻanae and Koʻolau ranges of Oʻahu, Hawaiʻi.'
}

const seychellesCaecilian={
 id:8450,common:'Seychelles caecilian',latin:'Hypogeophis rostratus',ref:'seycaecilian',art:150,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amphibia Gymnophiona Indotyphlidae',
 line:mkLine([[8449,'genus','Hypogeophis'],[1277735,'family','Indotyphlidae'],[8445,'order','Gymnophiona'],[8292,'class','Amphibia'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Granitic Seychelles',aim:[55.45,-4.68],zones:[[55.45,-4.68,1.2,1]],
 desc:'A burrowing, limbless amphibian stranded in the middle of the Indian Ocean when the granitic Seychelles microcontinent broke away from India ~65 million years ago.',
 area:'Endemic to the granitic inner islands of the Seychelles (Mahé, Praslin, La Digue, Silhouette).'
}

const seychellesFrog={
 id:356330,common:'Seychelles frog',latin:'Sooglossus sechellensis',ref:'seyfrog',art:185,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amphibia Anura Sooglossidae',
 line:mkLine([[356329,'genus','Sooglossus'],[8423,'family','Sooglossidae'],[650419,'superfamily','Sooglossoidea'],[8416,'suborder','Neobatrachia'],[8342,'order','Anura'],[8292,'class','Amphibia'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Granitic Seychelles',aim:[55.43,-4.65],zones:[[55.45,-4.68,1.2,1]],
 desc:'A fingernail-sized ancient frog whose closest living relative is India’s purple frog (Nasikabatrachus). Tectonic rifting around 65 Ma split this Gondwanan lineage across the Indian Ocean.',
 area:'Endemic to humid cloud-forest slopes on Mahé, Silhouette and Praslin, Seychelles.'
}

const happyFaceSpider={
 id:233488,common:'Hawaiian happy-face spider',latin:'Theridion grallator',ref:'happyface',art:151,
 tags:'Metazoa Bilateria Arthropoda Chelicerata Arachnida Araneae Theridiidae',
 line:mkLine([[233487,'genus','Theridion'],[34643,'family','Theridiidae'],[74975,'superfamily','Araneoidea'],[6893,'order','Araneae'],[6854,'class','Arachnida'],[6843,'subphylum','Chelicerata'],[6656,'phylum','Arthropoda'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Hawaiian Islands',aim:[-156.5,20.8],zones:[[-157.5,21.1,2.6,1.6]],
 desc:'Tiny translucent forest spiders displaying red-and-black "smiling face" abdomen patterns. Their ancestors reached Hawaiʻi by aerial silk ballooning across ~3,800 km of open Pacific.',
 area:'Endemic to native wet forests of Oʻahu, Molokaʻi, Maui and Hawaiʻi Island.'
}

const marineIguana={
 id:51208,common:'Galápagos marine iguana',latin:'Amblyrhynchus cristatus',ref:'mariguana',art:184,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Lepidosauria Squamata Iguanidae',
 line:mkLine([[51207,'genus','Amblyrhynchus'],[81952,'subfamily','Iguaninae'],[8515,'family','Iguanidae'],[8511,'infraorder','Iguania'],[8509,'order','Squamata'],[8504,'class','Lepidosauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Galápagos Islands',aim:[-90.5,-0.5],zones:[[-90.6,-0.5,1.8,1.5]],
 desc:'The world’s only seagoing lizard. Its South American ancestors drifted roughly 1,000 km west on storm-tossed vegetation rafts along the Humboldt Current before adapting to dive for kelp.',
 area:'Endemic exclusively to the volcanic coastlines of the Galápagos archipelago.'
}

const ringTailedLemur={
 id:9447,common:'Ring-tailed lemur',latin:'Lemur catta',ref:'lemur',art:170,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Eutheria Primates Strepsirrhini Lemuriformes Lemuridae',
 line:mkLine([[9446,'genus','Lemur'],[9445,'family','Lemuridae'],[376915,'infraorder','Lemuriformes'],[376911,'suborder','Strepsirrhini'],[9443,'order','Primates'],[314146,'clade','Euarchontoglires'],[1437010,'clade','Boreoeutheria'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[7742,'clade','Vertebrata'],[7711,'phylum','Chordata'],[33213,'clade','Bilateria'],[33208,'kingdom','Metazoa'],[2759,'domain','Eukaryota']]),
 place:'Southern Madagascar',aim:[46.8,-23.5],zones:[[45.8,-23.8,3.2,3.8]],
 desc:'Descended from small African primates that crossed the Mozambique Channel ~50 million years ago aboard a giant vegetation raft, radiating freely on Madagascar in the absence of monkeys and apes.',
 area:'Endemic to dry spiny forests and gallery woodlands of southern and southwestern Madagascar.'
}

featured.push(oahuTreeSnail,seychellesCaecilian,seychellesFrog,happyFaceSpider,marineIguana,ringTailedLemur)

const whiteFacedCapuchin={
 id:9516,common:'White-faced capuchin',latin:'Cebus capucinus',ref:'capuchin',art:175,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Eutheria Primates Platyrrhini Cebidae',
 line:mkLine([[9513,'genus','Cebus'],[38070,'group','Cebinae'],[9498,'family','Cebidae'],[9479,'group','Platyrrhini'],[314293,'group','Simiiformes'],[376913,'group','Haplorrhini'],[9443,'order','Primates'],[314146,'group','Euarchontoglires'],[1437010,'clade','Boreoeutheria'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'Central & northern South America',aim:[-83,9.5],zones:[[-84,10,4,3],[-76,6,4,4]],
 desc:'A tool-using New World monkey descended from African anthropoids that rafted roughly 1,500 km across the narrower Paleogene Atlantic Ocean ~35 million years ago.',
 area:'Tropical rainforests from Honduras through Panama into Colombia and Ecuador.'
}

const darwinsFinch={
 id:48883,common:'Medium ground finch',latin:'Geospiza fortis',ref:'darwinsfinch',art:186,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Archosauria Dinosauria Aves Passeriformes Thraupidae',
 line:mkLine([[48881,'genus','Geospiza'],[400783,'family','Thraupidae'],[9126,'order','Passeriformes'],[3073809,'clade','Australaves'],[3073808,'clade','Telluraves'],[3078114,'clade','Neoaves'],[8825,'group','Neognathae'],[8782,'class','Aves'],[436492,'clade','Coelurosauria'],[436491,'clade','Theropoda'],[436489,'clade','Saurischia'],[436486,'clade','Dinosauria'],[8492,'clade','Archosauria'],[1329799,'clade','Archelosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'Galápagos Islands',aim:[-90.3,-0.6],zones:[[-90.6,-0.6,1.8,1.5]],
 desc:'One of Darwin’s iconic Galápagos finches. A storm-blown South American tanager ancestor colonized the volcanic islands ~2.5 million years ago and radiated rapidly into specialized beak forms.',
 area:'Endemic to arid lowlands and scrub across the Galápagos archipelago.'
}

const iiwi={
 id:3149790,common:'ʻIʻiwi',latin:'Drepanis coccinea',ref:'iiwi',art:187,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Archosauria Dinosauria Aves Passeriformes Fringillidae',
 line:mkLine([[3036778,'genus','Drepanis'],[9133,'family','Fringillidae'],[175121,'group','Passeroidea'],[9126,'order','Passeriformes'],[3073809,'clade','Australaves'],[3073808,'clade','Telluraves'],[3078114,'clade','Neoaves'],[8825,'group','Neognathae'],[8782,'class','Aves'],[436492,'clade','Coelurosauria'],[436491,'clade','Theropoda'],[436489,'clade','Saurischia'],[436486,'clade','Dinosauria'],[8492,'clade','Archosauria'],[1329799,'clade','Archelosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'Hawaiian Islands',aim:[-156.2,20.4],zones:[[-157.5,21.0,2.8,1.8]],
 desc:'A scarlet Hawaiian honeycreeper with a deeply curved nectar bill. Genomics reveals all honeycreepers arose from a single Eurasian rosefinch ancestor swept across the North Pacific ~5.7 Ma.',
 area:'Native high-elevation ʻōhiʻa forests of Kauaʻi, Oʻahu, Maui and Hawaiʻi Island.'
}

const bactrianCamel={
 id:9837,common:'Bactrian camel',latin:'Camelus bactrianus',ref:'camel',art:169,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Eutheria Artiodactyla Camelidae',
 line:mkLine([[9836,'genus','Camelus'],[9835,'family','Camelidae'],[9834,'group','Tylopoda'],[91561,'order','Artiodactyla'],[314145,'group','Laurasiatheria'],[1437010,'clade','Boreoeutheria'],[9347,'clade','Eutheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'Gobi & Taklamakan deserts',aim:[96,42],zones:[[96,43,14,5]],
 desc:'Surprisingly, camels evolved in North America for 40 million years before crossing the Bering Land Bridge into Asia ~7 Ma and adapting to extreme Central Asian deserts.',
 area:'Arid steppe and cold desert basins of Central Asia and Mongolia.'
}

const redKangaroo={
 id:9321,common:'Red kangaroo',latin:'Osphranter rufus',ref:'kangaroo',art:168,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Mammalia Metatheria Diprotodontia Macropodidae',
 line:mkLine([[2182372,'genus','Osphranter'],[9307,'family','Macropodidae'],[38609,'order','Diprotodontia'],[9263,'clade','Metatheria'],[32525,'clade','Theria'],[40674,'class','Mammalia'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'Australian outback',aim:[134,-25],zones:[[134,-25,16,9]],
 desc:'The largest living marsupial. Its Paleogene ancestors walked from South America across warm, forested West Antarctica to reach Australia before the Southern Ocean opened.',
 area:'Arid and semi-arid interior plains of mainland Australia.'
}

const brownKiwi={
 id:8822,common:'Southern brown kiwi',latin:'Apteryx australis',ref:'kiwi',art:156,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Archosauria Dinosauria Aves Apterygiformes Apterygidae',
 line:mkLine([[8821,'genus','Apteryx'],[8820,'family','Apterygidae'],[8819,'order','Apterygiformes'],[8783,'group','Palaeognathae'],[8782,'class','Aves'],[436492,'clade','Coelurosauria'],[436491,'clade','Theropoda'],[436489,'clade','Saurischia'],[436486,'clade','Dinosauria'],[8492,'clade','Archosauria'],[1329799,'clade','Archelosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'Aotearoa · New Zealand',aim:[168,-45.5],zones:[[168.5,-45.5,2.5,2.5]],
 desc:'A nocturnal, flightless bird whose closest extinct kin are Madagascar’s giant elephant birds — showing that kiwi ancestors flew across southern seas to Zealandia.',
 area:'Temperate rainforests and shrublands of southwestern South Island and Stewart Island, New Zealand.'
}

const galapagosTortoise={
 id:66189,common:'Galápagos giant tortoise',latin:'Chelonoidis niger',ref:'galapagostortoise',art:188,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Testudines Testudinidae',
 line:mkLine([[1137846,'group','Chelonoidis nigra species complex'],[904181,'genus','Chelonoidis'],[8487,'family','Testudinidae'],[8486,'group','Testudinoidea'],[1579337,'clade','Durocryptodira'],[8464,'group','Cryptodira'],[8459,'order','Testudines'],[2841271,'group','Testudinata'],[1329799,'clade','Archelosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'Galápagos Islands',aim:[-90.4,-0.7],zones:[[-90.6,-0.6,2.0,1.6]],
 desc:'Buoyant South American tortoise ancestors drifted ~1,000 km west on the Humboldt Current to colonize the Galápagos ~3.5 Ma, diverging into distinct island giants.',
 area:'Volcanic highlands and arid lowlands across the Galápagos archipelago.'
}

const tuatara={
 id:8508,common:'Tuatara',latin:'Sphenodon punctatus',ref:'tuatara',art:189,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Lepidosauria Sphenodontia',
 line:mkLine([[8507,'genus','Sphenodon'],[8506,'family','Sphenodontidae'],[8505,'order','Sphenodontia'],[8504,'class','Lepidosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'New Zealand offshore islands',aim:[174.1,-40.9],zones:[[174.1,-40.9,2.2,2.8]],
 desc:'Not a lizard — the sole surviving member of Rhynchocephalia, a reptile order from the Triassic carried out to sea when Zealandia rifted away from Gondwana.',
 area:'Predator-free offshore islands of Aotearoa (New Zealand).'
}

const africanBaobab={
 id:69109,common:'African baobab',latin:'Adansonia digitata',ref:'baobab',art:190,
 tags:'Viridiplantae Streptophyta Embryophyta Tracheophyta Spermatophyta Magnoliopsida Malvales Malvaceae Adansonia',
 line:mkLine([[69108,'genus','Adansonia'],[214929,'group','Bombacoideae'],[3629,'family','Malvaceae'],[41938,'order','Malvales'],[91836,'clade','malvids'],[71275,'clade','rosids'],[1437201,'clade','Pentapetalae'],[91827,'clade','Gunneridae'],[71240,'clade','eudicotyledons'],[1437183,'clade','Mesangiospermae'],[3398,'class','Magnoliopsida'],[58024,'clade','Spermatophyta'],[78536,'clade','Euphyllophyta'],[58023,'clade','Tracheophyta'],[3193,'clade','Embryophyta'],[131221,'group','Streptophytina'],[35493,'phylum','Streptophyta'],[33090,'kingdom','Viridiplantae'],[2759,'domain','Eukaryota']]),
 place:'Sub-Saharan Africa',aim:[20,5],zones:[[18,8,22,12],[28,-16,14,10]],
 desc:'Genomes trace the cradle of baobabs to Madagascar; woody water-tight seed pods rafted across the Mozambique Channel to mainland Africa ~12 million years ago.',
 area:'Seasonally dry savannas across mainland sub-Saharan Africa; introduced in Madagascar and South Asia.'
}

const galapagosPenguin={
 id:156760,common:'Galápagos penguin',latin:'Spheniscus mendiculus',ref:'galpeng',art:191,
 tags:'Metazoa Bilateria Vertebrata Tetrapoda Amniota Sauropsida Archosauria Dinosauria Aves Sphenisciformes Spheniscidae',
 line:mkLine([[9239,'genus','Spheniscus'],[9231,'family','Spheniscidae'],[9230,'order','Sphenisciformes'],[3073812,'clade','Aequornithes'],[3078114,'clade','Neoaves'],[8825,'group','Neognathae'],[8782,'class','Aves'],[436492,'clade','Coelurosauria'],[436491,'clade','Theropoda'],[436489,'clade','Saurischia'],[436486,'clade','Dinosauria'],[8492,'clade','Archosauria'],[1329799,'clade','Archelosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'Galápagos Islands · Equator',aim:[-91.2,-0.5],zones:[[-91.3,-0.5,1.2,1.2]],
 desc:'The only penguin living naturally on the Equator. Its New Zealand-born lineage surfed the Antarctic Circumpolar and frigid Humboldt Currents thousands of kilometers north.',
 area:'Cold upwelling coasts of Fernandina and Isabela in the western Galápagos Islands.'
}

featured.push(whiteFacedCapuchin,darwinsFinch,iiwi,bactrianCamel,redKangaroo,brownKiwi,galapagosTortoise,tuatara,africanBaobab,galapagosPenguin)

const devilsHolePupfish={
 id:69136,common:"Devil's Hole pupfish",latin:'Cyprinodon diabolis',ref:'pupfish',art:192,
 tags:'Metazoa Bilateria Vertebrata Actinopterygii Teleostei Cyprinodontiformes Cyprinodontidae Cyprinodon',
 line:mkLine([[28741,'genus','Cyprinodon'],[136838,'group','Cyprinodontini'],[136836,'group','Cyprinodontinae'],[8076,'family','Cyprinodontidae'],[8087,'group','Cyprinodontoidei'],[28738,'order','Cyprinodontiformes'],[1489913,'group','Atherinomorphae'],[1489908,'clade','Ovalentaria'],[1489872,'clade','Percomorphaceae'],[123369,'clade','Euacanthomorphacea'],[123368,'clade','Acanthomorphata'],[123367,'clade','Ctenosquamata'],[123366,'clade','Eurypterygia'],[123365,'clade','Neoteleostei'],[1489388,'group','Euteleosteomorpha'],[186625,'clade','Clupeocephala'],[1489341,'clade','Osteoglossocephalai'],[32443,'group','Teleostei'],[41665,'group','Neopterygii'],[186623,'class','Actinopteri'],[7898,'group','Actinopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]),
 place:'Devils Hole · Death Valley, Nevada',aim:[-116.291,36.426],zones:[[-116.291,36.426,0.9,0.9]],
 desc:'Lives solely inside a single 33 °C geothermal limestone cavern in Ash Meadows, Nevada — stranded when giant Ice Age lakes like Lake Manly and Lake Tecopa dried into salt flats.',
 area:'Endemic to Devils Hole in the Amargosa Desert (Death Valley National Park), Nye County, Nevada.'
}

featured.push(devilsHolePupfish)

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
 [4,'Antarctic sea ice','Pliocene Aptenodytes','Emperor penguins evolved thick insulating plumage, counter-current heat exchange and extreme winter breeding.','penguin',98,'Spheniscidae'],
 // Asian tiger mosquito
 [130,'Earliest mosquitoes','Libanoculex · Lebanese amber','Lower Cretaceous Lebanese amber preserves Libanoculex intermedius (~130 Ma), demonstrating ancient mosquito mouthparts and scaled wings.','mosquito',null,'Culicidae'],
 [36,'Eocene Aedes','Poland & Baltic fossils','Fossil occurrences document true Aedes mosquitoes by the Late Eocene (~36 Ma), long before human-assisted global spread.','mosquito',null,'Aedes'],
 [0.000047,'Used-tire invasion · 1979–1985','Albania → Houston → Brazil','Container-shipped used tires carried desiccation-resistant Aedes albopictus eggs out of Asia across Europe and the Americas.','mosquito',null,'Aedes'],
 // Black rat
 [16,'Miocene murids','Early Rattus ancestors','Rodents of the mouse and rat family (Muridae) diversified across Asian forests before Rattus arose in South and Southeast Asia.','blackrat',null,'Muridae'],
 [0.0022,'Indian Ocean trade','Monsoon ships · ~200 BCE','Ancient maritime trade carried South Asian black rats west toward the Red Sea and Roman Mediterranean.','blackrat',null,'Rattus'],
 // Western honey bee
 [95,'Cretaceous bees','Apidae & flowering plants','Bees evolved branched pollen-carrying hairs in lockstep with the mid-Cretaceous radiation of flowering plants.','honeybee',null,'Apidae'],
 [25,'Oligocene Apis','European honey bee fossils','Early honey bee species (Apis) built wax combs across Eurasia well before modern Apis mellifera spread worldwide with human hives.','honeybee',null,'Apis'],
 [0.000404,'Shipborne hives · 1622 CE','Europe → Virginia','Colonists brought living straw hives of Apis mellifera across the Atlantic to North America, followed by Australia in 1822.','honeybee',null,'Apis'],
 // Gray wolf
 [38,'North American canids','Early dog family','Small fox-like Hesperocyoninae launched the dog family in Eocene North America (~38 Ma) before dispersing globally across Beringia.','wolf',68,'Canidae'],
 [0.02,'Wolves & early dogs','Paleolithic domestication','Ice Age gray wolf populations partnered with human hunter-gatherers, giving rise to the domestic dog.','wolf',68,'Canis'],
 // Orca
 [11,'Oceanic dolphins','Miocene Delphinidae','Fast-swimming, echolocating oceanic dolphins diversified rapidly in cooling Miocene seas (~11 Ma).','orca',null,'Delphinidae'],
 // Komodo dragon
 [4,'Australian giant monitors','Pliocene Queensland','Fossils prove Komodo-sized monitor lizards evolved in Australia before swimming and island-hopping to Flores and Komodo.','komodo',null,'Varanidae'],
 // Axolotl
 [165,'Jurassic salamanders','Crown Caudata','Early salamanders retained aquatic larval traits and four-limbed regenerative anatomy from the Middle Jurassic onward.','axolotl',null,'Caudata'],
 // Saber-toothed cat
 [25,'Early cats','Stem Felidae','Agile hypercarnivorous cats diverged around 25 Ma, splitting later into conical-toothed cats and saber-toothed machairodonts.','smilodon',null,'Felidae'],
 [0.01,'End of Smilodon','Rancho La Brea · ~10 ka','As Ice Age megafaunal prey vanished at the end of the Pleistocene, Smilodon fatalis disappeared across the Americas.','smilodon',null,'Smilodon'],
 // Island endemics: rafting, ballooning & Gondwanan arks
 [5.2,'Ancestral pacific snail','Before Hawaiian arrival','Before reaching Hawaiʻi, achatinellid snail ancestors lived across older Pacific-rim landmasses prior to crossing thousands of kilometers of open ocean.','achatinella',138,'Achatinellidae'],
 [65,'India–Seychelles rift','Gondwanan breakup','The granitic Seychelles microcontinent separated from India near 65 Ma, carrying ancient caecilians and sooglossid frogs out into the Indian Ocean.','seycaecilian',150,'Indotyphlidae'],
 [65,'Frog Gondwanan split','Sooglossidae · Nasikabatrachus','Tiny Seychelles frogs diverged from India’s purple frog lineage as tectonic rifting opened the western Indian Ocean.','seyfrog',185,'Sooglossidae'],
 [4.6,'Silk ballooning','Across the Pacific','Cobweb spider ancestors drifted across ~3,800 km of open ocean on fine silk threads caught in trade winds, colonizing Kauaʻi first.','happyface',151,'Theridiidae'],
 [9.2,'Humboldt Current raft','South America → Galápagos','Coastal iguana ancestors drifted west aboard floating vegetation mats along the Humboldt Current toward ancient proto-Galápagos islands.','mariguana',184,'Iguanidae'],
 [54,'Mozambique Channel raft','Africa → Madagascar','Early strepsirrhine primates crossed 400 km of ocean from East Africa aboard storm-uprooted vegetation rafts, founding all Madagascar lemurs.','lemur',null,'Lemuriformes'],
 // Ten iconic biogeographic marvels
 [35,'Transatlantic raft','West Africa → South America','Small African anthropoids drifted across a narrower Paleogene Atlantic Ocean (~1,500 km) aboard vegetation mats, founding all New World monkeys.','capuchin',103,'Platyrrhini'],
 [2.5,'Galápagos finch arrival','Storm-blown tanagers','South American tanager ancestors reached newly emerged Galápagos islands and radiated rapidly into diverse beak forms.','darwinsfinch',186,'Geospiza'],
 [5.7,'Pacific rosefinch flight','Eurasia → Kauaʻi','A single Eurasian rosefinch ancestor crossed the North Pacific to Kauaʻi, founding more than 50 Hawaiian honeycreeper species.','iiwi',187,'Drepanis'],
 [7.2,'Beringia camel crossing','North America → Eurasia','After evolving in North America for 40 million years, late Miocene camelids crossed the Bering Land Bridge into Asia and Africa.','camel',null,'Camelidae'],
 [54,'Antarctic marsupial bridge','South America → Australia','Warm Eocene forests across West Antarctica allowed ancestral marsupials to walk from Patagonia to Australia before polar glaciation.','kangaroo',null,'Diprotodontia'],
 [50,'Tasman Sea kiwi flight','Australia → Zealandia','DNA links kiwis to Madagascar’s extinct elephant birds, pointing to flying ancestors dispersing across southern seas to New Zealand.','kiwi',null,'Apterygidae'],
 [3.5,'Giant tortoise ocean raft','South America → Galápagos','Buoyant tortoises survived months at sea along the Humboldt Current to colonize the oldest volcanic Galápagos islands.','galapagostortoise',188,'Chelonoidis'],
 [64,'Zealandia rifts away','Last rhynchocephalian','As Zealandia separated from Gondwana, it marooned the last surviving lineage of Rhynchocephalia — the tuatara.','tuatara',189,'Sphenodontia'],
 [12,'Baobab seed-pod raft','Madagascar → Africa','Woody water-tight baobab fruit pods floated across the Mozambique Channel from Madagascar to colonize African savannas.','baobab',190,'Adansonia'],
 [21,'Circumpolar penguin swim','New Zealand → Humboldt Current','Early penguins rode cold southern ocean currents from Zealandia to South America and northward toward the equatorial Galápagos.','galpeng',191,'Sphenisciformes'],
 // Devil's Hole pupfish & Pleistocene pluvial lakes
 [55,'Early pupfishes & killifishes','Paleogene Cyprinodontiformes','Small warm-water killifishes and pupfishes diversified across shallow freshwater and coastal estuarine habitats.','pupfish',39,'Cyprinodontiformes'],
 [8,'Desert pupfish basins','Neogene Southwest rivers','As arid basins expanded across the American Southwest, Cyprinodon pupfishes radiated among connected rivers and intermittent Ice Age lakes.','pupfish',192,'Cyprinodon']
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
 {latin:'Sequoiadendron giganteum',common:'Giant sequoia',id:99814},
 {latin:'Ornithorhynchus anatinus',common:'Platypus',id:9258},
 {latin:'Octopus vulgaris',common:'Common octopus',id:6645},
 {latin:'Equus caballus',common:'Domestic horse',id:9796},
 {latin:'Argyroxiphium sandwicense',common:'Hawaiian silversword',id:76672},
 {latin:'Alouatta seniculus',common:'Red howler monkey',id:9503},
 {latin:'Pandinus imperator',common:'Emperor scorpion',id:55084},
 {latin:'Dionaea muscipula',common:'Venus flytrap',id:4362}
]
