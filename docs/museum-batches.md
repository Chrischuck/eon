# Grow the Eon museum

[Browse the gallery](https://chrischuck.github.io/eon/?view=museum) · [Review standards](portraits.md) · [Coverage by group](../portrait-coverage.json) · [Illustration credits](sources.md#museum-illustration-credits)

Eon has two ways to fill gaps. The batch tool prepares illustration requests and turns approved drawings into species plates. The collection importer matches openly licensed illustrations to the same local taxonomy. Both keep one plate per species ID. The app runs without a server, an API key or a model.

Start with **Node.js 24** in the project root. Planning, status and taxonomy checks need only Node. For image processing, install the same encoder used by the web build.

```sh
npm install --prefix tools --no-save --no-package-lock --ignore-scripts sharp@0.35.6
```

## Find missing plates

Use a cellular taxon ID to check one species, genus, family or larger group. This works offline with the catalog in the checkout.

```sh
node tools/museum-batch.mjs survey 31031
node tools/museum-batch.mjs survey 6855
mkdir -p sources/studio
node tools/museum-batch.mjs gaps 6855 --limit 16 > sources/studio/scorpions.tsv
```

In the pufferfish family, 191 dedicated paintings and 12 reviewed name links account for all 203 two-part names in this snapshot. The other 83 records include provisional identifications and hybrids. The scorpion survey also shows how many names still use a genus or family example. The report counts dedicated plates and name links only among standard two-part names.

The `gaps` command writes an editable list. Comments identify each species, its family where available and the level of the current comparison. Add `--common` to limit the list to species with a common name in the local taxonomy. Omit `--limit` for all eligible names. An empty file means no gaps matched. Exporting a list does not reserve work.

Check the species and add distinguishing features and references in the third and fourth columns before preparing a batch. Use a fresh folder for a reviewed list.

```sh
node tools/museum-batch.mjs plan sources/studio/scorpion-drawings --input sources/studio/scorpions.tsv --branch 6855 --grid 4
```

## Choose a batch

This example reserves up to twelve uncovered scorpions. For pufferfish use `31031`, for flowering plants use `3398`, or omit `--branch` for all cellular life. Use `--grid 1` for a single detailed illustration.

```sh
node tools/museum-batch.mjs plan sources/studio/scorpion-study --branch 6855 --grid 2 --sheets 3
node tools/museum-batch.mjs status sources/studio/scorpion-study
```

The planner reads the local NCBI catalog. It skips dedicated plates, reviewed synonyms and species already reserved in this working directory. It prioritizes missing orders, families and genera, then proceeds through individual species. Automatic selection uses conventional two-part names. Other catalog strings, including provisional records, need a more specific identification. See `backlog` and `coverageByGroup` in the [audit](../portrait-coverage.json). A candidate is a research lead.

Each numbered folder contains a `plan.json`, a `prompt.txt` and a `labels.tsv`. Names come from the packaged taxonomy. To request particular species, pass `--input path/to/candidates.tsv` instead of an automatic selection. Supply one row per species, without a header, using tabs between fields.

| Field | Contents |
| --- | --- |
| 1 | Required numeric Eon taxon ID |
| 2 | Optional display name |
| 3 | Optional visible features, such as the shape and placement of markings |
| 4 | Optional HTTP or HTTPS reference for the reviewer |

Specify sex, age, color form or view when useful. Use `--note` for instructions shared by the sheet. The maximum grid side is six. A short final batch splits into smaller squares so every position has a subject. The planner reserves more species each time it runs. Use the same directory to continue an existing series.

## Render and inspect the drawings

Place a square transparent PNG called `atlas.png` beside each prompt, with the cells in reading order. Leave clear gutters around entire bodies. Each cell needs at least 192 pixels per side. Illustrators can work by hand or use the prompt with their chosen model.

For unattended rendering, supply a **trusted local executable**. The repository supplies the queue and importer. It does not include model weights or subscribe to a generation service. The executable receives the prompt as UTF-8 on standard input and writes one RGBA PNG to standard output. Send logs to standard error. `EON_PLAN` contains the absolute path to the JSON request and `EON_GRID` the number of columns. Keep output within 64 MiB and 8,192 pixels per side. The executable runs directly, without a shell. Existing valid sheets are retained on resume.

```sh
node tools/museum-batch.mjs render sources/studio/scorpion-study --renderer /absolute/path/to/renderer
node tools/museum-batch.mjs review sources/studio/scorpion-study
```

You can also pass `--renderer` to `plan` to run planning, rendering and review preparation together. A supplied PNG skips the rendering step. The review step needs no network. It extracts individual subjects and displays the actual encoded crops on a dark background.

1. Open `review.html` in the working directory. Compare each crop against its taxon, references and diagnostic features. Check appendage counts, edge fragments and transparency. Leave every doubtful crop unchecked.
2. Choose **Save review**. Put the downloaded `review.json` beside `review.html`. The selections are bound to the sheet and its metadata. Review again if either has changed.
3. Import the approved cells. Matching reruns are harmless. A conflicting ID, altered label or duplicate painting stops the import.

```sh
node tools/museum-batch.mjs apply sources/studio/scorpion-study sources/studio/scorpion-study/review.json
node tools/museum-batch.mjs status sources/studio/scorpion-study
node tools/museum-batch.mjs remaining sources/studio/scorpion-study > sources/studio/remaining.tsv
```

The final command exports only uncovered IDs, including withheld cells, together with their original notes and sources. If the file has rows, refine those notes and pass it to `plan` with **a new directory**. This preserves earlier sheets for comparison. For many imports use `apply ... --defer`, then run the rebuild below once. Eon labels the standard painting imports as AI illustrations. Other media need an explicit provenance and license entry before being published.

## Extend an open collection

The [verified collection manifests](../assets/museum/albums/) and the WebP packs are already in Git. Only run the network steps to refresh or verify source art. Check upstream reuse terms and attribution before adding a new collection. The following commands download the pinned bird collection and cache eligible marine and Arcadia illustrations. Allow space for the full bird repository.

```sh
mkdir -p sources/studio
git clone https://github.com/alchaincyf/huashu-bird-sticker.git sources/studio/huashu
git -C sources/studio/huashu checkout --detach a425bee367d725fca97bf81b0dd25856dc1774cb
node tools/museum-fetch.mjs arcadia sources/studio/arcadia
node tools/museum-fetch.mjs sea sources/studio/sea
```

The fetcher reuses the local catalog and files. It requests at most one file per second from each source. Append a positive integer to limit new downloads. To evaluate a new catalog revision, use a fresh cache directory and compare the reports before publishing.

```sh
node tools/museum-import.mjs bird sources/studio/huashu --check
node tools/museum-import.mjs arcadia sources/studio/arcadia --check
node tools/museum-import.mjs sea sources/studio/sea --check
```

Use `--preview` to count eligible records and files. Use `--extend` to add available new plates while retaining the existing encoded artwork. Without a flag the tool rebuilds the collection and refuses to drop a published ID. Review `sources/<collection>-import.json` for skipped records and rejected images. Changes to published metadata need review. A successful import establishes a name match and file integrity. It cannot certify every depicted feature.

The matcher requires a unique species ID in the appropriate branch. It can remove a parenthesized subgenus from a marine name. It never guesses from a common name or silently truncates a subspecies. Alternate binomials require a separate [name table](../assets/museum/album-names.tsv). To review potential additions, extract `names.dmp` from [NCBI taxdump](https://ftp.ncbi.nlm.nih.gov/pub/taxonomy/) into `sources/studio/ncbi/` and compare the generated candidates.

```sh
node tools/museum-synonyms.mjs sources/studio/ncbi/names.dmp sources/studio > sources/studio/name-review.tsv
git diff --no-index assets/museum/album-names.tsv sources/studio/name-review.tsv
```

The join checks for a single documented synonym, compatible epithets and the correct branch. Bird name changes must retain their family and taxon concept. Inspect changes before updating the table and re-running the fetch and import. The curation record for alternate names is distinct from [reviewed synonyms within Eon](../assets/museum/synonyms.tsv).

## Rebuild and publish

```sh
node tools/museum-index.mjs
node tools/portrait-audit.mjs --write
node tools/portrait-audit.mjs
node tools/museum-batch-test.mjs
node tools/package.mjs
node tools/pages.mjs
node tools/pages-audit.mjs
```

Inspect `portrait-coverage.json` and run the [browser checks](portraits.md#verify-offline-and-on-pages) with Playwright Chromium. The static build serves individual images on demand. The split offline version reads local packs. The standalone HTML embeds the collection for use without the other files.

Commit approved images, the associated manifests, any source credits, `museum-index.js` and `portrait-coverage.json` together. Keep raw sources, review files, renderer binaries and generated site builds out of Git. The existing Pages workflow checks releases pushed to `main`. The batch tools only run when invoked and never publish on their own.
