"""Attach explicitly reviewed fish assessments to historical drainage areas.

Run with the source cache to verify the join. Packing the reviewed rows
alone requires no network access, Parquet reader or source downloads.
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import runpy

import journey_catalog as c

FILE = Path('assets/geography/fish-history.json')
FISH = {7898, 7777, 7878, 7745}


def reviewed():
    taxa, codes, assessments = set(), set(), set()
    for row in json.loads(FILE.read_text(encoding='utf-8')):
        assert row['species'] and row['status'] in ('EX', 'EW')
        for tid, latin, fb, red, assessment in row['species']:
            assert all(type(v) is int and v > 0 for v in (tid, fb, red, assessment))
            assert tid not in taxa and fb not in codes and assessment not in assessments
            assert c.name(tid) == latin and c.ranks[tid] == 1, (tid, latin)
            lineage = c.ancestors(tid)
            assert FISH.intersection(lineage)
            assert [c.name(k) for k in lineage if c.ranks[k] == 2] == [latin.split()[0]]
            taxa.add(tid)
            codes.add(fb)
            assessments.add(assessment)
            yield tid, latin, fb, red, assessment, row


def studies():
    for tid, latin, fb, red, assessment, row in reviewed():
        yield dict(id=tid, latin=latin, place=row['place'], status=row['status'],
                   description=row['description'],
                   sources=[['FishBase · ' + latin, f'https://www.fishbase.se/summary/{fb}'],
                            ['IUCN Red List · Assessment', f'https://www.iucnredlist.org/species/{red}/{assessment}'],
                            row['source']],
                   sites=[[*area, 0] for area in row['areas']])


def verify(cache):
    aquatic = runpy.run_path(str(Path(__file__).with_name('map-aquatic.py')))
    aquatic['verify'](cache, False)
    table = aquatic['tables'](cache / 'fish')
    stocks = defaultdict(list)
    for s in table('stocks', 'SpecCode Level IUCN_Code IUCN_ID IUCN_IDAssess'):
        if s['Level'] == 'species in general':
            stocks[s['SpecCode']].append((s['IUCN_Code'], s['IUCN_ID'], s['IUCN_IDAssess']))
    families = {r['FamCode']: r['Family'] for r in table('families', 'FamCode Family')}
    species = table('species', 'SpecCode Genus Species FamCode TaxIssue')
    codes = {s['SpecCode']: s for s in species}
    assert len(codes) == len(species)
    names = Counter(s['Genus'] + ' ' + s['Species'] for s in species)
    rows = list(reviewed())
    index = c.index({v[1] for v in rows}, {1})
    for tid, latin, fb, red, assessment, row in rows:
        item = codes[fb]
        assert names[latin] == 1 and item['Genus'] + ' ' + item['Species'] == latin
        assert [v for v in index[1, latin] if FISH.intersection(c.ancestors(v))] == [tid]
        assert not item['TaxIssue'], latin
        assert families[item['FamCode']] in [c.name(v) for v in c.ancestors(tid) if c.ranks[v] == 3], latin
        assert stocks[fb] == [(row['status'], red, assessment)], latin
    print('FishBase and Red List assessments checked', len(rows))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    c.load()
    verify(cli.parse_args().cache)
