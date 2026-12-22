const refs={
 crisis:['National Park Service · Mass extinctions','https://www.nps.gov/subjects/fossils/mass-extinctions-through-geologic-time.htm'],
 crater:['NASA · Yucatán crater','https://science.nasa.gov/earth/earth-observatory/sediment-swirls-off-the-yucatan-149114/'],
 angle:['Collins et al. · Trajectory','https://www.nature.com/articles/s41467-020-15269-x'],
 dust:['Senel et al. · Impact winter','https://www.nature.com/articles/s41561-023-01290-4'],
 rock:['NASA · Strelley Pool','https://science.nasa.gov/earth/earth-observatory/strelley-pool-chert-and-early-life-6664/'],
 plates:['Müller et al. · Plate model','https://doi.org/10.5281/zenodo.17142287'],
 gecko:['Potawatomi Zoo · Leopard gecko','https://potawatomizoo.org/animal/leopard-gecko/'],
 gek:['Arnold & Poinar · Amber gecko','https://www.biotaxa.org/Zootaxa/article/view/zootaxa.1847.1.5'],
 eublepharid:['Jonniaux & Kumazawa · Eublepharidae dating','https://pubmed.ncbi.nlm.nih.gov/18029117/'],
 tick:['CDC · Asian longhorned tick','https://wwwnc.cdc.gov/eid/article/25/9/19-0088_article'],
 amb:['Peñalver et al. · Cretaceous ticks','https://www.nature.com/articles/s41467-017-01550-z'],
 whale:['Smithsonian · Early whales','https://www.smithsonianmag.com/science-nature/before-whales-took-to-the-sea-these-ten-species-walked-on-land-180987160/'],
 snake:['University of Alberta · Najash','https://www.ualberta.ca/en/folio/2019/11/commentary--extraordinary-skull-fossil-reveals-secrets-of-snake-evolution.html'],
 sea:['Florida Museum · Sea snakes','https://www.floridamuseum.ufl.edu/science/why-are-there-no-sea-snakes-in-the-atlantic/'],
 pop:['Branch · Antarctic blue whale surveys','https://open.uct.ac.za/handle/11427/17261'],
 tree:['NCBI · Taxonomy','https://www.ncbi.nlm.nih.gov/taxonomy'],
 life:['Smithsonian · History of life in the ocean','https://ocean.si.edu/through-time/ancient-seas/ocean-through-time'],
 fossil:['UCMP · Fossil record','https://ucmp.berkeley.edu/'],
}
const featured=[
 {common:'Leopard gecko',latin:'Eublepharis macularius',art:0,tags:'Animalia Vertebrata Tetrapoda Reptilia Gekkota Eublepharidae',place:'South Asia',aim:[68,28],zones:[[68,29,6,4],[74,26,3,2]],desc:'In the dry grasslands and rocky deserts of South Asia, this ground-dwelling gecko grips the terrain with tiny claws. Unlike many geckos, it can blink.',ref:'gecko',area:'Afghanistan, Pakistan and western India. The gold shading sketches the region, with no claim of continuous occupancy.'},
 {common:'Asian longhorned tick',latin:'Haemaphysalis longicornis',art:1,tags:'Animalia Arthropoda Arachnida Ixodida',place:'East Asia & beyond',aim:[128,28],zones:[[124,37,10,8],[138,36,4,5],[151,-30,3,8],[175,-38,3,4],[-78,39,6,4]],desc:'Native to East Asia, this eight-legged arachnid has also established populations in Australia, New Zealand and the United States.',area:'Selected regions only. The United States first recognized an infestation in 2017. This date marks detection, not arrival.',ref:'tick'},
 {common:'Blue whale',latin:'Balaenoptera musculus',art:7,tags:'Animalia Vertebrata Tetrapoda Mammalia Cetacea',place:'Southern Ocean survey',aim:[44,-62],zones:[[30,-65,14,3],[110,-64,12,2],[-50,-62,12,2],[-145,-65,10,2]],desc:'The largest living animal filters krill through plates of baleen. Explore the Antarctic population surveys or travel back to the shorelines of early whales.',ref:'pop',area:'Selected sectors of the survey belt south of 60°S. Blue whales also live outside this belt.'},
 {common:'Yellow-bellied sea snake',latin:'Hydrophis platurus',tags:'Animalia Vertebrata Tetrapoda Reptilia Serpentes Hydrophiinae Hydrophis',place:'Indo-Pacific',aim:[153,0],zones:[[80,-10,17,6],[163,4,18,9],[-115,8,13,7]],desc:'A paddle-shaped tail propels this snake across tropical seas. Its ancestors entered the water independently of whales.',ref:'sea',area:'Selected parts of the tropical Indian and Pacific oceans.'}
]
const events=[
 [3800,'Early Earth','Illustrative world','The exact origin of life remains unknown. This early landscape is procedural. The shapes of its landmasses are illustrative.','rock'],
 [3430,'Strelley Pool','Stromatolites','Layered structures preserved in Western Australia record a shallow sea where microbial communities grew. Their modern location cannot pinpoint their ancient coordinates.','rock',6],
 [2400,'Oxygen rises','Atmospheric change','Oxygen from photosynthetic microbes accumulated in the atmosphere. The chemistry of the oceans changed over millions of years.','life'],
 [1800,'Moving continents','Plate model begins','Reconstructed continental fragments begin here. Their positions become less certain as we travel deeper into the past.','plates'],
 [600,'Early animals','Ediacaran seas','Soft-bodied organisms lived on the seafloor. The relationships between many of these organisms and living animals remain uncertain.','life',null,'Metazoa|Animalia'],
 [520,'Armored bodies','Arthropods','Trilobites show how segmented bodies and jointed limbs worked in early arthropods. They represent a separate branch from ticks.','fossil',3,'Arthropoda'],
 [518,'Backbones emerge','Early vertebrates','Fossils from Cambrian seas preserve early relatives of vertebrates. A stiff support along the back helped these animals swim.','life',null,'Vertebrata'],
 [444,'Seas in retreat','End-Ordovician extinction','Cooling, ice growth and changing sea levels disrupted marine habitats. Many groups disappeared.','crisis'],
 [372,'Reefs collapse','Late Devonian extinction','A series of crises from about 372 to 359 million years ago devastated reef communities. Many seas lost oxygen. The underlying triggers remain debated.','crisis'],
 [365,'Limbs with digits','Early tetrapods','Fins evolved into limbs with digits in aquatic vertebrates. Walking on dry ground came later in this transition.','fossil',null,'Tetrapoda'],
 [315,'Life away from water','Amniotes','Membranes around the embryo let the ancestors of reptiles and mammals reproduce away from open water. The lizard is an illustrative body plan.','fossil',2,'Amniota|Reptilia|Mammalia'],
 [252,'The Great Dying','End-Permian extinction','Intense warming and oxygen loss devastated marine communities. The extinction also reshaped ecosystems on land. Huge volcanic eruptions in Siberia drove the climate disruption.','crisis'],
 [201,'Pangaea fractures','End-Triassic extinction','Vast eruptions accompanied the opening of the central Atlantic. Rapid changes in climate and ocean chemistry coincided with losses on land and at sea.','crisis'],
 [200,'Early mammals','Mammal relatives','Small mammal relatives shared terrestrial habitats with dinosaurs. Their jaws and teeth record changes in how they fed.','fossil',null,'Mammalia'],
 [100,'Gecko in amber','Cretaceous fossil','A foot and part of a tail preserved in Myanmar amber reveal elaborate adhesive toe pads. This fossil relative had a grip very different from a leopard gecko’s claws.','gek',5,'Gekkota'],
 [77,'Eyelid geckos diverge','Eublepharidae · Laurasia','Molecular dating places the crown split of eyelid geckos around 77 Ma across northern landmasses — explaining why banded geckos (Coleonyx) live in North America while leopard geckos (Eublepharis) live in South Asia.','eublepharid',null,'Eublepharidae'],
 [99,'Ticks on feathers','Cretaceous fossil','A hard tick caught in a feather survived in Myanmar amber. It connects ticks with feathered dinosaurs, long before the modern Asian longhorned tick.','amb',4,'Ixodida'],
 [95,'Snakes with legs','Najash · Patagonia','A fossil snake from Argentina retained strong hind limbs. Limb loss happened in stages, and different lineages retained different remnants.','snake',null,'Serpentes'],
 [66,'Chicxulub impact','End-Cretaceous extinction','An asteroid struck near today’s Yucatán Peninsula. Dust and aerosols dimmed sunlight, disrupting food webs worldwide. Non-avian dinosaurs disappeared.','crisis'],
 [50,'Whales take to water','Early cetaceans','Early whales moved between land and water in what is now South Asia. Over millions of years their limbs and spines changed for swimming.','whale',null,'Cetacea'],
 [6,'Snakes at sea','Marine adaptation','True sea snakes diversified in warm seas. Flattened tails helped them swim, a separate return to water from the one made by whales.','sea',null,'Hydrophis']
]
const formatAge=a=>!a?'Present day':a<1?Math.max(1,Math.round(a*1e6)).toLocaleString('en-US')+' years ago':a>=1000?+(a/1000).toFixed(2)+' billion years ago':+a.toFixed(2)+' million years ago'
function era(a){if(a>538.8&&a<=635)return 'Ediacaran';return [[2500,'Archean'],[635,'Proterozoic'],[486.85,'Cambrian'],[444,'Ordovician'],[419,'Silurian'],[359,'Devonian'],[299,'Carboniferous'],[252,'Permian'],[201,'Triassic'],[145,'Jurassic'],[66,'Cretaceous'],[23,'Paleogene'],[2.58,'Neogene'],[0,'Quaternary']].find(([t])=>a>=t)[1]}
