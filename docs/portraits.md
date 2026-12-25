# Museum plates and the evidence behind them

[Browse the collection](https://chrischuck.github.io/eon/?view=museum) or [suggest a correction](https://github.com/Chrischuck/eon/issues/new?template=plate.md).

The name above the timeline identifies the selected species. The portrait can show a different organism. Open that card to read the **illustrated species**, its relationship to the selection and the link to its [NCBI taxonomy record](https://www.ncbi.nlm.nih.gov/taxonomy) or, for [*Meta dolloff*](https://wsc.nmbe.ch/spec-data/43157/Meta_dolloff), its World Spider Catalog record. The gallery contains only species with their own illustration. The main search also covers species represented by a relative.

For example, select [*Drosophila simulans*](https://chrischuck.github.io/eon/?q=Drosophila%20simulans&taxon=7240). Its **Genus example** shows *Drosophila melanogaster*. Both belong to *Drosophila*. The image cannot identify a fly in the field.

## Reading a plate

- **Selected species** means the illustration is assigned to the selected taxon ID. Exact identity in this index still allows uncertainty about anatomy, sex, coloration, life stage and posture.
- **Species complex** means a name has been used for more than one species. For example, the [ladybird spider](https://chrischuck.github.io/eon/?view=museum&filter=175337) illustrates a group of spotted males. The [taxonomic review](https://www.sssn.it/PDF/biblio_aracnidi/Rezac_Pekar_%26_Johannesen_2008_Zoo_37_263-287.pdf) explains why the name alone cannot identify one of them. Eon keeps this painting out of the pool of examples for other species.
- **Species synonym** means a published treatment links two names. Some authorities disagree. Search the museum by the alternate scientific name or its NCBI ID to open that record with its shared painting. **Name history** opens the supporting reference.
- **Genus, family or order example** means the named organism shares that branch. Eon also uses intermediate branches, such as a subfamily, and names the more specific shared branch in the explanation.
- **Broader examples** can share only a class, phylum, larger clade or domain. They often look very different from the selection. Cell colors are illustrative.
- **Historical comparisons** use [dated windows](../form-rules.js) and [journey evidence](sources.md). A living species can illustrate an older group. The date belongs to the group or evidence, and the illustration does not establish direct ancestry or presence at the mapped site. Transitions between paintings are illustrative.

The [coverage report](../portrait-coverage.json) counts catalog entries, including provisional records. Check `gallery.plates` for the whole collection and `modernPortraits.species` for NCBI records with a dedicated plate. The difference is the Dolloff cave spider. `painted` counts every cellular record with a painting of any kind. `coverageByBranch` reports named scorpions, deathstalkers and true pufferfish separately. The binomial counts cover two-part scientific names. A provisional label or a hybrid record does not establish another species. `broaderExamples` breaks down the broadest matches. Viruses and other noncellular records are excluded from the cellular search and never inherit a host’s artwork.

### Check a vertebrate match

The [audit](../tools/portrait-audit.mjs) checks the displayed source for every standard two-part vertebrate name. It accepts a dedicated plate, a reviewed synonym or a painted relative in the same genus or family. When the catalog has no ranked family, it requires a shared genus. Two documented synonym pairs have explicit checks for their changes in classification. Provisional names are counted separately.

You can reproduce the counts in `coverageByBranch.Vertebrata` by running `node tools/portrait-audit.mjs`. The `binomials` total is the sum of `species`, `synonyms`, `genus` and `family`. The separate `Actinopterygii` row is a subset of the vertebrates.

### Inspect the original artwork

Use **Collections** in the museum filter to browse by book, artist or archive. Choose **Enlarge plate** in Evolution Studio to zoom in on the illustration. The gallery, timeline, relief and zoom view use the same transparent specimen. Eon isolates the main figure from a scan and adjusts its tones for the dark background. Fine marks and secondary drawings may be missing. To check the original colors, annotations or scale, open the credit link in Evolution Studio.

**Flora Danica** plates link to the full engraving at the Royal Danish Library. A historical identification may use a different name or refer to a particular variety or subspecies. [The published correspondence](../assets/museum/albums/flora/records.tsv) preserves the original identification, family, matching method, and reference codes. [Rebuild the library matches](museum-batches.md#check-flora-danica) to review the source records.

**Flora Batava** adds Dutch botanical prints. Open the credit links to compare the original illustration, its [documented identification](../assets/museum/albums/batava/records.tsv) and the reference copy held by the National Library of the Netherlands. [Rebuild these matches](museum-batches.md#check-flora-batava) with the same local name indexes.

[**English Botany**](https://chrischuck.github.io/eon/?view=museum&filter=Sowerby) and [**Edwards’s Botanical Register**](https://chrischuck.github.io/eon/?view=museum&filter=Edwards) include flowers that nearly disappear on the original paper. Compare [*Ipomoea longifolia*](https://chrischuck.github.io/eon/?view=museum&filter=2613436) with its [original plate](https://commons.wikimedia.org/?curid=43129363). The cutout retains the veins across the white corolla.

[**Atlas der Alpenflora**](https://chrischuck.github.io/eon/?view=museum&filter=Hartinger) and [**Flora de Filipinas**](https://chrischuck.github.io/eon/?view=museum&filter=Blanco) include plants that the artists drew in sections. In [*Orchis spitzelii*](https://chrischuck.github.io/eon/?view=museum&filter=59349) you can see the flowering shoot beside the leaves and roots. The source link opens the full page with its additional studies.

The [giant bellflower](https://chrischuck.github.io/eon/?view=museum&filter=239410) and [fairy slipper](https://chrischuck.github.io/eon/?view=museum&filter=78714) now use Lindman’s plates. Their flowers are clearer in those drawings. When the source has a white margin, the importer estimates the amount of ink at the edge and removes the paper there. It preserves pale petals and white markings within the image.

For the [island shrews of Hispaniola](https://chrischuck.github.io/eon/?view=museum&filter=Nesophontes), look at the field notes as well as the artwork. Each plate fits the same frame, so the smallest animal can fill as much of the screen as the largest. [Woods and colleagues](https://link.springer.com/article/10.1186/s12862-020-01668-7) discuss estimates from molar measurements of about 10 g for *Nesophontes zamicrus*, 21–24 g for *N. hypomicrus* and 39–47 g for *N. paramicrus*. The portraits use similar coats because their colours are unknown.

A painting and a location are checked separately. Every NCBI entry with a dedicated plate has its own [geographic evidence or historical range](geography.md). A shared illustration never supplies a location by itself.

Look for the status next to a plate’s credit. **Historical records** describes the age of observations. **Extinct**, **Extinct in the wild** and **Possibly extinct** reflect the evidence behind the map. The same label appears in the gallery, on the selected species and in the enlarged view. Compare the [Pacific mastodon](https://chrischuck.github.io/eon/?view=museum&filter=3383205) and the [baiji](https://chrischuck.github.io/eon/?view=museum&filter=118797).

Most plates are AI illustrations. Arcadia Science supplies scientific illustrations. See the [source and license guide](sources.md#museum-illustration-credits). When a field note is available, open **Species reference** in Evolution Studio to compare the markings with the source. An NCBI match establishes the intended subject. It cannot validate the pixels. Confirm features with an independent museum specimen, field guide or publication before using a plate for scientific work.

## Examples for visual review

These references are useful for checking particular features. They do not certify Eon’s artwork.

| Plate | What to check | Reference |
| --- | --- | --- |
| [Deathstalker scorpion](https://chrischuck.github.io/eon/?view=museum&filter=6883) | Narrow pincers and the often dark fifth tail segment | [Published field characters](https://www.sciencedirect.com/science/article/pii/S2214750018306887) |
| [Tiger puffer](https://chrischuck.github.io/eon/?view=museum&filter=31033) | The outlined blotch just behind the pectoral fin | [FishBase](https://www.fishbase.se/Fieldguide/FieldGuideSummary.php?c_code=156A&genusname=Takifugu&speciesname=rubripes) |
| [Asian longhorned tick](https://chrischuck.github.io/eon/?view=museum&filter=44386) | Body outline and leg placement | [CDC](https://wwwnc.cdc.gov/eid/article/25/9/19-0088_article) |
| [Beluga whale](https://chrischuck.github.io/eon/?view=museum&filter=9749) | Rounded forehead and low ridge along the back | [NOAA Fisheries](https://www.fisheries.noaa.gov/species/beluga-whale) |
| [Red abalone](https://chrischuck.github.io/eon/?view=museum&filter=6454) | Shape and number of open shell holes | [California Department of Fish and Wildlife](https://wildlife.ca.gov/Conservation/Marine/Invertebrates/Abalone/Abalone-ID) |
| [Blacktip reef shark](https://chrischuck.github.io/eon/?view=museum&filter=263686) | Snout and dark fin tips | [Florida Museum](https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/blacktip-reef-shark/) |
| [Figwort sawfly](https://chrischuck.github.io/eon/?view=museum&filter=520932) | Bright orange antennae and banded abdomen | [NatureSpot](https://www.naturespot.org/species/figwort-sawfly) |
| [Great diving beetle](https://chrischuck.github.io/eon/?view=museum&filter=398601) | Yellow edging on the dark wing cases | [The Wildlife Trusts](https://www.wildlifetrusts.org/wildlife-explorer/invertebrates/beetles/great-diving-beetle) |
| [Wood sorrel](https://chrischuck.github.io/eon/?view=museum&filter=341461) | Three leaflets and fine lilac veins on the petals | [Woodland Trust](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/plants/wild-flowers/wood-sorrel) |
| [Tree lungwort](https://chrischuck.github.io/eon/?view=museum&filter=86794) | Raised network of ridges on the upper surface | [British Lichen Society](https://britishlichensociety.org.uk/resources/species-accounts/lobaria-pulmonaria) |
| [Purse sponge](https://chrischuck.github.io/eon/?view=museum&filter=27933) | Fringe around the upper opening | [MarLIN](https://www.marlin.ac.uk/species/detail/2151) |
| [Pill millipede](https://chrischuck.github.io/eon/?view=museum&filter=62006) | Pale edges of the dark plates | [NatureSpot](https://www.naturespot.org/species/pill-millipede) |
| [European mistletoe](https://chrischuck.github.io/eon/?view=museum&filter=3972) | Paired leaves, forked stems and fruit | [Royal Horticultural Society](https://www.rhs.org.uk/plants/138826/viscum-album/details) |

## How Eon chooses a relative

The [compiler](../tools/museum-index.mjs) reads the same parent IDs used in the offline search. It indexes each eligible painting under the branches above it within its domain. The human plate and designated extinct species are reserved for their own entries. A preference can break ties within a branch after the compiler verifies membership. Within the same branch, other ties favor the original atlas, then Eon’s individual paintings, then imported collections. Within a tier, the lowest eligible taxon ID wins.

At selection time the [resolver](../museum.js) checks the species ID and any [reviewed synonym](../assets/museum/synonyms.tsv), then walks from the nearest shared branch outward. The first branch with an eligible painting wins. This measures proximity in the packaged classification. It cannot establish genetic distance, divergence time or visual resemblance. A new plate can improve many entries automatically. It changes no dates, fossils, population data or ranges.

## Find species that would improve coverage

From the repository root, run the following with Node.js 24. These commands use the checked-in catalog and work offline.

```sh
node tools/museum-queue.mjs order 20
node tools/museum-queue.mjs family 20
node tools/museum-queue.mjs genus 20
```

The lists are tab-separated. Each row gives the number of entries lacking an example at that rank or closer. It proposes a named species from a populous uncovered genus when one is available. Choose a species with good reference material. A large count can reflect many provisional names.

## Add a species painting

For a series, use the [batch guide](museum-batches.md). It covers candidate selection, local rendering, partial approvals, reusable open collections and resume behavior. For a single existing painting, follow the steps below.

1. Check the scientific name and taxon ID against Eon’s catalog. Record the references and traits you reviewed in your pull request. A [plate issue](https://github.com/Chrischuck/eon/issues/new?template=plate.md) is welcome even without artwork.
2. Prepare a square transparent PNG. A single subject or an evenly spaced square grid works. Each cell must be at least 192 pixels wide. Leave space between specimens. Keep diagnostic features, including toes, antennae and fins, inside the frame. The single-sheet importer labels the artwork as AI illustration. For other artwork, include credit, license and provenance and update the displayed attribution before merging.
3. In `sources/labels.tsv`, write one line per cell in reading order, with no header. Use the numeric taxon ID, exact scientific name and display name separated by tabs. Repeat the scientific name in the last field when there is no suitable common name. A line containing only `-` skips a cell.
4. With the repository’s `sharp` dependency installed, run the importer once, then rebuild the index and review the coverage change.

```sh
node tools/pack-museum.mjs sources/new-plates.png sources/labels.tsv
node tools/museum-index.mjs
node tools/portrait-audit.mjs --write
git diff -- assets/museum/plates.tsv portrait-coverage.json
node tools/portrait-audit.mjs
node tools/package.mjs
```

The crop follows each connected shape, even if a wing or a tail reaches into the next square. Very faint straight edges can show up against the dark mount. The importer checks the encoded image for those edges, then recovers extra pixels from the source and softens the translucent fringe when needed. In the batch review, inspect warnings about joined specimens, boundary contact or residual haze at full size. Two subjects that touch need a new source with space between them.

The importer adds one WebP in a small local script under [paintings](../assets/museum/paintings/) and a row in [plates.tsv](../assets/museum/plates.tsv) for each species. Existing IDs and duplicate images are rejected. The original sheets keep their [tile numbers](../form-rules.js). Stage the new scripts, registry, generated index and coverage report together. Keep source sheets and the generated `Eon.html` out of Git.

5. Open `index.html?view=museum` or use **Museum plates** in the search field. Check the crop and identifying traits on a dark background. Select a close relative, inspect the relationship label and scrub through the relevant dates. Inspect every cell of a batch. Correct or withhold any questionable painting.

Optional [common names](../assets/museum/aliases.tsv) take the ID followed by one or more tab-separated aliases. Optional [field notes](../assets/museum/field-notes.tsv) take an ID, a short description of a visible feature and an HTTPS reference, separated by tabs. A fourth tab-separated field can identify the form shown, such as `Surface form` for the Mexican tetra or `Breeding male` for the rainbow darter. Use 2 to 22 English letters, spaces or hyphens and start with a capital. Leave this field off for plates with a historical or taxonomic status label. The source should support the feature independently. A note appears only when the selected species has its own plate. Run the compiler and coverage checks after editing either file.

The [name links](../assets/museum/synonyms.tsv) use six tab-separated fields. Give the alternate ID and scientific name, the plate’s ID and scientific name, a link supporting the match and an optional short explanation. Include the authority and any disagreement in the explanation. A shared common name alone is insufficient. Use records in the same family with a dedicated painting for the target. The two records must also agree on historical status. A plate linked to an extinct species retains that label in the catalog, the timeline and the viewer. See the [Birds New Zealand checklist](https://www.birdsnz.org.nz/society-publications/checklist-2022/dinornithiformes-moa/) for the names united under each of the nine moa species.

The [copper anole](https://chrischuck.github.io/eon/?view=museum&filter=2919740) has one documented exception. The tree files *Norops dariense* under Dactyloidae and *Anolis cupreus* under Anolidae. [The Reptile Database](https://reptile-database.reptarium.cz/Anolis/cupreus) describes the comparison by McCranie and Köhler. Eon checks both name and ID pairs, their family nodes, the reference and the note before sharing the illustration. Each entry keeps its own map.

The red-cheeked wattle-eye illustrates a different case. The tree puts *Dyaphorophyia* and *Platysteira* under the same node for Platysteiridae with no rank assigned. The importer checks for that node on both paths and limits the [ITIS name link](https://www.itis.gov/servlet/SingleRpt/SingleRpt?search_topic=TSN&search_value=1268610) to those two entries. Other unranked groups still require individual review.

## Verify an existing source sheet

For a previously imported sheet, the following command checks the labels and re-encodes each selected cell in memory. It compares the WebP bytes with the checked-in images and leaves the project unchanged. Use the same version of the encoder used for the import. The current source sheets use `sharp` 0.35.6.

```sh
node tools/pack-museum.mjs --check sources/new-plates.png sources/labels.tsv
```

## Verify offline and on Pages

The [portrait audit](../tools/portrait-audit.mjs) checks the full taxonomy against the browser resolver. It verifies the nearest eligible branch, all species IDs, dated comparisons, lineage boundaries, coverage and viral separation. Legacy CC0 outlines remain in the offline archive for attribution.

With Playwright Chromium and the project dependencies installed, run the following checks.

```sh
node tools/museum-test.mjs
node tools/pages.mjs
node tools/pages-audit.mjs
node tools/pages-test.mjs
```

The local test opens both the split files and the standalone HTML with networking disabled. The Pages audit exercises the shipped search worker, opens every gallery record by taxon ID and decodes every dedicated painting. The Pages browser test checks the initial download budget and cached playback. The hosted version fetches paintings on demand. The portable HTML contains the whole collection.
