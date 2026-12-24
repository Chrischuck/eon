"""Shared dictionary lookup for geographic occurrence tables."""
import re

import numpy as np
import journey_catalog as catalog


def names():
    """Require one local binomial, in the same family and kingdom."""
    catalog.load()
    latin = re.compile('^[A-Z][a-z]+ [a-z][a-z-]+$')
    groups = {33208: 1, 33090: 2, 4751: 3}
    families = {}
    entries = {}
    for i, rank in enumerate(catalog.ranks):
        if rank != 1:
            continue
        name = catalog.name(i)
        if not latin.fullmatch(name):
            continue
        lineage = catalog.ancestors(i)
        kingdom = next((groups[k] for k in lineage if k in groups), 0)
        family = next((k for k in lineage if catalog.ranks[k] == 3), 0)
        if not family or not kingdom:
            continue
        label = catalog.name(family)
        group = families.setdefault(label, len(families) + 1)
        entries[name] = (i, group, kingdom) if name not in entries else (0, 0, 0)
    indices = np.array([(0, 0, 0)] + list(entries.values()), dtype=np.uint32)
    for n, key in enumerate(entries, 1):
        entries[key] = n
    catalog.ancestors.cache_clear()
    return entries, families, indices


def translated(table, field, convert):
    # The Parquet dictionaries turn 250,000 strings into a few thousand
    # lookups per batch. Nulls map to zero and never inherit a valid value.
    col = table[field].combine_chunks()
    values = np.fromiter((convert(v) for v in col.dictionary.to_pylist()), dtype=np.uint32)
    if not len(values):
        return np.zeros(len(col), dtype=np.uint32)
    data = values[col.indices.fill_null(0).to_numpy()]
    if col.null_count:
        data[col.is_null().to_numpy(zero_copy_only=False)] = 0
    return data
