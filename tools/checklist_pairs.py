"""Find mutual NCBI / Catalogue of Life species synonyms for map review.

Require a single owner for both binomials in both sources. NCBI must
explicitly list the CoL name as a synonym. CoL must list the NCBI name as
a synonym pointing back to that exact accepted ID, in the same checklist
and family. Discard ambiguous, provisional and extinct taxa.
"""
from collections import Counter, defaultdict
from pathlib import Path
import csv
import re
import runpy
from zipfile import ZipFile

from aquatic_names import BINOMIAL, authority
import journey_catalog as c
from marine_names import check_file, local_names
from checklist_names import NAMES, reviewed_names

PAIRS = NAMES.with_name('checklist-pairs.tsv')
CODE = re.compile('[A-Z0-9]{2,12}')


def candidates(path, excluded):
    lookup = set()
    with path.open('rb') as f:
        for row in f:
            if not row.endswith(b'\t|\tsynonym\t|\n'):
                continue
            key, raw, _, _ = row.split(b'\t|\t')
            tid = int(key)
            if tid in excluded or not 1 < tid < len(c.ranks) or c.ranks[tid] != 1:
                continue
            name, current = raw.decode(), c.name(tid)
            if name != current and BINOMIAL.fullmatch(name) and BINOMIAL.fullmatch(current):
                lookup.update((name, current))
    owners, options, authors = local_names(path, lookup)
    wanted = {}
    for k, choices in options.items():
        if k in excluded or not 1 < k < len(c.ranks) or c.ranks[k] != 1:
            continue
        latin = c.name(k)
        if owners.get(latin) != k or (latin, 'scientific name') not in choices:
            continue
        aliases = {n for n, kind in choices if kind == 'synonym' and owners.get(n) == k and n != latin}
        if aliases:
            wanted[k] = (latin, aliases)
    return wanted, authors


def listings(z, tool, wanted):
    """Keep all species usages, including those which make a match unsafe."""
    labels = {n.encode() for name, options in wanted.values() for n in (name, *options)}
    rows = defaultdict(list)
    with z.open('NameUsage.tsv') as stream:
        size = tool['columns'](stream, {0: 'ID', 3: 'sourceID', 4: 'parentID', 6: 'status',
            7: 'scientificName', 8: 'authorship', 9: 'rank', 10: 'notho',
            13: 'genericName', 14: 'infragenericEpithet', 15: 'specificEpithet',
            16: 'infraspecificEpithet', 46: 'extinct', 57: 'family', 65: 'kingdom'})
        for line in stream:
            if b'\tspecies\t' not in line:
                continue
            row = line.rstrip(b'\r\n').split(b'\t')
            if len(row) != size or row[9] != b'species':
                continue
            latin = row[13] + b' ' + row[15]
            if latin in labels:
                rows[latin.decode()].append([r.decode() for r in row])
    return rows


def authority_agrees(k, name, reference, authors):
    marker = authority(reference)
    known = authors.get((k, name), set()) - {''}
    if marker:
        return not known or known == {marker}
    if not reference or not reference.strip():
        return False
    if not known:
        return True
    # Many botanical checklists omit years. Keep names with a single
    # matching normalized authorship when dates are stripped.
    return {re.sub(r'\d{4}', '', a) for a in known} == {authority(reference + ', 1900')[:-4]}


def identity(tid, latin, options, rows, authors, sources, kingdoms):
    if (not 1 < tid < len(c.ranks) or c.ranks[tid] != 1 or c.name(tid) != latin
            or not BINOMIAL.fullmatch(latin) or len(rows.get(latin, ())) != 1):
        return
    old, = rows[latin]
    choices = [n for n in options if any(v[6] == 'accepted' for v in rows.get(n, ()))]
    if len(choices) != 1 or len(rows[choices[0]]) != 1:
        return
    alias, = choices
    cur, = rows[alias]
    if (old[6] != 'synonym' or cur[6] != 'accepted' or old[4] != cur[0]
            or cur[0] == old[0] or old[3] != cur[3] or not cur[3].isdigit()
            or int(cur[3]) not in sources or not BINOMIAL.fullmatch(alias)):
        return
    path = c.ancestors(tid)
    families = [c.name(k) for k in path if c.ranks[k] == 3]
    realms = [kingdoms[k].decode() for k in path if k in kingdoms]
    if [c.name(k) for k in path if c.ranks[k] == 2] != [latin.split()[0]]:
        return
    for n, r in ((latin, old), (alias, cur)):
        if (not CODE.fullmatch(r[0]) or r[9] != 'species' or r[10] or r[16]
                or r[46] not in ('', 'false') or not r[57] or [r[57]] != families
                or [r[65]] != realms or r[7] != n or r[13] + ' ' + r[15] != n
                or not authority_agrees(tid, n, r[8], authors)):
            return
    return (tid, latin, cur[0], alias, cur[57], cur[3], old[0], old[8], cur[8])


class MutualNames:
    """Recheck both sides of each reviewed pair during a map build."""
    def __init__(self, path=PAIRS):
        self.pairs, self.names, self.rows = [], set(), defaultdict(list)
        with path.open(encoding='utf-8', newline='') as stream:
            for key, name, code, other, *proof in csv.reader(stream, delimiter='\t', quoting=csv.QUOTE_NONE):
                self.pairs.append((int(key), name, code, other, *proof))
                self.names.update((name.encode(), other.encode()))

    def observe(self, row, label):
        if label in self.names:
            self.rows[label.decode()].append([r.decode() for r in row])

    def links(self, matched, sources, kingdoms):
        used = set(matched.values())
        out = {}
        for candidate in self.pairs:
            tid, name, code, other, *_ = candidate
            verified = identity(tid, name, {other}, self.rows, {}, sources, kingdoms)
            if (verified != candidate or tid in used or code.encode() in matched or code in out):
                raise ValueError(f'Conflicting reciprocal checklist names for {tid} or {code}')
            out[code] = (tid, other)
            used.add(tid)
        return out


def prepare(folder, names, table=NAMES):
    archive = folder / 'col-2026.zip'
    tool = runpy.run_path('tools/map-checklist.py')
    check_file(archive, tool['CHECKSUM'])
    blocked = {tid for tid, *_ in reviewed_names(table)}
    wanted, authors = candidates(names, blocked)
    with ZipFile(archive) as z:
        sources = tool['metadata'](z)
        records = listings(z, tool, wanted)
        candidates_by_id = {}
        for tid, (name, choices) in sorted(wanted.items()):
            row = identity(tid, name, choices, records, authors, sources, tool['KINGDOMS'])
            if row:
                candidates_by_id[tid] = row
        uses = Counter(r[2] for r in candidates_by_id.values())
        matched = {r[2].encode(): k for k, r in candidates_by_id.items() if uses[r[2]] == 1}
        areas, _ = tool['records'](z, matched, sources)
    with (folder / PAIRS.name).open('w', encoding='utf-8', newline='') as stream:
        out = csv.writer(stream, delimiter='\t', quoting=csv.QUOTE_NONE, quotechar=None, lineterminator='\n')
        out.writerows(candidates_by_id[k] for k in sorted(areas))
    print(len(areas), 'reciprocal name pairs with checklist records ready for review')


if __name__ == '__main__':
    import argparse
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path)
    cli.add_argument('--names', type=Path, required=True)
    cli.add_argument('--table', type=Path, default=NAMES)
    args = cli.parse_args()
    c.load()
    prepare(args.folder, args.names, args.table)
