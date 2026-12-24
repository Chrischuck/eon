"""Read vetted place-specific species inventories offline.

The scope of each checklist is verified independently. Membership in a
general name registry does not establish that a species lives in a place.
"""
from collections import Counter, defaultdict
import csv
import hashlib
import io
import re
from zipfile import ZipFile

import journey_catalog as c

KINGDOMS = {'Animalia': 33208, 'Plantae': 33090, 'Fungi': 4751}
BINOMIAL = re.compile(r'[A-Z][a-z-]+ [a-z][a-z-]+')
TAIBIF = ('Shao · TaiBIF · Endemic species in Taiwan (2024)', 'https://doi.org/10.48580/d4gj',
          'CC0', 'Taiwan and offshore islands',
          'TaiBIF lists this species as endemic to Taiwan and its offshore islands.')


def taiwan(path):
    """Retain accepted species concepts only. Do not promote subspecies."""
    with ZipFile(path) as z, z.open('taxon.txt') as stream:
        raw = stream.read()
    if hashlib.sha256(raw).hexdigest() != '8aa3450d614b7a645a5a23ff31f9cf06c2a7c15f2b8986c70cb886af9d601704':
        raise ValueError('Review changed TaiBIF endemic checklist before use')
    rows = csv.DictReader(io.StringIO(raw.decode('utf-8-sig')), delimiter='\t', quoting=csv.QUOTE_NONE)
    for r in rows:
        if r['taxonRank'] != 'species' or r['taxonomicStatus'] != 'accepted':
            continue
        if r['taxonID'] != r['acceptedNameUsageID'] or r['scientificName'] != r['acceptedNameUsage']:
            continue
        code = r['taxonConceptID']
        assert re.fullmatch(r't[0-9]{7}', code)
        yield (r['scientificName'], r['genus'], r['family'], r['kingdom'], code)


def matched(rows, index):
    names = Counter(r[0] for r in rows)
    codes = Counter(r[4] for r in rows)
    for name, genus, family, kingdom, code in rows:
        if not BINOMIAL.fullmatch(name) or names[name] != 1 or codes[code] != 1:
            continue
        ids = index.get((1, name))
        if not ids or len(ids) != 1 or not family or not genus:
            continue
        tid = ids[0]
        path = c.ancestors(tid)
        if KINGDOMS.get(kingdom) not in path or genus != name.split()[0]:
            continue
        if not all(any(c.ranks[k] == rank and c.name(k) == label for k in path)
                   for rank, label in ((2, genus), (3, family))):
            continue
        yield tid, code


def inventories(folder, records, areas, credits, preview):
    """Fill gaps and offer comparisons with field or collection records.
    Skip all historical, recovery and country-map entries.
    """
    inputs = {'taiwan': (TAIBIF, taiwan)}
    tables = {}
    for key, (_, read) in inputs.items():
        path = folder / (key + '.zip')
        if preview and not path.exists():
            continue
        tables[key] = list(read(path))
    if not tables:
        return {}
    wanted = {row[0] for rows in tables.values() for row in rows}
    index = c.index(wanted, {1})
    result = defaultdict(list)
    for key, rows in tables.items():
        uses = 0
        for tid, code in matched(rows, index):
            if tid in areas or (tid in records and not records[tid].startswith(
                    (b'["grid"', b'["archive"', b'["catalogue"', b'["ocean"'))):
                continue
            result[tid].append([key, code])
            uses += 1
        if uses:
            assert key not in credits
            credits[key] = inputs[key][0]
        print('Regional inventory', key, uses, 'eligible species', flush=True)
    return result
