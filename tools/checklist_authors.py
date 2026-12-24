"""Recover checklist records where animal family classifications differ.

The ordinary Catalogue of Life join requires the same family. Here the
name, author and date must independently match. Export a review table, so
neither the full taxonomic archives nor a network request is needed at run
time. Rebuilds validate the local lineage and the linked distributions.
"""
import argparse
from collections import Counter
import csv
import json
from pathlib import Path
import re
import runpy
from zipfile import ZipFile

from aquatic_names import BINOMIAL, authority
import journey_catalog as c
from marine_names import local_names, checklists

TABLE = Path('assets/geography/checklist-authors.tsv')
SOURCES = TABLE.with_name('author-sources.json')


def ancestry(tid):
    path = c.ancestors(tid)
    if 33208 not in path:
        return {}
    ranks = {}
    for k in path:
        rank = c.ranks[k]
        if 2 <= rank <= 6:
            if rank in ranks:
                return {}
            ranks[rank] = c.name(k)
    return ranks


def compare(tid, latin, path, authors, listings, allowed):
    """Require an unambiguous accepted species and a second higher rank."""
    if len(listings) != 1 or not BINOMIAL.fullmatch(latin):
        return
    row, = listings
    if (row[6] != 'accepted' or row[9] != 'species' or row[10] or row[16]
            or row[46] not in ('', 'false') or row[65] != 'Animalia'
            or int(row[3] or 0) not in allowed or not re.fullmatch(r'[A-Z0-9]{2,12}', row[0])):
        return
    if (row[13] != path.get(2) or f'{row[13]} {row[15]}' != latin
            or row[7] not in (latin, f'{row[13]} ({row[14]}) {row[15]}')
            or not row[64] or path.get(6) != row[64]
            or row[57] and path.get(3) == row[57]):
        return
    author = authority(row[8])
    if not author or authors != {author}:
        return
    agreed = [rank for rank, col in ((4, 60), (5, 62)) if row[col] and row[col] == path.get(rank)]
    if agreed:
        rank = agreed[0]
        return [tid, latin, row[0], row[8], path.get(3, '-'), row[57] or '-',
                row[64], rank, path[rank], int(row[3])]


def prepare(folder, names, ids):
    archive = folder / 'col-2026.zip'
    candidates = {c.name(k) for k in ids if 1 < k < len(c.ranks) and c.ranks[k] == 1
                  and BINOMIAL.fullmatch(c.name(k)) and 33208 in c.ancestors(k)}
    owners, options, authors = local_names(names, candidates)
    selected = {latin: k for latin, k in owners.items()
                if k in ids and k and (latin, 'scientific name') in options[k]
                and c.name(k) == latin and authors[k, latin] - {''}}
    print('Checking', len(selected), 'uniquely named species with authorities', flush=True)
    listings, sources = checklists(archive, selected)
    possible = {}
    for name, k in selected.items():
        row = compare(k, name, ancestry(k), authors[k, name], listings[name], sources)
        if row:
            possible[k] = row
    uses = Counter(row[2] for row in possible.values())
    matched = {r[2].encode(): k for k, r in possible.items() if uses[r[2]] == 1}
    tool = runpy.run_path('tools/map-checklist.py')
    with ZipFile(archive) as z:
        records, _ = tool['records'](z, matched, sources)
    output, refs = [], set()
    for k, (code, areas) in sorted(records.items()):
        row = possible[k]
        assert row[2] == code
        points = [[a, *pair] for a, pair in areas.items()]
        points.sort(key=lambda p: ([1, 0, 2, 3][p[1]], str(p[0])))
        points = points[:12]
        refs.add(row[-1])
        refs.update(p[2] for p in points if p[2])
        output.append([*row, json.dumps(points, separators=(',', ':'), ensure_ascii=False)])
    with (folder / TABLE.name).open('w', encoding='utf-8', newline='') as f:
        writer = csv.writer(f, delimiter='\t', quoting=csv.QUOTE_NONE, quotechar=None, lineterminator='\n')
        writer.writerows(output)
    (folder / SOURCES.name).write_text(json.dumps({key: sources[key] for key in sorted(refs)},
                                                 indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(len(output), 'species ready for review', flush=True)


def verify_name(tid, name, code, author, local, listed, phylum, rank, group):
    """Check the catalog identity and classification stored with a reviewed name."""
    assert 1 < tid < len(c.ranks) and c.ranks[tid] == 1 and c.name(tid) == name
    lineage = ancestry(tid)
    assert BINOMIAL.fullmatch(name) and name.split()[0] == lineage.get(2)
    assert re.fullmatch('[A-Z0-9]{2,12}', code) and authority(author)
    assert lineage[6] == phylum and rank in (4, 5) and lineage[rank] == group
    assert lineage.get(3, '-') == local and (listed == '-' or listed != local)
    assert all(re.fullmatch('[A-Z][a-z-]+|-', value) for value in (local, listed))


def reviewed(table=TABLE, sources=SOURCES):
    credits = json.loads(sources.read_text(encoding='utf-8'))
    ids, labels, codes, refs = set(), set(), set(), set()
    with table.open(encoding='utf-8', newline='') as f:
        for row in csv.reader(f, delimiter='\t', quoting=csv.QUOTE_NONE):
            (key, name, code, author, local, listed, phylum, rank, group, source, text) = row
            tid, rank, points = int(key), int(rank), json.loads(text)
            verify_name(tid, name, code, author, local, listed, phylum, rank, group)
            assert tid not in ids and code not in codes and name not in labels
            ids.add(tid)
            codes.add(code)
            labels.add(name)
            refs.add(source)
            assert 1 <= len(points) <= 12 and len({key for key, *_ in points}) == len(points)
            for region, flag, ref in points:
                assert flag in (0, 1, 2, 3) and (flag != 3 or len(points) == 1)
                assert (type(region) is int and region >= 0) or isinstance(region, str) and region
                if ref:
                    refs.add(str(ref))
            yield tid, [code, tid, None, local, listed, author, int(source)], points
    assert set(credits) == refs


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path)
    cli.add_argument('--names', type=Path, required=True)
    cli.add_argument('--candidates', type=Path, default=TABLE)
    args = cli.parse_args()
    wanted = {int(r.split()[0]) for r in args.candidates.read_text().splitlines() if r.strip()}
    c.load()
    prepare(args.folder, args.names, wanted)
