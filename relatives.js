// Modern regional examples. Species counts come from the cited treatments,
// not from counting rows (including hybrids and provisional names) in NCBI.
Object.assign(refs,{
 dolloff:['Krohn & Jones · California cave habitats','https://doi.org/10.3956/2020-96.3.185'],
 dolloffField:['Bay Nature · Inside a California cave','https://baynature.org/2026/12/09/science-nature/wildlife/descending-into-the-cave-of-rare-spiders/'],
 menardi:['World Spider Catalog · Meta menardi','https://wsc.nmbe.ch/spec-data/43163/Meta_menardi'],
 metaList:['World Spider Catalog · Meta species and ranges','https://wsc.nmbe.ch/genus-catalog/3469/Meta'],
 metaAmber:['World Spider Catalog · Fossil spiders','https://wsc.nmbe.ch/resources/fossils/Fossils24.5.pdf#page=179'],
 alpineCaves:['Mammola & Isaia · Italian cave spiders','https://digitalcommons.usf.edu/kip_articles/3819/'],
 moss:['US Fish & Wildlife Service · Spruce-fir moss spider','https://www.fws.gov/species/spruce-fir-moss-spider-microhexura-montivaga'],
 idahoana:['US Fish & Wildlife Service · The two moss spiders','https://www.govinfo.gov/content/pkg/FR-2000-10-06/html/00-25671.htm'],
 mossList:['World Spider Catalog · Microhexura','https://wsc.nmbe.ch/genus-detail/993/Microhexura'],
 mossDNA:['Hedin et al. · Appalachian sky islands','https://doi.org/10.1111/mec.13248'],
 rainbowi:['Australian Government · Kangaroo Island micro-trapdoor spider','https://www.dcceew.gov.au/sites/default/files/env/consultations/e2df0f54-9c9e-4edd-9111-d06b35a597d5/files/consultation-document-moggridgea-rainbowi.pdf'],
 intermedia:['South African National Survey of Arachnida · Migidae, p. 11','https://www.researchgate.net/publication/386466224_The_Migidae_of_South_Africa_South_African_National_Survey_of_Arachnida_Photo_Identification_Guide_2021_version_1_1-30'],
 trapdoorList:['World Spider Catalog · Moggridgea','https://wsc.nmbe.ch/genus-detail/2110/Moggridgea'],
 islandStudy:['Marsh et al. · Kangaroo Island spider populations','https://doi.org/10.3390/d15070827'],
 rafting:['Harrison et al. · Across the Indian Ocean','https://doi.org/10.1371/journal.pone.0180139'],
 durango:['Kew · Datisca','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:14142-1'],
 cretan:['Kew · Datisca cannabina','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:316093-1'],
 datiscaStudy:['Liston et al. · Genetic divergence in Datisca','https://scholarship.claremont.edu/aliso/vol12/iss3/8/'],
 tulip:['Kew · Liriodendron','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:30197365-2'],
 chinense:['Kew · Liriodendron chinense','https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:554609-1'],
 tulipHistory:['Chen et al. · Tulip tree fossils and genomes','https://doi.org/10.1038/s41477-018-0323-6'],
 tulipHybrid:['Arnold Arboretum · Hybrid tulip trees','https://arboretum.harvard.edu/stories/hybrid-tulip-tree-prevails/'],
 alligator:['Smithsonian · American alligator','https://nationalzoo.si.edu/animals/american-alligator'],
 yangtze:['Smithsonian · Chinese alligator','https://nationalzoo.si.edu/animals/chinese-alligator'],
 arcticFossils:['Eocene fossils from the Canadian Arctic','https://pmc.ncbi.nlm.nih.gov/articles/PMC4006887/'],
 comoros:['Smithsonian Ocean · Coelacanths','https://ocean.si.edu/ocean-life/fish/coelacanth'],
 sulawesi:['Scientific Reports · Coelacanths in Indonesia','https://doi.org/10.1038/s41598-025-90287-7'],
 coelacanthDNA:['Scientific Reports · Indonesian genetic diversity','https://doi.org/10.1038/s41598-019-57042-1'],
 disjunction:['Milne · Plant distributions, land bridges and climate','https://pmc.ncbi.nlm.nih.gov/articles/PMC2803576/'],
 biogeography:['UC Berkeley · Historical biogeography','https://ib.berkeley.edu/courses/ib168/LectureHandouts/Lecture26.pdf']
})

