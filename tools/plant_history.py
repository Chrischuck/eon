"""Verify regional plant history against the pinned WCVP release.

The release packer needs only the reviewed table and the local taxonomy.
The full check also reads the source archive and botanical country outlines.
"""
from collections import defaultdict
import csv
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile

import journey_catalog as c

TABLE = Path('assets/geography/former-plants.tsv')
SOURCE = Path('sources/wcvp.zip')
DIGEST = 'd32ea2b3a85e489b14e83bcc9eae7274532e1d113753f7be290d4b2dfde573fa'


def reviewed():
    used, names, refs = set(), set(), set()
    with TABLE.open(encoding='utf-8') as stream:
        for row in csv.reader(stream, delimiter='\t', quoting=csv.QUOTE_NONE):
            key, latin, family, pid, ref, region, raw = row
            tid, sites = int(key), json.loads(raw)
            assert tid not in used and pid not in names and ref not in refs
            assert c.ranks[tid] == 1 and c.name(tid) == latin and len(latin.split()) == 2
            lineage = c.ancestors(tid)
            assert 33090 in lineage and [c.name(i) for i in lineage if c.ranks[i] == 3] == [family]
            assert [c.name(i) for i in lineage if c.ranks[i] == 2] == [latin.split()[0]]
            assert pid.isdigit() and re.fullmatch(r'\d+-\d+', ref) and re.fullmatch('[A-Z]{3}', region)
            assert sites and len({name for x, y, name in sites}) == len(sites)
            for x, y, name in sites:
                assert -180 <= x <= 180 and -90 <= y <= 90 and name
            used.add(tid)
            names.add(pid)
            refs.add(ref)
            yield tid, latin, family, pid, ref, region, sites


def verify():
    from shapely.geometry import Point, shape

    rows = list(reviewed())
    wanted = {v[3]: v for v in rows}
    index = c.index({row[1] for row in rows}, {1})
    with SOURCE.open('rb') as stream:
        digest = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1 << 20), b''):
            digest.update(chunk)
    assert digest.hexdigest() == DIGEST, 'Review names and regional status before changing WCVP versions'
    distributions = defaultdict(list)
    matched = set()
    with ZipFile(SOURCE) as z:
        with z.open('wcvp_names.csv') as stream:
            header = next(stream).decode().strip().split('|')
            for line in stream:
                pid = line.split(b'|', 1)[0].decode()
                if pid not in wanted:
                    continue
                v = dict(zip(header, line.decode().rstrip('\r\n').split('|')))
                tid, latin, family, _, ref, _, _ = wanted[pid]
                assert v['taxon_status'] == 'Accepted' and v['taxon_rank'] == 'Species'
                assert v['genus_hybrid'] == v['species_hybrid'] == ''
                assert (v['taxon_name'], v['family'], v['powo_id']) == (latin, family, ref)
                assert [i for i in index[1, latin] if 33090 in c.ancestors(i)] == [tid]
                assert not v['geographic_area'].endswith('(?)') and pid not in matched
                matched.add(pid)
        with z.open('wcvp_distribution.csv') as stream:
            header = next(stream).decode().strip().split('|')
            for line in stream:
                pid = line.split(b'|', 2)[1].decode()
                if pid in wanted:
                    v = dict(zip(header, line.decode().rstrip('\r\n').split('|')))
                    distributions[pid].append((v['area_code_l3'], v['introduced'], v['extinct'], v['location_doubtful']))
    assert matched == distributions.keys() == wanted.keys()
    polygons = json.loads(Path('sources/level3.geojson').read_text())['features']
    regions = {v['properties']['LEVEL3_COD']: shape(v['geometry']) for v in polygons}
    # See docs/geography.md for two islands missing from the outline
    # and one region across a botanical country boundary.
    exceptions = {(141781, -178.32, 28.43, 'Kure Atoll'),
                  (3808258, -135.03, -23.15, 'Taravai · Gambier Islands'),
                  (3846435, 74.2, 36.2, 'Gilgit-Baltistan')}
    for tid, latin, _, pid, _, region, sites in rows:
        assert distributions[pid] == [(region, '0', '1', '0')], latin
        for x, y, name in sites:
            if not regions[region].covers(Point(x, y)):
                exceptions.remove((tid, x, y, name))
    assert not exceptions
    print('Verified historical plant distributions', len(rows), 'regional references', sum(len(r[6]) for r in rows))


if __name__ == '__main__':
    c.load()
    verify()
