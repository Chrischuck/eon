# Where on Earth?

[Explore the globe](https://chrischuck.github.io/eon/) · [Coverage by source and rank](../map-coverage.json) · [Correct a location](https://github.com/Chrischuck/eon/issues/new?template=correction.md)

At the present day, open **Records** to see what each marker means. Select **Locate** to move the globe there. Use the crosshair to resume following the lineage. Overlapping markers group together as you zoom out. Zoom in or open a group to inspect each one.

Try the [deathstalker](https://chrischuck.github.io/eon/?q=Leiurus%20quinquestriatus&taxon=6883), whose localities come from two studies. Compare the [pea puffer](https://chrischuck.github.io/eon/?q=Carinotetraodon%20travancoricus&taxon=1220767), with a switch between field evidence and river basins. Zoom in on the [red-footed tortoise](https://chrischuck.github.io/eon/?species=redfoot) to see a published range. The [Socorro dove](https://chrischuck.github.io/eon/?q=Zenaida%20graysoni&taxon=115709) has a historical wild range. Captive birds elsewhere cannot establish a wild range.

The [zebra pleco](https://chrischuck.github.io/eon/?q=Hypancistrus%20zebra&taxon=1747994) shows why scale matters. Its [published distribution](https://cites.org/sites/default/files/documents/E-CoP19-Prop-41_0.pdf#page=2) covers a short stretch of Brazil’s Xingu River. The diamond marks the Altamira region. Switch to the drainage layer to see how much larger the Amazon basin is.

Compare the [southern](https://chrischuck.github.io/eon/?view=museum&filter=326985) and [northern gastric-brooding frog](https://chrischuck.github.io/eon/?view=museum&filter=3372576). These closely related frogs lived in different parts of Queensland. Both are extinct. Eon uses the [Queensland Museum account](https://blog.qm.qld.gov.au/2021/09/03/rheobatrachus-vitellinus-a-species-that-vanished-the-year-after-its-discovery/) to distinguish the southern populations in the Blackall and Conondale ranges from the northern population around Eungella.

The [baiji](https://chrischuck.github.io/eon/?q=Lipotes%20vexillifer&taxon=118797) has two historical markers on the Yangtze. The [IUCN Cetacean Specialist Group](https://iucn-csg.org/baiji/) describes the last confirmed records and the unsuccessful 2006 survey. The [conservation assessment](https://uk.whales.org/whales-dolphins/species-guide/baiji/) treats this dolphin as Critically Endangered and possibly extinct (`CR(PE)`). Eon labels the map and illustration **Possibly extinct** and keeps the painting specific to this species.

For extinct mammals such as [Mylodon](https://chrischuck.github.io/eon/?q=Mylodon%20darwinii&taxon=48784) and the [American mastodon](https://chrischuck.github.io/eon/?q=Mammut%20americanum&taxon=39053), **Records** identifies fossil sites. A site tells us where remains were found. It leaves the full extent of the former range open.

<p>
  <img src="images/map-redfoot.png" width="23%" alt="The shaded range of the red-footed tortoise in South America">
  <img src="images/map-nile.png" width="23%" alt="Deathstalker localities along the Nile">
  <img src="images/map-related.png" width="23%" alt="A provisional Microbacterium entry identifies three other species as the source of its violet marker">
  <img src="images/map-socorro.png" width="23%" alt="A hollow square marks the former wild range of the Socorro dove">
</p>

| Mark | How to read it |
| --- | --- |
| Gold shading | A simplified published range. Actual occupancy can be patchy. |
| Gold dot | A study site, museum specimen or a one-degree cell around a record. The source explains the precision. |
| Diamond | A representative point within a reported area, country, river basin or fishing area. A blue marker indicates a reported introduction. |
| Hollow square | Historical record. Extinction status and uncertainty about the original locality appear in Records. |
| Hollow violet ring | A location recorded under a linked name or for a named relative on a shared branch. The selected organism’s presence there is unknown. |
| Dated reference ring | A timeline site. Dashes mean the evidence comes from another time. |

A collection date records a collection. It cannot tell us when the species arrived, whether it still lives there, how many individuals there were or which route they took. Geographical gaps can reflect sampling effort. Eon does not derive population time series from record counts.

## Shared artwork and separate records

Type [*Testudo werneri*](https://chrischuck.github.io/eon/?q=Testudo%20werneri&taxon=415943) into the main search. Eon shows the Negev and Sinai records and explains why this name shares an illustration with [*Testudo kleinmanni*](https://chrischuck.github.io/eon/?q=Testudo%20kleinmanni&taxon=101700). Choosing the latter opens its wider mapped distribution. Open **Records** to see the source for each.

On islands, a shell or a release site can be the only surviving geographic evidence. Compare the [possible origin of Daudin’s tortoise](https://chrischuck.github.io/eon/?q=Dipsochelys%20daudinii&taxon=175475) with the [Cousine release](https://chrischuck.github.io/eon/?q=Dipsochelys%20hololissa&taxon=174718). Eon keeps historical and conservation records out of the pool that supplies maps for relatives.

## How the map is chosen

[The compiler](../tools/map-index.py) joins the [local taxonomy](../tools/journey_catalog.py) to curated records, range maps, checklists, museum specimens, occurrences and sample origins. It preserves separate references when a mapped range and point evidence are both available. A range layer can be switched from **Records** or **Map layers**. The [browser reader](../geography.js) supplies the source, description, precision and camera target together. The camera follows dated evidence during playback. Today's distribution is never projected backward as evidence for an ancient ancestor.

The [coverage report](../map-coverage.json) counts one primary result per searchable cellular entry. It includes unnamed and provisional entries. The smaller [regional and fossil report](../coverage.json) answers a separate question and overlaps this one.

| Field | Interpretation |
| --- | --- |
| `direct` | A geographic reference associated with this catalog entry. Country reports, gridded records and archived sample origins have different evidential value from an expert range polygon. |
| `historical` | Former records, including extinct species and those extinct in the wild. A reintroduction is marked separately where documented. |
| `clusters` | Material assigned to a matching BOLD barcode cluster. One cluster can include several species. |
| `sampleLabels` | An exact provisional label, genus and family for collected material. The code may refer to an undescribed form. Eon never uses this as a reference for another entry. |
| `nameLink` | A location under another published name, with the name history attached. |
| `relatives` | Up to three examples from the closest supported branch. Check `sharedRank` to see how often the match is as broad as a domain. |

The last category answers **where have members of this group been recorded?** It leaves the selected species’ own range unresolved. Eon uses the lineage in the local index to find the closest ranked branch with references. It favors named examples. A historical range, a record already borrowed from another taxon or a published reintroduction cannot seed a range for a relative. The [illustration](portraits.md) and the geography are resolved independently.

The [bat tick](https://chrischuck.github.io/eon/?q=Alectorobius%20kelleyi&taxon=471497) shows three regions with published records. Each marker links to its source. The [survey in Delaware](https://pmc.ncbi.nlm.nih.gov/articles/PMC12271736/) confirmed specimens there and left open whether a population is established.

### Reading a museum label

The collection index covers 3,681 species in 4,270 reporting areas across 16 published datasets. Eon shows one cited specimen for each species and area. A diamond marks a named region, which can include coastal waters. A year shows when the specimen was collected. A blank date means the archive gave no single usable year.

For [*Zoosphaerium neptunus*](https://chrischuck.github.io/eon/?q=Zoosphaerium%20neptunus&taxon=645021), the [museum specimen](https://www.gbif.org/occurrence/857822439) comes from Madagascar. [NCBI](https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=645021) and the [Catalogue of Life](https://www.catalogueoflife.org/data/taxon/5D7HL) assign the millipede to different families. Open **Records** to compare the names, shared author and year, and the higher rank that agrees. The location stays on this species’ map. Other species cannot inherit it as a family example.

Open **Records** for [*Cyclophorus pearsoni*](https://chrischuck.github.io/eon/?q=Cyclophorus%20pearsoni&taxon=3182187). The India and Bhutan entries come from separate collections. Select **Locate** beside either specimen to move the globe. The GBIF link opens that specimen's public record. The collection credit links to the dataset. The atlas works offline without opening those links.

The collection area can be a long way from the building where the shell is stored. For instance, [*Albinaria hohorsti*](https://chrischuck.github.io/eon/?q=Albinaria%20hohorsti&taxon=37799) was collected in Greece in 2011 and is held by Naturalis in the Netherlands. A collecting record alone cannot establish today's distribution, a migration route or population size. [*Amastra albolabris*](https://chrischuck.github.io/eon/?q=Amastra%20albolabris&taxon=3169227) has a separate historical account for Oʻahu. Its records stay out of maps for living relatives.

### Comparing a checklist with other evidence

On the map for [*Amynthas lini*](https://chrischuck.github.io/eon/?q=Amynthas%20lini&taxon=351234), choose **Map layers → Show regional checklist** to compare reported occurrences with the TaiBIF inventory. For [*Videnoida pellucida*](https://chrischuck.github.io/eon/?q=Videnoida%20pellucida&taxon=3226893), the island group is the only reference. The diamond represents the checklist’s coverage. It gives no evidence of a collection at its center.

The coverage report counts 151,988 entries with two or more views in `comparisonEntries`. It counts each entry once under its opening layer. Of these entries, 14,662 have three views. Their order appears under `threeViews`. The report lists 1 under `fourViews`. The `comparisons` breakdown counts 87,042 additional views based on checklists, occurrences and collections. One species can contribute two of these views. The first source opens by default. Switch between the others under **Records** or **Map layers**. Each view has its own labels, camera target, description and attribution. Each species counts once toward total coverage. Native-water views can overlap these comparisons.

### Comparing a type specimen with the distribution

For 8,384 entries, **Show type specimen country** opens a separate view. On [*Waterstoniella brevigena*](https://chrischuck.github.io/eon/?q=Waterstoniella%20brevigena&taxon=130033), the checklist reports East Kalimantan. The holotype entry gives Indonesia. The two diamonds refer to areas of different sizes. The specimen could have come from anywhere in the reported country.

The [ICZN glossary](https://code.iczn.org/glossary/) explains how a specimen anchors the use of a scientific name. The holotype comes from the original description. A lectotype is chosen later from the original series. A neotype replaces lost material. [Type localities](https://code.iczn.org/types-in-the-species-group/article-76-type-locality/) and present distributions answer different questions. The importer keeps the country separate and checks the Catalogue of Life identifier, including when the name has changed. The counts under `typeCountries` cover these extra views. A species with only a type country can still open there.

For 100 living species with a comparison, the first view is a published study. Other views include records from specimens, observation grids, checklists and marine surveys. Try the [false gharial](https://chrischuck.github.io/eon/?q=Tomistoma%20schlegelii&taxon=184245) to compare its reported wetland regions with the sequence archive and the checklist. The [American burying beetle](https://chrischuck.github.io/eon/?q=Nicrophorus%20americanus&taxon=64900) starts with regions reported by the [US Fish and Wildlife Service](https://www.fws.gov/species/american-burying-beetle-nicrophorus-americanus). The map distinguishes the two reintroductions and keeps the archived record available as a separate view. Historical and extinct maps keep their time labels and do not inherit modern layers.

The [giant roachfly](https://chrischuck.github.io/eon/?q=Sierraperla%20cora&taxon=143758) has four views. Switch between [published sites](https://treatment.plazi.org/GgServer/html/ED51AE2DFFCF7B4594F6FD55BE45E79D), observations, the checklist and the type specimen country. That last view marks a country and gives no precise collection site.

The [giant whipscorpion](https://chrischuck.github.io/eon/?q=Mastigoproctus%20giganteus&taxon=58767) opens on localities in Cuernavaca, Mexico. A [2018 revision](https://scorpion-amnh.org/publications/systematic-revision-of-the-giant-north-american-vinegar/) separated several species formerly grouped under *Mastigoproctus giganteus*. Compare [the museum voucher Ur69](https://datosabiertos.unam.mx/IBUNAM%3ACNAN%3AUR69) with the older observation grid. A wider grid can reflect how an earlier author used a name.

The [lesser glow-worm](https://chrischuck.github.io/eon/?q=Phosphaenus%20hemipterus&taxon=454571) has three views. The first locates [larvae in Czechia](https://doi.org/10.11646/zootaxa.4382.3.2), [records in southern England](https://data.jncc.gov.uk/data/74deffdb-9866-412e-af2a-bc57f4e67bf0/british-red-data-books-2-insects-part-2.pdf#page=87) and [introduced populations in Canada](https://www.acadianes.org/journal/papers/majka_11-13.pdf#page=8). Switch to sequence samples or checklist areas to compare the sources. The year on a specimen records when someone collected it. An introduction could have happened much earlier.

Open [*Aegla papudo*](https://chrischuck.github.io/eon/?q=Aegla%20papudo&taxon=172747) to compare a [field study](https://doi.org/10.15446/caldasia.v44n3.94138) with the occurrence grid and regional checklist. The team counted 62 animals in Los Coiles in 2018 and 24 in El Gallo in 2019. The stream sections differ in size and location, so these counts cannot establish a trend. The [Chilean assessment](https://clasificacionespecies.mma.gob.cl/wp-content/uploads/2023/01/Aegla_papudo_18RCE_FINAL.pdf#page=5) also covers other basins.

The [checklist importer](../tools/map-checklist.py) recognizes the four levels of [WGSRPD edition 2](https://github.com/tdwg/wgsrpd/tree/52da7828aba9d461dd133c27b3bd7a4407161f54/109-488-1-ED/2nd%20Edition). The [local code table](../assets/geography/tdwg.tsv) lists larger regions, level-four subdivisions and selected finer matches. Where an exact subdivision has no marker, Eon uses the enclosing botanical territory. The table accepts both Slovakia codes in the print and electronic editions. Only the butterfly, psyllid, whitefly, tessaratomid and lace bug checklists (1046, 1054, 1142, 1143 and 1144) can supply compact botanical codes as text. For the [Global Butterfly Information System](https://doi.org/10.48580/d394.v8) and [Tessaratomidae](https://doi.org/10.48580/d3dg.v13), a comma-separated code list must resolve in full. [Spider Mites Web](https://doi.org/10.48580/d3bc) uses two-letter country codes. The importer reads these labels in the context of that source, including UK for the United Kingdom. It skips obsolete codes such as YU and AN.

The [place table](../assets/geography/checklist-places.tsv) records whole expressions and their source IDs. For instance, the [moth checklist](https://doi.org/10.48580/d397.v70) uses “US, Georgia” for the US state. The importer leaves “Georgia” alone unresolved. Only the ISO gazetteer can use the `iso` rows. The other rows use the stated publisher IDs. Each reference identifies an existing botanical area (`w`), a country (`iso`), another named region (`area`) or a [reviewed subdivision](../assets/geography/subdivisions.tsv) (`ne`).

Subdivision points use [Natural Earth 1:10m administrative units, version 5.1.1](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/). The table includes the source feature ID and a point inside its largest polygon. These points guide the camera and cannot locate individuals. The names and boundaries follow the data release.

Choose **Records** on the [citrus mealybug](https://chrischuck.github.io/eon/?q=Planococcus%20citri&taxon=170843) and switch to the checklist to explore over 200 reporting areas. Each imported distribution keeps every distinct matched region. Nearby markers share a count at low zoom. Zoom in to separate them, or select any region from the list. Entries in other datasets, including occurrence grids, may still show a sample. A related species supplies only an example location.

The [world springtail checklist](https://collembola.org/doc/maps.htm) uses [biogeographic regions](https://collembola.org/loc/regions.htm). For example, [*Protaphorura changbaiensis*](https://chrischuck.github.io/eon/?q=Protaphorura%20changbaiensis&taxon=1871888) maps to the Sino-Japanese region. The diamond locates a broad region. No single country can be inferred. The [local table](../assets/geography/bioregions.tsv) keeps these terms and the Antarctic division used by ITIS separate from ordinary country and province names.

A second check covers [827 animals whose family assignments differ or are missing](../assets/geography/checklist-authors.tsv). It requires an exact binomial and a unique accepted animal species. Both sources must agree on the naming authority and year, phylum, and either order or class. Of these 827, 822 have checklist distribution data. For the remaining five, the map shows only the country of a type specimen. Open Records to inspect the match. The [review code](../tools/checklist_authors.py) checks identities, but a taxonomic match cannot resolve a misleading geographic label.

The [ITIS geographic divisions](https://itis.gov/data_definition.html) use broad regions. Its Australia division spans New Guinea, Australia, New Zealand and neighboring islands. The map calls this region Australasia. The ITIS Southern Asia division includes much of East and Southeast Asia. These labels and reference points apply only to ITIS records. Australia as a country remains a separate marker in sources that report it that way.

Three New Guinea bandicoots illustrate that problem. A broad label would put all three near the center of Australia. Eon uses the locations in [Aplin and colleagues](https://doi.org/10.1206/3696.2) for the giant bandicoot and the published type localities of [*Echymipera davidi*](https://www.mammaldiversity.org/taxon/1000224/) and [*E. echinista*](https://www.mammaldiversity.org/taxon/1000225/). Current occupancy at each site is uncertain.

For 256 species, a checklist under a verified synonym supplies the first species-level location. Another 417 retain their original map and offer a checklist comparison. Try the [western gray squirrel](https://chrischuck.github.io/eon/?q=Hesperosciurus%20griseus&taxon=53278). The Catalogue of Life uses *Sciurus griseus* and NCBI uses *Hesperosciurus griseus*. Search recognizes both. For the [demoiselle crane](https://chrischuck.github.io/eon/?q=Anthropoides%20virgo&taxon=9111), open **Records** to compare occurrence cells with a checklist published under *Grus virgo*.

The [regional importer](../tools/map_inventories.py) verifies the original table and accepts only unique species concepts with matching binomial, genus, family and kingdom. Eon retains the TaiCOL identifier with the citation. Subspecies and homonyms cannot supply a regional record. The figures separate species with only a checklist from alternate views.

### Reptile outlines

[The GARD 1.7 dataset](https://zenodo.org/records/6499637) provides the first view for 10,390 species. On the [painted tree iguana](https://chrischuck.github.io/eon/?q=Liolaemus%20pictus&taxon=82663), compare the outline with park reports and specimen records. The outline estimates a range, the park reports cover regions, and individual specimens document collections.

[The importer](../tools/map-ranges.py) checks the whole species name, genus, family and reptile lineage. In the bundled tree, Liolaemidae, Opluridae, Pseudoxyrhophiidae and Psammophiidae have names without family ranks. Eon accepts those four specific nodes by both identifier and name. The family lookup also recognises five documented alternatives.

| Family on map | Family in local tree |
| --- | --- |
| Dactyloidae | [Anolidae](https://repository.si.edu/server/api/core/bitstreams/034769c0-9912-4e95-99b0-21ccd6a5397b/content#page=1) |
| Xenodermatidae | [Xenodermidae](https://www.itis.gov/servlet/SingleRpt/SingleRpt?search_topic=TSN&search_value=1081285) |
| Pareatidae | [Pareidae](https://www.itis.gov/servlet/SingleRpt/SingleRpt?print_version=PRT&search_topic=TSN&search_value=1081286&source=to_print) |
| Trogonophiidae | [Trogonophidae](https://www.uniprot.org/taxonomy/94418) |
| Bolyeridae | [Bolyeriidae](https://www.gbif.org/taxon/87BZ8) |

Some publications group several modern families together. The importer has a separate list of accepted combinations of source family, local node and genus for these cases. This keeps an old name for a large group from admitting every species in that group. The same exact binomial and unique match requirements still apply.

- For colubrid snakes the list follows [the subfamilies of Colubridae](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0161070). The Philippine genera *Cyclocorus*, *Hologerrhum*, *Myersophis* and *Oxyrhabdium* now form [a distinct lineage](https://www.sciencedirect.com/science/article/abs/pii/S1055790317305729). Their earlier placements are checked separately for each genus.
- The wider Lamprophiidae includes [several African and Malagasy lineages](https://par.nsf.gov/servlets/purl/10490059#page=4) that the local tree separates. See also the studies of [*Micrelaps* and *Brachyophis*](https://www.sciencedirect.com/science/article/pii/S105579032200313X) and [*Psammodynastes* and *Buhoma*](https://pmc.ncbi.nlm.nih.gov/articles/PMC11045840/).
- For boas the accepted genera follow the [revised family groups](https://www.senckenberg.de/wp-content/uploads/2020/06/03_vertebrate_zoology_70_3_2020_Georgalis.pdf#page=4) and the [checklist by genus](https://westindianboas.org/west-indian-boas/). For *Xenotyphlops* see the [revision of blindsnakes](https://pubmed.ncbi.nlm.nih.gov/25081272/).
- Lizard matches are limited to [*Alopoglossus*](https://www.repfocus.dk/Alopoglossidae.html), [*Gymnodactylus*](https://geckoevolution.org/publications/Gamble_etal_2008_ZS.pdf#page=9) and [*Ophiodes*](https://www.hedgeslab.org/pubs/302.pdf#page=1) for their respective older classifications.

One example is the [ghost snake](https://chrischuck.github.io/eon/?q=Madagascarophis%20lolo&taxon=1898127). [Ruane and colleagues](https://doi.org/10.1643/CH-15-346) used Lamprophiidae in their original description. Eon’s local tree puts *Madagascarophis* in Pseudoxyrhophiidae. Under **Records**, switch from the study in Ankarana to the published range. Both views describe the same species.

The [Round Island burrowing boa](https://chrischuck.github.io/eon/?q=Bolyeria%20multocarinata&taxon=1542753) went extinct. Eon keeps only its historical island record. The [Tongan ground skink](https://chrischuck.github.io/eon/?q=Tachygyia%20microlepis&taxon=1545933) also has only historical locations here. For that species the label describes the dates of the evidence and leaves its survival open.

### Native waters

The [cave angel fish](https://chrischuck.github.io/eon/?q=Cryptotora%20thamicola&taxon=2769383) opens in the limestone region of northern Thailand where researchers observed it. The river basin view places those observations within the wider drainage. The [electric eel](https://chrischuck.github.io/eon/?q=Electrophorus%20electricus&taxon=8005) opens on the Guiana Shield. Its older basin and occurrence records can include animals assigned to other species since the [2019 revision](https://www.nature.com/articles/s41467-019-11690-z).

Try [*Girella mezina*](https://chrischuck.github.io/eon/?q=Girella%20mezina&taxon=163148) off Japan and South Korea, the brachiopod [*Terebratella sanguinea*](https://chrischuck.github.io/eon/?q=Terebratella%20sanguinea&taxon=13284) off New Zealand, or [striped gambusia](https://chrischuck.github.io/eon/?q=Gambusia%20melapleura&taxon=37279) in Jamaica. For the [darkspotted toby](https://chrischuck.github.io/eon/?q=Canthigaster%20punctata&taxon=3052905), **Records → Show native waters** switches from occurrence cells to a report for waters off Seychelles. A specimen can come from a different place than a native range report.

The freshwater inventory includes fish found in estuaries and on adjacent coasts. An inland marker for the entire drainage would misplace a marine fish such as [*Bembrops ocellatus*](https://chrischuck.github.io/eon/?q=Bembrops%20ocellatus&taxon=3352788). Its [depth and distribution](https://www.fishbase.se/summary/59417) place it offshore. The [Orinoco delta anchovy](https://chrischuck.github.io/eon/?q=Anchoviella%20perezi&taxon=3351935) illustrates a brackish-water record near a river mouth.

The [basin importer](../tools/map-ranges.py) screens names using habitat flags from the pinned FishBase species table. It keeps fish reported from fresh water, including migratory species. It withholds a basin when a unique name indicates only marine or brackish habitat. When the name has changed, the historical FishBase code can flag a conflict. That check cannot establish a synonym or assign a new location. A [retired ponyfish record](https://www.fishbase.se/Fieldguide/FieldGuideSummary.php?c_code=364&genusname=Leiognathus&speciesname=brevirostris) has a separate review.

The [review list](../assets/geography/basin-review.tsv) covers 1,632 withheld basin layers. Its columns give the catalog ID and name, original FishBase code, screening code, habitat and match method. The audit requires independent species evidence for each replacement and checks every layer, including examples shown to relatives. Run the water matcher before building the basins to produce `fish-habitats.tsv`. Review changes to `basin-review.tsv` alongside the map shards.

The [aquatic matcher](../tools/map-aquatic.py) supplies the primary map for 6,683 entries and an alternate view for 52,835 occurrence, marine, sample, checklist and study maps. These alternate layers are counted separately in `nativeWaters`. The 59,518 species are counted once each. Existing studies, basin maps, historical records and range outlines keep their own sources.

Exact matches require a unique scientific name, genus and family in the correct animal branch. A second pass accepts an alternate name only if NCBI lists it as a synonym on the same taxon, the family agrees, the author and year agree, and the name identifies a unique database record. Multiple candidates, conflicting authorities, spelling corrections and broader “includes” relationships are excluded.

This pass adds 405 primary maps and 1,987 alternate views, recorded under `waterSynonyms`. Look up [*Yssichromis fusiformis*](https://chrischuck.github.io/eon/?q=Yssichromis%20fusiformis&taxon=51182) or [*Cymbula adansonii*](https://chrischuck.github.io/eon/?q=Cymbula%20adansonii&taxon=87988) to see the name used by the reporting database. **Records** links to both that report and the NCBI taxon.

Taxonomic issues and historical or captive-only status exclude a match. [Country reports](https://www.fishbase.org/manual/English/FishbaseThe_Countries_Table.htm) must be native or endemic and marked present. [Fishing area records](https://www.fishbase.se/manual/fishbasethe_faoareas_table.htm) must be native or endemic. Conflicting, doubtful and introduced reports are excluded for that unit.

Freshwater references locate countries or territories. For a marine country, the species, its FAO area and the country report must agree. The [boundary tool](../tools/map-waters.py) chooses a point in the overlap of the reported FAO area and the territory’s marine zone, checks it after rounding and omits contested and shared zones. When only a fishing area is supported, the map locates that whole region. Open **Records** to see the FAO code and scale of each marker. These broad areas do not establish the presence of a population at the marker. Up to 12 references are displayed for each species.

### Regions under another botanical name

Select [*Eucomis punctata*](https://chrischuck.github.io/eon/?q=Eucomis%20punctata&taxon=81749) and open **Records**. Kew files the plant as [*Eucomis comosa*](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:534992-1). Both names are based on the same type. The gold diamonds locate the Cape Provinces and KwaZulu-Natal. [*Cirrhaea loddigesii*](https://chrischuck.github.io/eon/?q=Cirrhaea%20loddigesii&taxon=1577546) likewise shares a type and a museum illustration with [*Cirrhaea dependens*](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:623130-1).

The [Kew name table](../assets/geography/plant-names.tsv) connects 4,224 entries to the regions in WCVP 16. Of these, 689 names share a type. In the other 3,535 cases, Kew treats the name as a synonym but a different classification could split the species or narrow its distribution. For instance, [*Geum borisii*](https://chrischuck.github.io/eon/?q=Geum%20borisii&taxon=3763) shows the regions recorded for [*Geum coccineum*](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:725216-1) in that release. The live checklist may have newer reports. Blue diamonds denote introduced regions.

The [name matcher](../tools/plant_regions.py) requires an unambiguous species name, matching family, original and accepted identifiers, and a native record. It excludes informal names, hybrids, disputed localities and regions flagged extinct. The accepted species can have a different genus. A new specimen, range or historical record takes priority. These maps never supply examples to other species. The coverage report counts them under `nameLink`.

### Historical plant records

Compare two Hawaiian mints. [*Phyllostegia rockii*](https://chrischuck.github.io/eon/?q=Phyllostegia%20rockii&taxon=141779) has a single square on Maui. [*Phyllostegia variabilis*](https://chrischuck.github.io/eon/?q=Phyllostegia%20variabilis&taxon=141781) has three, on Kure Atoll, Midway Atoll and Laysan. Zoom in to separate nearby squares or open **Records** and select an island.

The [reviewed plant table](../assets/geography/former-plants.tsv) contains 248 plants without another species map. Each name matches a unique species in the plant lineage, its genus and its family. [WCVP 16](https://doi.org/10.34885/egs6-cp24) lists just one botanical region for each entry and flags the record as native, historical and geographically supported. [Kew’s regional status](https://powo.science.kew.org/about-wcvp) can refer to a presumed loss in one place. Eon makes no global extinction claim from this flag. A historical record never supplies the map of a living relative.

We use the source's geographic description to narrow a region to an island or another named area when possible. Each square represents that area. A specimen's exact location stays out of the table. The [verification script](../tools/plant_history.py) checks the archive hash, the name and all distribution rows, then checks the squares against the botanical country boundaries. Three references use separate geographic evidence from [NOAA for Kure Atoll](https://cdn.coastalscience.noaa.gov/datasets/e98/docs/nwhi-2009.pdf#page=18), [USGS for Taravai](https://pubs.usgs.gov/pp/pp1590/pdf/CD-ROM.pdf#page=160) and [Gilgit-Baltistan for the Naltar area](https://e-tourism.visitgilgitbaltistan.gov.pk/tourist-destinations/naltar-valley). Run `python3 tools/plant_history.py` with the regional inputs in `sources/` and Shapely installed.

Two additional cases have their own [source notes](../assets/geography/studies.json). [ITIS questions the specimen identified as *Aerva sericea*](https://www.itis.gov/servlet/SingleRpt/SingleRpt?search_topic=TSN&search_value=20762), so the archipelago marker carries an uncertainty warning. The [University of Hawaiʻi](https://nativeplants.leeward.hawaii.edu/plants/delissea-waianaeensis/) explains why reports of *Delissea waianaeensis* cannot establish the survival of *D. subcordata*.

### Historical fish records

The [reviewed fish list](../assets/geography/fish-history.json) links each entry to its FishBase species number, IUCN taxon and individual assessment. The [checker](../tools/fish_history.py) requires a unique matching species, genus and family in the local taxonomy, and checks the status on the whole-species assessment. It rejects flagged identifications and changed assessment IDs. Check later field reports, conservation releases and taxonomic revisions before adding a record.

The [IUCN assessment of Lake Lanao](https://iucn.org/news/species/202012/european-bison-recovering-31-species-declared-extinct-iucn-red-list) distinguishes 15 extinct fishes from two classified as possibly extinct. Eon includes only the 15 confirmed cases in this group. Fourteen markers represent the lake. [*Barbodes resinus*](https://www.fishbase.org/FieldGuide/FieldGuideSummary.php?c_code=608&genusname=Barbodes&print=1&speciesname=resinus) is known from the rapids at its outlet. Historical sites stay out of living range comparisons and cannot supply a relative’s position.

## Improve one species

1. Find the scientific name and numeric NCBI ID in the species link. Check the accepted name, authorship and possible splits. A common name or the host named in another organism’s label is insufficient.
2. Find a paper, specimen, range map or checklist. Keep its date, level of precision and permanent link. Avoid publishing exact sensitive localities. A regional reference is often appropriate.
3. Add an entry to [studies.json](../assets/geography/studies.json) or [file an issue](https://github.com/Chrischuck/eon/issues/new?template=correction.md). For each site give longitude first, latitude second, a readable place label and the zero-based index of the source. Coordinates must be in degrees. Include the collection year in the label if available.
4. Omit `status` for documented localities. Use `region` for broad areas, `EX` for documented extinction, `EW` for extinction in the wild and `recovery` for a documented conservation history. A last sighting by itself is insufficient to assign status.
5. Rebuild with the prepared inputs below. Verify the species, source link, labels, historical or living status and follow target on both narrow and wide screens. Inspect the coverage diff. Commit the source changes and both generated map files together.

## Data credits

Eon simplifies, selects, aggregates and re-encodes the following evidence. Keep these credits and the [other project credits](sources.md) with derivatives. The sources have different terms. **The OBIS, FishBase and SeaLifeBase components are licensed for noncommercial use.** Each layer keeps a link to its source in the app.

- **Regions.** [Kew WCVP v16](https://doi.org/10.34885/egs6-cp24), CC BY 3.0, with [TDWG WGSRPD](https://github.com/tdwg/wgsrpd) botanical countries. [Mammal Diversity Database v2.5](https://doi.org/10.5281/zenodo.21654811), CC BY 4.0. [Natural Earth](https://www.naturalearthdata.com/) public domain boundaries supply representative points. For selected mammal genera with differing family assignments, the [crosswalk](../tools/compile_ranges.py) checks both families, agreement at order and a unique mammalian binomial.
- **Birds.** F. Gill, D. Donsker and P. Rasmussen, editors (2026), [IOC World Bird List v15.2](https://www.worldbirdnames.org/new/), [range terminology](https://www.worldbirdnames.org/new/ioc-lists/range-terminology/) and [historical birds](https://www.worldbirdnames.org/classification/extinct-birds/). The AviList Core Team’s [Global Avian Checklist v2026](https://doi.org/10.2173/avilist.v2026), CC BY 4.0, via [Huashu](https://github.com/alchaincyf/huashu-bird-sticker/tree/a425bee367d725fca97bf81b0dd25856dc1774cb) with [MIT notice](../assets/museum/albums/bird-data.LICENSE). Eon maps selected breeding regions and keeps former ranges separate.
- **Reptiles.** Roll and Meiri (2022), [Global Assessment of Reptile Distributions 1.7](https://doi.org/10.5061/dryad.9cnp5hqmb), CC0. See [Roll et al. (2017)](https://doi.org/10.1038/s41559-017-0332-2) and [Caetano et al. (2022)](https://doi.org/10.1371/journal.pbio.3001544). The simplified outlines preserve major parts at globe scale. Very small ranges retain references only.
- **Freshwater fishes.** [Tedesco et al. (2017)](https://doi.org/10.1038/sdata.2017.141), [global freshwater fish data](https://doi.org/10.6084/m9.figshare.c.3739145), CC0. Valid records with matching original and accepted names contribute up to twelve representative drainages, with introductions distinguished.
- **Native waters.** R. Froese and D. Pauly, editors, [FishBase](https://www.fishbase.se/), and M. L. D. Palomares and D. Pauly, editors, [SeaLifeBase](https://www.sealifebase.se/), June 2026. Selected native-area reports matched and summarized from Carl Boettiger’s [Parquet snapshots](https://source.coop/cboettig/fishbase), version 26.06, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Each species links to its database record.
- **Marine geography.** Reference points derived from [FAO major fishing areas](https://www.fao.org/cwp-on-fishery-statistics/handbook/general-concepts/main-water-areas/en/) and [Flanders Marine Institute (2023), Maritime Boundaries Geodatabase, World EEZ v12](https://doi.org/10.14284/632), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Eon uses the zones for geographic context. [Marine Regions terms and attribution](https://www.marineregions.org/disclaimer.php) apply.
- **Ants.** Guénard et al. (2017), [Global Ant Biodiversity Informatics](https://antmaps.org/about.html), release 1.0, 18 January 2020. The table and reporting polygons match the files in [Nathan (2023), Dryad v5](https://doi.org/10.5061/dryad.jm63xsjh6), CC0. Eon excludes dubious records and keeps representative regions and GABI identifiers.
- **Checklists.** [Catalogue of Life 2026 Base](https://doi.org/10.48580/dgzzv), ChecklistBank 317052. Accepted unique species, family and kingdom are checked together. Eon retains reporting areas, checklist identifiers and contributor attribution for the selected CC BY 4.0 and CC0 records. A type specimen’s country is labeled separately.
- **Taiwan.** K. Shao (2024), [Endemic species in Taiwan](https://doi.org/10.48580/d4gj), Taiwan Biodiversity Information Facility (TaiBIF), CC0. Covers Taiwan and its offshore islands.
- **Occurrence cells.** M. Trekels (2026), [Global Biodiversity Data Cube](https://doi.org/10.5281/zenodo.18474988), CC BY 4.0. Eon selects up to twelve one-degree cells from geographically spread reports for a unique GBIF key with matching name, family and kingdom. These summaries favor recent records. They do not represent sampling density.
- **Archived sample geography.** European Nucleotide Archive and INSDC, [GBIF collection metadata v1.196](https://www.gbif.org/dataset/d8cd16ba-bb74-4420-821e-083f2bac17c2) and [environmental collection metadata v1.203](https://www.gbif.org/dataset/583d91fe-bbc0-4b4a-afe1-801f88263016), CC BY 4.0, plus [ENA sample reports](https://www.ebi.ac.uk/ena/browser/home) under the [INSDC terms](https://www.insdc.org/nucleotide-sequence-database-policies-2002/). The app keeps coarse sample geography and citation identifiers only. A collection country can differ from a natural habitat.
- **Barcode references.** iBOL Consortium (2026), [International Barcode of Life occurrence records](https://doi.org/10.15468/inygc6), CC BY 4.0. The animal cluster layer checks the exact BIN and compatible taxonomic ranks. For material without a BIN, Eon checks the complete name against a unique animal record, requires the same genus and family, and rejects conflicts at higher ranks. Provisional labels need a distinguishing letter and number code. Both layers preserve BOLD record IDs and coarse geography without sequence data.
- **Museum specimens.** Selected [GBIF preserved specimens](https://www.gbif.org/occurrence/search?basis_of_record=PRESERVED_SPECIMEN) with CC0 terms. [The specimen table](../assets/geography/specimens.tsv) keeps record and dataset keys. Published sites in [studies.json](../assets/geography/studies.json) cite their own references.

### Marine names and sites

The [marine grid](https://github.com/iobis/speciesgrids) uses names accepted by the World Register of Marine Species. A disagreement about family placement can hide a good match. Eon now resolves 6,398 additional entries with [reviewed marine names](../assets/geography/sea-names.tsv).

- For 4,900 names the spelling, naming authority, year and phylum agree. The accepted Catalogue of Life entry points to the same [WoRMS identifier](https://www.marinespecies.org/aphia.php?p=webservice) as the survey. The Records panel links to both entries and the [source checklist](../assets/geography/sea-credits.json).
- For 63 others NCBI lists the survey name as a synonym. It must also be the sole candidate in the same family. Search for [*Nemadactylus monodactylus*](https://chrischuck.github.io/eon/?q=Nemadactylus%20monodactylus&taxon=76919) to see how the names connect.
- Another 1,435 match by unique scientific name and family, with agreement at two or more higher ranks among order, class and phylum. This helps groups such as red algae and microorganisms that databases classify under different kingdoms.

Each gold dot marks a one-degree cell. Some cells contain inland or coastal observations, so the centre alone can be misleading. A date belongs to the source records in one sampled hexagon. Cells without a date are labelled. The map makes no claim about current abundance or continuous occupancy. Compare the records for [*Perknaster aurantiacus*](https://chrischuck.github.io/eon/?q=Perknaster%20aurantiacus&taxon=655534) with the single cell for [*Lucilina pectinoides*](https://chrischuck.github.io/eon/?q=Lucilina%20pectinoides&taxon=3199423).

### Marine grid acknowledgments

[OBIS (2025), speciesgrids, H3 resolution 7](https://products.obis.org/dataset/10-5281-zenodo-19392660), Ocean Biodiversity Information System, Intergovernmental Oceanographic Commission of UNESCO, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Eon uses the 14 October 2026 snapshot excluding eDNA, checks identifiers and names, and converts selected hexagon centers to coarse one-degree cells. [P. Provoost (2026)](https://doi.org/10.5281/zenodo.19392660) published the build pipeline and documentation.

Underlying sources credited by the publisher are [GBIF occurrence data, 1 May 2024](https://doi.org/10.15468/dl.ubwn8z), the [OBIS occurrence snapshot, 25 October 2023](https://obis.org/) from IOC of UNESCO, the [World Register of Marine Species at VLIZ, 1 May 2024](https://doi.org/10.14284/170), [IUCN Red List 2023-1, accessed 13 May 2024](https://www.iucnredlist.org/) and [Gearty and Chamberlain (2022), rredlist 0.7.1](https://CRAN.R-project.org/package=rredlist).

## Rebuild the maps

The shipped indexes work offline. A fresh checkout can run the audits without downloading the original datasets. Source preparation is a separate, multi-gigabyte task. Keep source archives and intermediate results outside Git in `sources/`. The release used Python 3.12 for the shape files, NumPy, PyArrow 17, Shapely 2, pyshp 2.3.1, curl and Node.js. Use the matching NCBI snapshot throughout.

### Prepare the regional index

Follow [the local build guide](../LOCAL.md#rebuilding-the-extended-atlas) for `wcvp.zip`, `MDD.zip`, `countries50.geojson`, `level3.geojson` and the fossil keys. Save the [IOC 15.2 master list](https://www.worldbirdnames.org/new/ioc-lists/master-list-2/) as `sources/ioc_15_2.xlsx`. Use the [pinned Bird Album checkout](museum-batches.md#extend-an-open-collection) for AviList IDs. The history check verifies published tables and the data’s extinction flags. Use `--write` with the history script to regenerate the mammal table after reviewing changes in MDD.

```sh
geo=sources/studio/geo
birds=sources/studio/huashu/data/species.json
mkdir -p "$geo"
python3 tools/compile_ranges.py
python3 tools/coverage.py
python3 tools/map-history.py --birds "$birds"
```

### Prepare the local source cache

Save these inputs under `$geo`. The importers check pinned releases, checksums or table layouts. Review any upstream revision before updating a digest.

| File | Source |
| --- | --- |
| `insdc-sequences.zip` | [GBIF v1.196](https://cloud.gbif.org/eca/archive.do?r=insdc-sequences&v=1.196) |
| `insdc-environment-sample-sequences.zip` | [GBIF v1.203](https://cloud.gbif.org/eca/archive.do?r=insdc-environment-sample-sequences&v=1.203) |
| `col-2026.zip` | [Catalogue of Life ColDP, extended](https://api.checklistbank.org/dataset/317052/export.zip?extended=true&format=ColDP) |
| `taiwan.zip` | [TaiBIF endemic species archive](https://ipt.taibif.tw/archive.do?r=taibnet_endemic) · [GBIF dataset](https://www.gbif.org/dataset/e1c9e885-9d8c-45b5-9f7d-b710ac2b303b) |
| `ant.zip` | [GABI release 1.0](https://antmaps.org/data/GABI_Data_Release1.0_18012020.zip) |
| `Gard_1_7_ranges` with `.shp`, `.shx`, `.dbf`, `.prj` | [GARD 1.7 files](https://zenodo.org/records/6499637) |
| `freshwater.zip` | [Fish and drainage tables](https://ndownloader.figshare.com/files/8964583) |
| `eez-lr.zip` | [World EEZ v12 low resolution](https://zenodo.org/records/16355917/files/World_EEZ_v12_20231025_LR.zip) |
| `fao-major.zip` | [FAO endorsed marine statistical areas](https://www.fao.org/fishery/geoserver/fifao/ows?service=WFS&request=GetFeature&version=1.0.0&typeName=fifao%3AFAO_MAJOR&outputFormat=SHAPE-ZIP) |
| `marine.parquet` | [OBIS marine grid snapshot](https://obis-products.s3.amazonaws.com/speciesgrids/edna_exluded/20261014/h3_7/data.parquet) |

For the [iBOL July 2026 release](https://hosted-datasets.gbif.org/ibol/ibol_2026_07_24.zip), only the compressed occurrence table is needed. The byte interval and integrity checks refer to that exact snapshot. The cube importer streams bounded ranges of the public Parquet file, checks its footer and checkpoints every 25 row groups. Repeat the same command to resume. A finished checkpoint can be reused offline. Pass `--file PATH` instead of `--fetch` to read a local Parquet file.

```sh
curl --fail --location --range 3090-794769546 --max-filesize 794766457 \
  https://hosted-datasets.gbif.org/ibol/ibol_2026_07_24.zip \
  --output "$geo/ibol-occurrences.deflate"
python3 tools/map-samples.py "$geo"
python3 tools/map-samples.py "$geo" --fetch-areas archaea invertebrates vertebrates botany bacteria
python3 tools/map-checklist-test.py
python3 tools/map-oceans-test.py
python3 tools/map-checklist.py "$geo"  # Also writes col-types.json for the separate specimen views.
python3 tools/map-ants.py "$geo"
python3 tools/map-waters.py "$geo"
python3 tools/map-aquatic.py sources/studio "$geo" --fetch
python3 tools/fish_history.py sources/studio
python3 tools/map-ranges-test.py
python3 tools/map-ranges.py "$geo"
git diff --no-index assets/geography/basin-review.tsv "$geo/basin-review.tsv"
python3 tools/map-clusters.py "$geo"
python3 tools/map-clusters.py "$geo" --specimens
python3 tools/map-oceans.py "$geo"
python3 tools/map-cube.py "$geo/cube" --fetch
```

The ENA area lookup and the museum specimen service are live sources. Retain the cached summaries for the build you want to reproduce. For a new voucher review, fetch the scorpion and pufferfish records into a cache, then run the assembler separately. Compare the candidate table with the published specimen file before adopting changes. The shipped table is sufficient for the release build.

```sh
node tools/museum-records.mjs sources/studio/places --fetch
node tools/museum-records.mjs sources/studio/places > "$geo/specimens-review.tsv"
git diff --no-index assets/geography/specimens.tsv "$geo/specimens-review.tsv"
```

The water references require Shapely 2.1 or later and pyshp 2.3. The aquatic matcher reads the pinned species, family, stock, country and fishing-area tables with PyArrow. Its `--fetch` option only downloads missing inputs. Omit it for offline builds. The intermediate files are `waters.json`, `offshore.json` and `aquatic.tsv.gz`.

To verify the subdivision markers independently, install `pyshp` and `shapely`, then run `python3 tools/check-subdivisions.py path/to/ne_10m_admin_1_states_provinces.zip` on the [pinned Natural Earth archive](https://naturalearth.s3.amazonaws.com/5.1.1/10m_cultural/ne_10m_admin_1_states_provinces.zip). The checker validates the file digest, feature identifiers, country codes and point containment.

The [checklist name table](../assets/geography/checklist-names.tsv) and the [aquatic name table](../assets/geography/water-names.tsv) link records only when NCBI explicitly lists the synonym and the family, name authority and date agree. The checklist importer also requires the same kingdom and rejects competing accepted names. Each row includes the NCBI taxon, local scientific name, source identifier, alternate name, family and authorship. Only names with a layer in the published map enter search. The 4,655 alternate names are shared between the folder, single-file and Pages versions.

Some checklists omit the year of publication, especially for plants. For [2,369 reciprocal name pairs](../assets/geography/checklist-pairs.tsv), NCBI and the Catalogue of Life each explicitly list the other name as a synonym. The [matcher](../tools/checklist_pairs.py) requires a unique species on each side, a single accepted name, the same family and kingdom, and a direct link from the synonym to the accepted ID within one credited source. Conflicting dated authorities block a match. The table lists the taxon number, Eon name, accepted checklist ID and name, family, source number, synonym ID and the two authorships.

Of these pairs, 524 supply a first species record and 1,013 add a comparison layer. A stronger source can take precedence. For example, [*Galago alleni*](https://chrischuck.github.io/eon/?q=Sciurocheirus%20alleni&taxon=34830) opens its checklist map, while [the pygmy hippo](https://chrischuck.github.io/eon/?q=Choeropsis%20liberiensis&taxon=56798) keeps its observation grid and offers the checklist in **Records**.

Run the [marine importer](../tools/map-oceans.py) with the same NCBI dump to verify spelling, dated authorship and registry links. The original match and the new matches are separate files. The map compiler uses new records only when other evidence has left a gap. [Reviewed exceptions](../assets/geography/sea-review.tsv) identify cells to withhold, a reason and a published reference. The notes also appear in Records.

```sh
python3 tools/map-oceans.py "$geo" --names sources/studio/ncbi/names.dmp
```

To screen more names, add `--candidates ids.txt` with one NCBI taxon number per line. This writes `sea-names.tsv` and `sea-credits.json` in the build folder for review. Check the locations, dates and source credits before merging the results. An identity match can still lack usable coordinates or dates.

To reproduce the checklist matches, use the same pinned NCBI dump used for the water names. The regenerated list goes to the build directory for review.

```sh
python3 tools/map-checklist.py "$geo" --names sources/studio/ncbi/names.dmp
git diff --no-index assets/geography/checklist-names.tsv "$geo/checklist-names.tsv"
python3 tools/checklist_pairs.py "$geo" --names sources/studio/ncbi/names.dmp --table "$geo/checklist-names.tsv"
git diff --no-index assets/geography/checklist-pairs.tsv "$geo/checklist-pairs.tsv"
```

To reproduce the author and year checks, run the following commands. Add `--candidates ids.txt` to screen other species with one NCBI taxon number per line. Review new records against locality evidence and existing maps before replacing the checked-in files. This review excludes three bandicoots from the broad checklist pass because their cited localities are more precise.

```sh
python3 tools/checklist_authors.py "$geo" --names sources/studio/ncbi/names.dmp
git diff --no-index assets/geography/checklist-authors.tsv "$geo/checklist-authors.tsv"
git diff --no-index assets/geography/author-sources.json "$geo/author-sources.json"
```

The matcher validates [the checked-in name pairs](../assets/geography/water-names.tsv) against the source databases. Each row gives the NCBI identifier, catalog name, signed source record number, synonym, family and authorship. FishBase numbers are positive and SeaLifeBase numbers are negative. To reproduce the pairs from the [NCBI taxonomy dump](https://ftp.ncbi.nlm.nih.gov/pub/taxonomy/) used here, provide its extracted `names.dmp`. The script verifies the file digest in [aquatic_names.py](../tools/aquatic_names.py) and writes a separate review file. Check any changes in taxonomic usage before replacing the pairs.

```sh
python3 tools/map-aquatic.py sources/studio "$geo" --names sources/studio/ncbi/names.dmp
git diff --no-index assets/geography/water-names.tsv "$geo/water-names.tsv"
python3 tools/map-aquatic-test.py
```

### Review preserved specimens

The [publisher register](../assets/geography/collection-sources.json) lists archive URLs, releases, checksums, dataset DOIs, credits and licenses. The [reviewed table](../assets/geography/collection-specimens.tsv) holds public catalogue identifiers, country labels, approved regional names and collection years. Both ship in the source tree so you can rebuild offline. Only the compact region references, years, catalogue numbers and citations go to the app.

To prepare a fresh review, put the cited Darwin Core archives in one folder under their register keys, for example `naturalis.zip`. Compare the byte count and SHA-256 before replacing an archive. A publisher may have updated a file at the same address. Inspect any changed metadata, license and field definitions before updating its fingerprint. Use an empty review folder for each new release so old verification results cannot mask changes.

```sh
review=sources/studio/collections
python3 tools/map-index.py "$geo" --birds "$birds" --review-collections "$review"
python3 tools/map-collections.py "$review" --verify \
  --names sources/studio/ncbi/names.dmp --checklist "$geo/col-2026.zip"
git diff --no-index assets/geography/collection-specimens.tsv "$review/collection-specimens.tsv"
git diff --no-index assets/geography/collection-names.tsv "$review/collection-names.tsv"
git diff --no-index assets/geography/collection-credits.json "$review/collection-credits.json"
```

The first command scans for unambiguous species with no stronger map. The species name, genus, family and phylum must match between Eon and the public specimen record. If a Naturalis insect archive omits the phylum, the archive title, specimen and Eon must all agree on the insect order. The importer excludes doubtful identifications and records marked as captive or fossil. The second command checks public catalogue identifiers, classification, licenses and country codes against GBIF. It caches just the verification fields in `specimen-links.jsonl`. Omit `--verify` to rerun those checks from a complete cache.

When GBIF differs from the original archive on family, the [authorship check](../tools/checklist_authors.py) requires a unique accepted species, matching scientific name, author and year, genus and phylum, plus a shared order or class. The NCBI family must match the specimen archive. GBIF must match the listed family from the Catalogue of Life. The [reviewed identities](../assets/geography/collection-names.tsv) bind the name to specific occurrence IDs. Changes to the taxonomy, the referenced occurrences or the publisher credits trigger another review.

Locality checks still apply. The [Arizona wildlife checklist](https://awcs.azgfd.com/appendices/appendix-c-master-species-list) and [Pima County survey](https://content.civicplus.com/api/assets/0d6990cf-1ea5-44f7-a0e1-134f5fa789e6#page=2) support records from Arizona. The Colorado label for *Sonorella insignis* and Oregon label for *S. sitiens* await confirmation. For [*Philalanka pirrieana*](https://chrischuck.github.io/eon/?q=Philalanka%20pirrieana&taxon=3210233), [Raheem and colleagues, account 129](https://www.academia.edu/129769638/A_Systematic_Revision_of_the_Land_Snails_of_the_Western_Ghats_of_India) identify the Western Ghats as its endemic region. The conflicting Cuba label remains on hold.

Read `withheld.tsv` and inspect the proposed table, especially disagreements between island and country labels. The importer keeps one example per named area, preferring the latest unambiguous collection year. A country marker is suppressed when the specimen evidence already supplies a more specific area in that country. Review the source before replacing existing evidence. After review, copy all three proposed collection files to `assets/geography/` and run the packer below.

### Check regional records under older plant names

Use the same WCVP 16 archive as for the regional index. To verify only the published name matches, run `python3 tools/plant_regions.py`. For a fresh candidate table, use the complete map inputs so that records with their own evidence are excluded.

```sh
python3 tools/map-index.py "$geo" --birds "$birds" --review-plant-names "$geo/plant-names.tsv"
diff -u assets/geography/plant-names.tsv "$geo/plant-names.tsv"
```

Check the changes before copying the table to `assets/geography/plant-names.tsv`. The final fields give the named relationship and separate lists of native and introduced botanical country codes. Preserve both Kew references. Confirm any shared illustration against the same type and the scientific name on the artwork.

### Pack and test

```sh
python3 tools/map-index.py "$geo" --birds "$birds"
node tools/map-audit.mjs --plates
python3 tools/map-collections-test.py
node tools/coverage-docs.mjs --write
node tools/package.mjs
node tools/pages.mjs
node tools/pages-audit.mjs
node tools/map-audit.mjs --pages --plates
node tools/map-local-test.mjs
node tools/map-density-test.mjs
node tools/geography-test.mjs
node tools/geography-test.mjs Eon.html
```

The first step emits `map-index.js`, `map-names.js`, `map-coverage.json` and 1,024 data files under [assets/geography/maps](../assets/geography/maps). Run it before committing a data change. The [pack reader](../tools/map-packs.mjs) verifies the file numbers, content digest and opening outline before packaging. The [audit](../tools/map-audit.mjs) recomputes the nearest supported branch for every entry, checks coordinates, citations, source types and totals, and verifies the compressed Pages files. `--plates` also flags dedicated NCBI plates still relying on a relative. The interaction tests need Playwright Chromium. They cover touch and desktop layouts, camera follow, layer changes, grouped markers, name matching, historical ranges, citations and fast species switches.

All three editions start with the leopard gecko outline. The folder build reads local map files only when a selection needs them. It shares concurrent requests and retries after a failed read. The portable HTML stores the same compressed data in inert blocks. The web build downloads the directory and matching binary chunks on demand. [The offline regression test](../tools/map-local-test.mjs) checks both file layouts, including a simulated missing file and a retry. External sources open only when the reader follows a citation.
