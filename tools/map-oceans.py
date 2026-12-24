"""Select general marine records from the 2026-10-14 OBIS speciesgrids snapshot.

The public source excludes eDNA. Only records accepted by WoRMS, unique in
our own species index and confirmed at family and kingdom level are eligible.
Coarsen the hexagon centers to one-degree cells and keep original credit.
"""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq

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


def oceans(folder):
    archive = folder / 'marine.parquet'
    digest = hashlib.sha256()
    with archive.open('rb') as f:
        for chunk in iter(lambda: f.read(1024**2), b''):
            digest.update(chunk)
    if digest.hexdigest() != DIGEST:
        raise ValueError('Expected OBIS speciesgrids October 2026, eDNA excluded')
    keys = ['kingdom', 'family', 'species']
    columns = [*keys, 'AphiaID', 'geometry', 'max_year', 'source_obis', 'source_gbif', 'records']
    dataset = pq.ParquetFile(archive, read_dictionary=keys)
    entries, families, indices = names()
    count = len(indices)
    scores = np.zeros((count, MAX_CELLS), dtype=np.uint32)
    low = np.full(count, 2**32-1, dtype=np.uint32)
    high = np.zeros(count, dtype=np.uint32)
    kingdoms = {'Animalia': 1, 'Plantae': 2, 'Fungi': 3}
    for i in range(dataset.num_row_groups):
        table = dataset.read_row_group(i, columns=columns)
        row = translated(table, 'species', lambda x: entries.get(x, 0))
        family = translated(table, 'family', lambda x: families.get(x, 0))
        kingdom = translated(table, 'kingdom', lambda x: kingdoms.get(x, 0))
        key = table['AphiaID'].fill_null(0).to_numpy()
        year = table['max_year'].fill_null(0).to_numpy()
        source = (table['source_obis'].fill_null(False).to_numpy().astype(np.uint32)
                  + 2 * table['source_gbif'].fill_null(False).to_numpy().astype(np.uint32))
        x, y = coordinates(table['geometry'].combine_chunks())
        ok = ((indices[row, 0] > 0) & (indices[row, 1] == family) & (indices[row, 2] == kingdom)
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
    output = folder / 'ocean.tsv.gz'
    part = output.with_suffix('.part')
    with part.open('wb') as out, gzip.GzipFile(
            fileobj=out, filename='', mode='wb', compresslevel=6, mtime=0) as f:
        for index in sorted(selected, key=lambda k: indices[k, 0]):
            values = sorted((v for v in scores[index].tolist() if v), reverse=True)
            item = ['ocean', int(low[index]), values]
            row = json.dumps(item, separators=(',', ':'))
            f.write(f'{indices[index, 0]}\t{row}\n'.encode())
    part.replace(output)
    print('Matching OBIS taxa', len(selected), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    oceans(parser.parse_args().folder)
