# Eon

Open **index.html** or build **Eon.html** with `node tools/package.mjs` and open it in a modern browser with WebGL 2, WebAssembly, workers and gzip decompression. The single file contains the map, search engine, local data and illustrations. Open **walkthrough.html** beside the project files for guided leopard gecko, Asian longhorned tick and human journeys. Generate **previews/Chicxulub.mp4** with the movie tool below.

For the fastest local start, open **index.html** from the extracted folder. Keep `assets/geography/maps` beside the other assets. The opening globe uses a small embedded outline and reads the rest of the map data as you explore. The single-file version includes every map for use on its own.

After packaging, the files in **previews** open the same portable atlas at different starting points. **Dolloff cave spider.html** compares California and the Italian Alps. **Disjunct distribution.html** opens the illustrated guide. **Red-footed tortoise.html** starts at 381,492 years ago. These files share disk space in this workspace. Each can also be copied on its own. All source links are optional and require a connection.

Open **Disjunct distribution** from the search menu or **Compare**. At the present day, choose a species name on the globe to switch relatives or open its case study. **Map layers → Show both relatives** switches between the comparison and the selected species alone. For plants, **Records** also offers individual checklist regions. The crosshair restores the comparison. Moving back in time removes the modern pair.

For direct links, use `?view=disjunction` for the guide, `?species=dolloff` for the globe, or `?species=dolloff&view=disjunction` for its case study. [relatives.js](relatives.js) holds the regions, sources and catalog paths. [disjunction.js](disjunction.js) draws the comparison and illustrated lessons. [Source notes](docs/sources.md#disjunct-distributions) explain which records come from outside the NCBI snapshot.

**Start** sets the playback point and jumps there immediately. The automatic option starts animal journeys at the [Cambrian boundary](https://stratigraphy.org/ICSchart/ChronostratChart2024-12.pdf), 538.8 Ma. This highlights the [diversification of animal body plans](https://naturalhistory.si.edu/education/teaching-resources/life-science/early-life-earth-animal-origins). Other cellular lineages start at the full viewing boundary. Choose Full history, Ediacaran, Cambrian radiation or Chicxulub and recovery to override it. Scrubbing always reaches the full history. The app stores the preference locally when the browser permits it.

Choose **Museum plates** in the search menu to browse species with their own illustration. The split edition loads individual files and small collection packs on demand. The portable edition includes every image and can take longer to open. Use the split edition when device memory is limited. See [museum batches](docs/museum-batches.md) for offline generation and validation.

Search by scientific name or an indexed common name. Drag the globe, scroll or pinch to zoom and use the arrow buttons to move between milestones. Select **Milestones** and **Big Five extinctions** for the five major crises. The copper stretch of the timeline covers approach, impact, winter and recovery. Start at its left edge and press Play, or scrub in either direction. Reduced motion suppresses the incoming fireball and flash.

**Center and follow species** keeps the camera on dated evidence. Turning the globe pauses following. The crosshair resumes it. A dashed ring marks a reference from another time. The camera travels between evidence sites, which may belong to different branches. The portrait in the lower right opens a gallery of representative body plans.

Select **Human** and open **Human family** for the overlap chart, searchable Smithsonian collection and Homo sapiens records. Try Lucy, Ardi, Homo erectus, Neanderthal, Denisovan or AL 288-1 in the main search. Blue rings indicate earlier Homo sapiens records. The 36 dated stops sample several lineages and cultural changes. The 21 intervals on the family chart use a selection of named species from the [Smithsonian](https://humanorigins.si.edu/evidence/human-fossils/species). The local [specimen index](https://humanorigins.si.edu/evidence/human-fossils/fossils) contains 101 catalog entries. Dates and identifications can differ between sources. Selected records include more recent studies. Links to museum pages and original articles require internet access.

Select **Milestones** and **Explore population estimates** for humans or blue whales. The player steps between the published estimates with equal spacing.

Click the map key, then **Explore records by year** on a featured journey with observations. The cumulative dots record the first year represented in each GBIF cell. **Deep time** restores the geological timeline. Source links open external sites only when selected.

## How catalog journeys are assembled

Try **Red-footed tortoise**, **Panthera tigris** or **Ginkgo biloba**. Search accepts spaces and hyphens interchangeably. Virus results carry a separate label. Entries under the NCBI viral root 10239 have a classification view linked to [ICTV](https://ictv.global/taxonomy), with no inferred host history or invented common viral timeline.

Select **Records** to browse the matching rank, places, geological formations, occurrence numbers and age intervals. The timeline samples across dates and prioritizes closer groups. Each fossil interval has a midpoint for seeking on the slider. That midpoint is a navigation convenience. Only the interval is evidence for the age. A genetic split has no automatic location. The portrait animates between illustrated examples with an approximate 3D relief. Its intermediate frames are a visual transition. They cannot establish what an ancestor looked like.

The red-footed tortoise example combines [NCBI Taxonomy 50047](https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=50047), a Brazilian genus-level occurrence in the Solimões Formation, [two](https://pmc.ncbi.nlm.nih.gov/articles/PMC5247498/) [clock studies](https://www.nature.com/articles/s41598-021-82299-w) and [Colombian population structure](https://pubmed.ncbi.nlm.nih.gov/37340598/). A Holocene record from the Bahamas under the same genus cannot establish the red-footed tortoise’s range. It stays available through Records. At 381,492 years the living tortoise and South America serve as comparisons.

### Indexed coverage

The figures in `coverage.json` measure candidate links available in the compiled indexes. Featured journeys can use their own selection of evidence. Fossil matches may refer to the same occurrence at several ranks. The table counts each catalog entry once at its closest matching rank.

| Closest shared fossil rank | Catalog entries |
| --- | ---: |
| Species name | 5,096 |
| Genus | 273,945 |
| Family | 983,280 |
| Order | 393,541 |
| Class | 240,327 |
| No fossil match | 841,206 |
| Viral taxonomy only | 103,421 |

The regional index covers 316,143 vascular plants from [Kew WCVP 16](https://doi.org/10.34885/egs6-cp24) and 6,072 mammals from [MDD 2.5](https://doi.org/10.5281/zenodo.21654811). The same index holds 10,341 IOC bird records and 34 additional vertebrates. Scientific names are matched within their lineage. Selected mammal genera with different family assignments in MDD and NCBI require agreement at order and a unique matching mammal species. Hollow diamonds use points within [TDWG botanical regions](https://github.com/tdwg/wgsrpd) or [Natural Earth countries](https://www.naturalearthdata.com/). Blue marks introduced plant records. Regional reporting establishes neither precise occupancy nor historical movement.

In total 1,896,235 entries have a regional link or a fossil match through class. Of those, 1,351,010 have regional information or a family-level or closer fossil match. Most matches describe relatives. The atlas does not generate population estimates from these data.

The separate [geography report](map-coverage.json) covers every searchable cellular entry, including the species in the regional index above. It separates species-level evidence, barcode clusters, provisional specimen labels, historical ranges, name links and records from relatives. Open **Records** for the evidence behind a marker. The [map guide](docs/geography.md) explains how to verify a location and rebuild these indexes.

## Reading the data

- [NCBI Taxonomy](https://ftp.ncbi.nlm.nih.gov/pub/taxonomy/) supplies 2,840,816 records at species rank, including unnamed and provisional taxa. Prefix search covers scientific names and indexed common names. Classification is a hierarchy of related groups. It cannot establish direct ancestry or exact divergence dates.
- The original featured journeys use a separate sample. The local [Paleobiology Database archive via VertNet](https://ipt.vertnet.org/resource?r=pbdb_paleo) has been filtered to 920,180 usable records. The atlas samples one occurrence per coarse spatial and age cell for matching genera, families and orders. It covers 55,202 group names. Adapted data retain the archive records’ [CC BY-NC 4.0 terms](https://creativecommons.org/licenses/by-nc/4.0/). Group matching uses names and can miss synonyms or confuse homonyms. Each dot represents evidence in a time interval, projected at that interval’s midpoint. A marker may represent a related group, not the named fossil in the story. Fossil records cannot establish a full range.
- The [Müller et al. model](https://doi.org/10.5281/zenodo.17142287) rotates continental outlines and fossil sites. WebGL rotates a spherical mesh using interpolation between 541 sets of plate rotations over 1.8 billion years. Outlines are reconstructed modern fragments, not coastlines inferred from ancient sea levels. Earlier landforms, terrain, clouds, colors and atmosphere are illustrative. The origin of life is uncertain. The starting date is a viewing boundary.
- [GBIF occurrence tiles](https://techdocs.gbif.org/en/openapi/v2/maps) supply first dated records for five featured species. The present-day gold regions are editorial approximations. Dated records can include captive, introduced or misidentified organisms. The atlas has a regional [Antarctic blue whale series](https://open.uct.ac.za/handle/11427/17261). The Human journey includes eight global [population milestones](https://www.un.org/development/desa/pd/sites/www.un.org.development.desa.pd/files/undesa_pd_2022_the_world_at_8_billion.pdf) from 1804 to 2022. Genetic effective population sizes are unavailable. No headcounts are inferred from sightings.
- The [Big Five](https://www.nps.gov/subjects/fossils/mass-extinctions-through-geologic-time.htm) use approximate ages. The Late Devonian marker represents several crises. The Chicxulub sequence uses the 66 Ma position of plate 205 and a [proposed northeast approach](https://www.nature.com/articles/s41467-020-15269-x). The flash and debris are illustrative. The [impact winter model](https://www.nature.com/articles/s41561-023-01290-4) informs the return of usable sunlight around year four and the clearing of fine dust around year fifteen. Climate and ecosystem recovery have different timescales.
- Generated specimen and amber illustrations are representative. The present-day globe uses [NASA Blue Marble Next Generation, July 2004, with topography and bathymetry](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/). The global base is 4,096 × 2,048. The local detail layer is 16,384 × 8,192 with 512 tiles and a 24-slot GPU cache. It blends out as the plate reconstruction takes over in the first 8 Ma. Cloud texture comes from the [three.js example assets](https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets). Manrope and DM Serif Display licenses are in assets. See [source credits](docs/sources.md) before reusing the bundled data or illustrations.

## Development

The split build opens at index.html. The portrait imports have a [separate guide](docs/portraits.md). Run `bun install`, then `node tools/build.mjs` for the AssemblyScript WASM module and texture bundle. Run `node tools/package.mjs` to refresh Eon.html after changes. WASM performs catalog search, time conversion and projection. JavaScript handles interaction and orchestration. WebGL shaders render the globe.

The ignored sources folder holds the original data used by the Python builders. The prebuilt JS data files are sufficient to run the app. Regeneration uses Python 3.12 with pygplates, NumPy, Shapely, Pillow and mapbox-vector-tile. Run tools/catalog.py on NCBI names.dmp and nodes.dmp. Use tools/plates.py, tools/anchors.py and tools/crater.py with the Müller 2025 PMM rotation files, coastlines and static polygons. Use tools/extract.py then tools/sites.py for VertNet occurrence.txt in pbdb.zip and the [PBDB intervals table](https://paleobiodb.org/data1.2/intervals/list.csv?scale=1). Use tools/observations.py for GBIF density tiles at zoom 0, EPSG 3857, 480 hexagons per tile.

Use `python3 tools/human-fossils.py` to rebuild the directory from cached museum pages. Missing pages are fetched from the Smithsonian with curl. Run `node tools/test.mjs` for the screenshot tour, `node tools/human-test.mjs` for the human journey and `node tools/verify.mjs` for offline checks. All need Playwright Chromium. Run `node tools/movie.mjs` with FFmpeg to render the impact video. Physical mobile devices and Safari have not been validated.


### Rebuilding the extended atlas

Run these commands from the project root with the Python environment active. The prepared local inputs are under `sources/`. The Python builders read the shipped NCBI index directly. Rebuild the joins after any taxonomy update. The fossil pipeline projects 636,451 eligible occurrences, then retains 117,212 sampled rank-specific entries across 13,921 taxon keys. A single occurrence may appear under multiple taxon keys.

```sh
python3 tools/fossil_records.py
python3 tools/compile_fossils.py
python3 tools/compile_ranges.py
python3 tools/coverage.py
# With the local map inputs described in docs/geography.md
python3 tools/map-index.py sources/studio/geo --birds sources/studio/huashu/data/species.json
node tools/map-audit.mjs --plates
python3 tools/observations.py
node tools/geometry.mjs
node tools/earth-tiles.mjs
node tools/build.mjs
node tools/package.mjs
```

Inputs include `pbdb.zip`, `stages.csv`, plate rotations, static polygons, `wcvp.zip`, `MDD.zip`, `level3.geojson`, `countries50.geojson`, GBIF tiles and NASA’s `bmng.jpg`. The earth tile builder includes the original raster URL. Fossil and regional indexes use 512 compressed buckets each. The geography index uses 1,024, including a small directory in bucket zero. Choosing a species inflates only the buckets needed for that selection. The app discards results from superseded selections and limits the decoded bucket cache to 24 entries.

Run the following tests offline with the installed Playwright Chromium browser.

```sh
node tools/portrait-audit.mjs
node tools/museum-test.mjs
node tools/disjunction-test.mjs
node tools/spin-test.mjs
node tools/catalog-test.mjs 'previews/Red-footed tortoise.html'
node tools/morph-test.mjs Eon.html
node tools/zoom-test.mjs final Eon.html
node tools/human-test.mjs
node tools/sweep.mjs
node tools/verify.mjs
```
