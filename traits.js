// Taxon-gated anatomical innovations for the Evolution Studio trait ribbon.
// Entries cite NCBI taxon IDs and approximate viewing ages, never inventing
// exact divergence dates for uncalibrated branches.
const traitRules=[
 [131567,3800,'Cell membrane','Self-contained metabolism enclosed by a lipid bilayer.'],
 [2759,1700,'Nucleus & mitochondria','Internal organelles compartmentalize DNA and aerobic respiration.'],
 [33208,600,'Multicellular body','Specialized cell layers coordinate feeding, defense and movement.'],
 [6073,540,'Stinging cells & nerve net','Radial symmetry with cnidocytes and a decentralized nervous network.'],
 [33213,555,'Bilateral symmetry','Head-to-tail axis with paired sides and directional sensing.'],
 [6447,520,'Mantle & shell','A muscular foot and shell-secreting mantle diversify across seas and land.'],
 [6605,480,'Chambered buoyancy & arms','Gas-regulated shell or muscular mantle paired with grasping arms.'],
 [7586,485,'Water vascular system','Hydraulic tube feet and pentaradial symmetry power movement on the seafloor.'],
 [6656,520,'Exoskeleton & jointed limbs','Segmented chitin armor with articulated appendages.'],
 [6843,505,'Chelicerae','Paired front feeding appendages distinguish spiders, ticks and horseshoe crabs.'],
 [6854,410,'Eight legs & terrestrial breathing','Book lungs or tracheae support life on dry ground.'],
 [6939,99,'Hardened scutum','A tough dorsal shield protects feeding ticks attached to vertebrate hosts.'],
 [6960,410,'Six legs & insect wings','Three-part body plan; powered flight opens the air to arthropods.'],
 [7041,270,'Hardened elytra','Reinforced forewings shield delicate flight wings underneath.'],
 [7088,100,'Scaled wings & proboscis','Coiled feeding tube evolves alongside flowering plant nectar.'],
 [7742,518,'Cranium & backbone','Internal skeletal support along the dorsal axis protects the nerve cord.'],
 [7776,435,'Hinged jaws','Articulated biting jaws transform feeding across vertebrate lineages.'],
 [7777,420,'Cartilage skeleton','Lightweight flexible cartilage and tooth-like placoid scales.'],
 [7898,400,'Ray-supported fins','Thin bony fin rays enable precise maneuverability in water.'],
 [8287,410,'Fleshy lobe fins','Internal limb bones extend into paired fins, foreshadowing tetrapod limbs.'],
 [32523,365,'Limbs with digits','Fins remodel into weight-bearing digits for shallow water and land.'],
 [8292,315,'Amphibian skin & ears','Moist gas-exchanging skin and middle ears suited to terrestrial sound.'],
 [32524,315,'Amniotic egg & scales','Watertight embryonic membranes free reproduction from open water.'],
 [8459,255,'Broadened ribs & bony shell','Ribs and dermal plates fuse into a protective carapace and plastron.'],
 [8492,245,'Upright archosaur stance','Deep hip sockets and efficient breathing diversify crocodilians and dinosaurs.'],
 [1294634,150,'Armored ambush form','Dorsal osteoderms, palatal valve and semi-aquatic skull architecture.'],
 [436486,150,'Feathers & hollow bones','Lightweight skeleton and insulating filaments evolve prior to powered flight.'],
 [8782,66,'Toothless beak & wings','Keeled sternum, fused tail pygostyle and powered avian flight.'],
 [9230,60,'Flipper-wings for diving','Dense bones and stiffened paddles replace aerial flight for underwater pursuit.'],
 [8509,240,'Kinetic skull & hemipenes','Flexible jaw joints expand feeding mechanics across lizards and snakes.'],
 [8560,100,'Gecko eye & grip specialization','Fine-tuned nocturnal vision and varied toe anatomy across desert and tree forms.'],
 [1329930,12,'Movable eyelids & claws','Terrestrial eublepharids retain blinking eyelids and curved digging claws.'],
 [8570,95,'Elongated body & limb loss','Multiplying vertebrae and muscular waves replace walking limbs.'],
 [8683,6,'Paddle tail & marine glands','Laterally flattened tail and salt glands adapt sea snakes to open ocean.'],
 [40674,225,'Hair, ear bones & lactation','Warm insulation, three middle-ear ossicles and nursing young.'],
 [9263,66,'Pouch gestation','Short placental development followed by maturation inside a marsupium.'],
 [9721,50,'Flippers, flukes & echolocation','Four-legged walkers reshape spines and limbs for full marine life.'],
 [9779,40,'Muscular trunk & tusks','Elongated incisors and mobile proboscis support mega-herbivory.'],
 [314147,55,'Self-sharpening incisors','Ever-growing front teeth adapt rodents and relatives for gnawing.'],
 [9443,65,'Grasping hands & stereoscopic vision','Forward-facing eyes and nails support precision movement in trees.'],
 [9606,3.2,'Habitual bipedalism','Angled femora and broad pelvis balance upright strides across open landscapes.']
]

function traitsFor(species){
 if(!species||isVirus(species))return []
 const id=species.id||featuredTaxon[species.ref]
 const ids=new Set([id,...(featuredAncestors[id]||species.line?.map(t=>t.id)||[])])
 const matched=traitRules
  .filter(r=>ids.has(r[0]))
  .map(([taxonId,age,label,detail])=>({taxonId,age,label,detail}))
  .sort((a,b)=>b.age-a.age)
 return matched
}
