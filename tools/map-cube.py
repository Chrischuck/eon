"""Read the public EQDGC cube one projected row group at a time.

Only build-time code uses the network. Supports a downloaded copy with --file,
or the 2026 Zenodo archive with --fetch. Requires numpy, pyarrow and Python 3.9+.
Discard every batch immediately. The only checkpoint is a bounded array of
up to 12 sampled cells per unique, family-matched species, plus source IDs.
"""
import argparse
import hashlib
import io
import os
import re
from pathlib import Path
import shutil
import subprocess
import sys
import time

import pyarrow.parquet as pq
import numpy as np

from map_taxa import names, translated

URL = 'https://zenodo.org/records/18474988/files/global_level1_country_v2.parquet'
SIZE = 11878104964
FOOTER = 5236530
DIGEST = '25a314f67dc8d86bb592943f8bf15df79f4169aefa3a1704a707cef619c15e09'
COLUMNS = ['kingdom', 'family', 'species', 'specieskey', 'countrycode', 'yearmonth', 'eqdcellcode']
SAMPLES = 12
LIMIT = 128 * 1024 * 1024


def read_slice(start, end, local):
    if local:
        with local.open('rb') as f:
            f.seek(start)
            return f.read(end - start)
    # Single, bounded byte ranges. Leave out unused geometries and statistics.
    for delay in (0, 10, 45, 120):
        time.sleep(delay)
        result = subprocess.run([
            'curl', '--silent', '--show-error', '--fail', '--location',
            '--max-time', '100', '--range', f'{start}-{end - 1}',
            '--max-filesize', str(end - start), '--user-agent',
            'EonAtlas/1.0 (+https://github.com/Chrischuck/eon)',
            '--write-out', '%{http_code}', URL
        ], stdout=subprocess.PIPE)
        status = result.stdout[-3:]
        if result.returncode == 0 and status == b'206' and len(result.stdout) == end - start + 3:
            return result.stdout[:-3]
        if status in (b'401', b'403', b'404', b'416', b'200'):
            break
        if status == b'429':
            time.sleep(90)
        print('Retrying range', start, status, file=sys.stderr, flush=True)
    raise ValueError(f'Incomplete range starting at {start} ({status})')


class Window(io.BytesIO):
    """Expose the file offsets in the original footer without a sparse file."""

    def __init__(self, offset, data):
        super().__init__(data)
        self.offset = offset

    def seek(self, pos, whence=os.SEEK_SET):
        if whence == os.SEEK_SET:
            pos = max(0, pos - self.offset)
        return super().seek(pos, whence) + self.offset

    def tell(self):
        return super().tell() + self.offset


def cell_code(s):
    # Drop the quadrant and retain only the one-degree cell. In EQDGC,
    # W175S21 covers -176..-175, -22..-21. Zero is reserved for bad codes.
    if not s or not re.fullmatch('[EW][0-9]{3}[NS][0-9]{2}[A-D]', s):
        return 0
    x, y = int(s[1:4]), int(s[5:7])
    if x >= 180 or y >= 90 or x == y == 0:
        return 0
    x = 180 + x if s[0] == 'E' else 179 - x
    y = 90 + y if s[4] == 'N' else 89 - y
    return 1 + x + y * 360


def country_code(s):
    if s and re.fullmatch('[A-Z]{2}', s):
        return 1 + (ord(s[0]) - 65) * 26 + ord(s[1]) - 65
    return 0


def year_code(s):
    if s and re.fullmatch(r'[12][0-9]{3}-(?:0[1-9]|1[012])', s):
        year = int(s[:4])
        if 1900 <= year <= 2026:
            return year
    return 0