// Native-range examples in longitude, latitude. Round deliberately to regions,
// especially for vulnerable species. The two samples need not be range centers.
const relativePairs=[
 {
  genus:'Meta',title:'Cave spiders',count:33,
  heading:'What lies between these caves?',
  story:'Both spiders build orb webs where daylight fades underground. One lives on the California coast. The other lives across Europe and into Türkiye and Iran.',
  evidence:'Zooming out to the whole genus changes the picture. Of the 33 species of Meta, others live in Canada, the US, China and Japan. These two dots alone cannot tell us whether there is a gap across the genus or which species are closest relatives.',
  sources:['metaList','dolloffField','dolloff','menardi','alpineCaves','metaAmber'],
  fossil:datedRecord('genus','Meta',[13.9,54.5,33.9,37.71,1153619,'Meta','Russia',''],
   'A spider in Baltic amber','Meta (Praetermeta) maculosa',
   'A spider preserved in Baltic amber places the genus Meta in Europe millions of years ago. Its fossil leaves open how the living cave spiders became separated.'),
  members:[
   {ref:'dolloff',plateKey:'wsc13872',latin:'Meta dolloff',common:'Dolloff cave spider',
    aliases:['Dollof','Dollof cave spider','Meta dollof','Dolloff spider','Dollof spider','Santa Cruz cave spider'],
    place:'Central coast of California',region:'California',aim:[-121.7,36.9],
    desc:'In one California cave, young spiders spun small webs near the entrance and older ones wove wider webs deeper inside.'},
   {ref:'menardi',id:407817,latin:'Meta menardi',common:'European cave spider',
    aliases:['European cave orb spider','Cave orb weaver'],
    place:'Europe, Türkiye and Iran',region:'Italian Alps',aim:[7.4,45],
    desc:'This long-legged orb weaver lives near cave entrances across Europe and into western Asia. The marker shows the Italian Alps.'}
  ]
 },
 {
  genus:'Microhexura',title:'Moss spiders',count:2,
  heading:'Forests an entire continent apart',
  story:'These miniature relatives of tarantulas live in cool forests on opposite sides of North America. Even specialists can have trouble telling the females apart.',
  evidence:'Within the Appalachians, DNA reveals isolated populations on separate peaks. Warmer valleys break up the cool habitat into “sky islands.” That study helps explain the local gaps. The much larger gap to the Pacific Northwest remains an open question.',
  sources:['mossList','moss','idahoana','mossDNA'],
  members:[
   {ref:'moss',id:1506251,latin:'Microhexura montivaga',common:'Spruce-fir moss spider',
    aliases:['Appalachian moss spider'],place:'Southern Appalachians',region:'Appalachians',aim:[-82.5,36],
    desc:'An adult is just a few millimeters long. It shelters under damp mats of moss on high, forested peaks.'},
   {ref:'idahoana',id:1661403,latin:'Microhexura idahoana',common:'Microhexura idahoana',
    aliases:['Northwestern moss spider','Pacific Northwest moss spider'],family:'Microhexuridae',place:'Pacific Northwest',region:'Pacific NW',aim:[-116,47],
    desc:'This tiny spider lives in northwestern conifer forests. Its only named relative in the genus lives in the southern Appalachians.'}
  ]
 },
 {
  genus:'Moggridgea',title:'Trapdoor spiders',count:32,
  heading:'Could a spider cross an ocean?',
  story:'A DNA study found that the closest relative of the Kangaroo Island spider among the species sampled lives in South Africa. How did a tiny burrowing spider reach Australia?',
  evidence:'Different DNA models put the split roughly 2 to 16 million years ago, long after the continents separated. The researchers propose that an ancestor floated across the Indian Ocean on a raft of vegetation. The exact journey remains unknown.',
  sources:['rafting','trapdoorList','islandStudy','rainbowi','intermedia'],
  members:[
   {ref:'rainbowi',id:2016311,latin:'Moggridgea rainbowi',common:'Kangaroo Island micro-trapdoor spider',
    aliases:['Kangaroo Island trapdoor spider','Australian trapdoor spider'],place:'Kangaroo Island, Australia',region:'Australia',aim:[137.3,-35.8],
    desc:'This island spider hides behind a hinged door in a silk-lined burrow. Its relatives live in Africa.'},
   {ref:'intermedia',id:394811,latin:'Moggridgea intermedia',common:'Knysna trapdoor spider',
    aliases:['Knysna Moggridgea trapdoor spider','South African trapdoor spider'],place:'Western Cape, South Africa',region:'South Africa',aim:[23,-34],
    desc:'Known from a small area around Knysna, this forest spider is closely related to one on an island off southern Australia.'}
  ]
 },
 {
  genus:'Datisca',title:'Durango root and Cretan hemp',count:2,
  heading:'Similar leaves, an ancient split',
  story:'One species grows in California, Nevada and northwestern Mexico. The other reaches from the eastern Mediterranean, including Crete, into Asia. The two herbs look remarkably alike.',
  evidence:'Comparisons of enzymes revealed large genetic differences despite their similar appearance. That points to a long separation. These measurements alone cannot tell us which route the ancestors took.',
  sources:['durango','cretan','datiscaStudy'],
  members:[
   {ref:'durango',id:34297,latin:'Datisca glomerata',common:'Durango root',
    place:'Western North America',region:'California',aim:[-120,36],
    desc:'Tiny flowers cluster along the stems of this perennial herb. The only other species of Datisca grows on the far side of the world.'},
   {ref:'cretan',id:34296,latin:'Datisca cannabina',common:'Cretan hemp',
    place:'Eastern Mediterranean to Asia',region:'Crete',aim:[25,35.2],
    desc:'The marker shows Crete, near the western edge of this herb’s native range. Its closest living relative grows in western North America.'}
  ]
 },
 {
  genus:'Liriodendron',title:'Tulip trees',count:2,
  heading:'Fossils fill a gap in the map',
  story:'Today, wild tulip trees grow in eastern North America and East Asia. Fossils also place the genus in Europe, where it later died out.',
  evidence:'Cooling climates and repeated glaciations helped shrink a much wider northern range. The two surviving species have been apart for millions of years, yet gardeners can still cross them to produce hybrid trees.',
  sources:['tulip','chinense','tulipHistory','tulipHybrid'],
  fossil:datedRecord('genus','Liriodendron',[10,51.5,13.82,15.98,230232,'Liriodendron geminata','Germany',''],
   'Tulip trees in Europe','Liriodendron geminata · Germany',
   'A fossil from Germany shows that tulip trees once grew in Europe. Today the only two living species grow wild in eastern North America and East Asia.'),
  members:[
   {ref:'tulip',id:3415,latin:'Liriodendron tulipifera',common:'American tulip tree',
    aliases:['Tulip poplar','Yellow poplar','American tuliptree'],place:'Eastern North America',region:'Eastern US',aim:[-84,36],
    desc:'Look for orange bands inside the cup-shaped flowers. This tree’s only living relative in the genus grows in China and Vietnam.'},
   {ref:'chinense',id:3414,latin:'Liriodendron chinense',common:'Chinese tulip tree',
    place:'China and Vietnam',region:'China',aim:[111,29],
    desc:'Its leaves have deeper lobes than those of its American relative. Fossils tell us that tulip trees once grew across a much wider area.'}
  ]
 },
 {
  genus:'Alligator',title:'Alligators',count:2,
  heading:'When the far north was warmer',
  story:'The only living alligators are native to the southeastern United States and the lower Yangtze basin in China. How could freshwater reptiles end up on both sides of the Pacific?',
  evidence:'Fossils show that crocodile relatives lived in the Canadian Arctic during the warm Eocene. Scientists have proposed that ancestors of the Chinese alligator spread through Beringia, a former land connection between Asia and North America. The route and timing remain uncertain.',
  sources:['alligator','yangtze','arcticFossils'],
  members:[
   {ref:'alligator',id:8496,latin:'Alligator mississippiensis',common:'American alligator',
    place:'Southeastern United States',region:'Florida',aim:[-82,29],
    desc:'This broad-snouted reptile inhabits southern wetlands. Only one other alligator species survives, in eastern China.'},
   {ref:'yangtze',id:38654,latin:'Alligator sinensis',common:'Chinese alligator',
    place:'Lower Yangtze, China',region:'Yangtze',aim:[118.5,31],
    desc:'Smaller than its American relative, this alligator lives in slow-moving fresh water in the lower Yangtze basin.'}
  ]
 },
 {
  genus:'Latimeria',title:'Coelacanths',count:2,
  heading:'A second species came to light',
  story:'For decades, scientists knew living coelacanths only from the western Indian Ocean. Fish caught off Sulawesi in 1997 and 1998 revealed another population thousands of kilometers east.',
  evidence:'DNA helped distinguish the Indonesian species, named in 1999. Genetic variation within Indonesia and new sightings still complicate the picture. In deep water, a blank space on a map may also reflect where people have looked.',
  sources:['comoros','sulawesi','coelacanthDNA'],
  members:[
   {ref:'comoros',id:7897,latin:'Latimeria chalumnae',common:'West Indian Ocean coelacanth',
    aliases:['African coelacanth','Coelacanth'],place:'Western Indian Ocean',region:'Comoros',aim:[43.3,-11.6],
    desc:'This lobe-finned fish lives in deep water off eastern Africa and around the Comoros.'},
   {ref:'sulawesi',id:106881,latin:'Latimeria menadoensis',common:'Indonesian coelacanth',
    aliases:['Menado coelacanth','Sulawesi coelacanth'],place:'Indonesia',region:'Sulawesi',aim:[124.8,1.6],
    desc:'The discovery of coelacanths off northern Sulawesi changed the known geography of this group of deep-water fishes.'}
  ]
 }
]

