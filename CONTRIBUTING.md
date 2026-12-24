# Contributing to Eon

A useful contribution can be as small as a corrected date or a clearer label. Researchers, naturalists, teachers and curious readers are welcome.

## Choose a starting point

- [Suggest a species or milestone](https://github.com/Chrischuck/eon/issues/new?template=species.md) for a new journey or a missing part of an existing one.
- [Suggest or correct a museum plate](https://github.com/Chrischuck/eon/issues/new?template=plate.md). An ID, screenshot and one diagnostic feature can help many related species. For larger contributions, [plan and review a batch](docs/museum-batches.md).
- [Correct a record](https://github.com/Chrischuck/eon/issues/new?template=correction.md) for a disputed identification, misleading portrait, age range or geographic error.
- For code or data changes, open a pull request with a short explanation and links to the evidence.

Search existing issues by scientific name first. If someone has already raised your point, add evidence to that discussion.

To improve a location, [check the map guide](docs/geography.md#improve-one-species). A published site can replace a much broader example. Include the scientific name and the source’s geographic precision, and keep sensitive localities coarse.

## What helps a reviewer

1. **Identify the organism.** Give its scientific name, common name if available, and a stable identifier such as an NCBI taxon ID or GBIF key. Mention synonyms if they matter.
2. **Locate the evidence.** Name the formation, region or collection. Say whether coordinates describe a modern find site or a reconstructed position. Do not post precise locations for vulnerable species, sensitive cultural sites or unprotected fossil beds.
3. **Give the time interval.** Include the uncertainty and units. Ma means millions of years ago and ka means thousands. For historical observations, use calendar years.
4. **Explain the claim.** Separate direct observations, fossil relatives, inferred ranges and illustrative environments. Describe any disagreement and what could resolve it.
5. **Link the source.** A DOI, museum specimen number, dataset version or stable research link makes a claim easier to check. Include the relevant figure, page or table when possible.

### Example contribution

> **Group** — Hard ticks, family Ixodidae  
> **Evidence** — Dominican amber, approximately 16 Ma  
> **Suggested change** — Show the site as a dated family reference when following the Asian longhorned tick. The record does not establish that the living species occupied the Caribbean.  
> **Source** — [Dunlop and colleagues, 2016, fossil record discussion](https://link.springer.com/article/10.1186/s12862-016-0777-y)

## Population and imagery

For population data, give the monitored region, years, method, units and uncertainty. Separate census estimates, relative abundance and genetic effective population size. An observation count alone cannot establish abundance.

For artwork or photographs, link the original and include creator, license and attribution requirements. Identify reconstructions and AI illustrations. Only upload material you have permission to share. If reuse rights are unclear, send a citation instead.

## Review

A reviewer should be able to trace each claim, check the date and geographic frame, and see where the evidence ends. A disputed interpretation may be shown alongside alternatives. For a portrait change, include the NCBI identifiers, viewing dates, representative organism and scope. Add a regression case to the [catalog audit](tools/portrait-audit.mjs) that would have caught the error. The [portrait guide](docs/portraits.md) shows how to find large groups with few examples, register drawings by scientific name and taxon ID, and test a whole batch offline.
