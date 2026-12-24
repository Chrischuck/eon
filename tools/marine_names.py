"""Confirm marine names across NCBI, OBIS and the Catalogue of Life.

The main transfer uses unique binomials within a family and kingdom. This
second pass handles groups missing from that join and taxa assigned to
different families. For a family conflict require the original author and
year, an accepted CoL record and its explicit link to the OBIS AphiaID.
A synonym must also be the only candidate and have the same family.
"""
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile
import csv
import hashlib
import json
import re
import runpy

from aquatic_names import authority, BINOMIAL, DUMP_SHA256
import journey_catalog as c


NAMES = Path('assets/geography/sea-names.tsv')
CREDITS = NAMES.with_name('sea-credits.json')
URL = re.compile(r'https://(?:www\.marinespecies\.org|www\.molluscabase\.org|nemys\.ugent\.be)'
                 r'/(?:[a-z]+/)?aphia\.php\?p=taxdetails&id=([1-9]\d*)')
FIELDS = ['species', 'AphiaID', 'kingdom', 'phylum', 'class', 'order', 'family', 'genus']


def check_file(path, digest):
    sha = hashlib.sha256()
    with path.open('rb') as stream:
        for page in iter(lambda: stream.read(2**20), b''):
            sha.update(page)
    if sha.hexdigest() != digest:
        raise ValueError('Unexpected source version for ' + path.name)


def unique_taxa(rows):
    """Check every name and identifier, including unusable and ambiguous rows."""
    entries, owners = {}, {}
    for row in rows:
        name, key = row[:2]
        if entries.setdefault(name, row) != row:
            entries[name] = None
        if owners.setdefault(key, name) != name:
            owners[key] = None
    return {n: item for n, item in entries.items()
            if item and n and BINOMIAL.fullmatch(n) and item[1] and item[1] > 0
            and owners[item[1]] == n and item[7] == n.split()[0]}


def marine_table(parquet):
    def rows():
        for index in range(parquet.num_row_groups):
            table = parquet.read_row_group(index, columns=FIELDS)
            block = table.group_by(FIELDS).aggregate([])
            yield from zip(*(block[key].to_pylist() for key in FIELDS))
    return unique_taxa(rows())


def local_names(path, marine):
    """A competing NCBI usage, even in part, prevents a transfer."""
    check_file(path, DUMP_SHA256)
    owners, options, authors = {}, defaultdict(set), defaultdict(set)
    with path.open(encoding='utf-8') as stream:
        for line in stream:
            raw, name, _, kind = line.rstrip('\n').removesuffix('\t|').split('\t|\t')
            if kind == 'authority':
                parts = name.split(' ', 2)
                if len(parts) == 3:
                    label = ' '.join(parts[:2])
                    if label in marine:
                        authors[int(raw), label].add(authority(parts[2]))
                continue
            if name not in marine:
                continue
            tid = int(raw)
            if owners.setdefault(name, tid) != tid:
                owners[name] = 0
            if kind in ('synonym', 'scientific name'):
                options[tid].add((name, kind))
    return owners, options, authors


def select_names(marine, owners, options, wanted=None):
    for tid, choices in options.items():
        if wanted is not None and tid not in wanted:
            continue
        if tid >= len(c.ranks) or c.ranks[tid] != 1:
            continue
        latin = c.name(tid)
        if not BINOMIAL.fullmatch(latin):
            continue
        if (latin, 'scientific name') in choices:
            name = latin
        elif latin in marine or len(choices) != 1:
            continue
        else:
            name, kind = next(iter(choices))
            if kind != 'synonym':
                continue
        if owners.get(name) == tid and 131567 in c.ancestors(tid):
            yield name, tid

def checklists(archive, selected):
    tool = runpy.run_path('tools/map-checklist.py')
    check_file(archive, tool['CHECKSUM'])
    names = {n.encode() for n in selected}
    records = defaultdict(list)
    with ZipFile(archive) as z:
        permitted = tool['metadata'](z)
        with z.open('NameUsage.tsv') as f:
            size = tool['columns'](f, {0: 'ID', 3: 'sourceID', 6: 'status',
                                      7: 'scientificName', 8: 'authorship', 9: 'rank',
                                      10: 'notho', 13: 'genericName', 14: 'infragenericEpithet',
                                      15: 'specificEpithet', 16: 'infraspecificEpithet',
                                      46: 'extinct', 57: 'family', 64: 'phylum',
                                      65: 'kingdom', 68: 'link'})
            for line in f:
                if b'\taccepted\t' not in line or b'\tspecies\t' not in line:
                    continue
                row = line.rstrip(b'\n\r').split(b'\t')
                if len(row) != size or row[6] != b'accepted' or row[9] != b'species':
                    continue
                label = row[13] + b' ' + row[15]
                if label in names:
                    records[label.decode()].append([item.decode() for item in row])
    return records, permitted


