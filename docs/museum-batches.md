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
node tools/museum-batch.mjs survey 8487
mkdir -p sources/studio
node tools/museum-batch.mjs gaps 6855 --limit 16 > sources/studio/scorpions.tsv
```

In the pufferfish family, 191 dedicated paintings and 12 reviewed name links account for all 203 two-part names in this snapshot. The other 83 records include provisional identifications and hybrids. The scorpion survey also shows how many names still use a genus or family example. The report counts dedicated plates and name links only among standard two-part names.

In the tortoise family, 69 plates and two reviewed links cover all 71 two-part names. A name in the catalog can be a synonym or a disputed form. Consult the references before treating a pair of records as distinct species. The [portrait audit](../tools/portrait-audit.mjs) checks coverage of both families. The [web audit](../tools/pages-audit.mjs) checks that each linked name can reach both the requested record and the plate owner.

### How close are the reptile examples?

The [audit report](../portrait-coverage.json) counts each standard two-part name once per row. The first row includes snakes. A family example is a named relative, and the species can differ in size, markings and anatomy.

| Group | Own plate | Reviewed name link | Genus example | Family example | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lizards, snakes and tuatara | 204 | 1 | 3,121 | 8,783 | 12,109 |
| Snakes alone | 113 | 0 | 911 | 3,152 | 4,176 |
| Turtles | 100 | 2 | 109 | 183 | 394 |
| Crocodilians | 28 | 0 | 0 | 0 | 28 |

When the catalog has no family rank for a branch, the audit requires a shared genus. A [reviewed name link](portraits.md) has its own checks. Historical reconstructions such as the [Round Island burrowing boa](https://chrischuck.github.io/eon/?view=museum&filter=1542753) cannot supply a comparison for a living relative.

### Prepare the list

The `gaps` command writes an editable list. Comments identify each species, its family where available and the level of the current comparison. Add `--common` to limit the list to species with a common name in the local taxonomy. Omit `--limit` for all eligible names. An empty file means no gaps matched. Exporting a list does not reserve work.

Check the species and add distinguishing features and references in the third and fourth columns before preparing a batch. Use a fresh folder for a reviewed list.

```sh
node tools/museum-batch.mjs plan sources/studio/scorpion-drawings --input sources/studio/scorpions.tsv --branch 6855 --grid 4
```

## Prioritize missing groups

To bring a closer illustration to as many records as possible, start with the largest animal families still missing a plate. You can also choose a different rank and branch, such as mammal genera.

```sh
mkdir -p sources/studio
node tools/museum-batch.mjs priorities 33208 --limit 9 > sources/studio/animal-families.tsv
node tools/museum-batch.mjs priorities 40674 --rank genus --common --limit 12
node tools/museum-batch.mjs priorities 33208 --rank family-or-genus --limit 36
```

Each comment gives the proposed species, group, number of records in the selected branch and source of the species’ own geographic evidence. The counts include provisional records that could use the closer example. Use `--rank order`, `--rank family` (default) or `--rank genus` for a single rank. By default the command lists up to 25 groups.

Use `--rank family-or-genus` to include species whose catalog lineage skips the family rank. For example, the Australian bass sits in *Percalates* with no ranked family in this snapshot. This option checks its genus. Species with a ranked family still count toward their family. The output labels the rank actually used.

The planner skips groups that already have a plate. It proposes one two-part name per group with its own geographic record in Eon. It prefers evidence beyond a sequence archive locality, then species with a common name. A lower taxon ID breaks ties. Use `--common` to require a common name. A recorded locality alone cannot establish a native range or verify an illustration.

Check the identity, life stage and diagnostic features against independent references. You can replace any suggested species. Add the traits and reference URL in the third and fourth columns and pass the list to `plan`.

```sh
node tools/museum-batch.mjs plan sources/studio/animal-art --input sources/studio/animal-families.tsv --branch 33208 --grid 3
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
| 4 | Reference for the reviewer. Use a public HTTPS link when publishing a field note. |
| 5 | Optional field note of up to 300 characters in your own words. This makes the reference visible in Eon. |
| 6 | Optional label for the specimen described in the note, such as `Adult male`, `Nymph` or `Leafy shoot`. Use 2–22 letters, spaces or hyphens and start with a capital letter. |

Keep drawing instructions in column 3. They stay in the work order. Use column 5 for the features a visitor can actually see and check against the source. A source by itself stays with the reviewer. To skip a column, leave it empty between tabs.

