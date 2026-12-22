// Event ages are in Ma. Coordinates are approximate regional references.
// The interval for a taxon is distinct from the dated site used to view it.
const smithsonian='https://humanorigins.si.edu/'
const humanSpecies=smithsonian+'evidence/human-fossils/species'
Object.assign(refs,{
 people:['Smithsonian · Human fossil species',humanSpecies],
 primate:['Smithsonian · Early primates','https://www.smithsonianmag.com/smart-news/the-earliest-known-primate-weighed-less-than-a-golf-ball-94540996/'],
 afrasia:['Chaimanee et al. · Asian anthropoids','https://www.pnas.org/doi/10.1073/pnas.1200644109'],
 fayum:['Simons et al. · Aegyptopithecus','https://www.pnas.org/doi/10.1073/pnas.0703129104'],
 ape:['Nature · Rusinga Island','https://www.nature.com/articles/221628a0'],
 tracks:['Smithsonian · Laetoli footprints',smithsonian+'evidence/behavior/footprints/laetoli-footprint-trails'],
 lucy:['Smithsonian · AL 288-1',smithsonian+'evidence/human-fossils/fossils/al-288-1'],
 tools:['Smithsonian · Early toolkits','https://www.smithsonianmag.com/science-nature/who-made-the-first-stone-toolkits-180981606/'],
 georgia:['Smithsonian · D3444',smithsonian+'evidence/human-fossils/fossils/d3444'],
 boy:['Smithsonian · KNM-WT 15000',smithsonian+'evidence/human-fossils/fossils/knm-wt-15000'],
 irhoud:['Smithsonian · Jebel Irhoud',smithsonian+'research/whats-hot-human-origins/our-species-arose-least-300000-years-ago'],
 denisova:['Chen et al. · Xiahe mandible','https://www.nature.com/articles/s41586-019-1139-x'],
 qafzeh:['Smithsonian · Qafzeh',smithsonian+'evidence/behavior/burial/qafzeh-oldest-intentional-burial'],
 france:['Smithsonian · La Ferrassie',smithsonian+'evidence/human-fossils/fossils/la-ferrassie'],
 sahul:['Clarkson et al. · Madjedbebe','https://www.nature.com/articles/nature22968'],
 gene:['Sümer et al. · Ancient genomes','https://www.nature.com/articles/s41586-024-08420-x'],
 sands:['National Park Service · White Sands','https://www.nps.gov/whsa/learn/nature/fossilized-footprints.htm'],
 farm:['Smithsonian · Food production',smithsonian+'human-characteristics/humans-change-world'],
 count:['UNFPA · Population milestones','https://unfpa.org/sites/default/files/resource-pdf/7B_fact_sheets_en.pdf#page=2'],
 count2:['UN · The world at eight billion','https://www.un.org/development/desa/pd/sites/www.un.org.development.desa.pd/files/undesa_pd_2022_the_world_at_8_billion.pdf#page=23'],
 dispersal:['Australian Museum · Human origins','https://australian.museum/learn/science/human-evolution/when-and-where-did-our-species-originate/']
})
const human={ref:'people',common:'Human',latin:'Homo sapiens',tags:'Animalia Vertebrata Tetrapoda Mammalia Primates Hominidae',art:55,place:'Worldwide',aim:[31,13],area:'Representative regions of present-day settlement. Modern distributions cannot identify an exact ancestral route.',zones:[[29,5,14,20],[-2,12,12,6],[11,48,14,8],[81,23,10,6],[112,33,12,9],[-92,37,20,10],[-53,-18,12,14],[146,-30,6,8],[112,-7,8,3]],desc:'Several human species once shared the planet. Open Human family to compare their fossil records, or follow the fossils from early upright walkers to the worldwide dispersal of Homo sapiens.'}
featured.splice(2,0,human)
const humanStops=[]
const branches=[]
function humanStop(a,name,place,x,y,tile,desc,ref,kind='Fossil site',span=null){
 const info={a,name:place,point:[x,y],group:name,lo:span?.[0]??a,hi:span?.[1]??a,source:ref,human:true,kind}
 const e=[a,name,place,desc,ref,tile,null,info]
 humanStops.push(e)
 return e
}
function speciesStop(a,taxon,start,end,place,x,y,tile,desc){
 const ref=taxon.toLowerCase().replaceAll(' ','-')
 refs[ref]=['Smithsonian · '+taxon,humanSpecies+'/'+ref]
 const item=humanStop(a,taxon,place,x,y,tile,desc,ref,'Hominin record')
 branches.push({taxon,start,end,item})
}
humanStop(55,'Life in the trees','Hubei, China',111,30,40,'Archicebus was a tiny early primate from the warm Eocene forests of Asia. Early monkey-and-ape ancestors also first evolved in Asia before later dispersing westward.','primate','Primate relative')
humanStop(38,'Asian anthropoids','Pondaung, Myanmar',94.7,21.7,103,'Early monkey-and-ape ancestors such as Afrasia lived in Southeast Asia around 38 million years ago, just before relatives crossed the narrowing Tethys Sea into North Africa by island-hopping or rafting.','afrasia','Anthropoid relative')
humanStop(30,'Arrival in Africa','Fayum Depression, Egypt',30.6,29.6,103,'After crossing the Tethys Sea into Afro-Arabia, early anthropoids flourished in North African coastal forests. Aegyptopithecus lived here around 30 Ma, just before Old World monkeys and apes split.','fayum','African catarrhine')
humanStop(18,'Miocene apes','Rusinga Island, Kenya',34.15,-.4,41,'Descended from earlier African anthropoids, fossil apes such as Proconsul lived in East African forests. Their skeletons combine monkey- and ape-like traits, including a long flexible trunk and no external tail.','ape','Ape relatives')
speciesStop(6.5,'Sahelanthropus tchadensis',7,6,'Toros-Menalla, Chad',17.5,16.25,42,'A small braincase sits behind a massive brow. The position of the opening under the skull may reflect upright posture. Its position on the human branch remains debated.')
speciesStop(6,'Orrorin tugenensis',6.2,5.8,'Tugen Hills, Kenya',35.8,.8,42,'Thigh bones show features associated with loading the hip while walking upright. Arm bones point to continued climbing. The portrait represents a contemporary relative.')
speciesStop(5.5,'Ardipithecus kadabba',5.8,5.2,'Middle Awash, Ethiopia',40.5,10.3,43,'Teeth record changes in how the canines wore against other teeth. A toe bone is consistent with pushing off while walking. The image represents a later relative.')
speciesStop(4.4,'Ardipithecus ramidus',4.4,4.4,'Aramis, Ethiopia',40.5,10.5,43,'Ardi combined a pelvis suited to walking upright with a grasping big toe. Moving through trees and walking on the ground were both parts of life in woodland.')
speciesStop(4.1,'Australopithecus anamensis',4.2,3.8,'Kanapoi, Kenya',36.2,2.3,44,'A shinbone bears the load of upright walking. Thick tooth enamel and powerful jaws suggest a varied diet. A related australopith illustrates this body plan.')
speciesStop(3.75,'Australopithecus afarensis',3.85,2.95,'East African Rift',40.6,11.1,44,'A broad pelvis and angled thigh bones helped balance the trunk on one leg. Long arms and curved fingers retained advantages in trees.')
humanStop(3.66,'Footprints in ash','Laetoli, Tanzania',35.35,-3.23,44,'Volcanic ash preserves a trail of upright steps. The big toe aligned with the others. Australopithecus afarensis is a likely track maker.','tracks','Footprints')
speciesStop(3.5,'Kenyanthropus platyops',3.5,3.5,'West Turkana, Kenya',35.85,3.9,44,'A distorted skull preserves an unusually flat face. Researchers disagree on whether it represents a separate species. The portrait shows a contemporary australopith.')
humanStop(3.3,'Stones shaped by hand','Lomekwi, Kenya',35.86,3.92,44,'Large stone flakes and cores suggest deliberate percussion before the earliest widely accepted Homo fossils. The makers remain unidentified.','tools','Archaeology')
humanStop(3.2,'Lucy','Hadar, Ethiopia',40.6,11.1,44,'Lucy’s partial skeleton reveals a short, broad pelvis and strong upper arms. More than three million years ago, upright walking coexisted with climbing.','lucy')
speciesStop(2.8,'Australopithecus africanus',3.3,2.1,'Taung, South Africa',24.63,-27.62,45,'The Taung skull helped establish Africa as central to the study of human origins. The skull opening sits beneath the braincase, consistent with upright posture.')
speciesStop(2.52,'Paranthropus aethiopicus',2.7,2.3,'West Turkana, Kenya',35.9,4,46,'The Black Skull has a projecting face and a pronounced ridge for chewing muscles. The portrait shows a later, related robust australopith.')
speciesStop(2.5,'Australopithecus garhi',2.5,2.5,'Bouri, Ethiopia',40.5,10.3,45,'Large cheek teeth distinguish this find. Cut-marked bones in the area raise questions about tool use, but the maker is unknown. A relative illustrates this branch.')
speciesStop(2.1,'Homo habilis',2.4,1.4,'Olduvai region, Tanzania',35.35,-2.99,47,'A larger braincase and smaller face distinguish many early Homo fossils from australopiths. More than one species could have made the stone tools found nearby.')
speciesStop(1.98,'Australopithecus sediba',1.98,1.977,'Malapa, South Africa',27.81,-25.89,45,'Long arms and a small brain occur alongside a hand with a relatively long thumb. Some traits resemble Homo. Its relationship to our lineage is unsettled.')
speciesStop(1.9,'Homo rudolfensis',1.9,1.8,'Koobi Fora, Kenya',36.2,3.96,47,'A broad face and large cheek teeth help distinguish this skull from other early Homo fossils. The boundaries between these populations are debated.')
speciesStop(1.85,'Homo erectus',1.89,.11,'East Africa',36.2,3.9,48,'Relatively long legs and shorter arms supported travel on the ground. Populations spread beyond Africa, reaching the Caucasus and parts of eastern Asia.')
humanStop(1.77,'Beyond Africa','Dmanisi, Georgia',44.34,41.33,48,'Skulls from the Caucasus document early Homo outside Africa. One adult survived after losing almost all of their teeth.','georgia','Dispersal evidence')
speciesStop(1.76,'Paranthropus boisei',2.3,1.2,'Olduvai Gorge, Tanzania',35.35,-2.99,46,'Huge molars, flared cheekbones and strong muscles powered chewing. This specialized relative lived alongside early Homo.')
speciesStop(1.7,'Paranthropus robustus',1.8,1.2,'Swartkrans, South Africa',27.79,-26.02,46,'Large back teeth and thick enamel characterize this southern African branch. A related Paranthropus illustrates the chewing apparatus.')
humanStop(1.6,'Longer strides','Nariokotome, Kenya',35.85,4.12,48,'The Turkana Boy skeleton preserves an unusually complete picture of Homo erectus limb proportions and growth. Long legs supported efficient strides.','boy')
humanStop(.79,'Evidence of fire','Jordan Valley',35.63,33.01,48,'Concentrations of burned seeds, wood and flint at Gesher Benot Ya’aqov suggest repeated use of fire. The species responsible is uncertain.','homo-heidelbergensis','Archaeology')
speciesStop(.61,'Homo heidelbergensis',.7,.2,'Mauer, Germany',8.8,49.34,49,'The Mauer jaw gave this group its name. Researchers disagree on which African and European fossils belong together and how they relate to later humans.')
speciesStop(.4,'Homo neanderthalensis',.4,.04,'Europe and western Asia',12,47,52,'Robust bodies, prominent brows and wide nasal openings distinguish Neanderthals. Their populations later exchanged genes with Homo sapiens.')
speciesStop(.32,'Homo naledi',.335,.236,'Rising Star, South Africa',27.71,-26.03,50,'A small braincase and curved fingers occur with feet suited to walking. The fossils overlap early Homo sapiens in time. A small brain alone cannot date a fossil.')
humanStop(.3,'Homo sapiens','Jebel Irhoud, Morocco',-8.87,31.85,53,'Faces at Jebel Irhoud look relatively modern, while braincases are more elongated. These fossils are one part of a wider African history of our species.','irhoud','Early Homo sapiens',[.28,.35])
humanStop(.16,'Denisovans','Xiahe, Tibetan Plateau',102.57,35.45,49,'Proteins identify a jaw at least 160,000 years old as Denisovan. The face shown is a different archaic human for comparison. A jaw alone cannot reconstruct this face.','denisova','Protein evidence')
humanStop(.1,'Burials in the Levant','Qafzeh, Israel',35.3,32.69,53,'Human remains and ochre preserve evidence of intentional burial. Early movements out of Africa preceded the later dispersals that contributed much of today’s ancestry.','qafzeh','Dispersal evidence')
speciesStop(.08,'Homo floresiensis',.1,.06,'Liang Bua, Flores',120.44,-8.53,51,'The small-bodied people of Flores had a small brain and unusually large feet. Skeletal remains date to about 100,000–60,000 years ago. Their exact origins are debated.')
humanStop(.065,'Crossing to Sahul','Madjedbebe, Australia',132.89,-12.5,53,'Stone artifacts at this rock shelter have been dated to about 65,000 years ago. The earliest date is debated. Reaching Sahul required water crossings even at lower sea levels.','sahul','Dispersal evidence')
humanStop(.06,'Neanderthal families','La Ferrassie, France',.94,44.95,52,'Multiple Neanderthal skeletons from a single rock shelter reveal how body form changed with age. The population overlapped our species elsewhere in Eurasia.','france','Neanderthal fossils',[.05,.07])
humanStop(.045,'Shared ancestry','Ranis, Germany',11.57,50.66,54,'Ancient Homo sapiens genomes preserve segments inherited from Neanderthals. These people lived after the mixing occurred. The site records evidence of that contact, not its exact location.','gene','Ancient DNA')
humanStop(.022,'Steps in the Americas','White Sands, New Mexico',-106.2,32.8,54,'Footprints beside an ancient lake document people in North America around 21,000–23,000 years ago. These prints do not establish when or where people first entered the Americas.','sands','Dispersal evidence',[.021,.023])
humanStop(.012,'Cultivating food','Southwest Asia',38,36,54,'Some communities began managing plants and animals. Food production arose in several regions at different times, changing settlement patterns and population growth.','farm','Cultural change')
branches.push({taxon:'Homo sapiens',start:.3,end:0,item:humanStops.find(e=>e[0]===.3)})
const isHuman=()=>current===human
const humanDates=humanStops.map(e=>e[0])
function humanAt(a){
 return humanStops.reduce((l,r)=>Math.abs(l[0]-a)<Math.abs(r[0]-a)?l:r)
}
function familyPanel(){
 openPanel('Human family','<p>Each bar shows a known fossil interval on the same seven-million-year scale. Gold bars overlap your date. Choose a species to see a representative record.</p>')
 fossilDirectoryButton(inside)
 row(inside,'Human dispersals','Six dated records of Homo sapiens',dispersalPanel,'→')
 populationControl(inside)
 inside.insertAdjacentHTML('beforeend','<div class="ruler"><span>7 Ma</span><span>Today</span></div>')
 for(const {taxon,start,end,item} of [...branches].sort((x,y)=>y.start-x.start)){
  const b=row(inside,taxon,'',()=>visitHuman(item),start===end?short(start):short(start)+' – '+(end===1.977?'1.977 Ma':short(end)))
  b.classList.add('branch')
  b.innerHTML+='<i style="left:'+(7-start)*100/7+'%;width:'+Math.max(.75,(start-end)*100/7)+'%"></i>'
  if(age>=end&&age<=start)b.classList.add('coexist')
 }
 inside.insertAdjacentHTML('beforeend','<p>Gold bars intersect the current date. The number of named species and the placement of particular fossils remain debated. Denisovans appear separately in Milestones.</p>'+link('people'))
}
function humanDetails(){
 const taxon=active[7]?.kind==='Hominin record'?active[1]:humanNames[active[4]]||(!age?'Homo sapiens':'')
 if(taxon)fossilDirectoryButton(inside,taxon)
 fossilDirectoryButton(inside)
 row(inside,'Human dispersals','Follow the blue rings across dated sites',dispersalPanel,'→')
 const others=branches.filter(b=>b.start>=age&&b.end<=age)
 if(others.length)inside.insertAdjacentHTML('beforeend','<h3>Overlapping fossil intervals</h3><p>'+others.map(b=>b.taxon).join(' · ')+'</p><small>Overlapping dates do not imply that these groups met.</small>')
 inside.insertAdjacentHTML('beforeend','<h3>Human dispersals</h3><p>Modern humans emerged in Africa. Several expansions carried people beyond the continent. The atlas moves between evidence sites across different branches. The order of those sites is not a single migration path.</p>'+link('dispersal')+'<h3>Estimated world population</h3><p>Selected global milestones in billions of people. Historical totals have more uncertainty than recent estimates.</p>'+populationData().map(([y,n])=>y+' · '+n+' billion<div class="bar" style="width:'+12.5*n+'%"></div>').join('')+link('count')+' · '+link('count2'))
}
// Reserve space for densely dated observations. Linear interpolation within
// each pair of stops makes the mapping reversible, including sub-100 ka dates.
const humanAges=[...humanDates,0],familyStart=.53
const humanScale=familyStart/(after+(1-after)*(1-Math.cbrt(55/recoveryAge)))
function humanPosition(a){
 const i=Math.max(0,Math.min(humanAges.length-2,humanAges.findLastIndex(t=>t>=a)))
 return familyStart+(1-familyStart)*(i+(humanAges[i]-a)/(humanAges[i]-humanAges[i+1]))/(humanAges.length-1)
}
function humanAge(x){
 const f=clamp01((x-familyStart)/(1-familyStart))*(humanAges.length-1)
 const i=Math.min(humanAges.length-2,Math.floor(f))
 return interpolate(humanAges[i],humanAges[i+1],f-i)
}
