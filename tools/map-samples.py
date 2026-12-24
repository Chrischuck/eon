"""Summarize public INSDC collection geography by NCBI ID. No sequence data.

Read the two CC BY 4.0 Darwin Core tables from GBIF (versions in docs/sources.md).
Only geographic metadata, year and attribution are retained. A sample country
does not prove native status, wild occurrence or continued presence.
"""
import argparse
from collections import Counter
from functools import lru_cache
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess
import time
from zipfile import ZipFile

import journey_catalog as c
from area_codes import areas, cell

FILES = {
    'insdc-sequences': '4f1fd2b35610c7e7beaa92816170b3e752a559999056f99fb8cdc416ba563620',
    'insdc-environment-sample-sequences': '1fac3db6cdc30bd01eb3564f1622389047c439ff5e745797cc8466045eb6504d'
}
PREFIX = b'https://www.ebi.ac.uk/ena/browser/view/Taxon:'
EXCLUDE = re.compile(rb'\b(captive|cultivated|cultivar|aquarium|zoo|market|experimental|synthetic|'
                     rb'lab(?:oratory)?|commercial|hospital|clinical|patient|hospitalized|sewage|'
                     rb'plantation|hatchery|trade|garden|greenhouse|imported|fossil|ancient dna)\b', re.I)
SAFE_ID = re.compile(rb'[A-Z]{1,7}[0-9]{4,15}')


@lru_cache(maxsize=120000)
def identify(tid, scientific):
    if tid <= 1 or tid >= len(c.ranks) or c.ranks[tid] != 1:
        return None
    if c.name(tid).encode() != scientific:
        return None
    lineage = c.ancestors(tid)
    if 131567 not in lineage or 10239 in lineage:
        return None
    return any(k in lineage for k in (33208, 33090, 4751))


def build(directory):
    lookup, extra = areas()
    c.load()
    result = {}
    skipped = Counter()
    for source, (name, checksum) in enumerate(FILES.items()):
        archive = directory / (name + '.zip')
        digest = hashlib.sha256()
        with archive.open('rb') as f:
            for data in iter(lambda: f.read(1024*1024), b''):
                digest.update(data)
        if digest.hexdigest() != checksum:
            raise ValueError(f'Unexpected release of {name}')
        with ZipFile(archive) as z, z.open('occurrence.txt') as stream:
            header = next(stream).rstrip().decode().split('\t')
            fields = [0, 7, 9, 10, 11, 14, 15, 18, 19]
            assert [header[k] for k in fields] == [
                'id', 'occurrenceRemarks', 'eventDate', 'country', 'locality', 'decimalLatitude',
                'decimalLongitude', 'taxonConceptID', 'scientificName']
            for n, raw in enumerate(stream, 1):
                if n % 1000000 == 0:
                    print(name, n, len(result), flush=True)
                parts = raw.rstrip(b'\r\n').split(b'\t')
                if len(parts) != len(header) or not parts[18].startswith(PREFIX):
                    continue
                taxon = parts[18][len(PREFIX):]
                if not taxon.isdigit() or not SAFE_ID.fullmatch(parts[0]):
                    continue
                tid = int(taxon)
                geocoded = identify(tid, parts[19])
                if geocoded is None or EXCLUDE.search(parts[11]) or EXCLUDE.search(parts[7]):
                    continue
                area = parts[10].decode().strip()
                region = lookup.get(area)
                code = cell(parts[14], parts[15]) if geocoded else 0
                if region is None:
                    if area in extra:
                        region = area
                    elif not area and code:
                        region = -1
                    else:
                        skipped[area] += 1
                        continue
                year = parts[9][:4]
                year = int(year) if year.isdigit() and len(year) == 4 else 0
                if year and not 1800 <= year <= 2026:
                    continue
                # Keep at most one representative per reporting territory.
                # Prefer a dated field record, then a recent collection.
                by_area = result.setdefault(tid, {})
                data = [region, code, year, parts[0].decode(), source]
                old = by_area.get(region)
                if not old or order(data) > order(old):
                    by_area[region] = data
    print('Unknown or unmapped regions', skipped.most_common(24))
    write_rows(directory / 'insdc.tsv.gz', result)


