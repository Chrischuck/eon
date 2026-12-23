# Museum plates and the evidence behind them

[Browse the collection](https://chrischuck.github.io/eon/?view=museum) or [suggest a correction](https://github.com/Chrischuck/eon/issues/new?template=plate.md).

The name above the timeline identifies the selected species. The portrait can show a different organism. Open that card to read the **illustrated species**, its relationship to the selection and the link to its [NCBI taxonomy record](https://www.ncbi.nlm.nih.gov/taxonomy). The gallery contains only species with their own paintings. The main search also covers species represented by a relative.

For example, select [*Drosophila simulans*](https://chrischuck.github.io/eon/?q=Drosophila%20simulans&taxon=7240). Its **Genus example** shows *Drosophila melanogaster*. Both belong to *Drosophila*. The image cannot identify a fly in the field.

## Reading a plate

- **Selected species** means the illustration is assigned to the selected taxon ID. Exact identity in this index still allows uncertainty about anatomy, sex, coloration, life stage and posture.
- **Genus, family or order example** means the named organism shares that branch. Eon also uses intermediate branches, such as a subfamily, and names the more specific shared branch in the explanation.
- **Broader examples** can share only a class, phylum, larger clade or domain. They often look very different from the selection. Cell colors are illustrative.
- **Historical comparisons** use [dated windows](../form-rules.js) and [journey evidence](sources.md). A living species can illustrate an older group. The date belongs to the group or evidence, and the illustration does not establish direct ancestry or presence at the mapped site. Transitions between paintings are illustrative.

The [coverage report](../portrait-coverage.json) counts catalog entries, including provisional records. Check `modernPortraits.species` for the number with a dedicated plate. `painted` counts every cellular record with a painting of any kind. `broaderExamples` breaks down the broadest matches. Viruses and other noncellular records are excluded from the cellular search and never inherit a host’s artwork.

The plates are AI illustrations. An NCBI match establishes the intended subject. It cannot validate the pixels. Confirm features with an independent museum specimen, field guide or publication before using a plate for scientific work.

## Examples for visual review

These references are useful for checking particular features. They do not certify Eon’s artwork.

| Plate | What to check | Reference |
| --- | --- | --- |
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

The [compiler](../tools/museum-index.mjs) reads the same parent IDs used in the offline search. It indexes each eligible painting under the branches above it within its domain. The human plate and designated extinct species are reserved for their own entries. A preference can break ties within a branch after the compiler verifies membership. Other ties use the lowest eligible taxon ID.

At selection time the [resolver](../museum.js) checks the species ID first, then walks from the nearest shared branch outward. The first branch with an eligible painting wins. This measures proximity in the packaged classification. It cannot establish genetic distance, divergence time or visual resemblance. A new plate can improve many entries automatically. It changes no dates, fossils, population data or ranges.

## Find species that would improve coverage

From the repository root, run the following with Node.js 24. These commands use the checked-in catalog and work offline.

```sh
node tools/museum-queue.mjs order 20
node tools/museum-queue.mjs family 20
node tools/museum-queue.mjs genus 20
```

The lists are tab-separated. Each row gives the number of entries lacking an example at that rank or closer. It proposes a named species from a populous uncovered genus when one is available. Choose a species with good reference material. A large count can reflect many provisional names.

## Add a species painting

1. Check the scientific name and taxon ID against Eon’s catalog. Record the references and traits you reviewed in your pull request. A [plate issue](https://github.com/Chrischuck/eon/issues/new?template=plate.md) is welcome even without artwork.
2. Prepare a square transparent PNG. A single subject or an evenly spaced square grid works. Each cell must be at least 192 pixels wide. Leave space between specimens. Keep diagnostic features, including toes, antennae and fins, inside the frame. The current interface labels imported art as AI illustration. For other artwork, include credit, license and provenance and update the displayed attribution before merging.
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

The importer adds one WebP in a small local script under [paintings](../assets/museum/paintings/) and a row in [plates.tsv](../assets/museum/plates.tsv) for each species. Existing IDs and duplicate images are rejected. The original sheets keep their [tile numbers](../form-rules.js). Stage the new scripts, registry, generated index and coverage report together. Keep source sheets and the generated `Eon.html` out of Git.

5. Open `index.html?view=museum` or use **Museum plates** in the search field. Check the crop and identifying traits on a dark background. Select a close relative, inspect the relationship label and scrub through the relevant dates. Inspect every cell of a batch. Correct or withhold any questionable painting.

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
