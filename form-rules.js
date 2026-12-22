// Dated viewing windows in Ma, keyed by NCBI taxon. Each rule ends at its
// younger limit, even on a branch where no more recent portrait is available.
// Ages describe the illustration's use in this atlas, not a divergence estimate.
const namedArt=new Map([
 [481883,0],[44386,1],[9606,55],[9771,7],[8688,31],
 [50047,59],[9694,66],[9689,67],[9612,68],[3311,70],
 [436495,88],[37349,89],[9275,91],[187135,92],[34854,93],
 [176946,94],[8386,95],[13397,96],[13037,97],[9233,98]
])
const formRules=[
 // Taxon, older boundary, younger boundary, tile, label, explanation, relationship.
 [131567,3800,3430,8,'Simple microbe','One possible shape for an early cell. The first organism and its location are unknown.','Early life'],
 [131567,3430,1700,9,'Microbial mat','Layered mats illustrate an early habitat shared by communities of microbes.','Habitat example'],
 [2759,1700,800,10,'Nucleated cell','A membrane surrounds the nucleus of a eukaryotic cell.','Cell example'],
 [33208,800,600,11,'Cell colony','Microscopic flagellates illustrate how cells can live together.','Group comparison'],
 [33208,600,0,36,'Simple animal','A sponge illustrates specialized cells and water channels across early and basal animals.','Animal example'],
 [6073,540,0,72,'Cnidarian','Translucent medusae and coral polyps represent radial cnidarians with stinging cells.','Phylum comparison'],
 [33213,555,485,12,'Early bilaterian','The front and rear ends and paired sides of a wormlike animal illustrate bilateral symmetry.','Body plan'],
 [33213,485,0,73,'Worm body plan','A segmented marine polychaete illustrates the broad bilateral body plan shared across many soft-bodied groups.','Group comparison'],
 [7586,520,0,101,'Echinoderm','A five-armed sea star illustrates the water vascular system and radial symmetry of echinoderms.','Phylum comparison'],
 [6447,520,0,74,'Mollusk','A coiled-shell marine snail illustrates the muscular foot and shell-secreting mantle of mollusks.','Phylum comparison'],
 [6605,500,0,75,'Cephalopod','A chambered nautilus represents ancient and modern cephalopods with tentacles and buoyancy control.','Class comparison'],
 [6656,520,410,18,'Early arthropod','A segmented exterior protects a series of jointed limbs.','Body plan'],
 [6656,410,0,76,'Crustacean body plan','An armored decapod illustrates jointed appendages and segmented bodies across aquatic and diverse arthropods.','Group comparison'],
 [6960,410,0,18,'Early hexapod','Six-legged wingless hexapods (such as Devonian springtails) colonized terrestrial soils around 410 Ma before insect wings evolved.','Subphylum comparison'],
 [7496,325,0,77,'Winged insect','Powered insect flight evolved by the Carboniferous (~325 Ma), transforming terrestrial ecosystems long before birds or bats.','Subclass comparison'],
 [6843,505,0,19,'Marine chelicerate','Paired feeding appendages sit in front of the walking legs.','Related group'],
 [6854,410,0,20,'Land arachnid','Four pairs of walking legs support a body protected by a tough outer covering.','Group comparison'],
 [6893,315,0,78,'Spider body plan','True spiders (Araneae) diversified by the Late Carboniferous (~315 Ma) with silk-spinning spinnerets.','Order comparison'],
 [6933,410,0,21,'Mite body plan','A mite illustrates a compact body with closely joined segments, extending back to Devonian Rhynie Chert deposits.','Related group'],
 [6939,99,0,22,'Hard tick','Amber preserves tick relatives with a hardened dorsal shield.','Family comparison'],
 [7041,295,0,37,'Beetle','A modern beetle illustrates the hardened forewings of this order, first recorded in the Early Permian (~297 Ma).','Order comparison'],
 [7088,200,0,97,'Scaled-wing insect','Lepidopteran wing scales appear near the Triassic–Jurassic boundary (~200 Ma); moths diversified long before day-flying butterflies.','Order comparison'],
 [37572,100,0,97,'Butterfly','True butterflies (Papilionoidea) originated around 100 Ma in the Cretaceous alongside flowering plants.','Superfamily comparison'],
 [7742,518,410,13,'Early vertebrate','An internal support runs along the body, with muscle blocks on each side.','Body plan'],
 [7742,410,0,39,'Jawed fish','A streamlined fish illustrates vertebrate anatomy from jawed fish diversification onward.','Group comparison'],
 [7777,420,0,79,'Cartilaginous fish','An early shark illustrates the flexible cartilage skeleton and gill slits of chondrichthyans.','Class comparison'],
 [7898,400,0,39,'Ray-finned fish','A living fish illustrates thin bony rays supporting the fins.','Group comparison'],
 [8287,410,0,14,'Lobe-finned fish','A bony skeleton extends into the fleshy paired fins.','Body plan'],
 [32523,365,315,15,'Early tetrapod','Limbs with digits support movement in shallow water.','Body plan'],
 [32523,315,0,80,'Amphibian relative','A stout four-legged amphibian illustrates early terrestrial vertebrate anatomy.','Group comparison'],
 [8292,315,0,80,'Amphibian body plan','Four-legged amphibians with moist gas-exchanging skin diversified from Carboniferous wetlands onward.','Class comparison'],
 [8342,200,0,81,'Frog & toad body plan','Crown frogs and toads (Anura) originated around 200 Ma with elongated jumping hind limbs and a fused pelvis.','Order comparison'],
 [32524,315,245,16,'Early amniote','Protective membranes around the embryo made reproduction on land possible.','Body plan'],
 [32524,245,0,82,'Early reptile body plan','An agile Triassic reptile illustrates early amniote diversification on land.','Group comparison'],
 [8457,245,0,82,'Sauropsid body plan','An early sauropsid illustrates the lineage leading to modern reptiles and birds.','Group comparison'],
 [8492,245,0,82,'Early archosaur','An agile Triassic archosaur illustrates the common body plan preceding crocodilians and dinosaurs.','Fossil relative'],
 [436486,235,160,82,'Early dinosaur','Upright bipedal dinosaurs emerged in the Late Triassic (~235 Ma) and diversified across Pangaea.','Clade comparison'],
 [436486,160,66,83,'Feathered theropod','By the Late Jurassic (~160 Ma), diverse coelurosaurian dinosaurs sported insulating feathers and hollow bones.','Fossil relative'],
 [436495,68,66,88,'Tyrannosaurus rex','The giant apex predator of Late Cretaceous Laramidia prior to the Chicxulub impact.','Selected species'],
 [8782,150,66,83,'Early bird relative','Feathered bird-line dinosaurs retained clawed wings, teeth and long bony tails.','Fossil relative'],
 [8782,66,0,38,'Bird body plan','A living bird illustrates paired wings, toothless beak and feathers.','Group comparison'],
 [9230,60,20,99,'Early diving penguin','Paleocene and Eocene penguins traded aerial flight for dense hydrofoil flippers.','Fossil relative'],
 [9230,20,0,98,'Penguin body plan','Modern penguins combine stiff flipper-wings and insulating plumage for Antarctic seas.','Order comparison'],
 [40674,250,200,85,'Therapsid','A furry Triassic cynodont illustrates the synapsid transition toward mammals.','Fossil relative'],
 [40674,200,50,24,'Early mammal','Small furred relatives preserve changes in teeth and jaw structure.','Fossil relative'],
 [40674,50,0,87,'Mammal body plan','A small agile mammal illustrates Cenozoic mammal diversification.','Group comparison'],
 [9347,66,0,87,'Placental mammal','A small agile eutherian mammal illustrates Cenozoic placental mammal diversification.','Group comparison'],
 [9263,66,0,86,'Marsupial','A living marsupial illustrates pouched mammals radiating across Australia and the Americas.','Group comparison'],
 [9779,55,0,90,'Early proboscidean','Paleogene African fossils trace early proboscideans before tusks and long trunks transformed elephant lineages.','Fossil relative'],
 [314147,62,0,102,'Early glires','Basal glires (~62 Ma) share ever-growing front incisors ancestral to both rodents and rabbits.','Group comparison'],
 [9989,56,0,102,'Rodent body plan','Crown rodents (Rodentia) radiated from the Paleocene–Eocene (~56 Ma; Paramys) into the most diverse mammal order.','Order comparison'],
 [55153,36,0,'p9995','Squirrel family','Sciuridae diverged near the Eocene–Oligocene boundary (~36 Ma) into tree and ground squirrels.','Family comparison'],
 [10066,20,0,'p10117','Mouse & rat family','Muridae radiated in the Early Miocene (~20 Ma) across Asia, Africa and Europe.','Family comparison'],
 [337677,20,0,'p10058','Hamster & vole family','Cricetidae diversified in the Early Miocene (~20 Ma) across Eurasia and the Americas.','Family comparison'],
 [9975,53,0,'p9983','Rabbit & hare order','Lagomorpha diverged by the Early Eocene (~53 Ma) with paired upper incisors and leaping hind limbs.','Order comparison'],
 [9443,65,0,103,'Primate body plan','Forward-facing eyes and grasping hands illustrate early and basal primates from the Paleocene onward.','Order comparison'],
 [33554,50,0,64,'Early carnivoran','A long-bodied relative illustrates early carnivorans prior to modern cat, dog and bear radiations.','Group comparison'],
 [9681,25,0,65,'Cat family','Rounded heads, short snouts and grasping paws illustrate the cat family from early stem felids (~25 Ma).','Family comparison'],
 [9608,38,0,68,'Dog family','Canids originated in North America around 38 Ma; a wolf illustrates one living member of the dog family.','Family comparison'],
 [9632,35,0,69,'Bear family','Bears diverged from other arctoids around 35 Ma in the Late Eocene; a living bear illustrates this branch.','Family comparison'],
 [9721,50,47,25,'Walking whale','Four weight-bearing legs and a long snout illustrate early whales living near water.','Fossil relative'],
 [9721,47,37,26,'Amphibious whale','Powerful feet and a long body helped some early whales swim.','Fossil relative'],
 [9721,37,0,27,'Marine whale','Forelimbs became flippers. Reduced hind limbs could no longer support the body on land.','Group comparison'],
 [8459,260,227.3,56,'Broad-ribbed stem turtle','A broad-ribbed reptile relative illustrates early broadening of the torso before a closed shell formed.','Fossil relative'],
 [8459,227.3,100,57,'Early shelled turtle','Proganochelys had a shell and an armored tail. This Triassic relative illustrates the early turtle body plan.','Fossil relative'],
 [8459,100,0,61,'Turtle body plan','The upper shell and lower shield surround the trunk. A living turtle illustrates this group.','Order comparison'],
 [8487,56,0,58,'Land tortoise','Sturdy legs carry a shell above the ground. Eocene fossils document this family.','Family comparison'],
 [904181,22.5,0,58,'South American tortoises','An African split is estimated from DNA. The timing of an ocean crossing is uncertain.','Genus comparison'],
 [50047,19.1,0,58,'Red-footed branch','A land tortoise illustrates the lineage after an estimated split from yellow-footed tortoises.','Family comparison'],
 [50047,3.7,0,59,'Red-footed tortoise','A living red-footed tortoise illustrates the lineages sampled in a genetic study. Its ancient colors are unknown.','Modern comparison'],
 [27791,66,0,60,'Sea turtle','A sea turtle illustrates flippers and a flattened shell for swimming.','Group comparison'],
 [1294634,85,0,62,'Crocodilian','Crown crocodilians diverged in the Late Cretaceous (~85 Ma), descending from Triassic crocodylomorphs.','Order comparison'],
 [8504,240,140,2,'Early squamate','A long tail, sprawling limbs and scales illustrate a relative of early lepidosaurs.','Related group'],
 [8504,140,0,84,'Lizard body plan','A sleek modern lizard illustrates the lepidosaur body plan.','Class comparison'],
 [8509,240,140,2,'Early squamate','A long tail, sprawling limbs and scales illustrate a relative of early squamates.','Related group'],
 [8509,140,0,84,'Lizard body plan','A sleek modern lizard illustrates scaly limbs and kinetic jaws across squamates.','Order comparison'],
 [8515,55,0,63,'Iguana family','Crown iguanids originated in the Paleogene (~55 Ma) across the Americas and Pacific.','Family comparison'],
 [8560,100,20,17,'Early gecko','Preserved toes reveal adhesive pads in one Cretaceous relative.','Fossil relative'],
 [8560,20,0,23,'Small gecko','Miocene amber preserves small geckos. The pattern shown here is illustrative.','Group comparison'],
 [1329930,77,0,100,'Eyelid gecko','Crown eyelid geckos (Eublepharidae) diverged ~77 Ma across northern landmasses — connecting North American banded geckos (Coleonyx) and South Asian leopard geckos (Eublepharis).','Family comparison'],
 [8570,140,95,28,'Elongated reptile','Some lizard relatives combine a long trunk with short limbs.','Related group'],
 [8570,95,66,29,'Hind-limbed snake','Najash retained hind limbs. Their exact appearance is uncertain.','Fossil relative'],
 [8570,66,0,30,'Limbless snake','Waves of muscular contractions propel the body without walking limbs.','Group comparison'],
 [8683,6,0,31,'Sea snake','A flattened tail helps propel the body in water.','Genus comparison'],
 [33090,1000,470,32,'Green alga','Green algae illustrate early photosynthetic eukaryotes in water.','Group comparison'],
 [241806,360,0,33,'Fern','A living fern illustrates fronds and vascular tissue.','Group comparison'],
 [3310,170,0,70,'Ginkgo leaves','Jurassic Ginkgo foliage closely resembles today’s living fossil, within the Permian (~270 Ma) Ginkgoales lineage.','Genus comparison'],
 [3398,130,0,34,'Flowering plant','A flowering plant illustrates reproductive structures with seeds developing inside fruits.','Group comparison'],
 [3511,56,0,71,'Oak leaves','Oaks (Quercus) originated near the Paleocene–Eocene boundary (~56 Ma); leaves and acorns illustrate this genus.','Genus comparison'],
 [5340,0,0,35,'Mushroom','A fruiting body illustrates one mushroom-forming genus.','Genus comparison'],
 // Insects & Arthropods
 [30073,300,0,'p189839','Mayfly','Mayflies (Ephemeroptera) date back to the Carboniferous–Permian (~300 Ma), retaining ancient winged life cycles with aquatic nymphs.','Order comparison'],
 [7524,300,0,'p44679','True bug & cicada order','Hemipterans diverged by ~300 Ma with specialized piercing-sucking mouthparts for feeding on plant sap or prey.','Order comparison'],
 [6993,260,0,'p441217','Grasshopper & cricket order','Crown Orthoptera originated in the Permian (~260 Ma) with enlarged jumping hind legs and acoustic stridulation.','Order comparison'],
 [6961,250,0,'p6967','Dragonfly & damselfly order','Crown Odonata emerged around the Permian–Triassic boundary (~250 Ma), descending from giant Carboniferous griffenflies.','Order comparison'],
 [7147,240,0,'p7370','True fly','True flies (Diptera) diverged in the Middle Triassic (~240 Ma), modifying their hind wings into balancing halteres.','Order comparison'],
 [7157,130,0,'p7165','Mosquito','Mosquitoes (Culicidae) date to at least ~130 Ma (Early Cretaceous Lebanese amber, Libanoculex intermedius), with needle-like proboscises and scaled wing veins.','Family comparison'],
 [7214,45,0,'p7244','Fruit fly family','Drosophilid vinegar and fruit flies diversified by the Eocene (~45 Ma), preserved in Baltic and Dominican amber.','Family comparison'],
 [7399,240,0,'p7445','Wasp, bee & ant order','Hymenopterans originated in the Triassic (~240 Ma) with linked membranous wings and haplodiploid genetics.','Order comparison'],
 [36668,120,0,'p84551','Ant family','True ants (Formicidae) emerged in the Early Cretaceous (~120 Ma) and radiated into ecologically dominant eusocial colonies.','Family comparison'],
 [7458,95,0,'p7460','Bee family','Bees (Apidae) diverged in the Mid-Cretaceous (~95 Ma), co-evolving specialized pollen-collecting hairs alongside flowering plants.','Family comparison'],
 [7438,110,0,'p7445','Wasp & hornet family','Vespidae diverged in the Early Cretaceous (~110 Ma), evolving paper-nest sociality and predatory hunting.','Family comparison'],
 [85823,235,0,'p6973','Cockroach & termite order','Crown Blattodea originated in the Triassic (~235 Ma), eventually giving rise to wood-feeding eusocial termites.','Order comparison'],
 [30263,235,0,'p599746','Caddisfly','Caddisflies (Trichoptera) diverged in the Triassic (~235 Ma) as the aquatic sister order to moths and butterflies.','Order comparison'],
 [7516,250,0,'p560898','Lacewing order','Neuropteran net-winged insects diversified in the Permian–Triassic (~250 Ma) with finely veined wings.','Order comparison'],
 [7504,145,0,'p7507','Praying mantis','Mantodea emerged near the Jurassic–Cretaceous boundary (~145 Ma) with triangular heads and raptorial forelegs.','Order comparison'],
 [7020,130,0,'p614101','Stick insect','Crown stick and leaf insects (Phasmatodea) radiated in the Cretaceous (~130 Ma) with elaborate plant camouflage.','Order comparison'],
 [27434,175,0,'p13068','Earwig','Modern earwigs (Dermaptera) diverged in the Jurassic (~175 Ma) with pincer-like cerci and folded fan-shaped hind wings.','Order comparison'],
 [7509,125,0,'p50434','Flea','Parasitic wingless fleas (Siphonaptera) diverged in the Cretaceous (~125 Ma) with laterally flattened jumping bodies.','Order comparison'],
 [41073,180,0,'p38653','Ground beetle family','Carabidae diverged in the Early Jurassic (~180 Ma) as fast-running predatory beetles.','Family comparison'],
 [7055,150,0,'p7064','Scarab beetle family','Scarabaeidae originated by the Late Jurassic (~150 Ma) with distinctive fan-like lamellate antennae.','Family comparison'],
 [33415,85,0,'p13037','Brush-footed butterfly family','Nymphalidae radiated in the Late Cretaceous (~85 Ma) into the largest family of living butterflies.','Family comparison'],
 [6855,400,0,'p55084','Scorpion','Scorpions (Scorpiones) transitioned onto land by the Devonian (~400 Ma) with grasping pedipalps and venomous tails.','Order comparison'],
 [6683,360,0,'p6706','Decapod crustacean','Ten-legged decapods (shrimp, lobsters and crabs) appeared by the Late Devonian (~360 Ma).','Order comparison'],
 [6752,190,0,'p6759','True crab','Brachyuran crabs emerged in the Early Jurassic (~190 Ma) with a broad carapace and folded abdomen.','Infraorder comparison'],
 // Molluscs, Echinoderms & Cnidarians
 [6101,520,0,'p6106','Coral & anemone class','Anthozoans diverged by the Cambrian (~520 Ma) as polyp-only cnidarians without a free-swimming medusa stage.','Class comparison'],
 [6125,245,0,'p6131','Stony coral','Scleractinian reef-building corals appeared in the Middle Triassic (~245 Ma) after the end-Permian extinction.','Order comparison'],
 [6142,505,0,'p6145','True jellyfish','Scyphozoan jellyfish with bell-shaped medusae date back to Cambrian Burgess-type deposits (~505 Ma).','Class comparison'],
 [6544,500,0,'p6579','Bivalve mollusk','Clams, oysters and mussels (Bivalvia) evolved hinged two-part shells by the Cambrian (~500 Ma).','Class comparison'],
 [6448,500,0,'p6454','Snail & slug class','Gastropods diversified in Cambrian seas (~500 Ma) with coiled shells and a gliding muscular foot.','Class comparison'],
 [6527,145,0,'p6536','Land snail & slug order','Stylommatophoran air-breathing land snails and slugs radiated from the Jurassic–Cretaceous boundary (~145 Ma).','Order comparison'],
 [6638,155,0,'p37652','Octopus','Octopuses (Octopoda) diverged by the Jurassic (~155 Ma), losing the external shell for eight flexible arms and agile camouflage.','Order comparison'],
 [215450,180,0,'p6629','Squid & cuttlefish','Ten-armed decapodiform cephalopods diversified in the Jurassic (~180 Ma) with streamlined jet propulsion.','Superorder comparison'],
 [7625,450,0,'p7668','Sea urchin class','Echinoids originated in the Ordovician (~450 Ma) with spiny tests and five-toothed grazing jaws.','Class comparison'],
 [7705,440,0,'p571816','Sea cucumber class','Holothuroids diverged by the Late Ordovician (~440 Ma) with elongated soft bodies and feeding tentacles.','Class comparison'],
 // Fish & Amphibians
 [119203,200,0,'p7807','Modern shark','Neoselachian sharks (Selachii) radiated in the Early Jurassic (~200 Ma) with flexible protrusible jaws and streamlined fins.','Superorder comparison'],
 [117893,190,0,'p86373','Ray & skate','Batoid rays and skates diverged in the Early Jurassic (~190 Ma) with flattened bodies and wing-like pectoral fins.','Superorder comparison'],
 [32443,250,0,'p7950','Teleost fish','Modern teleost fishes emerged in the Triassic (~250 Ma) with mobile jaws and symmetrical tails, now over 95% of living fishes.','Infraclass comparison'],
 [7952,120,0,'p7962','Carp & minnow order','Cypriniformes diversified in Early Cretaceous freshwaters (~120 Ma) with sound-conducting Weberian ossicles.','Order comparison'],
 [8006,100,0,'p8030','Salmon & trout order','Salmoniformes originated in the Cretaceous (~100 Ma) as cold-water and migratory fishes with an adipose fin.','Order comparison'],
 [8111,90,0,'p8094','Perch-like fish order','Perciformes radiated in the Late Cretaceous (~90 Ma) as spiny-finned teleosts across reefs and coastal seas.','Order comparison'],
 [72045,50,0,'p109283','Seahorse & pipefish family','Syngnathidae diverged in the Early Eocene (~50 Ma) with fused tubular snouts and male brood pouches.','Family comparison'],
 [8224,60,0,'p8235','Tuna & mackerel family','Scombridae evolved in the Paleocene (~60 Ma) as high-speed pelagic swimmers.','Family comparison'],
 [8293,165,0,'p8305','Salamander & newt order','Crown salamanders (Caudata) originated in the Middle Jurassic (~165 Ma) with retained tails and regenerative limbs.','Order comparison'],
 [8445,220,0,'p118251','Caecilian order','Limbless burrowing caecilians (Gymnophiona) trace back to Late Triassic stem relatives (~220 Ma).','Order comparison'],
 [8382,55,0,'p8384','True toad family','Bufonidae diverged in the Paleogene (~55 Ma) in South America before spreading across nearly every continent.','Family comparison'],
 [8418,60,0,'p197464','Tree frog family','Hylidae diversified around the Paleocene (~60 Ma) with adhesive toe pads for climbing.','Family comparison'],
 [8397,50,0,'p8407','True frog family','Ranidae originated in the Eocene (~50 Ma) and spread globally across freshwater habitats.','Family comparison'],
 // Reptiles & Birds
 [40248,65,0,'p91907','Chameleon family','Chamaeleonidae diverged near the Cretaceous–Paleogene boundary (~65 Ma) with grasping feet and ballistic tongues.','Family comparison'],
 [8555,55,0,'p61221','Monitor lizard family','Varanidae diverged by the Paleogene (~55 Ma) as active, high-metabolism predatory lizards.','Family comparison'],
 [66056,85,0,'p8527','Skink family','Scincidae radiated from the Late Cretaceous (~85 Ma) into the most species-rich lizard family.','Family comparison'],
 [81953,85,0,'p103336','Agamid lizard family','Agamidae diversified across Old World continents from the Late Cretaceous (~85 Ma).','Family comparison'],
 [8578,35,0,'p1651150','Colubrid snake family','Colubridae radiated from the Late Eocene–Oligocene (~35 Ma) into the majority of living snake species.','Family comparison'],
 [8602,32,0,'p529722','Elapid snake family','Cobras, mambas and sea-snake ancestors (Elapidae) diverged in the Oligocene (~32 Ma) with fixed front venom fangs.','Family comparison'],
 [8689,42,0,'p8739','Viper family','Viperidae originated in the Eocene (~42 Ma) with long hinged venom-injecting fangs.','Family comparison'],
 [8976,60,0,'p9054','Landfowl order','Galliformes (chickens, pheasants and quail) diverged in the Paleocene (~60 Ma) after the end-Cretaceous extinction.','Order comparison'],
 [8826,60,0,'p8839','Waterfowl order','Anseriformes (ducks, geese and swans) originated by the Paleocene (~60 Ma) with filter-feeding bills and webbed feet.','Order comparison'],
 [30458,58,0,'p56267','Owl order','Strigiformes emerged in the Paleocene (~58 Ma) as nocturnal birds of prey with stereoscopic vision and silent flight.','Order comparison'],
 [8906,56,0,'p8912','Shorebird & gull order','Charadriiformes diversified in the Paleogene (~56 Ma) across coasts, wetlands and open oceans.','Order comparison'],
 [9223,54,0,'p12930','Parrot order','Psittaciformes diverged in the Early Eocene (~54 Ma) with hooked bills and zygodactyl grasping feet.','Order comparison'],
 [9126,52,0,'p9187','Songbird & perching bird order','Passeriformes radiated from the Early Eocene (~52 Ma) into more than half of all living bird species.','Order comparison'],
 [28725,25,0,'p30423','Crow & jay family','Corvidae diverged in the Oligocene–Miocene (~25 Ma), evolving large brains and complex tool use.','Family comparison'],
 [8929,50,0,'p8932','Pigeon & dove order','Columbiformes diverged in the Eocene (~50 Ma) with strong flight muscles and crop-milk feeding.','Order comparison'],
 [2558200,48,0,'p8969','Hawk & eagle order','Accipitriformes diversified in the Eocene (~48 Ma) as diurnal soaring raptors.','Order comparison'],
 [8948,45,0,'p8953','Falcon order','Falconiformes diverged in the Eocene (~45 Ma), evolving high-speed aerial hunting independently of hawks and eagles.','Order comparison'],
 [9205,50,0,'p30390','Heron & pelican order','Pelecaniformes diverged in the Eocene (~50 Ma) as wading and fishing waterbirds.','Order comparison'],
 [9242,42,0,'p304668','Hummingbird family','Trochilidae split from swifts in the Eocene (~42 Ma), evolving hovering flight and nectar feeding.','Family comparison'],
 // Mammals
 [9255,120,0,'p33543','Monotreme','Egg-laying monotremes (platypus and echidnas) trace back to Early Cretaceous Australia (~120 Ma).','Order comparison'],
 [38609,50,0,'p9310','Diprotodont marsupial','Australian diprotodonts (kangaroos, koalas and wombats) radiated from the Eocene (~50 Ma).','Order comparison'],
 [9307,25,0,'p9317','Kangaroo & wallaby family','Macropodidae diversified from the Late Oligocene (~25 Ma) with elastic hopping hind limbs.','Family comparison'],
 [38605,55,0,'p9267','Opossum order','Didelphimorphia diverged in the Paleogene (~55 Ma) as New World marsupials with grasping tails and thumbs.','Order comparison'],
 [9397,62,0,'p9400','Bat order','Bats (Chiroptera) originated in the Paleocene (~62 Ma) and achieved powered flight and echolocation by the Early Eocene (~52 Ma).','Order comparison'],
 [9362,62,0,'p9368','Hedgehog, shrew & mole order','Eulipotyphla diverged in the Paleocene (~62 Ma) as small insectivorous placental mammals.','Order comparison'],
 [91561,60,0,'p9860','Even-toed ungulate','Artiodactyls originated in the Paleocene (~60 Ma) with a double-pulley ankle joint — the lineage uniting deer, cattle, pigs, camels and whales.','Order comparison'],
 [9835,45,0,'p9837','Camel family','Camelidae originated in Middle Eocene North America (~45 Ma) before dispersing to Asia, Africa and South America.','Family comparison'],
 [9821,34,0,'p9823','Pig & boar family','Suidae diverged near the Eocene–Oligocene boundary (~34 Ma) across Eurasia and Africa.','Family comparison'],
 [9895,23,0,'p9947','Cattle & antelope family','Bovidae radiated in the Early Miocene (~23 Ma) with permanent keratin-sheathed horns and ruminant digestion.','Family comparison'],
 [9850,20,0,'p9860','Deer family','Cervidae diverged in the Early Miocene (~20 Ma) with seasonally shed branching antlers.','Family comparison'],
 [9892,20,0,'p439328','Giraffe & okapi family','Giraffidae diversified in the Early Miocene (~20 Ma) with skin-covered ossicones.','Family comparison'],
 [9726,11,0,'p79784','Oceanic dolphin family','Delphinidae radiated in the Late Miocene (~11 Ma) as fast-swimming echolocating toothed whales.','Family comparison'],
 [9787,56,0,'p30582','Odd-toed ungulate','Perissodactyls (horses, rhinos and tapirs) emerged near the Paleocene–Eocene boundary (~56 Ma).','Order comparison'],
 [9788,52,0,'p9792','Horse family','Equidae originated in Early Eocene North America (~52 Ma), evolving from forest browsers to single-toed grazers.','Family comparison'],
 [9803,45,0,'p9809','Rhinoceros family','Rhinocerotidae diverged in the Middle Eocene (~45 Ma) across Eurasia and North America.','Family comparison'],
 [9348,58,0,'p9361','Sloth, armadillo & anteater','Xenarthrans radiated in Paleocene South America (~58 Ma) with reinforced spinal joints.','Superorder comparison'],
 [9655,30,0,'p9659','Weasel & otter family','Mustelidae diverged in the Oligocene (~30 Ma) into agile terrestrial and semi-aquatic predators.','Family comparison'],
 [9709,23,0,'p9720','True seal family','Phocidae originated in the Early Miocene (~23 Ma) as earless marine pinnipeds.','Family comparison'],
 [9527,25,0,'p9541','Old World monkey family','Cercopithecidae diverged in the Late Oligocene (~25 Ma) across Africa and Eurasia.','Family comparison'],
 [9604,16,0,'p9600','Great ape family','Hominidae diverged in the Middle Miocene (~16 Ma) as tailless, large-brained apes (humans use dedicated hominin checkpoints).','Family comparison'],
 [9780,10,0,'p9783','Elephant family','Elephantidae originated in Late Miocene Africa (~10 Ma), giving rise to mammoths and modern Asian and African elephants.','Family comparison'],
 // Plants & Fungi
 [3313,300,0,'p3346','Conifer','Cone-bearing conifers (Pinidae) originated by the Late Carboniferous (~300 Ma) and dominated Mesozoic forests.','Subclass comparison'],
 [3268,180,0,'p13818','Modern fern order','Polypodiales diversified from the Jurassic (~180 Ma), eventually radiating under Cretaceous flowering-plant canopies.','Order comparison'],
 [4710,100,0,'p42345','Palm family','Palms (Arecaceae) appeared by the Mid-Cretaceous (~100 Ma) across tropical and warm-temperate coastlines.','Family comparison'],
 [3745,90,0,'p57918','Rose family','Rosaceae diverged in the Late Cretaceous (~90 Ma), uniting roses, apples, cherries and strawberries.','Family comparison'],
 [4747,80,0,'p59324','Orchid family','Orchidaceae originated in the Late Cretaceous (~80 Ma), radiating into specialized insect-pollinated flowers.','Family comparison'],
 [4479,70,0,'p4545','Grass family','Grasses (Poaceae) originated by the Late Cretaceous (~70 Ma) before expanding into vast Cenozoic grasslands.','Family comparison'],
 [3803,65,0,'p3899','Legume family','Fabaceae radiated around the Cretaceous–Paleogene boundary (~65 Ma) with nitrogen-fixing root nodules.','Family comparison'],
 [3503,75,0,'p28930','Beech & oak family','Fagaceae originated in the Late Cretaceous (~75 Ma) across Northern Hemisphere temperate forests.','Family comparison'],
 [4210,50,0,'p4232','Daisy & sunflower family','Asteraceae originated in Eocene South America (~50 Ma) with dense composite flower heads.','Family comparison'],
 [3593,35,0,'p1574107','Cactus family','Cactaceae radiated in the Oligocene (~35 Ma) across arid regions of the Americas with water-storing stems.','Family comparison'],
 [5338,120,0,'p56157','Gilled mushroom order','Agaricales date back at least to Early Cretaceous amber (~120 Ma) with umbrella-like gilled fruiting bodies.','Order comparison']
].sort((a,b)=>b[1]-a[1])
function historyFor(ids){
 if(ids.has(10239))return []
 const order=new Map([...ids].map((k,i)=>[k,i]))
 const rules=formRules.filter(r=>ids.has(r[0]))
 const stages=rules[0]?.[1]===3800?[]:[gapForm(3800)]
 let last=null
 const dates=[...new Set(rules.flatMap(r=>[r[1],r[2]]))].sort((a,b)=>b-a)
 for(const a of dates){
  let next=null
  for(const r of rules){
   if(a>r[1]||(r[2]&&a<=r[2]))continue
   if(!next||order.get(r[0])<order.get(next[0])||(order.get(r[0])===order.get(next[0])&&r[1]<next[1]))next=r
  }
  if(next===last)continue
  if(next)stages.push([a,...next.slice(3),next[0]])
  else if(a)stages.push(gapForm(a))
  last=next
 }
 return stages
}
function gapForm(a){
 return [a,null,'Portrait gap','There is no supported illustration for this branch at this time. Select another illustrated stage to compare the available evidence.','No matching form']
}
function presentMatch(id,ids,genus,family,latest){
 if(namedArt.has(id))return ['species',namedArt.get(id)]
 if(silhouettes[id])return ['species','p'+id]
 let scope=genus?'genus':'family'
 for(const k of ids){
  if(k===id)continue
  if(k===family)scope='family'
  if((scope==='genus'?genus:family)&&comparisonTaxa[k]){
   if(scope==='family'&&latest?.[4]==='Genus comparison')return ['group',latest[1]]
   return [scope,'p'+comparisonTaxa[k]]
  }
  if(k===genus)scope='family'
  if(k===family)break
 }
 if(latest?.[1]!=null&&latest[4]==='Genus comparison')return ['group',latest[1]]
 if(latest?.[1]!=null)return ['group',latest[1]]
 return ['gap',null]
}