def match(tid, latin, marine, ancestry, authors, listings, permitted):
    name, aphia, realm, phylum, cl, order, family, genus = marine
    if len(listings) > 1 or not realm or genus != name.split()[0]:
        return None
    # Match real shared ranks, never a pair of missing ranks.
    ranks = [bool(text and text == ancestry.get(k)) for k, text in
             [(3, family), (4, order), (5, cl), (6, phylum)]]
    if name != latin and not ranks[0]:
        return None
    if listings:
        row = listings[0]
        forms = {name, f'{row[13]} ({row[14]}) {row[15]}'}
        if row[7] not in forms or row[10] or row[16] or row[46] not in ('', 'false'):
            return None
        link = URL.fullmatch(row[68])
        if link and int(link[1]) != aphia:
            return None
        source = int(row[3] or 0)
        author = authority(row[8])
        if author and (authors - {''}) and authors != {author}:
            return None
        if (link and source in permitted and author and authors == {author}
                and row[65] == realm and ranks[3] and row[64] == phylum
                and re.fullmatch('[A-Z0-9]{2,12}', row[0])):
            return [tid, latin, aphia, name, 'registry', phylum, row[0], source, row[8]]
    # Some microbial and algal groups have no comparable kingdom rank
    # in the two taxonomies. Require the family plus two higher ranks.
    if name == latin and ranks[0] and sum(ranks) >= 3 and realm in {
            'Chromista', 'Protozoa', 'Bacteria', 'Archaea', 'Plantae', 'Fungi', 'Animalia'}:
        return [tid, latin, aphia, name, 'lineage', family, '-', 0, '-']
    return None


def resolve(folder, marine, dump, wanted=None):
    owners, options, authors = local_names(dump, marine)
    selected = dict(select_names(marine, owners, options, wanted))
    print('Checking', len(selected), 'marine names', flush=True)
    listings, permitted = checklists(folder / 'col-2026.zip', selected)
    results = {}
    for name, tid in selected.items():
        lineage = {c.ranks[k]: c.name(k) for k in c.ancestors(tid) if 3 <= c.ranks[k] <= 6}
        row = match(tid, c.name(tid), marine[name], lineage,
                    authors[tid, name], listings[name], permitted)
        if row:
            results[tid] = row
    used = sorted({row[7] for row in results.values() if row[7]})
    return results, {str(key): permitted[key] for key in used}


def propose(folder, parquet, dump, ids):
    """Write candidates outside the shipped tables for independent review."""
    wanted = {int(line.split()[0]) for line in ids.read_text().splitlines() if line.strip()}
    matches, credits = resolve(folder, marine_table(parquet), dump, wanted)
    out = ''.join('\t'.join(map(str, matches[tid])) + '\n' for tid in sorted(matches))
    (folder / NAMES.name).write_text(out, encoding='utf-8')
    (folder / CREDITS.name).write_text(json.dumps(credits, ensure_ascii=False, indent=2) + '\n',
                                     encoding='utf-8')
    print('Candidates for review', len(matches))


def read_names(file=NAMES):
    records = {}
    keys, names = set(), set()
    with file.open(encoding='utf-8') as stream:
        for raw in csv.reader(stream, delimiter='\t', quoting=csv.QUOTE_NONE):
            key, latin, num, name, method, group, code, source, author = raw
            tid, aphia, source = int(key), int(num), int(source)
            assert tid not in records and aphia not in keys and name not in names
            assert tid > 0 and aphia > 0 and BINOMIAL.fullmatch(latin) and BINOMIAL.fullmatch(name)
            assert c.ranks[tid] == 1 and c.name(tid) == latin and 131567 in c.ancestors(tid)
            if method == 'lineage':
                assert latin == name and (code, source, author) == ('-', 0, '-')
                rank = 3
            else:
                assert method == 'registry' and source > 0 and re.fullmatch('[A-Z0-9]{2,12}', code)
                assert authority(author)
                rank = 6
            assert any(c.ranks[k] == rank and c.name(k) == group for k in c.ancestors(tid))
            keys.add(aphia)
            names.add(name)
            records[tid] = [tid, latin, aphia, name, method, group, code, source, author]
    return records


def verify(folder, parquet, dump):
    reviewed = read_names()
    if dump:
        marine = marine_table(parquet)
        matches, credits = resolve(folder, marine, dump, set(reviewed))
        if credits != json.loads(CREDITS.read_text(encoding='utf-8')):
            raise ValueError('The marine checklist credits have changed')
        if matches != reviewed:
            raise ValueError('The marine name matches have changed. Check the source versions.')
    return reviewed
