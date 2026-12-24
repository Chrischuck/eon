"""Verify FishBase and SeaLifeBase names filed as synonyms by NCBI.

Only a unique two-way match can supplement the exact-name pass. A different
species with the same epithet, a second use of a name, or a shared family
alone never licenses transferring a range.
"""
from collections import defaultdict
from pathlib import Path
import csv
import hashlib
import re
import unicodedata

import journey_catalog as c


NAMES = Path('assets/geography/water-names.tsv')
# The pinned names.dmp is from the NCBI taxonomy dump. A new dump requires
# reviewing the alignments against the taxonomy packed with this release.
DUMP_SHA256 = 'be1ffcaa5bb2c3605d335797a51b29d05d96d607af45045256afe2428e089532'
BINOMIAL = re.compile(r'[A-Z][a-z]+ [a-z][a-z-]+')
FISH = {7898, 7777, 7878, 7745}


def authority(text):
    """Compare name authors and dates even if accents or brackets differ."""
    plain = unicodedata.normalize('NFKD', text or '').lower()
    letters = ''.join(ch for ch in plain if not unicodedata.combining(ch))
    if not re.search(r'\b(?:17|18|19|20)\d{2}\b', letters):
        return ''
    return re.sub(r'[\s.,()\[\]-]+', '', letters)


def references(tables):
    """Count every competing usage, including blocked or obsolete names."""
    out = defaultdict(list)
    for fish, table in tables:
        families = {r['FamCode']: r['Family'] for r in table('families', 'FamCode Family')}
        former = {r['SpecCode'] for r in table('stocks', 'SpecCode IUCN_Code')
                  if r['IUCN_Code'] in ('EX', 'EW')}
        cols = 'Genus Species SpecCode FamCode TaxIssue Author'
        for r in table('species', cols):
            name = f"{r['Genus']} {r['Species']}"
            if not BINOMIAL.fullmatch(name):
                continue
            code = r['SpecCode']
            allowed = code not in former and not r['TaxIssue']
            out[name].append((code if fish else -code, families.get(r['FamCode']),
                              r['Author'], allowed))
    return out


def from_dump(lines, refs, *, accept=None):
    accept = accept or eligible
    owners, options, authors = (defaultdict(set) for _ in range(3))
    canonical, synonyms = bytearray(len(c.ranks)), set()
    for line in lines:
        key, name, _, kind = line.rstrip('\n').removesuffix('\t|').split('\t|\t')
        if kind == 'authority':
            parts = name.split(' ', 2)
            if len(parts) == 3:
                taxon = ' '.join(parts[:2])
                if taxon in refs:
                    authors[int(key), taxon].add(authority(parts[2]))
        elif name in refs and kind in ('scientific name', 'synonym', 'genbank synonym',
                                      'equivalent name', 'includes', 'in-part',
                                      'misnomer', 'misspelling', 'basionym'):
            tid = int(key)
            owners[name].add(tid)
            options[tid].add(name)
            if kind == 'synonym':
                synonyms.add((tid, name))
        if kind == 'scientific name' and int(key) < len(c.ranks) and c.ranks[int(key)] == 1:
            if name == c.name(int(key)):
                canonical[int(key)] = 1
    for tid, name in sorted(synonyms):
        if (len(owners[name]) != 1 or len(options[tid]) != 1 or len(refs[name]) != 1
                or tid >= len(canonical) or not canonical[tid] or c.name(tid) in refs):
            continue
        code, family, author, valid = refs[name][0]
        if not valid or not authority(author) or authors[tid, name] != {authority(author)}:
            continue
        if accept(tid, c.name(tid), code, family):
            yield tid, c.name(tid), code, name, family, author


def eligible(tid, name, code, family):
    if not (1 < tid < len(c.ranks) and c.ranks[tid] == 1 and BINOMIAL.fullmatch(name)
            and c.name(tid) == name and family and code):
        return False
    chain = c.ancestors(tid)
    return (33208 in chain and bool(FISH.intersection(chain)) == (code > 0)
            and [c.name(i) for i in chain if c.ranks[i] == 3] == [family])


def export_names(path, refs, dest, *, accept=None):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(2**20), b''):
            digest.update(block)
    if digest.hexdigest() != DUMP_SHA256:
        raise ValueError('Different NCBI names file. Verify its date and review name changes first.')
    with path.open(encoding='utf-8') as stream:
        rows = list(from_dump(stream, refs, accept=accept))
    with dest.open('w', encoding='utf-8', newline='') as out:
        csv.writer(out, delimiter='\t', lineterminator='\n').writerows(rows)


def load_names(refs, source=NAMES):
    by_code, seen = {}, set()
    with source.open(encoding='utf-8', newline='') as stream:
        for key, name, number, synonym, family, author in csv.reader(stream, delimiter='\t'):
            tid, code = int(key), int(number)
            if (tid in seen or code in by_code or name in refs or not authority(author)
                    or not eligible(tid, name, code, family)
                    or refs.get(synonym) != [(code, family, author, True)]):
                raise ValueError(f'Conflicting aquatic name for {key} or record {number}')
            by_code[code] = (tid, synonym)
            seen.add(tid)
    return by_code
