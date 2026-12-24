"""Match an unambiguous older species name to Kew's accepted-name geography.

The shipping table is independent of the illustration catalog. Only the
offline preparation step needs WCVP. A map under another name is never a
donor to a third species.
"""
from collections import defaultdict, Counter
import csv
import hashlib
import io
import json
from pathlib import Path
import re
from zipfile import ZipFile

import journey_catalog as c
from plant_history import SOURCE, DIGEST

TABLE = Path('assets/geography/plant-names.tsv')
BINOMIAL = re.compile(r'[A-Z][a-z]+ [a-z][a-z-]+')
IPNI = re.compile(r'\d+-\d+')


def regions():
    # The first 369 are WGSRPD level 3 botanical countries. Some ISO codes
    # in the following political-country table happen to be identical.
    rows = json.loads(Path('regions.js').read_text().split('=', 1)[1].strip()[:-1])
    codes = {row[3]: i for i, row in enumerate(rows[:369])}
    assert len(codes) == 369 and codes['ABT'] == 0 and codes['ZIM'] == 368
    return codes


def families(tid):
    return [c.name(i) for i in c.ancestors(tid) if c.ranks[i] == 3]


def genus(tid):
    return [c.name(i) for i in c.ancestors(tid) if c.ranks[i] == 2]


def names():
    by_name = defaultdict(list)
    for tid, rank in enumerate(c.ranks):
        if rank == 1 and BINOMIAL.fullmatch(c.name(tid)) and 58023 in c.ancestors(tid):
            by_name[c.name(tid)].append(tid)
    return by_name


def taxa(archive):
    with archive.open('wcvp_names.csv') as f:
        stream = io.TextIOWrapper(f, encoding='utf-8-sig')
        header = next(stream).rstrip().split('|')
        assert [header[i] for i in (21, 23, 26, 28, 29)] == [
            'taxon_name', 'accepted_plant_name_id', 'homotypic_synonym', 'powo_id', 'hybrid_formula']
        for line in stream:
            row = line.rstrip('\r\n').split('|')
            if row[2] == 'Species':
                yield row


def joins(archive, wanted, index):
    # Count all homonyms before discarding invalid, ambiguous and hybrid
    # names. A single eligible row among two authorities is still ambiguous.
    matches = defaultdict(list)
    for row in taxa(archive):
        if row[21] in wanted:
            matches[row[21]].append(row)
    links = {}
    for latin, rows in matches.items():
        if len(rows) != 1:
            continue
        row, = rows
        tid, = index[latin]
        if (row[3] != 'Synonym' and not (row[3] == 'Illegitimate' and row[26] == 'T')):
            continue
        if (row[5] or row[7] or row[29] or not row[22] or not IPNI.fullmatch(row[28])
                or not row[23].isdigit() or row[0] == row[23] or families(tid) != [row[4]]
                or genus(tid) != [row[6]] or latin != row[6] + ' ' + row[8]):
            continue
        links[tid] = row
    keys = {row[23] for row in links.values()}
    accepted = {r[0]: r for r in taxa(archive) if r[0] in keys and r[0] == r[23] and r[3] == 'Accepted'}
    for tid, old in links.items():
        new = accepted.get(old[23])
        if (not new or old[4] != new[4] or new[5] or new[7] or new[29] or not new[22]
                or not IPNI.fullmatch(new[28]) or not BINOMIAL.fullmatch(new[21])
                or new[28] == old[28] or new[21] == old[21]):
            continue
        targets = index.get(new[21], [])
        if targets and (len(targets) != 1 or families(targets[0]) != [new[4]]
                        or genus(targets[0]) != [new[6]]):
            continue
        yield tid, old, new


def areas(archive, keys, codes):
    result = defaultdict(lambda: [set(), set()])
    with archive.open('wcvp_distribution.csv') as f:
        rows = csv.DictReader(io.TextIOWrapper(f, encoding='utf-8-sig'), delimiter='|', quoting=csv.QUOTE_NONE)
        for row in rows:
            key = row['plant_name_id']
            if key not in keys or row['area_code_l3'] not in codes:
                continue
            if (row['extinct'] != '0' or row['location_doubtful'] != '0'
                    or row['introduced'] not in ('0', '1')):
                continue
            result[key][int(row['introduced'])].add(row['area_code_l3'])
    return result


def generate(wanted):
    digest = hashlib.sha256()
    with SOURCE.open('rb') as f:
        for block in iter(lambda: f.read(1048576), b''):
            digest.update(block)
    assert digest.hexdigest() == DIGEST, 'Review WCVP version and names before updating'
    index = names()
    included = {latin for latin, ids in index.items() if len(ids) == 1 and wanted(ids[0])}
    with ZipFile(SOURCE) as archive:
        pairs = list(joins(archive, included, index))
        groups = areas(archive, {new[0] for _, _, new in pairs}, regions())
    for tid, old, new in sorted(pairs):
        home, away = groups[new[0]]
        if not home or home & away:
            continue
        method = 'homotypic' if old[26] == 'T' else 'synonym'
        row = [str(tid), old[21], old[4], old[0], old[28], new[21], new[0], new[28],
               method, ','.join(sorted(home)), ','.join(sorted(away)) or '-']
        yield '\t'.join(row) + '\n'


def verified():
    codes, last, earlier = regions(), 0, set()
    with TABLE.open(encoding='utf-8') as f:
        for row in csv.reader(f, delimiter='\t', quoting=csv.QUOTE_NONE):
            key, latin, family, old, ref, accepted, pid, current, method, native, introduced = row
            tid = int(key)
            assert last < tid and c.ranks[tid] == 1 and c.name(tid) == latin
            assert 58023 in c.ancestors(tid) and families(tid) == [family] and genus(tid) == [latin.split()[0]]
            assert BINOMIAL.fullmatch(latin) and BINOMIAL.fullmatch(accepted) and latin != accepted
            assert old.isdigit() and pid.isdigit() and old != pid
            assert IPNI.fullmatch(ref) and IPNI.fullmatch(current) and ref != current and ref not in earlier
            assert method in ('homotypic', 'synonym')
            home = [codes[code] for code in native.split(',')]
            away = [codes[code] for code in introduced.split(',')] if introduced != '-' else []
            assert home and len(set(home + away)) == len(home) + len(away)
            earlier.add(ref)
            last = tid
            yield tid, ['plantName', ref, accepted, current, method, home, away]


def pack(records, regional, encode):
    counts = Counter()
    for tid, data in verified():
        assert tid not in regional and tid not in records, 'Review new evidence for ' + c.name(tid)
        counts[data[4]] += 1
        counts['native'] += len(data[5])
        counts['introduced'] += len(data[6])
        records[tid] = encode(data)
    return dict(counts)


if __name__ == '__main__':
    c.load()
    present = {tid for tid, _ in verified()}
    assert present and ''.join(generate(present.__contains__)) == TABLE.read_text(encoding='utf-8')
    print(len(present), 'published names and their regions match WCVP 16')