def collect(table, lookup, scores, lowest, highest):
    entries, families, indices = lookup
    row = translated(table, 'species', lambda x: entries.get(x, 0))
    family = translated(table, 'family', lambda x: families.get(x, 0))
    kingdoms = {'Animalia': 1, 'Plantae': 2, 'Fungi': 3}
    kingdom = translated(table, 'kingdom', lambda x: kingdoms.get(x, 0))
    key = table['specieskey'].to_numpy()
    cell = translated(table, 'eqdcellcode', cell_code)
    country = translated(table, 'countrycode', country_code)
    year = translated(table, 'yearmonth', year_code)
    ok = ((indices[row, 0] > 0) & (indices[row, 1] == family) & (indices[row, 2] == kingdom)
          & (key > 0) & (key < 2**32 - 1) & (key == np.floor(key)) & (cell > 0) & (year > 0))
    row, key = row[ok], key[ok].astype(np.uint32)
    np.minimum.at(lowest, row, key)
    np.maximum.at(highest, row, key)
    # One recent sample per geographic bin. This limits dominance by the
    # best-sampled places. Ties break by encoded country and cell number.
    c = cell[ok].astype(np.uint64)
    block = ((c-1) % 360 // 5) + 72 * ((c-1) // 1800)
    slot = (block * 2654435761 % (2**32)) % SAMPLES
    scores_for_cell = ((year[ok].astype(np.uint64) << 26)
                       | (country[ok].astype(np.uint64) << 16) | c)
    np.maximum.at(scores, (row, slot), scores_for_cell)


def project(root, local, limit):
    root.mkdir(exist_ok=True, parents=True)
    footer = root / 'metadata.bin'
    tail = footer.read_bytes() if footer.exists() else read_slice(SIZE - FOOTER, SIZE, local)
    if hashlib.sha256(tail).hexdigest() != DIGEST:
        raise ValueError('Expected the original Parquet metadata for Zenodo 18474988')
    if not footer.exists():
        footer.write_bytes(tail)
    meta = pq.read_metadata(io.BytesIO(b'PAR1' + tail))
    if meta.num_rows != 434061296 or meta.num_row_groups != 1737:
        raise ValueError('Unexpected cube layout')
    lookup = names()
    ids = lookup[2][:, 0].copy()
    if len(ids) * (8 * SAMPLES + 12) + 65536 > LIMIT:
        raise ValueError('Checkpoint would exceed 128 MiB')
    checkpoint = root / 'samples.npz'
    if checkpoint.exists():
        with np.load(checkpoint, allow_pickle=False) as cache:
            if not np.array_equal(ids, cache['ids']):
                raise ValueError('Mismatched catalog')
            scores, lowest, highest = cache['scores'], cache['lowest'], cache['highest']
            start_at = int(cache['processed'])
    else:
        scores = np.zeros((len(ids), SAMPLES), dtype=np.uint64)
        lowest = np.full(len(ids), 2**32 - 1, dtype=np.uint32)
        highest = np.zeros(len(ids), dtype=np.uint32)
        start_at = 0
    print('Streaming from batch', start_at, 'with at most', scores.nbytes, 'bytes of samples', flush=True)
    last = 0
    for i in range(start_at, min(meta.num_row_groups, limit)):
        group = meta.row_group(i)
        if not local:
            time.sleep(max(0, last + 1.75 - time.monotonic()))
        last = time.monotonic()
        first, final = group.column(0), group.column(16)
        start = first.dictionary_page_offset or first.data_page_offset
        end = (final.dictionary_page_offset or final.data_page_offset) + final.total_compressed_size
        if final.path_in_schema != 'eqdcellcode' or not 0 < end - start < 6_000_000:
            raise ValueError('Invalid column layout')
        with Window(start, read_slice(start, end, local)) as source:
            reader = pq.ParquetFile(source, metadata=meta, read_dictionary=[
                col for col in COLUMNS if col != 'specieskey'])
            table = reader.read_row_group(i, columns=COLUMNS)
            if table.num_rows != group.num_rows or table.column_names != COLUMNS:
                raise ValueError('Incomplete projection')
            collect(table, lookup, scores, lowest, highest)
            del table, reader
        if i < 2 or not (i+1) % 25 or i+1 == min(meta.num_row_groups, limit):
            if shutil.disk_usage(root).free < 5 * 1024 ** 3:
                raise OSError('Insufficient free space')
            temp = checkpoint.with_suffix('.part')
            with temp.open('wb') as out:
                np.savez_compressed(out, processed=i+1, ids=ids, scores=scores,
                                    lowest=lowest, highest=highest)
            if temp.stat().st_size > LIMIT:
                raise ValueError('Oversized checkpoint')
            temp.replace(checkpoint)
            print('Summarized', i+1, 'of', meta.num_row_groups,
                  'batches for', int(np.count_nonzero(lowest == highest)), 'species', flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('directory', type=Path)
    way = cli.add_mutually_exclusive_group(required=True)
    way.add_argument('--file', type=Path)
    way.add_argument('--fetch', action='store_true')
    cli.add_argument('--limit', type=int, default=1737)
    args = cli.parse_args()
    project(args.directory, args.file, args.limit)
