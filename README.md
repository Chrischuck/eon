# Eon · An atlas of evolution

**Where was the ground under Lucy’s feet 3.2 million years ago?** Pick a species, move through time, and follow the evidence on a rotating Earth.

[**Open Eon**](https://chrischuck.github.io/eon/) · [Browse museum plates](https://chrischuck.github.io/eon/?view=museum) · [Suggest a species](https://github.com/Chrischuck/eon/issues/new?template=species.md) · [Correct a record](https://github.com/Chrischuck/eon/issues/new?template=correction.md) · [How to contribute](CONTRIBUTING.md)

![Eon at 3.2 million years ago, with Lucy’s fossil site in Hadar, Ethiopia, highlighted on the globe](docs/images/lucy.jpg)

## Explore in your browser

[Open the atlas](https://chrischuck.github.io/eon/) on a phone or laptop. The first visit loads the globe and a featured journey in under 5 MB. Results come from small name indexes searched with WebAssembly on your device. Zooming loads nearby terrain tiles. Selecting a species brings in its portrait and relevant records.

The browser caches the atlas and files you use while storage is available. For every search and image offline, download the full project.

## Run Eon offline

[Download the repository](https://github.com/Chrischuck/eon/archive/refs/heads/main.zip), extract the folder and open **index.html** in a modern browser. Keep the files together. The built WebAssembly engine, data indexes, textures and illustrations are included. No server or account is required. For a single portable HTML file, run `node tools/package.mjs` in the project root.

Search a species, press Play and drag the timeline in either direction. Animal journeys start at the Cambrian radiation by default. Choose **Start → Full history** for the early microbial world. Flick the globe to spin it and touch it to stop. Turn **Follow** back on to return to the evidence.

[Build and data notes](LOCAL.md) · [Portrait checks](docs/portraits.md) · [Sources and attribution](docs/sources.md)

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
| Copper interval | The Chicxulub impact and atmospheric recovery, expanded so you can scrub through them. |
| Organism portrait | An illustration of a species, relative or representative body plan. Select it to compare stages. |

The camera moves between evidence sites. Fossils rarely tell us the path between them. A related animal at a site is evidence about its group, not proof that a specific ancestor passed through.

<details>
<summary><strong>What happens when the record has a gap?</strong></summary>

At 18.25 million years ago on the Asian longhorned tick journey, the nearest featured example comes from [hard ticks in Dominican amber](https://link.springer.com/article/10.1186/s12862-016-0777-y) around 16 million years ago. The date and dashed marker make the gap visible. The modern species’ own presence there is unknown.

<img src="docs/images/tick-follow.jpg" alt="Tick timeline showing a dated reference from Dominican amber on mobile" width="300">

</details>

## Which organism am I seeing?

Search for **Red-footed tortoise** and move between 66 million years ago and the present. The card moves from a turtle body plan to land tortoises and a modern comparison. Select the card to inspect the available stages. A record of the same genus from the Bahamas stays in the library without relocating the living species there.

<img src="previews/Tortoise.png" width="550" alt="The red-footed tortoise at 381,492 years ago with the portrait labeled as a modern comparison">

Open [**Museum plates**](https://chrischuck.github.io/eon/?view=museum) from the search field or Evolution Studio. Choose a painting to follow that species. **14,329 species have their own plate.** Search by common name, scientific name or NCBI ID.

- Start with the [deathstalker scorpion](https://chrischuck.github.io/eon/?view=museum&filter=6883) and compare all six named [*Leiurus* species](https://chrischuck.github.io/eon/?view=museum&filter=Leiurus) in this catalog. The gallery has [57 scorpion plates](https://chrischuck.github.io/eon/?view=museum&filter=scorpions).
- Explore [191 pufferfish plates](https://chrischuck.github.io/eon/?view=museum&filter=pufferfish), from the [pea puffer](https://chrischuck.github.io/eon/?view=museum&filter=1220767) to the [darkspotted toby](https://chrischuck.github.io/eon/?view=museum&filter=3052905). Twelve additional names share plates. Try [*Takifugu chinensis*](https://chrischuck.github.io/eon/?view=museum&filter=176185) and open the illustration to see why.
- Try the [kākāpō](https://chrischuck.github.io/eon/?view=museum&filter=2489341) or [Asian frogmouths](https://chrischuck.github.io/eon/?view=museum&filter=Batrachostomus). [Check how older scientific names connect to the same bird](docs/museum-batches.md#check-older-bird-names).
- Browse [butterflies](https://chrischuck.github.io/eon/?view=museum&filter=butterflies) or [find a species still waiting for its own artwork](docs/museum-batches.md#find-missing-plates).

Every searchable record has a painted example. Over 1.4 million have one from the same family or closer. The card tells you which animal, plant, fungus or microbe is shown. Most images are AI illustrations. Open the card for the scientific name, relationship and available references. [Illustration credits](docs/sources.md#museum-illustration-credits) cover the three imported collections.

Try [*Drosophila simulans*](https://chrischuck.github.io/eon/?q=Drosophila%20simulans&taxon=7240). Its card says **Genus example**. Open the card to see the name of the painted relative, *Drosophila melanogaster*, and the branch they share. Some comparisons are much broader, even at domain level. A shared branch alone cannot tell us what a species looked like.

<a href="https://chrischuck.github.io/eon/?view=museum"><img src="docs/images/museum.png" width="445" alt="Eon’s museum gallery with twelve illustrations, including a leopard gecko, deathstalker scorpion, pea puffer and red-footed tortoise"></a>

[See coverage by group](portrait-coverage.json) · [Improve a plate](docs/portraits.md) · [Generate and review a batch](docs/museum-batches.md)

## Coverage and sources

- **Search** uses the 2,715,247 cellular entries in a snapshot of 2,840,816 [NCBI Taxonomy](https://www.ncbi.nlm.nih.gov/taxonomy) records at species rank. Provisional names are included. Viral and other noncellular entries stay outside the timeline.
- **Fossils** draw on 920,180 usable records from the [Paleobiology Database via VertNet](https://ipt.vertnet.org/resource?r=pbdb_paleo). Nearby records are sampled to keep the map legible.
- **Earth** uses the [Müller plate model](https://doi.org/10.5281/zenodo.17142287) for the past 1.8 billion years. Older geography is illustrative. The [impact winter](https://www.nature.com/articles/s41561-023-01290-4) view illustrates one published model of dust and light recovery.
- **Human history** draws on the [Smithsonian Human Origins Program](https://humanorigins.si.edu/evidence/human-fossils/species) and individual studies. Relationships, dates and identifications can change with new evidence.
- **Modern records** use [GBIF](https://www.gbif.org/) observations for five featured journeys. The first record in a region may reflect when someone looked there. Population estimates require separate evidence.

## Help fill a gap

Pick a species you know well. One fossil, one better date or one correction to a map can improve a journey. **You don’t need to write code.** A source, a place, a date range and a sentence about what the evidence shows are enough to start.

[Suggest a painting](https://github.com/Chrischuck/eon/issues/new?template=plate.md), [add a species or milestone](https://github.com/Chrischuck/eon/issues/new?template=species.md) or [report an accuracy issue](https://github.com/Chrischuck/eon/issues/new?template=correction.md). If researchers disagree, please include both interpretations. We welcome work on plants, fungi, microbes, invertebrates and extinct groups as much as familiar animals.

## Publishing the web edition

[Publish Eon](https://github.com/Chrischuck/eon/actions/workflows/pages.yml) builds the static site on pushes to `main`. It checks the initial download budget and runs the search worker against every generated catalog file. GitHub Pages serves only the generated site.

To reproduce the web build in a clean checkout, install the project dependencies and use Node.js 24 or newer.

```sh
node tools/pages.mjs
node tools/pages-audit.mjs
node tools/pages-test.mjs
```

The last command uses Playwright Chromium to test the project subpath, mobile viewport, zoom, species search, evidence and a return visit offline. The generated output lives in `sources/pages/`. It is separate from the self-contained HTML built by `node tools/package.mjs`.
