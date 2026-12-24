"""Turn GABI 1.0's released ant checklists into coarse reporting regions.

The map only needs a representative point for the reporting polygon and
one GABI line reference per region. Individual collection coordinates have
known errors, so they are never used. Data matches Dryad jm63xsjh6, v5.
"""
import argparse
import csv
from collections import Counter, defaultdict
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
from zipfile import ZipFile

import shapefile
from shapely.geometry import Polygon
import journey_catalog as c


TABLE = 'GABI_Data_Release1.0_18012020.csv'
LAYER = 'Bentity2_shapefile_fullres'
DIGEST = {
    'shp': '73cff8f7de5269d8ef20c99899a8543a7239fd06ca3f8300b3e58f626c881677',
    'shx': '2f5033021855142eba8ccd012540a710e6f0bf96351cee6d6232d58b4bc2dcb8',
    'dbf': '5f5fd714aa4fc16a8bf21480ab8565edb3ee95b3e20d1cd165ed1e39db55f035',
    'csv': '93afbcbd283d9d7d4045d2be71a2200da1c554db780cc5f7a44020624215f2ac',
}
LABELS = {'Georgia_Europe(country)': 'Georgia (country)', 'Georgia US': 'Georgia, USA',
          'Washington': 'Washington, USA', 'Amazonas_Brazil': 'Amazonas, Brazil',
          'Chile_n': 'Northern Chile', 'Chile_nc': 'North-central Chile',
          'Chile_c': 'Central Chile', 'Chile_s': 'Southern Chile',
          'Congo': 'Republic of the Congo'}


def open_member(z, name):
    item, = [p for p in z.infolist() if not p.filename.startswith('__')
             and Path(p.filename).name == name]
    assert item.file_size <= (441000000 if name == TABLE else 25700000)
    return z.open(item)


def positions(z):
    buffers = {}
    for ext in ('shp', 'shx', 'dbf'):
        with open_member(z, LAYER+'.'+ext) as f:
            data = f.read()
        assert hashlib.sha256(data).hexdigest() == DIGEST[ext]
        buffers[ext] = io.BytesIO(data)
    areas = {}
    with shapefile.Reader(**buffers, encoding='latin-1') as table:
        for obj in table.iterShapeRecords():
            name = obj.record['BENTITY2_N']
            if name == 'Norde de Santander':  # Correct the polygon file to match the CSV.
                name = 'Norte de Santander'
            shape = obj.shape
            assert name and name not in areas and shape.shapeType == shapefile.POLYGON
            rings = list(shape.parts) + [len(shape.points)]
            polygons = [Polygon(shape.points[a:b]) for a, b in zip(rings, rings[1:]) if b-a >= 4]
            point = max(polygons, key=lambda p: p.area).representative_point()
            x, y = round(point.x, 3), round(point.y, 3)
            assert -180 <= x <= 180 and -90 <= y <= 90
            areas[name] = [x, y, LABELS.get(name, name)]
    assert len(areas) == 546
    return areas


def released(z, regions):
    digest = hashlib.sha256()
    with open_member(z, TABLE) as f:
        for block in iter(lambda: f.read(1024**2), b''):
            digest.update(block)
    assert digest.hexdigest() == DIGEST['csv']
    raw, skips = defaultdict(dict), Counter()
    with open_member(z, TABLE) as f:
        rows = csv.reader(io.TextIOWrapper(f, encoding='latin-1', newline=''))
        header = next(rows)
        assert [header[k] for k in (0, 5, 7, 15)] == [
            'gabi_acc_number', 'valid_species_name', 'dubious', 'bentity2_name']
        for row in rows:
            if len(row) != len(header) or row[7].strip():
                continue
            code, name, region = row[0], row[5], row[15]
            if not re.fullmatch(r'[A-Z][a-z]+\.[a-z][a-z-]+', name):
                continue
            if region not in regions or not re.fullmatch(r'GABI_\d{8}', code):
                skips[region] += 1
                continue
            raw[name.replace('.', ' ')].setdefault(region, int(code[5:]))
    print('Regional checklists', len(raw), 'skipped areas or IDs', skips.most_common(8))
    return raw


def build(folder):
    with ZipFile(folder / 'ant.zip') as z:
        regions = positions(z)
        raw = released(z, regions)
    c.load()
    names = c.index(set(raw), {1})
    matches = {}
    for name, records in raw.items():
        keys = [k for k in names[1, name] if 36668 in c.ancestors(k)]
        if len(keys) != 1:
            continue
        tid = keys[0]
        # Spread a small selection of geographic examples across the list
        # without preferentially picking the best-sampled place.
        places = sorted(records)
        if len(places) > 12:
            places = [places[round(i*(len(places)-1)/11)] for i in range(12)]
        matches[tid] = ['ants', [[*regions[p], records[p]] for p in places]]
    file = folder / 'ants.tsv.gz'
    with file.with_suffix('.part').open('wb') as out, gzip.GzipFile(
            fileobj=out, filename='', mode='wb', compresslevel=6, mtime=0) as f:
        for tid, row in sorted(matches.items()):
            data = json.dumps(row, separators=(',', ':'))
            f.write(f'{tid}\t{data}\n'.encode())
    file.with_suffix('.part').replace(file)
    print('Ant species with a region', len(matches))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path)
    build(cli.parse_args().folder)
