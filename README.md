# Eon · An atlas of evolution

**Where was the ground under Lucy’s feet 3.2 million years ago?** Pick a species, move through time, and follow the evidence on a rotating Earth.

[**Open Eon**](https://chrischuck.github.io/eon/) · [Browse museum plates](https://chrischuck.github.io/eon/?view=museum) · [Suggest a species](https://github.com/Chrischuck/eon/issues/new?template=species.md) · [Correct a record](https://github.com/Chrischuck/eon/issues/new?template=correction.md) · [How to contribute](CONTRIBUTING.md)

![Eon at 3.2 million years ago, with Lucy’s fossil site in Hadar, Ethiopia, highlighted on the globe](docs/images/lucy.jpg)

## Explore in your browser

[Open the atlas](https://chrischuck.github.io/eon/) on a phone or laptop. The first visit loads the globe and a featured journey in under 5 MB. Results come from small name indexes searched with WebAssembly on your device. Zooming loads nearby terrain tiles. Selecting a species brings in its portrait and relevant records.

The browser caches the atlas and files you use while storage is available. For every search and image offline, download the full project.

## Run Eon offline

[Download the repository](https://github.com/Chrischuck/eon/archive/refs/heads/main.zip), extract the folder and open **index.html** in a modern browser. Keep the files together. The opening globe includes the leopard gecko’s outline and reads additional maps from disk as you explore. The built WebAssembly engine, data indexes, textures and illustrations are included. No server or account is required. For a single portable HTML file, run `node tools/package.mjs` in the project root.

Search a species, press Play and drag the timeline in either direction. Animal journeys start at the Cambrian radiation by default. Choose **Start → Full history** for the early microbial world. Flick the globe to spin it and touch it to stop. Turn **Follow** back on to return to the evidence.

[Build and data notes](LOCAL.md) · [Portrait checks](docs/portraits.md) · [Sources and attribution](docs/sources.md)

## Why do close relatives live so far apart?

A **disjunct distribution** is a geographic range split into separate areas by a wide gap. Open [Disjunct distribution](https://chrischuck.github.io/eon/?view=disjunction) from the search menu to compare two ways this can happen. A once continuous range can break apart, or a small population can cross a barrier and establish itself far away.

Try the [Dolloff cave spider](https://chrischuck.github.io/eon/?species=dolloff). The gold circle marks a region for *Meta dolloff* in California. Select the blue diamond in the Italian Alps to switch to *Meta menardi*. The dotted line measures the shortest surface distance between two regional examples. The movements of their ancestors remain unknown.

![The Dolloff cave spider and European cave spider on a globe, with a dotted line measuring about 9,600 km between California and the Italian Alps](docs/images/dolloff.jpg)

Select **Why so far apart?** for the evidence behind each pair. The [World Spider Catalog](https://wsc.nmbe.ch/genus-detail/3469/Meta) lists 33 species of *Meta*. Two distant points alone cannot establish which are closest relatives. Compare the [moss spiders](https://chrischuck.github.io/eon/?species=moss), the only two living species of *Microhexura*, or explore the [trapdoor spiders](https://chrischuck.github.io/eon/?species=rainbowi) to see how DNA can test an ocean-crossing hypothesis.

To see how a range can shrink, open the [tulip trees](https://chrischuck.github.io/eon/?species=tulip&view=disjunction) and select **Visit the fossil record**. A Miocene fossil places the genus in Europe. Choose **Compare living species** to return to the trees in North America and East Asia.

## Follow the evidence

Try the human journey. Start with Lucy at Hadar, then move to Dmanisi, Georgia, where a skull records an early movement of humans out of Africa. Compare those finds with the much later evidence for *Homo sapiens* at Jebel Irhoud in Morocco.

The **Human family** view puts 21 named species on one time scale. Gold bars highlight groups whose known fossil intervals overlap your selected date. The 36 human journey stops include anatomy, footprints, tools, ancient DNA and dispersals. Several branches shared the planet at once.

![Human family chart showing overlapping fossil intervals, with contemporary groups highlighted](docs/images/family.jpg)

### How to read the map

| On screen | What it means |
| --- | --- |
| Crosshair | Center the view and follow the selected lineage. Drag the globe to explore freely. |
| Solid gold ring | A reference site within its stated age interval. |
| Dashed gold ring | Evidence from a different date. Check the label for the age of the record. |
| Gold dot or diamond | A reference site or grid cell (dot), or a region such as a basin or country (diamond). Blue diamonds indicate reported introductions. |
| Hollow square | A historical range. Check **Records** for the date and any extinction status. |
| Hollow violet ring | A record under another name or for a relative. Select the ring to see whose location it is. |
| Copper interval | The Chicxulub impact and atmospheric recovery, expanded so you can scrub through them. |
| Organism portrait | An illustration of a species, relative or representative body plan. Select it to compare stages. |

Select **Records** to see the species name, place, date when available and the source behind a marker. Select a row to fly there. The camera moves between evidence sites. A fossil rarely tells us how a population traveled between them.

Try the [deathstalker scorpion along the Nile](https://chrischuck.github.io/eon/?q=Leiurus%20quinquestriatus&taxon=6883). Open the [pea puffer](https://chrischuck.github.io/eon/?q=Carinotetraodon%20travancoricus&taxon=1220767) to switch between published sites and drainage basins. Zoom in on the [red-footed tortoise](https://chrischuck.github.io/eon/?species=redfoot) to inspect its range outline.

The [darkspotted toby](https://chrischuck.github.io/eon/?q=Canthigaster%20punctata&taxon=3052905) has both occurrence records and a native-water report. Open **Records** and choose **Show native waters** to compare them. This view is available for 59,518 species. Diamonds show the reporting region, which can be much larger than the habitat. For [*Cymbula adansonii*](https://chrischuck.github.io/eon/?q=Cymbula%20adansonii&taxon=87988), **Records** shows why SeaLifeBase uses the name *Patella adansonii*.

For 151,988 entries, **Records** lets you compare sources such as a checklist and a collection record. Try [*Amynthas lini*](https://chrischuck.github.io/eon/?q=Amynthas%20lini&taxon=351234) and switch from the reported observations to Taiwan’s endemic checklist.

Compare [*Bembrops ocellatus*](https://chrischuck.github.io/eon/?q=Bembrops%20ocellatus&taxon=3352788), a deep-water fish off Venezuela, with the [anchovy in the Orinoco Delta](https://chrischuck.github.io/eon/?q=Anchoviella%20perezi&taxon=3351935). A river checklist can include fish found near its mouth. Eon checks the habitat before placing a marker inland.

Compare the tails on [Allen’s squirrel galago](https://chrischuck.github.io/eon/?view=museum&filter=34830) and the [Gabon squirrel galago](https://chrischuck.github.io/eon/?view=museum&filter=261731). Both have records filed under *Sciurocheirus*. Eon also finds them under *Galago*.

Search for the [western gray squirrel](https://chrischuck.github.io/eon/?q=Sciurus%20griseus&taxon=53278) as *Sciurus griseus* or *Hesperosciurus griseus*. Both open the same animal. **Records** explains which name the checklist uses and links to its name history.

Every searchable cellular record has a map. **1,595,711 entries** have geographic evidence linked to the entry itself. Another 518 have historical maps. For 4,225 entries, the source uses a different name. See [*Eucomis punctata*](https://chrischuck.github.io/eon/?q=Eucomis%20punctata&taxon=81749). When the evidence comes from a specimen code or barcode cluster, the label says so. For 1,044,616 entries, Eon identifies the closest group with mapped examples. **Those locations belong to the named relatives.** A sample country or a museum collection site also leaves the full wild range uncertain. [Read the map guide](docs/geography.md) or [see coverage by source and shared rank](map-coverage.json).

<details>
<summary><strong>What happens when the record has a gap?</strong></summary>

At 18.25 million years ago on the Asian longhorned tick journey, the nearest featured example comes from [hard ticks in Dominican amber](https://link.springer.com/article/10.1186/s12862-016-0777-y) around 16 million years ago. The date and dashed marker make the gap visible. The modern species’ own presence there is unknown.

<img src="docs/images/tick-follow.jpg" alt="Tick timeline showing a dated reference from Dominican amber on mobile" width="300">

</details>

## Which organism am I seeing?

Search for **Red-footed tortoise** and move between 66 million years ago and the present. The card moves from a turtle body plan to land tortoises and a modern comparison. Select the card to inspect the available stages. A record of the same genus from the Bahamas stays in the library without relocating the living species there.

<p>
  <a href="https://chrischuck.github.io/eon/?species=redfoot"><img src="docs/images/map-redfoot.png" width="30%" alt="A red-footed tortoise beside its mapped range in South America"></a>
  <a href="https://chrischuck.github.io/eon/?q=Leiurus%20quinquestriatus&amp;taxon=6883"><img src="docs/images/map-nile.png" width="30%" alt="The deathstalker and four documented localities along the Nile"></a>
  <a href="https://chrischuck.github.io/eon/?q=Zenaida%20graysoni&amp;taxon=115709"><img src="docs/images/map-socorro.png" width="30%" alt="The Socorro dove and its last known wild range"></a>
</p>

Open [**Museum plates**](https://chrischuck.github.io/eon/?view=museum) from the search field or Evolution Studio. Choose a painting to follow that species. **21,313 catalog entries have their own plate.** Search by common name, scientific name or NCBI ID. Filter by group or collection to compare illustrations.

- Start with the [deathstalker scorpion](https://chrischuck.github.io/eon/?view=museum&filter=6883) and compare all six named [*Leiurus* species](https://chrischuck.github.io/eon/?view=museum&filter=Leiurus) in this catalog. The gallery has [68 scorpion plates](https://chrischuck.github.io/eon/?view=museum&filter=scorpions).
- In [true flies](https://chrischuck.github.io/eon/?view=museum&filter=flies), compare the spots near the wing tips of a male [*Drosophila suzukii*](https://chrischuck.github.io/eon/?view=museum&filter=28584) with the pale windows across the wings of [*Trypetoptera punctulata*](https://chrischuck.github.io/eon/?view=museum&filter=305554). Look for the comb-shaped antennae among the [crane flies](https://chrischuck.github.io/eon/?view=museum&filter=crane%20flies).
- Find the two false eyes of the [eyed click beetle](https://chrischuck.github.io/eon/?view=museum&filter=374458) among the [beetles](https://chrischuck.github.io/eon/?view=museum&filter=beetles). Compare them with the smaller eyes on its head. On the [Japanese beetle](https://chrischuck.github.io/eon/?view=museum&filter=7064), look for five white tufts on each side and two more behind the wing covers.
- Count the six narrow lobes on the white flower of [*Relictithismia kimotsukiensis*](https://chrischuck.github.io/eon/?view=museum&filter=3065583). Its Japanese name, *Mujina-no-shokudai*, means [“badger’s candleholder”](https://www.kobe-u.ac.jp/en/news/article/20240301-21791/).
- Compare two Hawaiian mints with white flowers. [*Phyllostegia rockii*](https://chrischuck.github.io/eon/?view=museum&filter=141779) had deeply divided leaves. [*Phyllostegia variabilis*](https://chrischuck.github.io/eon/?view=museum&filter=141781) had broad, toothed leaves. Open either plate to follow its [historical records](docs/geography.md#historical-plant-records).
- Count the dots on each wing of a [six-spot burnet](https://chrischuck.github.io/eon/?view=museum&filter=287375). Compare the [moths](https://chrischuck.github.io/eon/?view=museum&filter=moths) with folded and spread wings. In the [mite drawer](https://chrischuck.github.io/eon/?view=museum&filter=mites), look for the long snout of *Neomolgus littoralis* and the plush coat of the red velvet mite.
- Look for the orange hindwings of the [phoenix damselfly](https://chrischuck.github.io/eon/?view=museum&filter=476809) among the [dragonflies and damselflies](https://chrischuck.github.io/eon/?view=museum&filter=odonates). Then compare the bristles and curved antennae of [springtails](https://chrischuck.github.io/eon/?view=museum&filter=springtails).
- Find the [Jinotega worm salamander](https://chrischuck.github.io/eon/?view=museum&filter=795474) by its tiny legs. Compare it with the [sand mason worm](https://chrischuck.github.io/eon/?view=museum&filter=41793), whose pale tentacles collect food. The [leaf-nosed anole](https://chrischuck.github.io/eon/?view=museum&filter=1562751) has a flexible projection above its snout.
- Look for two forms of the New Zealand [katipō](https://chrischuck.github.io/eon/?view=museum&filter=katipo). The [red-striped](https://chrischuck.github.io/eon/?view=museum&filter=256738) and [black](https://chrischuck.github.io/eon/?view=museum&filter=260500) females belong to the same species. Older records list them separately.
- Compare a [diving bell spider](https://chrischuck.github.io/eon/?view=museum&filter=375087) with the [Jorō spider](https://chrischuck.github.io/eon/?view=museum&filter=2740835). The silver sheen on the diving bell spider’s abdomen comes from trapped air. The Jorō spider has blue-grey bands across a yellow back.
- Compare the [three families of ticks](https://chrischuck.github.io/eon/?view=museum&filter=ticks). Look for the single pale spot on the [lone star tick](https://chrischuck.github.io/eon/?view=museum&filter=6943), the soft back of the [bat tick](https://chrischuck.github.io/eon/?view=museum&filter=471497) and the orange markings on [*Nuttalliella namaqua*](https://chrischuck.github.io/eon/?view=museum&filter=1029659).
- Explore [191 pufferfish plates](https://chrischuck.github.io/eon/?view=museum&filter=pufferfish), from the [pea puffer](https://chrischuck.github.io/eon/?view=museum&filter=1220767) to the [darkspotted toby](https://chrischuck.github.io/eon/?view=museum&filter=3052905). Twelve additional names share plates. Try [*Takifugu chinensis*](https://chrischuck.github.io/eon/?view=museum&filter=176185) and open the illustration to see why.

<details>
<summary><strong>Fishes from caves, rivers and the open ocean</strong></summary>

- Compare the rounded front of the [scalloped bonnethead](https://chrischuck.github.io/eon/?view=museum&filter=714305) with the shorter snout of the [scoophead](https://chrischuck.github.io/eon/?view=museum&filter=714306). Both sharks are shown from above.
- See how the [roosterfish](https://chrischuck.github.io/eon/?view=museum&filter=173244) carries a comb of spines and the [threetooth puffer](https://chrischuck.github.io/eon/?view=museum&filter=300227) unfolds a spotted flap below its belly.
- Look for the hooked teeth outside the jaws of the [toothed seadevil](https://chrischuck.github.io/eon/?view=museum&filter=412630) and the long lower tail of the [telescopefish](https://chrischuck.github.io/eon/?view=museum&filter=172116).
- Compare the [reedfish](https://chrischuck.github.io/eon/?view=museum&filter=27687) with the [slender snipe eel](https://chrischuck.github.io/eon/?view=museum&filter=118170). Look for the row of small fins on one and the long, curved jaws on the other.
- Zoom in on the [Ozark cavefish](https://chrischuck.github.io/eon/?view=museum&filter=940464) to see the red of the gills through its skin. On the [trapjaw anglerfish](https://chrischuck.github.io/eon/?view=museum&filter=412642), look inside the mouth for the lure.
- The [Mexican tetra](https://chrischuck.github.io/eon/?view=museum&filter=7994) appears in searches for cave fish. The plate shows the sighted surface form. [Compare both forms](https://pmc.ncbi.nlm.nih.gov/articles/PMC3594791/) to see how eyes and pigmentation vary within this species. Look for other labels on the [rainbow darter](https://chrischuck.github.io/eon/?view=museum&filter=54319) and [lyretail killifish](https://chrischuck.github.io/eon/?view=museum&filter=52653).
- Explore [cave fish](https://chrischuck.github.io/eon/?view=museum&filter=cave%20fish) from the United States, Mexico, Ecuador and Thailand. The [cave angel fish](https://chrischuck.github.io/eon/?view=museum&filter=2769383) uses its wide paired fins to climb against a current. Its map marks the limestone region where researchers observed it.
- Compare the six [lungfishes](https://chrischuck.github.io/eon/?view=museum&filter=lungfish). The Australian species has broad, fleshy fins. Its African and South American relatives have thin, trailing ones. Try [sharks](https://chrischuck.github.io/eon/?view=museum&filter=sharks), [skates](https://chrischuck.github.io/eon/?view=museum&filter=skates) or the two [panrays](https://chrischuck.github.io/eon/?view=museum&filter=panrays) to see how body shapes differ within a group.
- Compare the [zebra pleco](https://chrischuck.github.io/eon/?q=Hypancistrus%20zebra&taxon=1747994) from the Xingu River with the [stone loach](https://chrischuck.github.io/eon/?view=museum&filter=135647). Open **Records** on the pleco to compare its part of the Xingu with the much larger Amazon drainage.
- Browse [22 watercolors by Frank Edward Clarke](https://chrischuck.github.io/eon/?view=museum&filter=clarke). The [New Zealand grayling](https://chrischuck.github.io/eon/?q=Prototroctes%20oxyrhynchus&taxon=2996152) is extinct. Its map shows former river records, including the [1889 Hokitika River catch](https://teara.govt.nz/en/artwork/11124/grayling) that Clarke painted.
- Compare the [sapphire damsel from Samoa](https://chrischuck.github.io/eon/?view=museum&filter=146145) with the [bluestriped butterflyfish from Hawaiʻi](https://chrischuck.github.io/eon/?view=museum&filter=358767). Search for [FMIB](https://chrischuck.github.io/eon/?view=museum&filter=FMIB) to see the 45 paintings from the Freshwater and Marine Image Bank.
- Find the [tailface sleeper](https://chrischuck.github.io/eon/?view=museum&filter=86228) at the top of [plate 122](https://commons.wikimedia.org/?curid=11733068). Browse [*Fische der Südsee*](https://chrischuck.github.io/eon/?view=museum&filter=Godeffroy) to compare its stripes with the spotted scales of Geoffroy’s wrasse.
- Look closely at the short spines and pale fins of the [bridled burrfish](https://chrischuck.github.io/eon/?view=museum&filter=241699). Browse [15 color illustrations from *The Fishes of Porto Rico*](https://chrischuck.github.io/eon/?view=museum&filter=The%20Fishes%20of%20Porto%20Rico) and compare the printed names with the names used today.
- See the [alligator gar](https://chrischuck.github.io/eon/?q=Atractosteus%20spatula&taxon=7917) and [24 other fish illustrated by Duane Raver](https://chrischuck.github.io/eon/?view=museum&filter=Duane%20Raver). Look for the [peanut](https://chrischuck.github.io/eon/?q=Arachis%20hypogaea&taxon=3818) in [Köhler’s botanical plates](https://chrischuck.github.io/eon/?view=museum&filter=K%C3%B6hler).
- Browse [89 Japanese watercolors by Kawahara Keiga](https://chrischuck.github.io/eon/?view=museum&filter=Kawahara). Zoom in on the fins of the [Japanese soldierfish](https://chrischuck.github.io/eon/?q=Ostichthys%20japonicus&taxon=181437) or the claws of a [pea crab](https://chrischuck.github.io/eon/?q=Pinnotheres%20pholadis&taxon=2486895).

</details>

<details>
<summary><strong>Tortoises, snakes and other reptiles</strong></summary>

- Compare [69 tortoise plates](https://chrischuck.github.io/eon/?view=museum&filter=Testudinidae). The [ploughshare tortoise](https://chrischuck.github.io/eon/?view=museum&filter=532073) has a projection below its chin. Look for the serrated rim of [*Psammobates oculifer*](https://chrischuck.github.io/eon/?view=museum&filter=286023).
- In the Galápagos, compare the [Española saddleback](https://chrischuck.github.io/eon/?view=museum&filter=106733), a [flattened Sierra Negra tortoise](https://chrischuck.github.io/eon/?view=museum&filter=2203395) and the [domed Alcedo tortoise](https://chrischuck.github.io/eon/?view=museum&filter=2039268). Island populations can look similar, and shell shape can vary even within one population.
- All 71 two-part tortoise names in this catalog have a plate. Two share a plate under another name. Open the [Pinta tortoise](https://chrischuck.github.io/eon/?q=Chelonoidis%20abingdonii&taxon=106734) for a historical map, or the [Seychelles giant tortoise](https://chrischuck.github.io/eon/?q=Dipsochelys%20hololissa&taxon=174718) for a recorded release. The notes flag contested names and reconstructed features.
- Compare two [Malagasy leaf-nosed snakes](https://chrischuck.github.io/eon/?view=museum&filter=Langaha). The plates show a male *L. madagascariensis* and a female *L. alluaudi*. Both sex and species affect the shape of the snout.
- Look for the dark line down the [ghost snake’s back](https://chrischuck.github.io/eon/?view=museum&filter=1898127). Open [its map of northern Madagascar](https://chrischuck.github.io/eon/?q=Madagascarophis%20lolo&taxon=1898127) and compare the published study with the range outline. For a closer look at scale patterns, try the [Trinidad blind snake](https://chrischuck.github.io/eon/?view=museum&filter=759943) and [Phillips’s shieldtail](https://chrischuck.github.io/eon/?view=museum&filter=186615).
- Compare the mottled back of [Duméril’s boa](https://chrischuck.github.io/eon/?view=museum&filter=51850) with the iridescent scales of a [sunbeam snake](https://chrischuck.github.io/eon/?view=museum&filter=196253). On Round Island, the [keel-scaled boa](https://chrischuck.github.io/eon/?view=museum&filter=51857) survives. The [burrowing boa](https://chrischuck.github.io/eon/?q=Bolyeria%20multocarinata&taxon=1542753) has only historical records.
- Look at the forefeet of the [three species of *Bipes*](https://chrischuck.github.io/eon/?view=museum&filter=Bipes). Compare them with the [Florida worm lizard](https://chrischuck.github.io/eon/?view=museum&filter=261503) and the [Temblor legless lizard](https://chrischuck.github.io/eon/?view=museum&filter=1664661). Only the *Bipes* species have front legs.
- Follow the [painted tree iguana](https://chrischuck.github.io/eon/?q=Liolaemus%20pictus&taxon=82663) across the Andes. **Records** lets you switch between park reports from Chile and Argentina, a published range outline and specimen records. Compare it with the [spiny-tailed palluma](https://chrischuck.github.io/eon/?view=museum&filter=109441) and the [Peruvian desert lizard](https://chrischuck.github.io/eon/?view=museum&filter=167112).
- Explore [28 crocodilians](https://chrischuck.github.io/eon/?view=museum&filter=crocodilians). Look for the bulb at the tip of the [male gharial’s snout](https://chrischuck.github.io/eon/?view=museum&filter=94835) and the bony projections behind the eyes of the [extinct horned crocodile](https://chrischuck.github.io/eon/?view=museum&filter=2793280). Compare their armour with the [big-headed turtle’s tail](https://chrischuck.github.io/eon/?view=museum&filter=55544).

</details>

<details>
<summary><strong>Birds, mammals and amphibians</strong></summary>

- Browse [28 figures from John Gould’s *The Mammals of Australia*](https://chrischuck.github.io/eon/?view=museum&filter=John%20Gould). Compare the tails of the [spotted-tailed quoll](https://chrischuck.github.io/eon/?view=museum&filter=9281) and the [northern quoll](https://chrischuck.github.io/eon/?view=museum&filter=9280). Look for the white fur inside the curled tail of the extinct [white-footed rabbit rat](https://chrischuck.github.io/eon/?view=museum&filter=2836925). Open **Original scene** in the credits to see the animals in the full lithograph.
- Compare the tail of the [greater bilby](https://chrischuck.github.io/eon/?view=museum&filter=92651) with that of the extinct [lesser bilby](https://chrischuck.github.io/eon/?view=museum&filter=2932461). Open [the giant bandicoot](https://chrischuck.github.io/eon/?q=Peroryctes%20broadbenti&taxon=1031279) to see four historical localities across southeastern Papua New Guinea.
- Look for the white fringe on the [western gray squirrel’s tail](https://chrischuck.github.io/eon/?view=museum&filter=53278) and the orange tip on the [Junín red squirrel’s tail](https://chrischuck.github.io/eon/?view=museum&filter=1473562). Search for either animal under the name on its checklist or the one in the gallery.
- Compare the feathered legs of the [upland moa](https://chrischuck.github.io/eon/?view=museum&filter=8813) with the bare legs of the [little bush moa](https://chrischuck.github.io/eon/?view=museum&filter=8811). Look up [*Dinornis giganteus*](https://chrischuck.github.io/eon/?view=museum&filter=147464) to see why two scientific names share a painting. The map for each name keeps its own geographic evidence.
- Try the [kākāpō](https://chrischuck.github.io/eon/?view=museum&filter=2489341) or [Asian frogmouths](https://chrischuck.github.io/eon/?view=museum&filter=Batrachostomus). [Check how older scientific names connect to the same bird](docs/museum-batches.md#check-older-bird-names).
- Compare the [island shrews of the Caribbean](https://chrischuck.github.io/eon/?view=museum&filter=Nesophontes). The animals differed in size even though their paintings fill the same frame. The notes give estimates from fossil teeth where available.
- Compare the [pale-throated sloth](https://chrischuck.github.io/eon/?view=museum&filter=9354), [Hoffmann’s two-toed sloth](https://chrischuck.github.io/eon/?view=museum&filter=9358) and an [extinct giant ground sloth](https://chrischuck.github.io/eon/?view=museum&filter=2546660). Historical records and extinction status stay visible when you enlarge a plate.
- Zoom in on the nose of the [bumblebee bat](https://chrischuck.github.io/eon/?view=museum&filter=208972), the ears of the [Egyptian slit-faced bat](https://chrischuck.github.io/eon/?view=museum&filter=59467) or the wrist pads of [Spix’s disk-winged bat](https://chrischuck.github.io/eon/?view=museum&filter=124759).
- Look at the front feet of the [European mole](https://chrischuck.github.io/eon/?view=museum&filter=9375) and the [southern marsupial mole](https://chrischuck.github.io/eon/?view=museum&filter=37699). For another view of life near the soil, zoom in on the branching [forked veilwort](https://chrischuck.github.io/eon/?view=museum&filter=37399).
- Spot the [mutable rainfrog’s textured skin](https://chrischuck.github.io/eon/?view=museum&filter=1602214), a [calling Indian bullfrog’s blue vocal sacs](https://chrischuck.github.io/eon/?view=museum&filter=103373) and the [southern corroboree frog’s stripes](https://chrischuck.github.io/eon/?view=museum&filter=495146).
- Follow the pale bands around a [ringed caecilian](https://chrischuck.github.io/eon/?view=museum&filter=320579), find the tiny legs of a [two-toed amphiuma](https://chrischuck.github.io/eon/?view=museum&filter=8312) and look through the translucent skin of a [northern glassfrog](https://chrischuck.github.io/eon/?view=museum&filter=356210).

</details>

<details>
<summary><strong>Reef animals, shells and other invertebrates</strong></summary>

- In [sponges](https://chrischuck.github.io/eon/?view=museum&filter=sponges), compare the wide openings of the [purple tube sponge](https://chrischuck.github.io/eon/?view=museum&filter=177572) with the low orange chimneys of [*Clathria reinwardti*](https://chrischuck.github.io/eon/?view=museum&filter=81540). In [octocorals](https://chrischuck.github.io/eon/?view=museum&filter=octocorals), zoom in to find the tiny polyps along each branch.
- Explore [gastropods](https://chrischuck.github.io/eon/?view=museum&filter=gastropods). Count the turns on the [tall shell from Haiti](https://chrischuck.github.io/eon/?view=museum&filter=513526), then try the [southern conical pinwheel](https://chrischuck.github.io/eon/?view=museum&filter=69589) from Australia.

- Look for a pale spot at the hinge of the [signal crayfish’s claw](https://chrischuck.github.io/eon/?view=museum&filter=6720). Zoom in on the [red swamp crayfish](https://chrischuck.github.io/eon/?view=museum&filter=6728) to see the bumps along its pincers. Compare their claws with the long blue pair on the [giant freshwater prawn](https://chrischuck.github.io/eon/?view=museum&filter=79674).
- Browse [191 British shell illustrations by G. B. Sowerby II](https://chrischuck.github.io/eon/?view=museum&filter=British%20shells). Compare the banding of the [zebra mussel](https://chrischuck.github.io/eon/?view=museum&filter=45954) with the spines of [*Acanthocardia aculeata*](https://chrischuck.github.io/eon/?view=museum&filter=1699427). The viewer gives the plate and figure number for each shell.
- Try [*Ariadnaria borealis*](https://chrischuck.github.io/eon/?view=museum&filter=1676536). Zoom in to see the spines, then compare them with the broad curves of [*Euspira catena*](https://chrischuck.github.io/eon/?view=museum&filter=488658).
- Compare the [banded wood snail](https://chrischuck.github.io/eon/?view=museum&filter=28835) with the [white-lipped garden snail](https://chrischuck.github.io/eon/?view=museum&filter=97200). Both have striped and unstriped forms. Look at the lip around the opening.
- Zoom in on the [ribbed vallonia](https://chrischuck.github.io/eon/?view=museum&filter=145157) and [smooth vallonia](https://chrischuck.github.io/eon/?view=museum&filter=229284) to compare the last turn of each shell.
- Follow the spiral on the [giant African snail](https://chrischuck.github.io/eon/?view=museum&filter=2315439) and [*Ariophanta bistrialis*](https://chrischuck.github.io/eon/?view=museum&filter=145739). With both tips pointing up, the openings are on opposite sides. On [*Plectostoma mirabile*](https://chrischuck.github.io/eon/?view=museum&filter=356166) the final turn breaks away from the spire.
- Compare the dark beads on [*Cerithiopsis ladae*](https://chrischuck.github.io/eon/?view=museum&filter=1202149) with the ridges on [*Pseudoliotia micans*](https://chrischuck.github.io/eon/?view=museum&filter=1273253). The blunt top of adult [*Rumina iamonae*](https://chrischuck.github.io/eon/?view=museum&filter=3216623) is natural. The tip breaks off as the snail grows.
- Compare the long limbs of [*Pisa armata*](https://chrischuck.github.io/eon/?view=museum&filter=1732119) with the rounded shell of [*Calappa granulata*](https://chrischuck.github.io/eon/?view=museum&filter=1129475) in the University of Amsterdam’s [*Iconographia Zoologica*](https://chrischuck.github.io/eon/?view=museum&filter=amsterdam). Open either animal’s plate to see the original print.

</details>

<details>
<summary><strong>Butterflies and other insects</strong></summary>

- Explore [217 butterflies and moths from *The Macrolepidoptera of the World*](https://chrischuck.github.io/eon/?view=museum&filter=Seitz). Compare the dark wing margins on [*Lycaena thetis*](https://chrischuck.github.io/eon/?view=museum&filter=282396) and [*L. virgaureae*](https://chrischuck.github.io/eon/?view=museum&filter=282395), painted on the same sheet.
- Compare [433 beetles from *Fauna Germanica*](https://chrischuck.github.io/eon/?view=museum&filter=Reitter). [*Calosoma inquisitor*](https://chrischuck.github.io/eon/?view=museum&filter=49409) and [*Calosoma auropunctatum*](https://chrischuck.github.io/eon/?view=museum&filter=1268768) share plate 2. Open the original sheet to find them at figures 1a and 4c. Plate 17 shows [*Poecilus versicolor*](https://chrischuck.github.io/eon/?view=museum&filter=293750) beside two small outlines. The gallery uses the large color figure marked 5c. For fine detail, zoom in on the fringed wings of [*Ptiliola kunzei*](https://chrischuck.github.io/eon/?view=museum&filter=1553862) and the antennae of [*Menesia bipunctata*](https://chrischuck.github.io/eon/?view=museum&filter=1588236).
- Explore [134 beetles from Georgiy Jacobson’s atlas](https://chrischuck.github.io/eon/?view=museum&filter=Jacobson). On [plate 5](https://commons.wikimedia.org/?curid=4359081), the feet of [*Carabus catenulatus*](https://chrischuck.github.io/eon/?view=museum&filter=210675) cross the antennae of [*C. cancellatus*](https://chrischuck.github.io/eon/?view=museum&filter=114447). Open each painting to see the two beetles separately.
- Search for “Manchester moth” to see [John Curtis’s illustration](https://chrischuck.github.io/eon/?view=museum&filter=3692739). Open Records to find Kersal Moor, where it was collected in 1829. [Manchester Museum](https://www.museum.manchester.ac.uk/collections/entomology/) holds one of three surviving specimens.

- Compare the dark wings of the [death’s-head hawkmoth](https://chrischuck.github.io/eon/?view=museum&filter=657993) with the pale hindwings of the [shore wainscot](https://chrischuck.github.io/eon/?view=museum&filter=3119763). Select **Original scan** to see the plants and other details on the printed sheets.

- View [Redouté’s flowering plants](https://chrischuck.github.io/eon/?view=museum&filter=Les%20Liliac%C3%A9es), including [*Kniphofia pumila*](https://chrischuck.github.io/eon/?view=museum&filter=Kniphofia%20pumila). The [plate credits](docs/redoute-credits.md) link each species to its original scan. The Rawpixel editions and their cutouts use [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Browse the [Amsterdam butterflies and moths](https://chrischuck.github.io/eon/?view=museum&filter=Amsterdam%20Lepidoptera). Compare a [Red-tipped Clearwing](https://chrischuck.github.io/eon/?view=museum&filter=301036) with a [Large Emerald](https://chrischuck.github.io/eon/?view=museum&filter=722665).
- Explore [Pieter Bleeker’s fish atlas](https://chrischuck.github.io/eon/?view=museum&filter=Bleeker). Compare the bands of [*Echidna polyzona*](https://chrischuck.github.io/eon/?view=museum&filter=876624) with the white lips of [*Echidna rhodochilus*](https://chrischuck.github.io/eon/?view=museum&filter=876625). Each print links to its original sheet in the University of Amsterdam collection.
- Explore [245 insects from John Curtis’s *British Entomology*](https://chrischuck.github.io/eon/?view=museum&filter=John%20Curtis). Compare the broad forelegs of the [European mole cricket](https://chrischuck.github.io/eon/?view=museum&filter=656900) with the feathered wings of the tiny [fairyfly *Mymar pulchellum*](https://chrischuck.github.io/eon/?view=museum&filter=3709235). Zoom in on the hindwings of the [French Red Underwing](https://chrischuck.github.io/eon/?view=museum&filter=1734873) to see the bands of red and black.

- Look for the black dot on each white wing of the [fruit-tree borer](https://chrischuck.github.io/eon/?view=museum&filter=692631), the eggs carried on the [golden egg bug’s back](https://chrischuck.github.io/eon/?view=museum&filter=186378) and the red tips of the [common malachite beetle’s wing cases](https://chrischuck.github.io/eon/?view=museum&filter=295700).
- Compare the [black soldier fly](https://chrischuck.github.io/eon/?view=museum&filter=343691) with the [ivy bee](https://chrischuck.github.io/eon/?view=museum&filter=338708). Count the flight wings on each side.
- Find the long snout of the [female cycad weevil](https://chrischuck.github.io/eon/?view=museum&filter=122736) and the green and white markings on the [spiny oak-slug moth](https://chrischuck.github.io/eon/?view=museum&filter=219333).
- Look through the clear wings on a [thirteen-year cicada](https://chrischuck.github.io/eon/?view=museum&filter=52805), then find the opaque wings of the large brown cicada among the [cicadas](https://chrischuck.github.io/eon/?view=museum&filter=cicadas). Compare the markings on two [lanternflies](https://chrischuck.github.io/eon/?view=museum&filter=lanternflies).
- Compare the [blue](https://chrischuck.github.io/eon/?view=museum&filter=37259) and [red](https://chrischuck.github.io/eon/?view=museum&filter=519494) lower legs among the [grasshoppers](https://chrischuck.github.io/eon/?view=museum&filter=grasshoppers). See the [chameleon grasshopper](https://chrischuck.github.io/eon/?view=museum&filter=999886) in its warm turquoise phase.
- Look for the toothed crest on the [wheel bug](https://chrischuck.github.io/eon/?view=museum&filter=72517), the twig-like wing tips of a [buff-tip moth](https://chrischuck.github.io/eon/?view=museum&filter=753216) and the pointed head of a [conehead termite soldier](https://chrischuck.github.io/eon/?view=museum&filter=52233).
- Browse [butterflies](https://chrischuck.github.io/eon/?view=museum&filter=butterflies) or [find a species still waiting for its own artwork](docs/museum-batches.md#find-missing-plates).

</details>

<details>
<summary><strong>Botanical and fungal illustrations</strong></summary>

- Browse [287 watercolors by Mary Vaux Walcott](https://chrischuck.github.io/eon/?view=museum&filter=Smithsonian). Try [bloodroot](https://chrischuck.github.io/eon/?view=museum&filter=3472) to see how the white petals, divided leaves and orange roots fit together. Open the watercolor to reach the original at the Smithsonian American Art Museum. For 138 paintings you can also read Walcott’s account in *North American Wild Flowers*. Try the [loblolly pine](https://chrischuck.github.io/eon/?view=museum&filter=3352) and select **Plate 335 notes** to find out where she made the sketch.
- Explore [1,346 original engravings from *Flora Danica*](https://chrischuck.github.io/eon/?view=museum&filter=Flora%20Danica). Enlarge a plate and follow its library credit to see the original scan.
- Search for [Lindenia](https://chrischuck.github.io/eon/?view=museum&filter=Lindenia) to see 14 orchids illustrated in the 1890s. Compare the drooping cluster on [*Aerides lawrenceae*](https://chrischuck.github.io/eon/?view=museum&filter=468856) with the pink petals of [*Vanda sanderiana*](https://chrischuck.github.io/eon/?view=museum&filter=1445541).
- Look for the curved nuts growing beneath [cashew apples](https://chrischuck.github.io/eon/?view=museum&filter=171929) in [58 plates from *Plantarum indigenarum*](https://chrischuck.github.io/eon/?view=museum&filter=plantarum). Compare the [flowering dogwood](https://chrischuck.github.io/eon/?view=museum&filter=4283) with [three more trees drawn by Pierre-Joseph Redouté](https://chrischuck.github.io/eon/?view=museum&filter=sylva).
- Browse [seven plates from *English Botany*](https://chrischuck.github.io/eon/?view=museum&filter=Sowerby) and [60 from *Edwards’s Botanical Register*](https://chrischuck.github.io/eon/?view=museum&filter=Edwards). Zoom in on the white petals of [*Plumeria rubra*](https://chrischuck.github.io/eon/?view=museum&filter=62097).
- Follow [yellow monkshood](https://chrischuck.github.io/eon/?view=museum&filter=112588) through the [87 plates from *Atlas der Alpenflora*](https://chrischuck.github.io/eon/?view=museum&filter=Hartinger). In the [167 plates from *Flora de Filipinas*](https://chrischuck.github.io/eon/?view=museum&filter=Blanco), zoom in on the white petals of [*Dillenia philippinensis*](https://chrischuck.github.io/eon/?view=museum&filter=169244).
- Browse [123 Dutch botanical prints from *Flora Batava*](https://chrischuck.github.io/eon/?view=museum&filter=Flora%20Batava). Try [fool’s parsley](https://chrischuck.github.io/eon/?q=Aethusa%20cynapium&taxon=40954) and compare the drawing to the library copy.
- Compare [lichens](https://chrischuck.github.io/eon/?view=museum&filter=lichens) under magnification. The dark strokes of [common script lichen](https://chrischuck.github.io/eon/?view=museum&filter=71600) and the cups of [green rock-posy](https://chrischuck.github.io/eon/?view=museum&filter=112044) both produce spores. In the [fungi collection](https://chrischuck.github.io/eon/?view=museum&filter=fungi), look under a [shiitake cap](https://chrischuck.github.io/eon/?view=museum&filter=5353) for gills and a [pine conk](https://chrischuck.github.io/eon/?view=museum&filter=108901) for pores.
- Explore [110 plates from Bresadola’s *Iconographia Mycologica*](https://chrischuck.github.io/eon/?view=museum&filter=Bresadola). The red mushrooms [*Cortinarius cinnabarinus*](https://chrischuck.github.io/eon/?view=museum&filter=304808) and [*Cortinarius sanguineus*](https://chrischuck.github.io/eon/?view=museum&filter=304759) share a sheet. Their credits point to figures 1 and 2 of plate 645. Open [*Hygrophorus penarius*](https://chrischuck.github.io/eon/?view=museum&filter=445024) to inspect the fine lines of its pale gills.
- See [20 plates from *Illustrations of British Fungi*](https://chrischuck.github.io/eon/?view=museum&filter=Cooke). Compare the gills in a historical [oakbug milkcap](https://chrischuck.github.io/eon/?q=Lactarius%20quietus&taxon=111141) with the shaggy rim of the newly illustrated [woolly milkcap](https://chrischuck.github.io/eon/?q=Lactarius%20torminosus&taxon=152948).
- Find the red [camellia](https://chrischuck.github.io/eon/?view=museum&filter=4443) in [*Flora Japonica*](https://chrischuck.github.io/eon/?view=museum&filter=Flora%20Japonica), a [bee orchid](https://chrischuck.github.io/eon/?view=museum&filter=78817) in [Masclef’s atlas](https://chrischuck.github.io/eon/?view=museum&filter=Masclef) or [Wallich’s Asian plants](https://chrischuck.github.io/eon/?view=museum&filter=Wallich).
- Compare [*Phalaenopsis violacea*](https://chrischuck.github.io/eon/?view=museum&filter=86509) with [its original print](https://commons.wikimedia.org/?curid=42739774). Notice how the cream petals frame the purple lip of each flower.
- In [*The Orchid Album*](https://chrischuck.github.io/eon/?view=museum&filter=Orchid%20Album), compare the scarlet flowers of [*Vanda curvifolia*](https://chrischuck.github.io/eon/?view=museum&filter=468863) with the yellow spray of [*Gomesa concolor*](https://chrischuck.github.io/eon/?view=museum&filter=585882). Searching the printed name *Oncidium concolor* opens the same plate.
- Browse [nine orchid plates from James Bateman’s *The Orchidaceae of Mexico and Guatemala*](https://chrischuck.github.io/eon/?view=museum&filter=Bateman). Search for [*Epidendrum erubescens*](https://chrischuck.github.io/eon/?view=museum&filter=Epidendrum%20erubescens) to see how plate 32 connects to the accepted name *Artorima erubescens*.
- Explore [1,145 illustrations from *Curtis’s Botanical Magazine*](https://chrischuck.github.io/eon/?view=museum&filter=Curtis). Try the [Norfolk Island hibiscus under its older name](https://chrischuck.github.io/eon/?view=museum&filter=Hibiscus%20patersonius), the [Persian iris](https://chrischuck.github.io/eon/?q=Iris%20persica&taxon=292548) or [eastern purple coneflower](https://chrischuck.github.io/eon/?q=Echinacea%20purpurea&taxon=53751).

</details>

Every searchable record has a painted example. 1,863,001 have one from the same family or closer. That includes **all 77,783 vertebrates with standard two-part names** in this catalog. Of those, 13,591 have their own plate and 22 match a reviewed synonym. The remaining 64,170 show a labeled relative from the same genus or family. All six lungfishes and both coelacanths have their own plates.

The card tells you which animal, plant, fungus or microbe is shown. Most images are AI illustrations. Open the card for the scientific name, relationship and available references. [Illustration credits](docs/sources.md#museum-illustration-credits) include the source and rights for each collection. Historical plates show the specimen against the same dark background as the other artwork. The credits link to the original pages.

Try [*Drosophila simulans*](https://chrischuck.github.io/eon/?q=Drosophila%20simulans&taxon=7240). Its card says **Genus example**. Open the card to see the name of the painted relative, *Drosophila melanogaster*, and the branch they share. Some comparisons are much broader, even at domain level. A shared branch alone cannot tell us what a species looked like.

<a href="https://chrischuck.github.io/eon/?view=museum"><img src="docs/images/museum.png" width="445" alt="Eon’s museum gallery with twelve illustrations, including a leopard gecko, deathstalker scorpion, pea puffer and red-footed tortoise"></a>

[See coverage by group](portrait-coverage.json) · [Improve a plate](docs/portraits.md) · [Prioritize missing families](docs/museum-batches.md#prioritize-missing-groups) · [Generate and review a batch](docs/museum-batches.md)

## Coverage and sources

- **Search** uses the 2,715,247 cellular entries in a snapshot of 2,840,816 [NCBI Taxonomy](https://www.ncbi.nlm.nih.gov/taxonomy) records at species rank. Provisional names are included. Viral and other noncellular entries stay outside the timeline.
- **Fossils** draw on 920,180 usable records from the [Paleobiology Database via VertNet](https://ipt.vertnet.org/resource?r=pbdb_paleo). Nearby records are sampled to keep the map legible.
- **Earth** uses the [Müller plate model](https://doi.org/10.5281/zenodo.17142287) for the past 1.8 billion years. Older geography is illustrative. The [impact winter](https://www.nature.com/articles/s41561-023-01290-4) view illustrates one published model of dust and light recovery.
- **Human history** draws on the [Smithsonian Human Origins Program](https://humanorigins.si.edu/evidence/human-fossils/species) and individual studies. Relationships, dates and identifications can change with new evidence.
- **Present-day maps** combine [regional checklists, range outlines, studies, specimens and coarse sample locations](docs/geography.md#data-credits). Five featured journeys also have a dated [GBIF](https://www.gbif.org/) observation layer. The first record in a region may reflect when someone looked there. Population estimates require separate evidence.

## Help fill a gap

Pick a species you know well. One fossil, one better date or one correction to a map can improve a journey. **You don’t need to write code.** A source, a place, a date range and a sentence about what the evidence shows are enough to start.

[Suggest a painting](https://github.com/Chrischuck/eon/issues/new?template=plate.md), [add a species or milestone](https://github.com/Chrischuck/eon/issues/new?template=species.md) or [report an accuracy issue](https://github.com/Chrischuck/eon/issues/new?template=correction.md). If researchers disagree, please include both interpretations. We welcome work on plants, fungi, microbes, invertebrates and extinct groups as much as familiar animals.

## Publishing the web edition

[Publish Eon](https://github.com/Chrischuck/eon/actions/workflows/pages.yml) builds the static site on pushes to `main`. It checks the initial download budget and runs the search worker against every generated catalog file. GitHub Pages serves only the generated site.

The web edition sends [plate motion](tools/motion-codec.mjs) as changes in position and rotation between samples. Each build decodes the result and compares every vertex, index and rotation with the original data. The offline copy uses the same coordinates.

The [museum catalog](tools/museum-codec.mjs) groups recurring names and uses short references for repeated labels during download. The app restores the original entries before search starts. Release checks compare every species, variant name, historical label, subgroup, credit and note with the offline catalog.

If a deployment removes a file while you’re browsing, the [service worker](tools/pages-sw.js) checks the new release before retrying. Search files use name prefixes and museum paintings use species IDs. Both require a matching taxonomy and search format. Map files, terrain tiles and timeline art require a matching collection checksum. An open tab keeps its own code and saves recovered files for offline use.

To reproduce the web build in a clean checkout, install the project dependencies and use Node.js 24 or newer.

```sh
node tools/motion-codec-test.mjs
node tools/museum-codec-test.mjs
node tools/coverage-docs.mjs
node tools/pages.mjs
node tools/pages-audit.mjs
node tools/pages-test.mjs
node tools/pages-update-test.mjs
node tools/pages-retry-test.mjs
```

The browser tests use Playwright Chromium to check the project subpath, mobile viewport, zoom, species search, evidence and a return visit offline. They also simulate a release while an old tab is open and verify that an interrupted update preserves the working copy. The generated output lives in `sources/pages/`. It is separate from the self-contained HTML built by `node tools/package.mjs`.