def write_rows(output, result):
    temp = output.with_suffix('.part')
    with temp.open('wb') as out, gzip.GzipFile(
            filename='', fileobj=out, mode='wb', compresslevel=6, mtime=0) as f:
        for tid in sorted(result):
            sample = sorted(result[tid].values(), key=order, reverse=True)[:12]
            f.write((str(tid)+'\t'+json.dumps(sample, separators=(',', ':'))+'\n').encode())
    temp.replace(output)
    print(output.name, 'species IDs with sample areas', len(result), flush=True)


def order(data):
    return bool(data[2]), bool(data[1]), data[2], data[3]


# Supplement geographic gaps with public, non-host sample areas. No
# organisms are cultured or analyzed. Do not download specimen descriptions,
# contributors, sequence files, individual metadata or precise coordinates.
SETS = {
    'archaea': 'tax_tree(2157)',
    'invertebrates': 'tax_tree(33208) AND NOT tax_tree(7742)',
    'vertebrates': 'tax_tree(7742) AND NOT tax_tree(40674)',
    'botany': 'tax_tree(2759) AND NOT tax_tree(33208)',
    'bacteria': 'tax_tree(2)'
}
FIELDS = 'accession,tax_id,scientific_name,country,collection_date'


def portal(directory, set_name):
    lookup, extra = areas()
    c.load()
    query = SETS[set_name] + ' AND country="*" AND NOT host="*"'
    result = {}
    # Stream metadata directly through the filter. Each sample is reduced
    # immediately to a reporting territory. Discard sub-country details.
    args = ['curl', '-fsSL', '--compressed', '--max-time', '1200', '--max-filesize',
            '650000000', '--user-agent', 'EonAtlas/1.0 (+https://github.com/Chrischuck/eon)',
            '-G', 'https://www.ebi.ac.uk/ena/portal/api/search',
            '--data-urlencode', 'query=' + query, '--data-urlencode', 'result=sample',
            '--data-urlencode', 'limit=0', '--data-urlencode', 'fields=' + FIELDS]
    with subprocess.Popen(args, stdout=subprocess.PIPE) as p:
        header = p.stdout.readline().strip()
        if header != FIELDS.replace(',', '\t').encode():
            raise ValueError('Unexpected or missing ENA response header')
        n = 0
        for n, row in enumerate(p.stdout, 1):
            if n % 500000 == 0:
                print(set_name, n, len(result), flush=True)
            parts = row.rstrip(b'\r\n').split(b'\t')
            if len(parts) != 5:
                continue
            acc, number, name, location, date = parts
            if not number.isdigit() or not re.fullmatch(rb'SAM[END][A-Z]?[0-9]{4,15}', acc):
                continue
            tid = int(number)
            if identify(tid, name) is None or EXCLUDE.search(location):
                continue
            country = location.split(b':', 1)[0].decode().strip()
            area = lookup.get(country, country if country in extra else None)
            if area is None:
                continue
            year = int(date[:4]) if len(date) >= 4 and date[:4].isdigit() else 0
            if year and not 1800 <= year <= 2026:
                continue
            by_area = result.setdefault(tid, {})
            data = [area, 0, year, acc.decode(), 2]
            if area not in by_area or order(data) > order(by_area[area]):
                by_area[area] = data
        if p.wait() or not result:
            raise ValueError('Incomplete ENA area download')
    print(set_name, n, 'metadata rows', flush=True)
    write_rows(directory / ('ena-' + set_name + '.tsv.gz'), result)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('directory', type=Path)
    cli.add_argument('--fetch-areas', nargs='+', choices=SETS)
    args = cli.parse_args()
    if not args.fetch_areas:
        build(args.directory)
    else:
        for index, name in enumerate(args.fetch_areas):
            if index:
                time.sleep(3)
            identify.cache_clear()
            c.ancestors.cache_clear()
            portal(args.directory, name)
