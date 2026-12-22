# Eon · An atlas of evolution

**Where was the ground under Lucy’s feet 3.2 million years ago?** Pick a species, move through time, and follow the evidence on a rotating Earth.

[Suggest a species](https://github.com/Chrischuck/eon/issues/new?template=species.md) · [Correct a record](https://github.com/Chrischuck/eon/issues/new?template=correction.md) · [How to contribute](CONTRIBUTING.md)

![Eon at 3.2 million years ago, with Lucy’s fossil site in Hadar, Ethiopia, highlighted on the globe](docs/images/lucy.jpg)

Eon runs locally in a browser. This repository is the public home for the project guide, screenshots and community contributions. The executable atlas and its bundled datasets are currently separate.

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

## Coverage and sources

- **Search** covers 2,840,816 records ranked as species in [NCBI Taxonomy](https://www.ncbi.nlm.nih.gov/taxonomy), including provisional names. A catalog entry can have a classification without a detailed journey.
- **Fossils** draw on 920,180 usable records from the [Paleobiology Database via VertNet](https://ipt.vertnet.org/resource?r=pbdb_paleo). Nearby records are sampled to keep the map legible.
- **Earth** uses the [Müller plate model](https://doi.org/10.5281/zenodo.17142287) for the past 1.8 billion years. Older geography is illustrative. The [impact winter](https://www.nature.com/articles/s41561-023-01290-4) view illustrates one published model of dust and light recovery.
- **Human history** draws on the [Smithsonian Human Origins Program](https://humanorigins.si.edu/evidence/human-fossils/species) and individual studies. Relationships, dates and identifications can change with new evidence.
- **Modern records** use [GBIF](https://www.gbif.org/) observations for four featured journeys. The first record in a region may reflect when someone looked there. Population estimates require separate evidence.

## Help fill a gap

Pick a species you know well. One fossil, one better date or one correction to a map can improve a journey. **You don’t need to write code.** A source, a place, a date range and a sentence about what the evidence shows are enough to start.

[Add a species or milestone](https://github.com/Chrischuck/eon/issues/new?template=species.md) or [report an accuracy issue](https://github.com/Chrischuck/eon/issues/new?template=correction.md). If researchers disagree, please include both interpretations. We welcome work on plants, fungi, microbes, invertebrates and extinct groups as much as familiar animals.
