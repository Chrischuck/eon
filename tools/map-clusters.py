"""Summarize public animal collection metadata with a named taxon or BOLD BIN.

Read only the deflated occurrence table, never the other members of the
release. Keep one coarse locality per country and links to the sampled
records. A BIN identifies a barcode cluster, not necessarily a species.
"""
import argparse
from collections import Counter, defaultdict
from functools import lru_cache
import gzip
import hashlib
import json
from pathlib import Path
import re
import zlib

import journey_catalog as c
from area_codes import areas, cell

SHA = '905361c39575d86bfc1f232aeb9cb87c12a3d5227167395f54d5326d76ec8ff8'
BIN = re.compile(r'(?<!\S)BOLD:[A-Z]{3}[0-9]{4}$')
PROCESS = re.compile(rb'[A-Z0-9]{3,24}-[0-9]{2}')
EXCLUDE = re.compile(rb'\b(?:captive|aquarium|zoo|commercial|clinical|hospital|farmed|market|'
                     rb'shipment|imported|fossil|ancient dna|laboratory|experimental)\b', re.I)


def lines(path):
    digest = hashlib.sha256()
    decoder = zlib.decompressobj(-15)
    size = crc = 0
    remainder = b''
    with path.open('rb') as f:
        for data in iter(lambda: f.read(128*1024), b''):
            digest.update(data)
            block = decoder.decompress(data, 12*1024*1024)
            if decoder.unconsumed_tail or decoder.unused_data:
                raise ValueError('Unexpected archive member')
            size += len(block)
            if size > 11359054294:
                raise ValueError('Unexpected occurrence table size')
            crc = zlib.crc32(block, crc)
            rows = (remainder + block).split(b'\n')
            remainder = rows.pop()
            yield from rows
    if remainder:
        yield remainder
    if not decoder.eof or digest.hexdigest() != SHA or crc != 1929178775 or size != 11359054294:
        raise ValueError('Expected occurrence.txt from the GBIF iBOL release 2026-07-24')


def catalog():
    c.load()
    wanted = defaultdict(list)
    for tid, rank in enumerate(c.ranks):
        if rank != 1:
            continue
        match = BIN.search(c.name(tid))
        if not match:
            continue
        branch = c.ancestors(tid)
        if 33208 not in branch:
            continue
        # Each column must refer to the same rank in both taxonomies.
        names = [(36-c.ranks[key], c.name(key).encode())
                 for key in branch if 2 <= c.ranks[key] <= 6]
        if names:
            wanted[match[0].encode()].append((tid, names))
    return wanted


def select(candidates, row):
    winners = []
    for tid, names in candidates:
        # The nearest named rank must be present. Reject any conflicting
        # assignments higher up. A duplicated cluster must resolve uniquely.
        if row[names[0][0]] == names[0][1] and all(not row[i] or row[i] == label for i, label in names):
            winners.append(tid)
    return winners[0] if len(winners) == 1 else None


BINOMIAL = re.compile(rb'[A-Z][a-z-]+ [a-z][a-z-]+')
# Provisional labels need a distinct letter-and-number code. "sp. 1"
# and unidentified, tentative or mixed names cannot identify a sample.
TAG = re.compile(rb'[A-Z][a-z-]+ sp\. (?=[A-Za-z0-9._-]*[A-Za-z])(?=\D*\d{2})[A-Za-z0-9][A-Za-z0-9._-]{4,45}')


def material_names():
    c.load()
    names = {}
    for tid, rank in enumerate(c.ranks):
        if rank != 1:
            continue
        label = c.name(tid).encode()
        if not (BINOMIAL.fullmatch(label) or TAG.fullmatch(label)):
            continue
        if 33208 in c.ancestors(tid):
            names[label] = tid if label not in names else 0
    return names


@lru_cache(maxsize=100000)
def classification(tid):
    return tuple((36-c.ranks[k], c.name(k).encode())
                 for k in c.ancestors(tid) if 2 <= c.ranks[k] <= 6)


def material_id(names, row):
    # A record with a BIN is handled separately. The scientific name
    # column must contain the complete species label, including any code.
    if row[39] or row[40] or not row[33] or not row[34]:
        return None
    tid = names.get(row[37])
    if not tid:
        return None
    higher = classification(tid)
    if (34, row[34]) not in higher or (33, row[33]) not in higher:
        return None
    if any(row[i] and row[i] != name for i, name in higher):
        return None
    return tid


def build(directory, specimens=False):
    wanted = material_names() if specimens else catalog()
    print('Animal labels' if specimens else 'Animal clusters', len(wanted), flush=True)
    lookup, extra = areas()
    result, skipped = {}, Counter()
    for n, line in enumerate(lines(directory / 'ibol-occurrences.deflate'), 1):
        if n % 3000000 == 0:
            print(n, 'records,', len(result), 'matched labels', flush=True)
        row = line.rstrip(b'\r').split(b'\t')
        if len(row) != 42 or row[29] != b'Animalia' or row[37 if specimens else 39] not in wanted:
            continue
        code, process = row[39], row[0]
        if (row[38] != b'MATERIAL_SAMPLE' or process != row[1]
                or not PROCESS.fullmatch(process)
                or row[41] != b'https://portal.boldsystems.org/record/' + process):
            continue
        if specimens:
            tid = material_id(wanted, row)
            code = row[37]
        else:
            if row[37] != code or row[40] != b'https://portal.boldsystems.org/bin/' + code:
                continue
            tid = select(wanted[code], row)
        if not tid or any(EXCLUDE.search(row[j]) for j in (5, 12, 16, 23)):
            continue
        country = row[14].decode().strip()
        region = lookup.get(country, country if country in extra else None)
        if region is None:
            skipped[country] += 1
            continue
        year = int(row[10][:4]) if len(row[10]) >= 4 and row[10][:4].isdigit() else 0
        if year and not 1800 <= year <= 2026:
            continue
        location = cell(row[35], row[36])
        tag, per_country = result.setdefault(tid, (code.decode(), {}))
        sample = [region, location, year, process.decode()]
        previous = per_country.get(region)
        if not previous or (bool(location), year, process.decode()) > (bool(previous[1]), previous[2], previous[3]):
            per_country[region] = sample
    print('Unmapped countries', skipped.most_common(10), flush=True)
    output = directory / ('materials.tsv.gz' if specimens else 'clusters.tsv.gz')
    temp = output.with_suffix('.part')
    with temp.open('wb') as out, gzip.GzipFile(filename='', fileobj=out, mode='wb', compresslevel=6, mtime=0) as f:
        for tid, (code, by_area) in sorted(result.items()):
            samples = sorted(by_area.values(), key=lambda s: (bool(s[1]), s[2], s[3]), reverse=True)
            kind = ('tagged' if ' sp. ' in code else 'material') if specimens else 'cluster'
            record = json.dumps([kind, code, samples[:12]], separators=(',', ':'))
            f.write(f'{tid}\t{record}\n'.encode())
    temp.replace(output)
    print(output, len(result), 'matching animal entries', flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('directory', type=Path)
    cli.add_argument('--specimens', action='store_true', help='Match sample labels instead of BIN identifiers')
    args = cli.parse_args()
    build(args.directory, args.specimens)
