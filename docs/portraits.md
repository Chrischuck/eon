# What the portrait can tell you

A matching species ID tells us which organism a contributor identified. It cannot establish life stage, sex, color, posture, population, historical distribution or direct ancestry. Eon keeps three questions separate.

1. **What lineage is selected?** The worker follows numeric NCBI parent IDs. The animal named in a virus record never supplies its lineage.
2. **Which examples fit this time?** [Viewing windows](../form-rules.js) specify a lineage, an older boundary and a younger cutoff in millions of years. A more specific illustration can replace an earlier one. Expired examples leave a gap. Human fossil and cultural stops have their own chronology. A dated species, genus or family record can show a labeled modern comparison when the historical illustration is missing.
3. **Whose silhouette is this?** A matching species takes priority. Otherwise the resolver looks up the nearest shared branch within the genus or family. A named relative retains its own scientific name. The automatic silhouette search stops at family. Separate, explicitly scoped rules can show a broader group example. The animation is an illustrative transition.

## Current snapshot

| Present-day card | Catalog entries |
| --- | ---: |
| Matching species, including illustrated journeys | 3,187 |
| Named genus example | 231,453 |
| Named family example | 859,117 |
| Scripted group comparison | 190,986 |
| Portrait gap | 1,452,652 |
| Viral classification only | 103,421 |

These figures count **catalog records**, including provisional names. They measure which kind of card the app can display. They do not establish scientific accuracy. The [audit report](../portrait-coverage.json) ranks uncovered families by the number of entries. The [review queue](../portrait-review.json) lists 199 species with low agreement between silhouettes. Their variant is labeled and excluded from automatic matching to relatives.

## How to update the library

Run the following from the project root. Use Python 3 with NumPy and Pillow for the importer. Only the first command needs a network connection when the cache is empty. The checked-in files already run offline.

```sh
python3 tools/phylopic.py --build 564 --download
python3 tools/form-index.py
node tools/portrait-audit.mjs --write
git diff -- portrait-coverage.json portrait-review.json
node tools/portrait-audit.mjs
node tools/package.mjs
```

The importer reads a pinned [PhyloPic API](https://api-docs.phylopic.org/) build, checks the CC0 license on every image and requires the specific node's unique NCBI ID, binomial and genus to match. It excludes viral records. A new API build can be supplied explicitly. Preserve the cache when a historical build is no longer served.

Of 4,201 candidate thumbnails, the importer retained one for each of 3,182 matched species with usable outlines. It compares centered alpha masks on a 48 × 48 grid, allowing horizontal reflection. It picks the source thumbnail with the highest average overlap. A mean intersection over union below 0.42 with the other variants flags a review. This threshold is a screening heuristic. Similar outlines can still represent the wrong stage. Very sparse or opaque masks are discarded. Original PNGs, image IDs and creator names travel with the index. Select the card for the source link.

The automated audit checks every species against the shipped NCBI table. It checks shared ranks, expired forms, turtle and squamate boundaries, insect and fungal restrictions, virus separation, silhouette names and coverage changes. The [GitHub workflow](../.github/workflows/portrait-audit.yml) runs on pull requests and pushes to main. It requires no external data or credentials.
