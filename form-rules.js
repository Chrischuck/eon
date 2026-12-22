// Dated viewing windows in Ma, keyed by NCBI taxon. Each rule ends at its
// younger limit, even on a branch where no more recent portrait is available.
// Ages describe the illustration's use in this atlas, not a divergence estimate.
const namedArt=new Map([[481883,0],[44386,1],[9606,55],[9771,7],[8688,31],
 [50047,59],[9694,66],[9689,67],[9612,68],[3311,70]])
const formRules=[
 // Taxon, older boundary, younger boundary, tile, label, explanation, relationship.
 [131567,3800,3430,8,'Simple microbe','One possible shape for an early cell. The first organism and its location are unknown.','Early life'],
 [131567,3430,1700,9,'Microbial mat','Layered mats illustrate an early habitat shared by communities of microbes.','Habitat example'],
 [2759,1700,800,10,'Nucleated cell','A membrane surrounds the nucleus of a eukaryotic cell.','Cell example'],
 [33208,800,600,11,'Cell colony','Microscopic flagellates illustrate how cells can live together.','Group comparison'],
 [33208,600,538.8,36,'Simple animal','A sponge illustrates specialized cells and water channels.','Animal example'],
 [33213,555,485,12,'Early bilaterian','The front and rear ends and paired sides of a wormlike animal illustrate bilateral symmetry.','Body plan'],
 [6656,520,410,18,'Early arthropod','A segmented exterior protects a series of jointed limbs.','Body plan'],
 [6843,505,410,19,'Marine chelicerate','Paired feeding appendages sit in front of the walking legs.','Related group'],
 [6854,410,300,20,'Land arachnid','Four pairs of walking legs support a body protected by a tough outer covering.','Group comparison'],
 [6933,320,99,21,'Mite body plan','A mite illustrates a compact body with closely joined segments.','Related group'],
 [6939,99,0,22,'Hard tick','Amber preserves tick relatives with a hardened dorsal shield.','Family comparison'],
 [7041,270,0,37,'Beetle','A modern beetle illustrates the hardened forewings of this order.','Order comparison'],
 [7742,518,410,13,'Early vertebrate','An internal support runs along the body, with muscle blocks on each side.','Body plan'],
 [8287,410,365,14,'Lobe-finned fish','A bony skeleton extends into the fleshy paired fins.','Body plan'],
 [32523,365,315,15,'Early tetrapod','Limbs with digits support movement in shallow water.','Body plan'],
 [32524,315,240,16,'Early amniote','Protective membranes around the embryo made reproduction on land possible.','Body plan'],
 [40674,200,50,24,'Early mammal','Small furred relatives preserve changes in teeth and jaw structure.','Fossil relative'],
 [33554,50,20,64,'Early carnivoran','A long-bodied relative illustrates an early carnivoran.','Group comparison'],
 [9681,20,0,65,'Cat family','Rounded heads, short snouts and grasping paws illustrate the cat family.','Family comparison'],
 [9608,10,0,68,'Dog family','A wolf illustrates one member of the dog family.','Family comparison'],
 [9632,10,0,69,'Bear family','A living bear illustrates this branch.','Family comparison'],
 [9721,50,47,25,'Walking whale','Four weight-bearing legs and a long snout illustrate early whales living near water.','Fossil relative'],
 [9721,47,37,26,'Amphibious whale','Powerful feet and a long body helped some early whales swim.','Fossil relative'],
 [9721,37,0,27,'Marine whale','Forelimbs became flippers. Reduced hind limbs could no longer support the body on land.','Group comparison'],
 [8459,227.3,100,57,'Early shelled turtle','Proganochelys had a shell and an armored tail. This Triassic relative illustrates the early turtle body plan.','Fossil relative'],
 [8459,100,0,61,'Turtle body plan','The upper shell and lower shield surround the trunk. A living turtle illustrates this group.','Order comparison'],
 [8487,56,0,58,'Land tortoise','Sturdy legs carry a shell above the ground. Eocene fossils document this family.','Family comparison'],
 [904181,22.5,0,58,'South American tortoises','An African split is estimated from DNA. The timing of an ocean crossing is uncertain.','Genus comparison'],
 [50047,19.1,0,58,'Red-footed branch','A land tortoise illustrates the lineage after an estimated split from yellow-footed tortoises.','Family comparison'],
 [50047,3.7,0,59,'Red-footed tortoise','A living red-footed tortoise illustrates the lineages sampled in a genetic study. Its ancient colors are unknown.','Modern comparison'],
 [27791,66,0,60,'Sea turtle','A sea turtle illustrates flippers and a flattened shell for swimming.','Group comparison'],
 [1294634,80,0,62,'Crocodilian','A living crocodilian illustrates the wider group.','Order comparison'],
 [8782,150,0,38,'Bird body plan','A living bird illustrates paired wings and feathers. Early birds retained teeth and long bony tails.','Group comparison'],
 [8509,240,140,2,'Early squamate','A long tail, sprawling limbs and scales illustrate a relative of early squamates.','Related group'],
 [8515,20,0,63,'Iguana family','A living iguana illustrates this family.','Family comparison'],
 [8560,100,20,17,'Early gecko','Preserved toes reveal adhesive pads in one Cretaceous relative.','Fossil relative'],
 [8560,20,0,23,'Small gecko','Miocene amber preserves small geckos. The pattern shown here is illustrative.','Group comparison'],
 [8570,140,95,28,'Elongated reptile','Some lizard relatives combine a long trunk with short limbs.','Related group'],
 [8570,95,66,29,'Hind-limbed snake','Najash retained hind limbs. Their exact appearance is uncertain.','Fossil relative'],
 [8570,66,0,30,'Limbless snake','Waves of muscular contractions propel the body without walking limbs.','Group comparison'],
 [8683,6,0,31,'Sea snake','A flattened tail helps propel the body in water.','Genus comparison'],
 [7898,400,0,39,'Ray-finned fish','A living fish illustrates thin bony rays supporting the fins.','Group comparison'],
 [33090,1000,470,32,'Green alga','Green algae illustrate early photosynthetic eukaryotes in water.','Group comparison'],
 [241806,360,0,33,'Fern','A living fern illustrates fronds and vascular tissue.','Group comparison'],
 [3310,100,0,70,'Ginkgo leaves','A living ginkgo illustrates the distinctive fan shape.','Genus comparison'],
 [3398,130,0,34,'Flowering plant','A flowering plant illustrates reproductive structures with seeds developing inside fruits.','Group comparison'],
 [3511,20,0,71,'Oak leaves','Leaves and acorns from a living oak illustrate this genus.','Genus comparison'],
 [5340,0,0,35,'Mushroom','A fruiting body illustrates one mushroom-forming genus.','Genus comparison']
].sort((a,b)=>b[1]-a[1])
function historyFor(ids){
 if(ids.has(10239))return []
 const rules=formRules.filter(r=>ids.has(r[0]))
 const stages=rules[0]?.[1]===3800?[]:[gapForm(3800)]
 let last=null
 const dates=[...new Set(rules.flatMap(r=>[r[1],r[2]]))].sort((a,b)=>b-a)
 for(const a of dates){
  const next=rules.findLast(r=>a<=r[1]&&(!r[2]||a>r[2]))
  if(next===last)continue
  if(next)stages.push([a,...next.slice(3)])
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
