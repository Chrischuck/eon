"""Select general marine records from the 2026-10-14 OBIS speciesgrids snapshot.

The public source excludes eDNA. Match unique accepted species in a family
and kingdom first. A separate pass verifies additional names and AphiaIDs.
Coarsen the hexagon centers to one-degree cells and keep original credit.
"""
import argparse
import gzip
import json
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq

import journey_catalog as c
import marine_names
from map_taxa import names, translated

DIGEST = '222c98edfe6bcbc7dd53605a06631019bc72e24e424664b3e46271992edb0a13'
MAX_CELLS = 12


def coordinates(arr):
    """Read the documented 2D WGS84 point encoding after checking each header."""
    assert arr.null_count == 0
    _, offsets, data = arr.buffers()
    offsets = np.frombuffer(offsets, dtype='<i4', count=len(arr)+1, offset=4*arr.offset)
    assert np.all(np.diff(offsets) == 21)
    points = np.frombuffer(data, count=len(arr), offset=offsets[0],
                           dtype=[('tag', 'u1'), ('kind', '<u4'), ('x', '<f8'), ('y', '<f8')])
    assert np.all(points['tag'] == 1) and np.all(points['kind'] == 1)
    return points['x'], points['y']


def oceans(folder, dump=None, only_extra=False, candidates=None):
    archive = folder / 'marine.parquet'
    marine_names.check_file(archive, DIGEST)
    c.load()
    if candidates:
        return marine_names.propose(folder, pq.ParquetFile(archive), dump, candidates)
    extra = marine_names.verify(folder, pq.ParquetFile(archive), dump)
    # One row per species. Require the registered name AND the matching
    # identifier before using the same grid filters as the primary join.
    by_name = {r[3]: i for i, r in enumerate(extra.values(), 1)}
    ids = np.array([0] + list(extra), dtype=np.uint32)
    aphia = np.array([0] + [r[2] for r in extra.values()], dtype=np.uint32)
    primary = 0
    if not only_extra:
        entries, families, indices = names()
        primary = len(indices)
    keys = ['kingdom', 'family', 'species']
    columns = [*keys, 'AphiaID', 'geometry', 'max_year', 'source_obis', 'source_gbif', 'records']
    dataset = pq.ParquetFile(archive, read_dictionary=keys)
    count = primary + len(ids)
    scores = np.zeros((count, MAX_CELLS), dtype=np.uint32)
    low = np.full(count, 2**32-1, dtype=np.uint32)
    high = np.zeros(count, dtype=np.uint32)
    kingdoms = {'Animalia': 1, 'Plantae': 2, 'Fungi': 3}
    for i in range(dataset.num_row_groups):
        table = dataset.read_row_group(i, columns=columns)
        key = table['AphiaID'].fill_null(0).to_numpy()
        row = translated(table, 'species', lambda x: by_name.get(x, 0))
        row = np.where((row > 0) & (key == aphia[row]), primary + row, 0)
        if primary:
            direct = translated(table, 'species', lambda x: entries.get(x, 0))
            family = translated(table, 'family', lambda x: families.get(x, 0))
            kingdom = translated(table, 'kingdom', lambda x: kingdoms.get(x, 0))
            hit = ((indices[direct, 0] > 0) & (indices[direct, 1] == family)
                   & (indices[direct, 2] == kingdom))
            if np.any(hit & (row > 0)):
                raise ValueError('Marine supplement overlaps an exact name')
            row[hit] = direct[hit]
        year = table['max_year'].fill_null(0).to_numpy()
        source = (table['source_obis'].fill_null(False).to_numpy().astype(np.uint32)
                  + 2 * table['source_gbif'].fill_null(False).to_numpy().astype(np.uint32))
        x, y = coordinates(table['geometry'].combine_chunks())
        ok = ((row > 0)
              & (key > 0) & (source > 0) & (table['records'].to_numpy() > 0)
              & ((year == 0) | ((year >= 1800) & (year <= 2026)))
              & (np.abs(x) < 180) & (np.abs(y) < 90) & ((np.abs(x) > .05) | (np.abs(y) > .05)))
        row, key = row[ok], key[ok].astype(np.uint32)
        np.minimum.at(low, row, key)
        np.maximum.at(high, row, key)
        lon, lat = (x[ok]+180).astype(np.uint32), (y[ok]+90).astype(np.uint32)
        cell = 1 + lon + lat*360
        blocks = lon//5 + (lat//5)*72
        slot = (blocks * 2654435761) % MAX_CELLS
        values = (year[ok].astype(np.uint32) << 18) | (source[ok] << 16) | cell
        np.maximum.at(scores, (row, slot), values)
        if i % 10 == 0:
            print('OBIS', i, int(np.sum(low == high)), flush=True)
    selected = np.flatnonzero(low == high)
    if primary:
        save(folder / 'ocean.tsv.gz', {int(indices[i, 0]): i for i in selected if i < primary},
             scores, low)
    additions = {int(ids[i-primary]): i for i in selected if i > primary}
    if set(additions) != set(extra):
        raise ValueError('A marine name is missing its original sample cells')
    save(folder / 'ocean-extra.tsv.gz', additions, scores, low)


def save(output, selected, scores, low):
    part = output.with_suffix('.part')
    with part.open('wb') as out, gzip.GzipFile(
            fileobj=out, filename='', mode='wb', compresslevel=6, mtime=0) as f:
        for tid, index in sorted(selected.items()):
            values = sorted((v for v in scores[index].tolist() if v), reverse=True)
            item = ['ocean', int(low[index]), values]
            row = json.dumps(item, separators=(',', ':'))
            f.write(f'{tid}\t{row}\n'.encode())
    part.replace(output)
    print(output.name, 'matching OBIS taxa', len(selected), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--names', type=Path, help='Recheck accepted names, authors and registry links')
    parser.add_argument('--only-extra', action='store_true', help='Refresh only the additional records')
    parser.add_argument('--candidates', type=Path, help='Propose matches for a list of taxon IDs')
    args = parser.parse_args()
    if args.candidates and (not args.names or args.only_extra):
        parser.error('--candidates needs --names and cannot use --only-extra')
    oceans(args.folder, args.names, args.only_extra, args.candidates)