// Shared genus-to-root paths from the shipped taxonomy. Meta dolloff has a
// WSC record only, so its indexed ancestry starts at the genus, never at
// another spider's species ID.
const relativesByRef=new Map()
{
 const animals=[[33213,'clade','Bilateria'],[6072,'clade','Eumetazoa'],[33208,'kingdom','Metazoa'],[33154,'clade','Opisthokonta'],[2759,'domain','Eukaryota']]
 const spiders=[[6893,'order','Araneae'],[6854,'class','Arachnida'],[6843,'group','Chelicerata'],[6656,'phylum','Arthropoda'],[88770,'clade','Panarthropoda'],[1206794,'clade','Ecdysozoa'],[33317,'clade','Protostomia'],...animals]
 const vertebrates=[[8287,'group','Sarcopterygii'],[117571,'clade','Euteleostomi'],[117570,'clade','Teleostomi'],[7776,'clade','Gnathostomata'],[7742,'clade','Vertebrata'],[89593,'group','Craniata'],[7711,'phylum','Chordata'],[33511,'clade','Deuterostomia'],...animals]
 const plants=[[1437183,'clade','Mesangiospermae'],[3398,'class','Magnoliopsida'],[58024,'clade','Spermatophyta'],[78536,'clade','Euphyllophyta'],[58023,'clade','Tracheophyta'],[3193,'clade','Embryophyta'],[131221,'group','Streptophytina'],[35493,'phylum','Streptophyta'],[33090,'kingdom','Viridiplantae'],[2759,'domain','Eukaryota']]
 const paths={
  Meta:[[94025,'genus','Meta'],[27394,'family','Tetragnathidae'],[74975,'group','Araneoidea'],[74974,'clade','Orbiculariae'],[74971,'clade','Entelegynae'],[6905,'group','Araneomorphae'],...spiders],
  Microhexura:[[1506250,'genus','Microhexura'],[88327,'family','Dipluridae'],[3435278,'group','Avicularoidea'],[6894,'group','Mygalomorphae'],...spiders],
  Moggridgea:[[389766,'genus','Moggridgea'],[230227,'family','Migidae'],[3435278,'group','Avicularoidea'],[6894,'group','Mygalomorphae'],...spiders],
  Datisca:[[25932,'genus','Datisca'],[25931,'family','Datiscaceae'],[71239,'order','Cucurbitales'],[91835,'clade','fabids'],[71275,'clade','rosids'],[1437201,'clade','Pentapetalae'],[91827,'clade','Gunneridae'],[71240,'clade','eudicotyledons'],...plants],
  Liriodendron:[[3413,'genus','Liriodendron'],[3401,'family','Magnoliaceae'],[3400,'order','Magnoliales'],[232347,'clade','Magnoliidae'],...plants],
  Alligator:[[8495,'genus','Alligator'],[34915,'group','Alligatorinae'],[1294636,'family','Alligatoridae'],[1294634,'order','Crocodylia'],[8492,'clade','Archosauria'],[1329799,'clade','Archelosauria'],[32561,'clade','Sauria'],[8457,'clade','Sauropsida'],[32524,'clade','Amniota'],[32523,'clade','Tetrapoda'],[1338369,'clade','Dipnotetrapodomorpha'],...vertebrates],
  Latimeria:[[7896,'genus','Latimeria'],[7895,'family','Coelacanthidae'],[7894,'order','Coelacanthiformes'],[118072,'clade','Coelacanthimorpha'],...vertebrates]
 }
 for(const pair of relativePairs){
  // The original intervals and reconstructed locations come from the local
  // PBDB sample. The time slider uses only their midpoints.
  if(pair.fossil)events.push(pair.fossil)
  const [a,b]=pair.members.map(s=>s.aim)
  const degrees=greatCircleDeg(a,b)
  pair.center=slerpGeo(a,b,.5)
  // Back away from the pole on long comparisons. This keeps the continents
  // in view and lets the curvature of the great circle show through.
  if(degrees>60)pair.center[1]*=.77
  pair.zoom=Math.min(degrees>60?1.04:2.3,.75/Math.sin(degrees*Math.PI/360))
  pair.distance=(Math.round(degrees*Math.PI/180*6371/100)*100).toLocaleString('en-US')+' km'
  pair.arc=Array.from({length:81},(_,i)=>slerpGeo(a,b,i/80))
  for(const s of pair.members){
   s.line=mkLine(paths[pair.genus])
   s.area='The two markers show representative regions for different species. The dotted line measures their separation. It does not show dispersal or the edges of either range.'
   if(s.plateKey)s.art=museumPortraits[s.plateKey][0]
   relativesByRef.set(s.ref,pair)
   featured.push(s)
  }
 }
}