For example, the Alabama stripetail plate shows a nymph. Its field note explains the wing pads, and the link goes to the relevant page of the [North Carolina stonefly guide](https://www.deq.nc.gov/water-quality/environmental-sciences/bau/benthos-reference/nc-isoperla-nymphs-photoid-sbeaty2015/download#page=12). You can [see the result in the museum](https://chrischuck.github.io/eon/?view=museum&filter=202362).

Specify sex, age, color form or view when useful. Use `--note` for instructions shared by the sheet. The maximum grid side is six. A short final batch splits into smaller squares so every position has a subject. The planner reserves more species each time it runs. Use the same directory to continue an existing series.

## Render and inspect the drawings

Place a square transparent PNG called `atlas.png` beside each prompt, with the cells in reading order. Leave clear gutters around entire bodies. Each cell needs at least 192 pixels per side. Illustrators can work by hand or use the prompt with their chosen model.

For unattended rendering, supply a **trusted local executable**. The repository supplies the queue and importer. It does not include model weights or subscribe to a generation service. The executable receives the prompt as UTF-8 on standard input and writes one RGBA PNG to standard output. Send logs to standard error. `EON_PLAN` contains the absolute path to the JSON request and `EON_GRID` the number of columns. Keep output within 64 MiB and 8,192 pixels per side. The executable runs directly, without a shell. Existing valid sheets are retained on resume.

```sh
node tools/museum-batch.mjs render sources/studio/scorpion-study --renderer /absolute/path/to/renderer
node tools/museum-batch.mjs review sources/studio/scorpion-study
```

You can also pass `--renderer` to `plan` to run planning, rendering and review preparation together. A supplied PNG skips the rendering step. The review step needs no network. It extracts individual subjects and shows the encoded WebP on the same dark background as the museum. With Playwright installed locally, run `node tools/museum-batch-test.mjs --browser` to check review, zoom and saved selections on both phone and laptop screens.

The packer tests the final image against the same transparency rules as the published site. Clear margins can hide a paper rectangle, a diffuse white glow around a specimen or a milky patch between stems. The reviewer disables cells that fail the check and keeps the others available. If a cell reports `White haze`, inspect the original at full size on navy and replace the affected painting. A global color cutoff can also erase pale petals and wing veins. A direct import without a review file rejects the sheet before writing any plates. White scales, fur and feathers can stay opaque.

Check glassy insect wings against the navy mount. For an opaque wash on a clear membrane, `clearWingSheets` in [the packer](../tools/pack-museum.mjs) records a reviewed sheet’s SHA-256 and one limit per cell in reading order. Zero leaves a cell unchanged. One lets the pale membrane show the mount out to the edge. A smaller positive value stops the adjustment at that distance from the body axis, measured as a fraction of the full wingspan. Keep bands and opaque tips outside that area. Use `end` for long wings and, only where the forewings meet behind the abdomen, `tail` to narrow the protected central strip as the abdomen ends. These positions run from zero at the head of the image to one at the bottom. Review the resulting WebP before approval. A different source file gets no adjustment until reviewed.

Automatic planning groups beetles, true flies, Hymenoptera and Lepidoptera by order. A supplied list retains its row order. The prompt includes a suggested pose and anatomical details alongside your species notes. Check the published descriptions for the life stage and sex you chose, especially in groups with wingless females.

1. Open `review.html` in the working directory. Open a painting and choose **Zoom 2×** to inspect its edges. Close the viewer and use the checkbox to approve the painting. Compare it with the taxon, references and diagnostic features. Check appendage counts, edge fragments and transparency. Leave every doubtful crop unchecked.
2. Choose **Save review**. Put the downloaded `review.json` beside `review.html`. Each selection covers the artwork, note, specimen label and source shown on the review card. Review the sheet again if any of them change.
3. Import the approved cells. The importer writes only approved artwork and accompanying notes. Matching reruns are harmless. A conflicting ID, published note, altered label or duplicate painting stops the import.

```sh
node tools/museum-batch.mjs apply sources/studio/scorpion-study sources/studio/scorpion-study/review.json
node tools/museum-batch.mjs status sources/studio/scorpion-study
node tools/museum-batch.mjs remaining sources/studio/scorpion-study > sources/studio/remaining.tsv
```

The final command exports only uncovered IDs, including withheld cells, together with their drawing instructions, references, field notes and specimen labels. If the file has rows, refine those notes and pass it to `plan` with **a new directory**. This preserves earlier sheets for comparison. For many imports use `apply ... --defer`, then run the rebuild below once. Eon labels the standard painting imports as AI illustrations. Other media need an explicit provenance and license entry before being published.

## Extend an open collection

The [verified collection manifests](../assets/museum/albums/) and the WebP packs are already in Git. Only run the network steps to refresh or verify source art. Check upstream reuse terms and attribution before adding a new collection. The following commands download the pinned bird collection and cache eligible marine and Arcadia illustrations. Allow space for the full bird repository.

```sh
mkdir -p sources/studio
git clone https://github.com/alchaincyf/huashu-bird-sticker.git sources/studio/huashu
git -C sources/studio/huashu checkout --detach a425bee367d725fca97bf81b0dd25856dc1774cb
node tools/museum-fetch.mjs arcadia sources/studio/arcadia
node tools/museum-fetch.mjs sea sources/studio/sea-detail
```

The fetcher reuses the local catalog and files. It requests at most one file per second from each source. Append a positive integer to limit new downloads. To evaluate a new catalog revision, use a fresh cache directory and compare the reports before publishing.

```sh
node tools/museum-import.mjs bird sources/studio/huashu --check
node tools/museum-import.mjs arcadia sources/studio/arcadia --check
node tools/museum-import.mjs sea sources/studio/sea-detail --check
```

Use `--preview` to count eligible records and files. Use `--extend` to add available new plates while retaining the existing encoded artwork. Without a flag the tool rebuilds the collection and refuses to drop a published ID. Review `sources/<collection>-import.json` for skipped records and rejected images. Changes to published metadata need review. A successful import establishes a name match and file integrity. It cannot certify every depicted feature.

The matcher requires a unique species ID in the appropriate branch. It can remove a parenthesized subgenus from a marine name. It never guesses from a common name or silently truncates a subspecies. Alternate binomials require a separate [name table](../assets/museum/album-names.tsv). To review potential additions, extract `names.dmp` from [NCBI taxdump](https://ftp.ncbi.nlm.nih.gov/pub/taxonomy/) into `sources/studio/ncbi/` and compare the generated candidates.

```sh
node tools/museum-synonyms.mjs sources/studio/ncbi/names.dmp sources/studio > sources/studio/name-review.tsv
git diff --no-index assets/museum/album-names.tsv sources/studio/name-review.tsv
```

This NCBI join checks for a single documented synonym, compatible epithets and the correct branch. The few reviewed exceptions to the epithet check require an exact match on both names and the NCBI ID. Bird name changes in this step must retain their family and taxon concept. Inspect changes before updating the table and re-running the fetch and import. The curation record for alternate names is distinct from [reviewed synonyms within Eon](../assets/museum/synonyms.tsv).

## Review transparent artwork

Every plate shares the same dark background in the gallery and the timeline. For scans, [the importer](../tools/museum-matte.mjs) estimates the paper color across the page, removes binding shadows and scale bars, and selects the main connected figure. It retains light details inside the subject, adjusts contrast and centers the artwork with a transparent margin. The original scan stays in the build cache. The library or Commons credit opens the unaltered source.

For Bird Album, the importer measures distance from the outer edge of the original sticker and follows connected white ink into small gaps. The importer leaves enclosed whites alone unless a reviewer has identified a specific gap between toes, feathers or other parts of the drawing. It trims empty margins on the birds and the Arcadia Science illustrations before fitting each subject to a 320-pixel square. A few transparent exports can still carry the faint outline of a drawing canvas. The Arcadia importer removes an outline only when it covers all four edges and a clear gap separates it from the specimen. The release check inspects the translucent margin of every plate, including after WebP compression. Changes to the source dimensions require a new review.

For Sea Album, use a fresh cache for the 900-pixel exports. The importer fits each silhouette inside a 576-pixel square. Soft lighting follows the contour of the existing illustration, with the same light direction as the Eon paintings. It leaves the opacity of the fitted figure unchanged, including translucent fins. This is a display effect. It supplies no additional information about anatomy. The lighting is computed once during import, so phones and laptops load ordinary transparent WebP files.

Check thin stems, pale petals, roots, fins, legs, adjacent figures and the space around each specimen. Set a review region in the importer when the page layout demands one. Use `--refresh` with the species IDs to replace individual cutouts, or rebuild the affected collection without `--extend`. Use `--check` to verify the bytes. The [Pages audit](../tools/pages-audit.mjs) decodes every gallery asset and rejects blank plates, opaque backgrounds and rectangular backings inside transparent margins.

### Check similar illustrations

When a print import finds unusually similar figures, it stops before replacing the album. Open the local `index.html` named in the error to compare all flagged pairs on the museum background. The accompanying `pairs.json` records the species IDs, source figures and hashes of the exact WebP files.

Check the labels and markings on the original sheets. If the same drawing appears twice, correct the source selection. For genuinely different drawings, record each scientific name and hash under the same new group number in [the reviewed pairs](../tools/museum-similar.tsv). Keep unrelated pairs in separate groups. Changing a drawing or its name invalidates that review. Rerun the import and the site audit.

### Check enclosed gaps in Bird Album

The [bird review tool](../tools/museum-bird-review.mjs) works on the pinned local checkout. It shows each proposed change at the right of the original detail on the same dark ground as the museum. Omit the IDs to check all of Bird Album.

```sh
node tools/museum-bird-review.mjs sources/studio/huashu sources/studio/bird-details 681203 37039
```

Check the whole bird alongside the enlarged details. The western parotia has thin head wires with open spaces between them. The white bars on a loon's back are plumage. Keep natural markings and any uncertain areas intact.

Each row of `draft.tsv` contains the taxon ID, a SHA-256 digest of the resized RGBA pixels after outer border removal, and one tab-separated field per candidate. The five numbers in each field give the left, top, right and bottom pixel coordinates and the number of pixels in the region. Match the field to the caption under its pair. Keep only approved fields, remove rows with no approvals, and merge by increasing taxon ID into [the review table](../tools/bird-openings.tsv). The draft never edits the album. The importer checks the digest and each region before changing opacity. Rebuild Bird Album without `--extend` for edits to existing plates, then repeat with `--check`.

### Find small pieces of paper

A torn edge or an unpainted gap can cling to a flower even when all four corners are transparent. Run the [paper review](../tools/museum-paper-review.mjs) on the packaged illustrations. It needs the checked-in albums and Sharp. No download or raw scan is required.

```sh
node tools/museum-paper-review.mjs sources/studio/paper-review
node tools/museum-paper-review.mjs sources/studio/closer-look --min-score=20 commons
```

The first command checks the five scanned collections. The second takes a closer look at one collection by lowering the default score of 40. Open `paper-review.json` in the output directory to find the current sheets. Each pair shows the full painting and a close-up of the highest-scoring patch on the same dark mount. Positions go from left to right and start at 1. The report gives the species ID, source, image hash and pixel bounds in the decoded WebP.

Compare the close-up with the source before editing. The tool ranks pale, flat areas at a transparent edge. Pale petals, scales and mushroom stems can score highly too. It never changes artwork. An empty list still calls for a visual check for missing details, broken stems and stray studies.

The importer also lists new or refreshed candidates in `paperReview` in the collection report under `sources/`. Correct any cutout in the source-specific settings, refresh the affected IDs, then compare the gallery card and zoom view. Keep the proof sheets in `sources/` so they stay out of the app download.

### Check gaps in the original timeline sheets

White can remain between an octopus’s arms or a plant’s branches even when the outer margin is transparent. The [sheet review](../tools/museum-sheet-review.mjs) checks all 280 original tiles. Run it from the project root with the same Node dependencies as the gallery.

```sh
dir=sources/studio/sheet-review
node tools/museum-sheet-review.mjs "$dir"
```

Each pair in `review-*.png` shows the current tile on the left and a proposed cutout on the right. Check the whole animal or plant, including wings, white petals and reflections. Compare the area between the [puffin’s feet](https://chrischuck.github.io/eon/?view=museum&filter=28701) with the white feathers on its chest.

Copy `draft.json` to `approvals.json` in the same folder. The `regions` array gives the left, top, right and bottom pixel coordinates inside the tile, followed by the area in pixels. Put the zero-based indices of confirmed background areas in that tile’s `accept` array. For example, `[0, 2]` clears the first and third regions and leaves the second alone. Leave uncertain areas unselected. Applying a review checks the source pixels and proposed regions before writing any sheets.

```sh
node tools/museum-sheet-review.mjs "$dir" --apply "$dir/approvals.json"
node tools/geometry.mjs
node tools/package.mjs
node tools/pages.mjs
node tools/pages-audit.mjs
```

Commit the changed sheets with `portrait-geometry.js` so the relief follows the cutout. The Pages audit checks the compressed tiles for enclosed patches of flat white. This includes earlier forms that have no gallery entry. All detection and cleanup runs during preparation, with no added work on the visitor’s device.

### Check for a diffuse glow

Run `node tools/museum-sheet-review.mjs sources/studio/glow --glow` for a separate set of before-and-after pairs. The preview reduces the opacity of faint pixels below the threshold used for 3D relief. Check the silhouette at full size, especially the ends of feelers, hair and fins. Transparent structures can trigger a review even when they are correctly drawn.

Copy the new draft, set `"accept": [0]` only on the individual tiles to clean and leave the other arrays empty. Run the apply and build commands above with `dir=sources/studio/glow`. The tool checks the original and proposed pixels against the review before saving. If the published-image checks still report haze, inspect the source and replace the defective drawing.

### Keep drawings inside their frames

A tail or a few strands of hair can spill into the next cell of a timeline sheet. Run `node tools/museum-sheet-review.mjs sources/studio/seams --seams` to compare the crops on navy. The tool locates one main drawing per cell on the original sheet. It moves whole pixels only where the drawing needs more room. It refuses merged drawings and subjects that cannot fit.

Inspect both sides of each boundary. To accept a sheet, copy its draft to `approvals.json` and set `"accept": [0]` on **every flagged cell of that sheet**. A partial change could duplicate or lose part of a subject. Run the apply and build steps above with `dir=sources/studio/seams`. Rebuild the relief with `node tools/geometry.mjs` before packaging. The Pages audit checks the margins of all delivered timeline images.

## Check Smithsonian watercolors

[Mary Vaux Walcott’s watercolors](https://chrischuck.github.io/eon/?view=museum&filter=Smithsonian) come from the [Smithsonian American Art Museum](https://americanart.si.edu/collections/search/artwork/?id=25879), gift of the artist. Both the catalog entry and the image must carry CC0. The [reader](../tools/museum-walcott.py) checks the accession number, artist, medium, rights and image version in the [Smithsonian Open Access export](https://github.com/Smithsonian/OpenAccess). It accepts one botanical subject whose scientific name is present in both the title and subject index. It rejects mixed studies and hybrids.

Use the WCVP v16 and USDA archives described below. Fetching is optional after the local cache has been populated.

```sh
dir=sources/studio/walcott
python3 tools/museum-walcott.py sources/studio/saam "$dir" \
  --kew sources/wcvp.zip --usda sources/studio/flora/usda.zip --fetch
node tools/museum-fetch.mjs walcott "$dir"
node tools/museum-import.mjs walcott "$dir" --preview
node tools/museum-import.mjs walcott "$dir" --check
```

Match the printed name to a single accepted species in Kew and the same genus and family in the local taxonomy. A homotypic synonym shares its nomenclatural type with the accepted name. For those labels the plate retains both Kew identifiers. A unique USDA match can supply the display name. For example, search for [*Castalia odorata*](https://chrischuck.github.io/eon/?view=museum&filter=Castalia%20odorata) or [*Nymphaea odorata*](https://chrischuck.github.io/eon/?view=museum&filter=Nymphaea%20odorata) to find the same waterlily.

When more than one author published the same binomial, check the scientific name and author in [*North American Wild Flowers*](https://www.si.edu/object/siris_sil_30718). Walcott names Linnaeus in her [loblolly pine account](https://archive.org/details/NorthAmericanwiVWalc/page/n30/mode/1up). That distinguishes *Pinus taeda* L. from *Pinus taeda* Blanco. Each row in the [label review](../tools/walcott-labels.tsv) binds a single Smithsonian accession to a numbered plate, the zero-based page of the description in the scan, the printed species and authority, the corresponding author abbreviation in WCVP and the printed name’s Kew key. The author check applies only to that object. A changed author or key stops the import.

The accounts in the five volumes appear separately from the paintings. To verify the linked pages, download the public DjVu XML text from Internet Archive and add `--books "$books"` to the Python command above. The check handles the three extra entries in volume I and the two-page account of box huckleberry in volume III. The browser loads a book only when the reader follows the link.

```sh
books=sources/studio/walcott-books
mkdir -p "$books"
for volume in I II III IV V
do
  book="NorthAmericanwi${volume}Walc"
  file="${book}_djvu.xml"
  curl -fLsS "https://archive.org/download/$book/$file" -o "$books/$file"
done
```

A shared title and topic can still describe the wrong plant. The [puccoon catalog entry](https://americanart.si.edu/artwork/puccoon-lithospermum-ruderale-26234) has a painting with rounded leaflets. The [Burke Herbarium account](https://burkeherbarium.org/imagecollection/taxon.php?Taxon=Lithospermum+ruderale) describes narrow leaves. The [review list](../tools/museum-walcott.mjs) keeps that sheet out of the collection pending stronger evidence.

Compare the original sheet with its transparent cutout at both thumbnail and full size. Pay particular attention to faint petals, gold rules, handwritten signatures and pale washes. Add reviewed adjustments in [museum-regions.mjs](../tools/museum-regions.mjs) or [museum-outlines.mjs](../tools/museum-outlines.mjs). Keep the artist’s original colors and markings inside the plant. Where a painting runs to all four sides, select a complete visible detail such as the pollen cones of longleaf pine.

For small gaps between leaves, compare the source with the mask on a dark mount. Run the review on the full collection by omitting the species IDs.

```sh
node tools/museum-watercolor-review.mjs sources/studio/walcott sources/studio/review/walcott --min=90 59490 97421
```

The box on the left marks one light area inside the plant. The right shows the same detail after masking. The report includes areas filled as light pigment above the minimum size in pixels and every approved opening. Inspect the complete painting too. A box can contain both petals and paper.

In [walcott-masks.tsv](../tools/walcott-masks.tsv), keep rows in species ID order. The first four tab-separated fields are the ID, image slug, mode and optional pigment settings. Use `preserve` for individual openings only, `soft` for a faint rim, `edge` to remove a stronger rim or `foliage` for fine strokes such as pine needles. Use a dash for no settings. For foliage or a region inside an edge treatment, give the pigment span and normalized left, top, right and bottom bounds, separated by commas. Keep light petals outside that region. Each remaining tab-separated field is one confirmed gap key from `gaps.json`. It records the first pixel in scan order (x, y) and the area. The import stops if a reviewed opening moves or changes size.

After review, append a line to [walcott-reviewed.tsv](../tools/walcott-reviewed.tsv) with the local species ID, the object number followed by the image version and artwork ID separated by hyphens, and the SHA-256 of the source JPEG. Separate the three columns with tabs. The [importer](../tools/museum-import.mjs) checks the original bytes before making a WebP. Use `--extend` to add reviewed specimens. Rerun the full import and `--check` after any mask change. Confirm the artist credit and original scan link in the viewer. The public site serves only the local cutouts.

### Separate the paper between leaves

White paper often survives between crossing stems, roots or needles. You can review *Flora Danica*, *Flora Batava*, *Les Liliacées* and the botanical plates from Wikimedia Commons. White petals and seed heads can look identical to that paper. Check the original source before changing its transparency.

```sh
node tools/museum-engraving-review.mjs flora sources/studio/flora sources/studio/review/prints 25629 39862
node tools/museum-engraving-review.mjs flora sources/studio/flora sources/studio/review/campion --min=5 --protect=0,0,100,39 39862
```

Add `--mark` to color every proposed opening pink in the left scan. Zoom in on the marks to check that each one falls between stems, petals or leaflets. Use `--protect` to preserve pale petals, fruit and cut stems. The marks appear only in the review image. They leave both cutouts and the draft decisions unchanged.

```sh
node tools/museum-engraving-review.mjs commons sources/studio/commons sources/studio/review/blanco --mark 3866 102211
```

When changing an outline or removing a printed caption, add `--compare` to put the currently packaged illustration in the middle. The new proposal uses the same sizing as the importer. This lets you inspect changes against the last accepted mount and refresh the list of openings even when a contour has shifted. Rerun without `--compare` after updating the approved rows to verify them.

```sh
node tools/museum-engraving-review.mjs batava sources/studio/batava sources/studio/review/rose --compare 74630 54855
node tools/museum-engraving-review.mjs commons sources/studio/commons sources/studio/review/cane --compare 4547
```

The Commons command reads the cached plant scan for each species. It uses the published record to find the exact page or the higher-resolution Curtis or Bateman scan. Keep animal figures on shared pages in their own crop review process.

By default each private proof shows the source, the cutout with enclosed pale areas filled, then the proposed cutout on navy. The command uses the existing review when available. By default a new proposal opens enclosed patches of five or more pixels. Supplying `--min` or `--protect` starts a new proposal. Use `--min` to change the minimum area and repeat `--protect` to protect several parts of the picture. Each rectangle uses percentages of the source scan in left, top, right, bottom order. Any overlap preserves the entire patch unless you explicitly select it by its first pixel and area. The example protects the flowers in the upper 39% of the moss campion print while revealing the gaps in the foliage below.

Use `--details` to inspect the pale areas that remain filled. It makes numbered sheets with the source detail on the left and the same section of the cutout on navy on the right. Each label gives the local taxon ID, the first pixel in scan order and the area in pixels. With `--list` you get only the table and the usual full proofs. If a plate has no earlier review, these options initially protect the whole illustration.

```sh
review=sources/studio/review/closeups
node tools/museum-engraving-review.mjs commons sources/studio/commons "$review" --details --compare 3983 28542 141545
```

For one confirmed gap inside a protected rectangle, pass `--pin=X,Y,AREA` with a single taxon ID. To review many together, copy just the matching rows from `retained.tsv` into `approved.tsv`. Keep all four tab-separated fields in each row, including the scan width and height. Inspect the marked scans and both cutouts before accepting a change. Retained areas include flowers, seeds and highlights.

```sh
node tools/museum-engraving-review.mjs commons sources/studio/commons "$review/proposal" --compare --mark --pins="$review/approved.tsv"
```

A pin opens exactly one enclosed area, even if the surrounding petals are protected. A missing or duplicated pin stops the import. A fresh `--min` or `--protect` proposal starts over without the previous pins.

For Edwards’s *Botanical Register*, check pale flowers and gaps between stems separately. The importer restores partially transparent ink surrounded by solid pigment. A transparent pixel or a route to the edge keeps a gap open. For example, compare the white flowers of *Deutzia corymbosa* with the pale pink petals of *Passiflora pinnatistipula* on navy.

```sh
node tools/museum-engraving-review.mjs commons sources/studio/commons sources/studio/review/petals --compare 984477 1510925
```

Compare the stems and leaf tips at full size. Copy only approved rows from `draft.tsv` into the [engraving reviews](../tools/engraving-gaps.tsv), sorted by numeric species ID. Each row records the taxon, collection, plate, scan fingerprint, minimum area, number and area of openings, a fingerprint of their positions and sizes, and optional protected rectangles and `+X,Y,AREA` pins. A changed scan or set of openings stops the import. The browser loads only the finished transparent plate.

```sh
node tools/museum-import.mjs flora sources/studio/flora --refresh 39862
node tools/museum-import.mjs flora sources/studio/flora --check
```

## Check Flora Danica

The [Royal Danish Library](https://loar.kb.dk/handle/1902/49102) supplies an index and scans of 3,240 engraved plates. Start with the original [WCVP 16 archive](https://doi.org/10.34885/egs6-cp24) in `sources/wcvp.zip` and the matching NCBI `names.dmp` from the taxonomy build. These commands download public data at build time.

```sh
dir=sources/studio/flora
mkdir -p "$dir"
curl --fail --location https://hosted-datasets.gbif.org/datasets/usda.zip --output "$dir/usda.zip"
python3 tools/museum-flora.py "$dir" --kew sources/wcvp.zip --usda "$dir/usda.zip" --ncbi sources/studio/ncbi/names.dmp --fetch
node tools/museum-import.mjs flora "$dir" --preview
node tools/museum-fetch.mjs flora "$dir"
node tools/museum-import.mjs flora "$dir" --check
```

The [metadata reader](../tools/museum-flora.py) validates the catalog and extracts the relevant Kew names, NCBI authorities and USDA common names. Omit `--fetch` when repeating the preparation offline with a cached index. The [matcher](../tools/museum-flora.mjs) keeps one identified subject per sheet. It rejects ambiguous names, hybrids, unresolved conflicts and plates that would replace an existing illustration.

| Method in [records.tsv](../assets/museum/albums/flora/records.tsv) | Evidence required |
| --- | --- |
| `family` | A unique plant binomial in the same family, with checks for conflicting authorities |
| `classification` | The printed family differs. The author matches an accepted Kew name in the catalog family. |
| `homotypic` | Kew links the cited binomial to the accepted name through the same nomenclatural type. |
| `subspecies` | Kew lists the subspecies under the accepted parent. |
| `autonym` or `variety` | A repeated epithet with no second author, an accepted parent with matching author and no conflicting treatment |
| `nomenclator` | The library quotes Lange’s name. Its authors match the unique NCBI authority within the corresponding biological group. |

For a new release, review the plates, source identifications and any differences against the [manifest](../assets/museum/albums/flora/manifest.tsv). Run `node tools/museum-import.mjs flora "$dir" --extend` to add eligible sheets. Run `--check` again and rebuild below. The gallery shows the main specimen and links to the original page. Each variety or subspecies illustrates its parent species and retains the finer identification in the credit.

Check the isolated plant against the full scan on a dark mount. The importer looks for one thin printed ruler near an edge. A red root or [poppy petal](https://chrischuck.github.io/eon/?view=museum&filter=33128) can also run along a margin. Check for clipped tissue as well as leftover printing. The pale areas flagged for review can be part of the flower itself. For the [white waterlily](https://chrischuck.github.io/eon/?view=museum&filter=34301), the [outline](../tools/museum-outlines.mjs) follows the tips of the petals and keeps the fine shading inside. Check the gaps between the petals separately.

## Check Flora Batava

The [National Library of the Netherlands](https://www.kb.nl/ontdekken-bewonderen/topstukken/flora-batava-bladerboeken/index-op-huidige-botanische-naam) indexes the botanical names. [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Flora_Batava,_Netherlands) supplies public-domain scans. These commands use the Kew, USDA and NCBI files from the previous section. Omit `--fetch` to reuse the cached file records.

```sh
dir=sources/studio/batava
python3 tools/museum-batava.py "$dir" --fetch --kew sources/wcvp.zip --usda sources/studio/flora/usda.zip --ncbi sources/studio/ncbi/names.dmp
node tools/museum-import.mjs batava "$dir" --preview
node tools/museum-fetch.mjs batava "$dir"
node tools/museum-import.mjs batava "$dir" --check
```

The [reader](../tools/museum-batava.py) checked 1,623 Commons file records in volume categories 1–21 against 2,400 library links. It requires an unambiguous page in the same volume and a public-domain statement on the individual file. The [matcher](../tools/museum-batava.mjs) excludes species with existing plates. For vascular plants, the library name, current caption and accepted Kew species must agree with the local family. An earlier title needs a synonym based on the same type, also cited in the caption. Other groups require a matching NCBI author citation. The [evidence table](../assets/museum/albums/batava/records.tsv) keeps the indexed name, older title, family, method, verification key, USDA symbol if used, and caption name.

Review each full scan alongside the extracted specimen. The source identifier encodes the Commons page ID, year, volume number and library page number in that order. Use `node tools/museum-import.mjs batava "$dir" --extend` to add verified plates, repeat the check and rebuild below.

## Check Redouté’s Les Liliacées

The [review ledger](../tools/lilies-reviewed.tsv) identifies each scan, species, printed name, Kew records, image width and two digests. The numbered volumes contain public-domain originals. Files ending in `-lilies-enhanced` use the Rawpixel edition. Credit Rawpixel and Redouté, describe changes and share each adapted Rawpixel cutout under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Keep these editions in the separate `lilies` album so each [source and license](redoute-credits.md) follows its plate.

```sh
dir=sources/studio/lilies
python3 tools/museum-lilies.py sources/studio/commons-meta "$dir" --kew sources/wcvp.zip --fetch
node tools/museum-fetch.mjs lilies "$dir"
node tools/museum-import.mjs lilies "$dir" --preview
node tools/museum-import.mjs lilies "$dir" --check
```

Omit `--fetch` for cached metadata. Read the original captions and compare the cutouts on the dark mount. Check the paper between petals, white flowers, roots and leaf tips. Hold back uncertain names or clipped scans. For approved additions run `node tools/museum-import.mjs lilies "$dir" --extend` and refresh the per-file notices before rebuilding.

```sh
node --input-type=module -e "import {lilyCredits} from './tools/museum-lilies.mjs';process.stdout.write(lilyCredits())" > docs/redoute-credits.md
```

## Review botanical plates from Curtis, Bateman, Thomé and The Orchid Album

Use the [botanical review ledger](../tools/magazine-reviewed.tsv) for historical sheets tagged `PD-Art (PD-old-70)` or `PD-Art (PD-old-100)` on Wikimedia Commons. The other two collections use `PD-scan (PD-old-70-expired)` for *The Orchid Album* and both `PD-scan (PD-old-auto-expired)` and `PD-old-100-expired` for Thomé. The importer checks publication details, public-domain status and collection credits. It requires a single accepted Kew record in the same family and genus as the local species. An earlier scientific name in the description must resolve to that record too.

After preparing the Commons metadata and Kew archive described below, use a separate folder for discovery.

```sh
python3 tools/museum-magazine.py sources/studio/commons-meta sources/studio/review --kew sources/wcvp.zip --fetch --review
```

This writes `magazine-candidates.json` without changing published records. Add `--collection curtis`, `--collection bateman`, `--collection thome` or `--collection orchidalbum` to review a single publication. The default checks all four.

For [Thomé’s original plates](https://commons.wikimedia.org/wiki/Category:Thom%C3%A9,_Flora_von_Deutschland_(original)), read the caption and match its figure letter to the plant on the page. [Plate 124](https://commons.wikimedia.org/?curid=9584) has chives on the left and a bulb onion in figure B on the right. Record one subject per sheet in [the figure list](../tools/thome-figures.tsv). Use four tab-separated fields.

1. Combine the Commons page ID, `thome`, the plate number and any figure letter, as in `9584-thome-124-b`.
2. Enter the accepted scientific name from the species category.
3. Transcribe the printed binomial with modern capitalization.
4. Supply its standardized botanical author. On [plate 126](https://commons.wikimedia.org/?curid=9580), the printed name *Allium acutangulum* has several meanings in Kew’s catalog. The attribution to Schrader (`Schrad.`) identifies the synonym of *Allium angulosum*.

The importer checks the original file hash and finds the author’s entry in WCVP. The entry must resolve to the single accepted species in Eon’s family. On a shared sheet, exclude the second plant, letters and numbered studies using [the recorded regions](../tools/museum-regions.mjs). Review the root tips, the narrowest stems and each overlap on navy before adding the scan to the ledger.

For [James Bateman’s orchid plates](https://commons.wikimedia.org/wiki/Category:James_Bateman_-_The_Orchidaceae_of_Mexico_and_Guatemala), the importer checks for an original numbered plate from 1837–1843. Its file title, caption and taxon category must agree. It also checks the illustrator or lithographer credit, the Botanicus page reference and the `PD-Art (PD-old-70)` tag. Inspect the label on the scan before accepting a plate. Pay particular attention to names that have since moved to a different genus.

For [*The Orchid Album*](https://commons.wikimedia.org/wiki/Category:The_Orchid_Album_(1882)), match the year, volume, plate number and Biodiversity Heritage Library credit. Scanned captions may be missing or garbled. The initial review lets you compare the scans and test cutouts. The guide withholds the draft row until you verify the caption.

Read the binomial at the foot of the page. Save one plate number and one printed binomial per line in a tab-separated file without a header. Expand ligatures and lowercase the species epithet. Hold hybrids and uncertain identifications. As an example, [plate 1](https://commons.wikimedia.org/?curid=44094032) reads *Oncidium concolor*, now *Gomesa concolor*.

```sh
python3 tools/museum-magazine.py sources/studio/commons-meta sources/studio/review --kew sources/wcvp.zip --review --collection orchidalbum --captions sources/studio/captions.tsv
```

The second review keeps only the transcribed entries that resolve to the same accepted species in Kew and the local catalog. Skip any variety that cannot be confidently assigned to the species. When a sheet carries a study in gray ink, check that it has been removed without losing any pale petals. The ledger stores both names and Kew keys when they differ, and the importer repeats the check offline.

To cache candidate images and make a local comparison, run

```sh
node tools/museum-fetch.mjs magazine sources/studio/review 8
node tools/museum-magazine-guide.mjs sources/studio/review sources/studio/comparisons
```

The first command retrieves up to eight missing scans. Omit the limit for the full list. The second command works offline. Supply one or more species IDs at the end to compare just those species. Open the new `curtis-…/index.html` to compare the original with distinct cutouts on the museum background. Each option uses the same WebP settings as the importer. Click any image to inspect it at full size. Check possible paper patches, straight edges and folds against the historical sheet.

`drafts.json` records the source digest, proposed settings, output hashes and missing or unreadable files. Different sheets can depict the same species. Pick at most one, check its original title and Kew name, and copy only the approved row and any reviewed settings into the ledger and region file. The guide skips species that already have artwork and never approves a plate. If a setting removes part of the specimen, limit it to the affected region or leave the candidate for later.

Compare a candidate with the original sheet, confirm the identification, and inspect the specimen at high magnification on navy. Check the space between stems, the inside of pale flowers and the tips of leaves. Preserve white tissue. Remove paper, lettering, page edges and detached pencil diagrams. Record any necessary outlines in [museum-regions.mjs](../tools/museum-regions.mjs). Leave uncertain identifications and incomplete cutouts out of the ledger.

If a gray study touches a painted branch, compare the original with the transparent plate. The [reviewed study profiles](../tools/museum-regions.mjs) measure how much the color differs from nearby paper. A profile can cover just the sketch, leaving pale flowers elsewhere untouched. A negative threshold also protects areas of dense neutral shading. Use a precise outline for details that cross the plant. Check the result on navy at full size, especially white blooms, buds, fine stems and leaf tips. These settings apply only during import. For an example, see [Telekia speciosa](https://chrischuck.github.io/eon/?view=museum&filter=56539).

Run `node tools/museum-folds.mjs sources/studio/commons/magazine-*.jpg` on local scans to find possible paper folds. The scan reports the two endpoints, a score and the number of supporting sections. Horizontal candidates use heights at the left and right edges. Vertical candidates use horizontal positions at the top and bottom. Check each line against the source. A stem can also span an entire page. For a confirmed crease, record the resized width, height, both endpoints and the half-width of the damaged strip in the `folds` table. Add `'vertical'` as the sixth field for a vertical crease. For two creases on one sheet, list each measurement separately in a nested array as in [Begonia cathayana](https://chrischuck.github.io/eon/?view=museum&filter=161527). The repair fills only the measured strips where the colors on both sides agree. It preserves opacity, skips contrasting edges and rejects unexpected dimensions. Review the cropped plate again at full size.

The draft row uses the same format as `line(record, digest)` in [museum-magazine.py](../tools/museum-magazine.py). The SHA-256 digest identifies the reviewed scan. Copy the selected `magazine-<page>.<ext>` file from the cache into `sources/studio/commons` if you want to reuse it offline. To rebuild the approved collection alongside the existing Commons sources, run

```sh
python3 tools/museum-magazine.py sources/studio/commons-meta sources/studio/commons --kew sources/wcvp.zip --fetch
node tools/museum-fetch.mjs commons sources/studio/commons
node tools/museum-import.mjs commons sources/studio/commons --check
```

For a correction to a published cutout, run `node tools/museum-import.mjs commons sources/studio/commons --refresh 142311` with the affected species ID or several space-separated IDs. The importer verifies the source and identity, then reuses all other approved artwork. Follow with a full `--check` to confirm independent regeneration.

Use `--extend` in place of `--check` to add new approved plates. Inspect the finished WebP on the museum grid, in the lower-right portrait and in the enlarged view. The scan digest, original Commons file fingerprint and Kew identifiers are checked independently.

## Check public-domain natural history prints

The [Commons reader](../tools/museum-commons.py) checks the artist or volume category, individual file rights, scientific subject category, and a second identification in the title or caption. It requires a unique local binomial in the correct genus and family. A vascular plant must be accepted without conflicting treatments in WCVP 16. A fish must have a matching species and family in FishBase. The [source evidence](../assets/museum/albums/commons/records.tsv) records the taxon ID, Commons page and collection, scientific name, file title, family, evidence type, Kew, FishBase or Catalogue of Life key, optional USDA symbol or checklist ID, rights tag and original file fingerprint.

Start with the local Kew and USDA inputs above and the FishBase tables from the [native waters build](geography.md#prepare-the-local-source-cache). Install PyArrow for the FishBase cross-check. For the Naturalis watercolors and the Amsterdam collection, use the pinned Catalogue of Life Base archive from the same build. Keep the metadata separate from the scans.

```sh
dir=sources/studio/commons
python3 tools/museum-commons.py sources/studio/commons-meta "$dir" \
  --fetch --curtis 146 --kew sources/wcvp.zip --usda sources/studio/flora/usda.zip \
  --fish sources/studio/fish --catalogue sources/studio/geo/col-2026.zip
python3 tools/museum-shells.py sources/studio/commons-meta "$dir" --fetch \
  --catalogue sources/studio/geo/col-2026.zip
python3 tools/museum-insects.py sources/studio/commons-meta "$dir" --fetch \
  --catalogue sources/studio/geo/col-2026.zip
python3 tools/museum-beetles.py sources/studio/commons-meta "$dir" --fetch \
  --catalogue sources/studio/geo/col-2026.zip
python3 tools/museum-seitz.py sources/studio/commons-meta "$dir" --fetch \
  --catalogue sources/studio/geo/col-2026.zip
python3 tools/museum-wings.py sources/studio/commons-meta "$dir" --fetch \
  --catalogue sources/studio/geo/col-2026.zip
python3 tools/museum-bleeker.py sources/studio/commons-meta "$dir" --fetch \
  --catalogue sources/studio/geo/col-2026.zip
python3 tools/museum-fishes.py sources/studio/commons-meta "$dir" --fetch --fish sources/studio/fish
python3 tools/museum-mammals.py sources/studio/commons-meta "$dir" --fetch --mdd sources/MDD.zip
python3 tools/museum-mycology.py sources/studio/commons-meta "$dir" --fetch \
  --catalogue sources/studio/geo/col-2026.zip
node tools/museum-import.mjs commons "$dir" --preview
node tools/museum-fetch.mjs commons "$dir"
node tools/museum-import.mjs commons "$dir" --check
```

The [mammal reader](../tools/museum-mammals.py) looks for individual animals in [John Gould’s *The Mammals of Australia*](https://doi.org/10.5962/bhl.title.112962). Add `--review` to the mammal command to get `mammal-candidates.json`. A candidate needs an unambiguous subject category, the same name in the caption, an Australian distribution in the [Mammal Diversity Database](https://doi.org/10.5281/zenodo.21654811), a matching genus and family in Eon, a public-domain scan and a volume and plate number. The [original index](https://www.biodiversitylibrary.org/page/49738151) identifies the western quoll as plate 51. Its Commons record repeats plate 52 from the northern quoll. The same index puts the yellow-footed antechinus on plate 40. The [northern nail-tailed wallaby](https://www.biodiversitylibrary.org/part/312823) occupies plates 52 and 53 in volume II, with the complete animals on 53. Reserve plate 55 for the crescent nail-tailed wallaby.

Review the original scene at full resolution before adding its `review` line to [mammals-reviewed.tsv](../tools/mammals-reviewed.tsv). Keep one complete figure. Trace a closed path of normalized coordinates under its scan identifier in [museum-outlines.mjs](../tools/museum-outlines.mjs). The importer follows the painted edge and tests the result on a dark background. Check for foliage, other animals, paws joined to ground shadows and missing tail tips. For example, the [black-footed tree rat](https://nt.gov.au/environment/animals/caring-for-wildlife/caring-for-tree-rats) has a white brush at the end of its tail. Keep that white fur when removing the paper. Extinct animals retain their historical map status and can only appear for their own entries.

The [fish reader](../tools/museum-fishes.py) checks [*The Fishes of Porto Rico*](https://commons.wikimedia.org/wiki/Category:The_Fishes_of_Porto_Rico), [*Shore Fishes of the Hawaiian Islands*](https://commons.wikimedia.org/wiki/Category:Shore_Fishes_of_the_Hawaiian_Islands_(1905)) and [*Fishes of Samoa*](https://commons.wikimedia.org/wiki/Category:The_Fishes_of_Samoa_(book)) against the University of Washington’s Freshwater and Marine Image Bank accession, artist record, title, caption and public-domain tag. It checks the subject category against FishBase and the genus and family in Eon. For a historical combination, the [FishBase synonym table](https://data.source.coop/cboettig/fishbase/fb/v26.06/parquet/synonyms.parquet) must point uniquely to the same accepted species. The printed spelling stays in the credit. Misapplied and conflicting names require separate review.

For [*Fische der Südsee*](https://commons.wikimedia.org/wiki/Category:Fische_der_Südsee_(Journal_des_Museum_Godeffroy)), check the caption on the original sheet against the figure letter. On [plate 122](https://commons.wikimedia.org/?curid=11733068), figure B sits at the top and A at the bottom. Record the printed name, accepted species and locator in `SHEETS`. Check for a matching species category and a native record in the Pacific islands. Individual details without a printed number need a matching title, description and species category. Leave the plate number blank for these details. Check the gaps between fins for stray ink from adjoining figures, marginal stamps or separate anatomical studies.

FishBase must also report the species as native or endemic and present in the region covered by that book. The [native waters build](geography.md#prepare-the-local-source-cache) supplies the same country table and validation rules. For the Samoan archipelago, check both Samoa and American Samoa. A name match on its own can be misleading after a species split. For example, the Hawaiian fish once called *Bodianus bilunulatus* is [recognized separately](https://journals.australian.museum/media/Uploads/Journals/18038/1460_complete.pdf#page=76). Keep FMIB 42618 out of the automatic match for *B. bilunulatus*.

Add `--review` to the fish command to write `fish-candidates.json` without changing the published selection. Review the illustration and its locality by hand. Skip monochrome drawings and uncertain identifications. The `review` field gives the suggested row for [fishes-reviewed.tsv](../tools/fishes-reviewed.tsv), including the original pixel bounds and file fingerprint. Inspect the transparent export on dark navy at thumbnail size and enlarged. In particular, check for book shadows along the top edge, missing fin rays, clipped barbels and specks around the tail. The three gutter corrections use the blank margin to estimate the shadow for the mask only. Run the command without `--review` to reproduce `fishes.json`.

For [*Illustrated Index of British Shells*](https://archive.org/details/illustratedindex00sowe) (1859), one sheet can contain dozens of different species. [The shell reader](../tools/museum-shells.py) checks G. B. Sowerby II’s authorship, the file, the numbered caption and the corresponding species category. Each name must resolve to a single animal in [MolluscaBase](https://doi.org/10.48580/d3cz.v94) (CC BY) and match the genus and family in Eon. The original index and sheet resolve two transcription errors in the online key, the heading of plate XIX and the number of *Otina* on XVI.

Only [reviewed figures](../tools/sowerby-reviewed.tsv) enter the album. Each row contains a taxon ID, file and figure identifier, scientific name, checklist key, original SHA-1 and a rectangle in source pixels (left, top, width, height). Compare the printed number and the book’s description, hold uncertain historical names, then inspect the transparent figure on navy. Keep just one view of a species. [Reviewed lookalikes](../tools/museum-similar.tsv) group similar drawings by review number, species and the exact SHA-256 of each exported WebP. A changed file must pass the similarity check again.

John Curtis’s [*British Entomology*](https://www.biodiversitylibrary.org/bibliography/8148) often shows an insect, a flowering plant and several anatomical studies on the same sheet. [The reader](../tools/museum-insects.py) checks the volume, artist, public domain declaration and library credit. It looks for the insect name in both the category and the insect caption, then checks the accepted binomial, genus and family against the Catalogue of Life and Eon’s insect lineage. The [review file](../tools/curtis-reviewed.tsv) uses the same columns as the shells. Choose one identifiable adult and check the wing membranes, legs and antennae on a dark background. Leave out uncertain identities and any figures that cannot be separated from the plant.

The [Amsterdam reader](../tools/museum-wings.py) uses [mounted butterflies and moths](https://commons.wikimedia.org/wiki/Category:Lepidoptera_in_Iconographia_Zoologica). A sheet can carry a genus title and several views. Check the name beside the figure, the species category on Commons, and the family's entry in the pinned Catalogue of Life. Save a single adult, with its antennae and wing margins intact. Leave the original in the collection link.

Each [review](../tools/wings-reviewed.tsv) records the local taxon, page slug, accepted name, catalogue key, original SHA-1, sheet heading, identification method, epithet, JPEG SHA-256 and crop in pixels. Use `caption` when the metadata names the species and `inscription` when you verified its handwritten or printed label on the mount. Document any change of spelling in [the source notes](sources.md). Preserve white markings separately from clear areas between veins.

Compare suspect attributions against the [Curtis name index](https://www.delta-intkey.com/britin/dip/curtisid.htm), current checklists and the number printed on the sheet. Keep disputed identifications out of the exact-species collection pending review. The [*Lonchoptera lutea* scan](https://commons.wikimedia.org/?curid=14786734) shows 761 at the top right, which agrees with the index. Its filename ends with 161 and the file description gives 768. Eon preserves the archive identifier in the ledger and shows plate 761 in the gallery.

The [UKMoths systematic list](https://www.ukmoths.org.uk/systematic-list/) supplies English names for many of the moths in these plates. To refresh them, save the list locally and run the command below. Review the changes to [moth-names.tsv](../assets/museum/moth-names.tsv) before rebuilding the museum index. The importer requires a single English name, an exact binomial and a matching species link. The index checks the species ID and lineage again. A name in a field guide gives no evidence of a living population.

```sh
python3 tools/museum-moth-names.py sources/studio/uk-guide.html > assets/museum/moth-names.tsv
```

For pale moth wings, compare the cutout with the original at full size. If veins enclose areas that match the paper, `insectInk` can restore the light wash in a reviewed rectangle. The first two values control ink gain and fade. The optional third is the maximum break in pixels to bridge and the fourth sets the wing area as `[left, top, right, bottom]` fractions of the crop. Keep the rectangle clear of gaps between antennae or legs.

The [Bleeker reader](../tools/museum-bleeker.py) checks the University of Amsterdam’s [fish prints on Commons](https://commons.wikimedia.org/wiki/Category:Atlas_ichthyologique_des_Indes_orientales_n%C3%A9erlandaises) against the [FishBase checklist](https://doi.org/10.48580/d37v.v36) in Catalogue of Life. Each [reviewed row](../tools/bleeker-reviewed.tsv) records the taxon ID, page slug, accepted name, catalogue key, TIFF SHA-1, printed name, earlier name key (or `-`), preview SHA-256 and the rectangle on the 1,280-pixel JPEG. Measure left, top, width and height in pixels before any rotation.

Compare the crop with the full mount to check the tip of the tail, fin rays, eyes and outlines against the navy background. Exclude tape and handwritten notes. Record any quarter-turns in `printTurns` to keep the fish level. Preserve the side shown by the illustrator, especially for flatfish. Check each older name for collisions before enabling it in search.

For [*Lindenia*](https://www.biodiversitylibrary.org/bibliography/52302), the reader checks the five year categories from 1892 through 1896. It requires a dated Biodiversity Heritage Library file, the matching editorial credit, public domain mark, numbered plate and full scientific name in the caption. Only accepted orchids whose name and family agree with Kew and the local taxonomy qualify. When preparing additional plates, inspect the pale lips of the flowers, gaps between leaves and any separate pot or pencil study. A gray wash was printed around some flowers, so check those plates on the dark viewer background before adding their identifiers to `orchidWash`.

For [*Plantarum indigenarum*](https://www.biodiversitylibrary.org/bibliography/82076), volumes 1–6, the reader checks the volume and year against the caption and accepts only scans credited to the Biodiversity Heritage Library with an explicit public-domain mark. Two volumes were published in 1792. A scan filed under the wrong volume is held even when the year matches. The reader separates the historical label from the modern identification and checks both against the same accepted Kew taxon.

For [*The North American Sylva*](https://commons.wikimedia.org/?curid=28982903), the reader checks the 1819 date and Redouté credit, requires the scientific name in both the whole plate’s filename and its caption, and excludes numbered detail crops. A second scientific name in the original caption also needs to resolve to that Kew taxon. During review, watch for rectangular engraved frames, pale flower bracts and stray lettering.

For *English Botany* the reader checks the Sowerby and Boswell credits in the 1863 and 1867 categories. For *Edwards’s Botanical Register* it checks volume categories 15–33 and the contributor named on each file. It excludes conflicting volume numbers and disputed identifications. When a caption supplies an earlier name with “Orig.”, “as” or an equals sign, both names must resolve to one species in Kew. A published plate can still be unsuitable for extraction. Two scans showing *Brunsvigia grandiflora* are on hold because one cuts through the flowers and the other overlays separate parts of the plant.

For *Flora de Filipinas*, the reader groups editions by volume and plate number. It withholds every scan of a plate when the labels conflict, including [the original scan of plate 198](https://commons.wikimedia.org/?curid=5744572) and [a second edition](https://commons.wikimedia.org/?curid=925197) assigned to different magnolias. For this collection and *Atlas der Alpenflora*, a historical binomial in the title must resolve to the species in the caption through Kew. A separate visual check also found one engraving labeled [*Alyssum cuneifolium*](https://commons.wikimedia.org/?curid=9530345) and [*A. wulfenianum*](https://commons.wikimedia.org/?curid=42714405) in different scans. Both are held for review.

Check `marginReview` in `sources/commons-import.json` and the other import reports. These entries have a straight light edge that may be a binding shadow or an intentional cut across a stem. Examine them on the museum background. An opaque page or an inset panel fails validation. The `shoots` coordinates in the [scan annotations](../tools/museum-regions.mjs) retain a flowering stem when it is drawn separately. Verify the point still lands on a distinct piece of the specimen in a new edition.

For [Frank Edward Clarke’s fish watercolors](https://commons.wikimedia.org/wiki/Category:Illustrations_of_fish_by_Frank_Edward_Clarke), check the artist, the Te Papa collection record, the New Zealand public-domain designation and the individual file rights. A numbered file can qualify when the modern binomial in the caption agrees with the species category, FishBase and Eon. A conflicting scientific name in the title holds the file for review. The importer verifies the full-size scan’s fingerprint before extracting the fish. Inspect pale fin membranes, spines, barbels and lures on navy. The [New Zealand grayling](https://collections.tepapa.govt.nz/object/231647) also has a [historical river record](https://teara.govt.nz/en/artwork/11124/grayling). A painting alone does not establish a modern distribution.

The University of Amsterdam’s [*Iconographia Zoologica*](https://commons.wikimedia.org/wiki/Category:Iconographia_Zoologica) includes several studies and sometimes several species on one mount. The file must carry the Special Collections attribution, an accession number and the public-domain mark. Its category, title and caption must name the same species. The accepted checklist record and family must also match Eon. Check the historical identification against any later splits. Omit anatomical sections and figures with clipped legs.

Review the complete mount alongside the subject on the museum’s navy background. Use the first-page JPEG at 1,280 pixels wide. Add the page ID, scientific name and SHA-256 of that JPEG to `mountedPrints` in `tools/museum-commons.mjs`. Record the subject bounds in `tools/museum-regions.mjs` and check the cutout again at both gallery sizes. The importer rejects unreviewed pages and changed previews. The source record retains the original TIFF title and fingerprint.

The Naturalis import checks the collection, artist and dates, then verifies each original download against the Commons fingerprint. Fish use the FishBase check above. Other animals need one accepted Catalogue of Life name with a matching genus, family and source checklist. Eon also checks the local lineage against that checklist. The importer follows the pencil contours and pigment on the page so pale bodies and fins remain visible against the dark gallery.

Cooke’s mushroom illustrations need agreement between the file title, plate description, species category, local taxonomy and Species Fungorum Plus. Select a complete fruiting body and check the cap, gills and stem on navy. Some pages have a gray or ochre background that is darker than the specimen. For these, [mark points around the outline](../tools/museum-outlines.mjs) in fractions of the page width and height. The [edge detector](../tools/museum-contours.mjs) follows the nearby boundary, keeps the colors inside and rejects guides with too little contrast. Leave out clipped figures and images where the identification is uncertain.

**Butterflies and moths from the Seitz volumes**

In [*The Macrolepidoptera of the World*](https://commons.wikimedia.org/wiki/Category:The_Macrolepidoptera_of_the_World_1) the number on the sheet can differ from its position in the scan. Read the printed plate number before extending the [reader’s table](../tools/museum-seitz.py). Each name must appear in both the caption and the species categories. The reader checks the accepted name against the Catalogue of Life, confirms the genus and family in Eon and excludes species that already have their own plate from the review queue.

```sh
review=sources/studio/seitz-review
python3 tools/museum-seitz.py sources/studio/commons-meta "$review" --review --cache-scans \
  --catalogue sources/studio/geo/col-2026.zip
swiftc tools/museum-labels.swift -o "$review/read-labels"
"$review/read-labels" "$review"/original-*.jpg
node tools/museum-seitz-guide.mjs "$review/seitz-candidates.json" "$review" "$review/drafts"
```

For [Indo-Australian butterflies in volume 9](https://commons.wikimedia.org/wiki/Category:The_Macrolepidoptera_of_the_World_9), `--review` can find new sheets when the plate number in the file name agrees with the printed source cited in the caption. The reader checks the volume, credit, public domain record and scan fingerprint. Confirm the sheet number on the scan before adding its Commons page ID and number to `PLATES[9]`. Only listed sheets and reviewed species can enter the published album.

Use `--fetch` if the metadata is missing. The two Swift commands use macOS Vision locally and are optional. Other tools can supply a JSON array of labels beside each original in `original-<page>.jpg.labels.json`. Each label has `text` and a `box` of left, top, width and height measured in fractions of the page from the upper left. Without labels, the guide still reports figure bounds.

Check each proposed crop against the name printed underneath. The [guide](../tools/museum-seitz-guide.mjs) screens out partial wings and ambiguous labels. Verify both wings, the antennae and the markings at full size on navy. Keep white spots on the insect and remove the page tint around its edges. Skip single wings, uncertain species, mixed views and clipped specimens.

If one side of the scan is darker near the binding, run the guide a second time with `--shaded` after a fresh output directory. For example, use `node tools/museum-seitz-guide.mjs "$review/seitz-candidates.json" "$review" "$review/shaded" --shaded`. It estimates the change in paper color across the page and repeats that measurement for each crop. Compare both previews on navy. Keep the `"shaded"` setting in the review row only when the new cutout preserves pale wing markings and removes the surrounding paper. The masks use the original ink and leave the colors inside each wing intact.

If the paper tint connects a wing to the edge of its crop, the guide tries a stronger ink threshold. A recovered preview records `initialError` and the settings that worked in `draft`. It must still pass the transparency checks and show at least 87% overlap between the reflected wing silhouettes. Look for lost antennae or transparent patches inside pale markings before accepting any draft.

The caption sometimes uses a different spelling from the one under the wings. The [inscription table](../tools/seitz-inscriptions.tsv) records exceptions by page, volume, plate and species. Mark an independently verified spelling as `approved` to search for it on that sheet and show the original label in the credit. Use `hold` if the name could refer to another species. The reader excludes held candidates. Neither status adds an alias to species search.

Copy only a verified `draft` row into [seitz-reviewed.tsv](../tools/seitz-reviewed.tsv). Each row fixes the taxon, source, file fingerprint, printed name, crop in original pixels and ink settings. The last field starts with the ink threshold and gap in pixels. Add a point `[x,y]` inside a pale marking to preserve it or `[x,y,"gap"]` to remove trapped paper, in fractions of the crop.

For pale wings the guide can produce a second preview ending in `-pale.webp`. Look for `pale.draft` in the same candidate. Compare the original, the normal crop and the pale crop on the same dark background. A thin break in a printed vein can make the unpainted page appear to continue through a wing. The second pass proposes `["wing",x,y,radius]` for individual patches of color surrounded by ink. The radius ranges from 1 to 6 pixels in the working crop. Start small and check every proposed patch. Reject any that join the tips of the antennae, fill a gap between wings or include printed text. The proposal never changes the source or the published plate.

The [original descriptions in volume 5](https://www.zobodat.at/pdf/Seitz-Schmetterlinge-Erde_5_1924_Teil_5_en_0001-0306.pdf#page=39) explain why *Hyphilaria parthenis* appears under *parthenias* on plate 126. On plate 122 the text and drawing of [*Euselasia thucydides*](https://www.zobodat.at/pdf/Seitz-Schmetterlinge-Erde_5_1924_Teil_5_en_0001-0306.pdf#page=18) agree on the orange patches and pointed hindwings. Check the neighboring figures as well. The *athena* drawing and the *bettina* half-wing study on this sheet belong to separate species.

If a letter from the row above appears between the antennae, add `["antennae",leftX,leftY,headX,headY,rightX,rightY]` to those settings. Mark the left tip, head and right tip in fractions of the crop. This keeps existing ink close to the two shafts. Check both tips against the scan and skip the figure if the print is too faint.

Run the Seitz command from the rebuild above without `--review` to produce the reviewed selection.

**Beetle figures**

In [Jacobson’s atlas](https://commons.wikimedia.org/wiki/Category:Georgiy_Jacobson._Beetles_Russia_and_Western_Europe), the key at the foot of a sheet connects each adult to its printed number. The order of the species tags can differ from the order of the figures. Always check both the number on the drawing and the full caption. For instance, [plate 4](https://commons.wikimedia.org/?curid=4359080) has 32 adults in five uneven rows. A species category can also end in the word “illustrations”. On [plate 2](https://commons.wikimedia.org/?curid=4359063), the first caption reads *Cicindela campestris* and its category is “Cicindela campestris illustrations”. The importer requires the full species name in both cases.

To look for new matches, keep the original numbered scans in a review folder as `original-<Commons page ID>.jpg`. Fetch the source metadata with the beetle command above. Read the labels yourself or run the optional on-device recognition step on macOS.

```sh
review=sources/studio/jacobson
swift tools/museum-labels.swift "$review"/original-*.jpg
python3 tools/museum-jacobson-labels.py sources/studio/commons-meta "$review" > "$review/proposals.tsv"
```

When an older binomial conflicts with the species shown, add `hold` as a third field in [jacobson-captions.tsv](../tools/jacobson-captions.tsv). This blocks suggestions and publication for that figure alone. For example, [plate 37, figure 2](https://commons.wikimedia.org/wiki/File:Buprestis_splendens,_Jacobs37.jpg) says *Buprestis aurulenta*. The detail record identifies *B. splendens*, and the modern *B. aurulenta* is a [North American species](https://bugguide.net/node/view/74029). Eon keeps the figure out of both species until the identity can be resolved. Other figures from the sheet can still qualify.

The [caption reader](../tools/museum-jacobson-labels.py) checks the original file digest. It expands an abbreviated genus only when a single tagged binomial matches. It can miss names across line breaks, mix up numbers or overlook an identification in the original book. Compare its proposals against the scan. Record confirmed numbers and exact names in [jacobson-captions.tsv](../tools/jacobson-captions.tsv). The importer checks them against the sheet metadata, Catalogue of Life and Eon’s tree. Use a separate review folder for drafts.

```sh
python3 tools/museum-beetles.py sources/studio/commons-meta "$review" --review --collection jacobson --cache-scans \
  --catalogue sources/studio/geo/col-2026.zip
node tools/museum-beetle-guide.mjs "$review/beetle-candidates.json" "$review" "$review/drafts"
```

For a new sheet, append its page ID and the observed row lengths to the guide command, for example `4359080 --rows=7,6,7,7,5`. Previously published species are excluded from drafts. The guide ignores the page border and offers a tentative `figureHint` for each drawing. Check every hint. The `enclosures` list shows pale areas that remain inside an outline. Inspect them against the original scan. For bare paper caught between legs, add the proposed `[x,y,"gap"]` point to the settings. Keep true highlights and spots intact. Store the verified crops in [jacobson-reviewed.tsv](../tools/jacobson-reviewed.tsv), using the same format as the Reitter ledger below.

In [*Fauna Germanica*](https://commons.wikimedia.org/wiki/Reitter_Fauna_Germanica), one sheet can show both sexes, larvae, magnified mouthparts and dozens of different species. The [reader](../tools/museum-beetles.py) checks the ordered caption, species category, public-domain label and volume. It requires a unique accepted species from the pinned Catalogue of Life release, then checks the genus and family inside Coleoptera. Historic labels remain in the illustration credit. They do not add aliases to species search.

```sh
python3 tools/museum-beetles.py sources/studio/commons-meta "$dir" --review --cache-scans \
  --catalogue sources/studio/geo/col-2026.zip
node tools/museum-beetle-guide.mjs "$dir/beetle-candidates.json" "$dir" "$dir/beetle-drafts"
```

Check repeated names against the plate itself. On [plate 38](https://commons.wikimedia.org/?curid=7727423), figure 6 uses an old application of *Rhantus bistriatus* for [*R. suturellus*](https://www.nhm.ac.uk/our-science/data/uk-species/taxon?tvk=NHMSYS0001719999). Figure 8, printed as *R. adspersus*, represents the species [now called *R. bistriatus*](https://www.nhm.ac.uk/our-science/data/uk-species/taxon?tvk=NHMSYS0001719995). On [plate 35](https://commons.wikimedia.org/?curid=7727409), figures 6 and 10 look very similar at thumbnail size. The two approved fingerprints in [museum-similar.tsv](../tools/museum-similar.tsv) apply only to these particular crops of *Hydroporus angustatus* and *H. tristis*.

The optional [guide](../tools/museum-beetle-guide.mjs) accepts one or more Commons page IDs after the output directory. It writes a JSON file per sheet with two separate lists. The labels follow the printed key. The transparent previews follow the positions of ink on the sheet. **Never pair these lists by position.** Compare each preview to the original and check the figure number and letter. For example, [plate 21](https://commons.wikimedia.org/?curid=7727319) shows a male *Zabrus tenebrioides* at 10c and the female used here at 10e. Keep the complete colored adult. Look for clipped antennae, stray numbers, touching legs and bits of other figures. Hold back conflicting identifications. An old usage of [*Carabus catenulatus*](https://www.nhm.ac.uk/our-science/data/uk-species/taxon?tvk=NHMSYS0001717536) can refer to another species.

To accept a Reitter figure, copy its `review` string to [reitter-reviewed.tsv](../tools/reitter-reviewed.tsv). Append four tab-separated columns with the left and top offsets, width and height in original scan pixels. The last column contains the contrast threshold and connection distance in pixels, usually `[31,2]`. For beetles with paper trapped between their legs, try `[31,2,"open"]` to preserve narrow gaps. Check the wing cases for lost highlights before approving the result. If a foot touches another specimen, append a short cut in crop coordinates as `[x0,y0,x1,y1]` using fractions from the top left. For a folded leg enclosing a small patch of paper, mark one point inside that patch with `[x,y,"gap"]`. If a reflection has been cut out of the body, append a point `[x,y]` inside that patch. The importer will restore the original pigment only inside a small enclosed gap. It rejects a point that falls on the paper outside the subject.

A segmented antenna can have small gaps between marks. When increasing the connection distance also captures parts of another specimen, follow the ink with `["stroke",x0,y0,x1,y1,x2,y2]`. Give two to eight pairs of fractional crop coordinates. Start on the insect and finish at the last visible segment. This keeps pigment close to the path, respects marked cuts and leaves the spaces between segments transparent. The importer rejects a path that crosses too much bare paper. Never extend an antenna past the visible printing.

Compare the final shape with the scan, especially around the legs and antennae. Run the beetle command without `--review`, rebuild the Commons pack and inspect the final image on the gallery background. The browser loads just the approved cutouts.

The [Bresadola reader](../tools/museum-mycology.py) checks the [public-domain scans on Commons](https://commons.wikimedia.org/wiki/Category:Iconographia_Mycologica,_vol._I-XXVI) against Species Fungorum Plus, the local genus and family, and the [original index hosted by MUSE](https://www2.muse.it/bresadola/iconographia.asp?pt=IS). It uses only volumes I–XVI, published through [December 1930](https://www2.muse.it/bresadola/iconographia.asp?pt=IV). The text index supplies the link, plate and figure numbers. All illustrated pixels come from the credited Commons file.

Use `--review --cache-scans` on the mycology command to get `mycology-candidates.json` and local PNGs. A file title and caption must agree with the species category. Check which subject was actually painted. In volume XIII, [plate 645](https://www2.muse.it/bresadola/iconographia_lt.asp?pn=13_03_092) has two distinct species. Keep the figure number with its own crop. The [original heading for *Tricholoma columbetta*](https://www2.muse.it/bresadola/iconographia_lt.asp?pn=02_03_046) gives plate 71, correcting a repeated number in the archive.

Choose a complete painted fruiting body. Leave out spore diagrams, sections and unrelated specimens. Inspect pale caps, fine gills, narrow stems and loose soil on the dark background. Compare each accepted guide in [museum-outlines.mjs](../tools/museum-outlines.mjs) against the full scan before adding the corresponding review line to [bresadola-reviewed.tsv](../tools/bresadola-reviewed.tsv). Preserve the original scan checksum even when correcting an outline.

The [scan annotations](../tools/museum-regions.mjs) keep the original colors of pale flowers where the outline has faded and remove intrusive rulers and secondary figures. Coordinates are fractions of the original page from the top left. Inspect the extracted plate on navy next to the original before adding an entry. The automatic check looks for inset panels with perpendicular straight edges as well as opaque margins and rectangular sheets. A single scan can have several such details around the specimen, as in [this orchid illustration](https://commons.wikimedia.org/?curid=5773929). Run a full import after changing annotations for existing pages. The `--extend` option retains the older images.

The `--curtis` argument specifies the final volume of *Curtis’s Botanical Magazine* to include. The reader supports volumes 1–146. Some volumes have no eligible files. The importer checks a batch against the entire album before it replaces any files. The site audit repeats the comparison across all print collections. The [duplicate check](../tools/museum-reuse.mjs) compares the shape and color of the visible subject after background removal. It flags different scans of the same illustration for review. For example, [one copy](https://commons.wikimedia.org/?curid=2957944) and [another copy](https://commons.wikimedia.org/?curid=8751840) of the same orchid illustration carry conflicting species names. Eon withholds both.

Omit `--fetch` once the public catalog files are cached. Review the images before extending the [manifest](../assets/museum/albums/commons/manifest.tsv). Check the depiction, captions, artist and source, including changes in how a scientific name has been applied. For example, these [two bass species](https://myfwc.com/news/all-news/florida-bass-224/) require more information than the older binomial supplies. The [matcher](../tools/museum-commons.mjs) holds these files for review. The importer accepts only the corresponding Commons file or its 500-pixel preview, verifies unscaled originals against the recorded fingerprint and isolates the main specimen.

After review, use `node tools/museum-import.mjs commons "$dir" --extend`, repeat the check, and rebuild the atlas. A reviewed plate retains priority when another collection depicts the same species. For a deliberate replacement, document the old and new subjects and regenerate both collections together. For example, the Lindman plates show the giant bellflower in bloom and the full fairy slipper orchid. The importer skips the former Flora Danica sheets for these two names on fresh builds.

### Draft a foreground outline locally

Gould’s scenes often put several animals on one branch. To try several outlines per scene, run the optional [outline helper](../tools/museum-guide.mjs) with a local copy of [SlimSAM](https://huggingface.co/Xenova/slimsam-77-uniform). Its WASM inference runs during preparation. Neither the models nor the source scans go into Eon’s download.

```sh
dir=sources/studio/gould-review
models=sources/studio/slimsam
mkdir -p "$dir" "$models"
python3 tools/museum-mammals.py sources/studio/commons-meta "$dir" \
  --mdd sources/MDD.zip --review --fetch --cache-scans
npm install --prefix tools --ignore-scripts --no-audit --no-fund --no-save --no-package-lock \
  sharp@0.35.6 onnxruntime-web@1.23.2
base=https://huggingface.co/Xenova/slimsam-77-uniform/resolve/5850ab45f587c112167512ffef949107115e26a0/onnx
for name in vision_encoder prompt_encoder_mask_decoder; do
  curl -fsSL "$base/$name.onnx" -o "$models/$name.onnx"
done
node tools/museum-guide.mjs "$dir/mammal-candidates.json" "$dir" "$dir/drafts" \
  --models="$models" --limit=4
```

The mammal and mycology commands check the checksum of each original JPEG or PNG. For mushrooms, substitute the mycology command and use `mycology-candidates.json` with the same helper. The helper checks both model files and saves up to three transparent previews and a JSON record per scan. Repeat the last command to process four more scans. Omit `--limit` to finish the queue. A changed scan, changed marks or missing preview stops the run so you can inspect it. Keep the drafts outside the published folders.

The default point is halfway across and down the **entire original sheet**. For an off-center animal, pass `--marks="$dir/marks.json"` and use a fresh output directory. Keys in this file are Commons page IDs from the candidate list. Each pair gives horizontal and vertical fractions from the top left. A third value of zero marks a spot to exclude.

```json
{"1356174": [[0.46, 0.22], [0.2, 0.41], [0.6, 0.52, 0]]}
```

Inspect each draft on the gallery’s dark background. A high score can still include the perch, clip a foot or select the wrong animal. For an accepted figure, copy its `points` into the outline table and adjust individual coordinates against the full image. Add the scan key to `tightContours` only when a fine tail or similar feature needs a narrower search for the edge. A group can enclose pieces of the page. Compare the spaces between stems, legs or branches with the scan. The helper proposes `openings` and previews them when all their edges pass the contrast and overlap checks. A `review` message means it kept the outer cutout alone. A pale patch may be white flesh or plumage. Check it at full size before making it transparent.

For a confirmed gap, place its loop in the `openings` map under the same key as the main outline. Use coordinates from the entire sheet. Each loop needs a close guide because the importer searches only a few pixels either side. For example, [*Cortinarius uraceus*](https://commons.wikimedia.org/?curid=119549278) has three gaps, including a small one under the tallest cap. The importer rejects a loop that cuts across the outer edge or a previous opening. Check the final packed plate again. Only the approved coordinates and matching review line enter the normal import.

## Check older bird names

Bird Album follows AviList. Eon keeps the scientific names in its NCBI snapshot. To connect two names, the [bird matcher](../tools/museum-bird-names.mjs) checks the name under which a species was first described, called the *protonym*. It uses the original name, author and year together. A matching English name or a similar spelling never establishes identity.

Use the bird checkout above and an extracted [NCBI names.dmp](https://ftp.ncbi.nlm.nih.gov/pub/taxonomy/) in `sources/studio/ncbi`. Prepare a UTF-8 table of species names, Avibase IDs and protonyms from [AviList v2025](https://doi.org/10.2173/avilist.v2025). For this review we used the [avilistr 0.0.1 data package](https://doi.org/10.32614/CRAN.package.avilistr). With that package installed, run this in R from the project root.

```r
dir.create("sources/studio/avi", recursive = TRUE, showWarnings = FALSE)
data("avilist_2025", package = "avilistr")
columns <- c("Scientific_name", "AvibaseID", "Protonym")
names_table <- avilist_2025[avilist_2025$Taxon_rank == "species", columns]
write.table(names_table, "sources/studio/avi/original-names.tsv",
            sep = "\t", row.names = FALSE, col.names = FALSE,
            quote = FALSE, na = "", fileEncoding = "UTF-8")
```

The first command works offline with cached results. The matcher holds a candidate until it has checked both names for conflicting identifiers. The second command optionally adds up to 50 missing name records from the [GBIF species service](https://techdocs.gbif.org/en/openapi/v1/species). The fetcher makes at most one request per second, caches successful results and stops on HTTP errors. Omit the number to check all pending candidates. No live call is made in Eon.

```sh
node tools/museum-bird-names.mjs sources/studio > sources/studio/bird-review.tsv
node tools/museum-bird-names.mjs sources/studio --fetch 50 > sources/studio/bird-review.tsv
git diff --no-index assets/museum/bird-names.tsv sources/studio/bird-review.tsv
```

The [reviewed table](../assets/museum/bird-names.tsv) gives the NCBI ID and name, source name, Avibase ID, authority, original binomial if usable, and the evidence for the match. The final three columns record the GBIF keys for each name and the accepted species when that check establishes identity. A dash denotes an unused field.

- Every candidate must retain the same AviList species concept and Avibase ID. The NCBI author and year must agree. Provisional names, extinct flags, competing records and splits or mergers need separate review.
- A shared original binomial can support a change of genus within one family. Records that require further confirmation must resolve to one accepted bird species in GBIF. Higher ranks and fuzzy results are rejected. A spelling variant requires explicit NCBI support.
- A three-part original name never becomes a two-part name by truncation. For example, the Palawan frogmouth passes on its current two-part name, author and year, and [GBIF species record](https://www.gbif.org/species/6101172).

Review each change before editing the published table. Missing cache files can produce a shorter list. Preserve existing matches unless a correction is warranted. Run the bird importer with `--extend` after approval and follow the build checks below.

## Rebuild and publish

```sh
node tools/museum-index.mjs
node tools/portrait-audit.mjs --write
node tools/coverage-docs.mjs --write
node tools/portrait-audit.mjs
node tools/museum-batch-test.mjs
node tools/package.mjs
node tools/pages.mjs
node tools/pages-audit.mjs
node tools/map-audit.mjs --pages --plates
```

Check [map evidence](geography.md#improve-one-species) for new plates. Inspect `portrait-coverage.json` and run the [browser checks](portraits.md#verify-offline-and-on-pages) with Playwright Chromium. The static build serves individual images on demand. The split offline version reads local packs. The standalone HTML embeds the collection for use without the other files.

Commit approved images, the associated manifests, any source credits, `museum-index.js` and `portrait-coverage.json` together. Keep raw sources, review files, renderer binaries and generated site builds out of Git. The existing Pages workflow checks releases pushed to `main`. The batch tools only run when invoked and never publish on their own.
