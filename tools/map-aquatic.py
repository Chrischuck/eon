"""Attach FishBase and SeaLifeBase native-water reports to the offline atlas.

Match a full, unique animal binomial, genus and family, or a reviewed NCBI
synonym with matching authorship, family and identifier. A country paired
with a fishing area narrows a reference point. Even the most specific
result here represents a region, not a sampled coordinate.
"""
import argparse
from collections import Counter, defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess

import pyarrow.parquet as pq

from area_codes import areas
from aquatic_names import export_names, load_names, references as name_references
import journey_catalog as c

ROOT = 'https://data.source.coop/cboettig/fishbase/{}/v26.06/parquet/'
DATASETS = {'fish': 'fb', 'sea-life': 'slb'}
HASHES = {
    'fish/species.parquet': '87c99bc57f368c6102ea4042e7e6c8019c7405d5a352ead840f06244609ab101',
    'fish/families.parquet': '2f5e806d0af38aa4fe5422d29cdff94a2532382203b0d6b60412e48f4f4b4147',
    'fish/country.parquet': '339273688bad4b66fdcfc250ce86588a031241f852f975701d78369167418609',
    'fish/countref.parquet': 'cd0a8183552d2c6ce9fdb6bd8c9737ba59d4267f9924a503d4e3957fa5168370',
    'fish/countfao.parquet': '821480d8ed653dbf46646eacfbb8c1a6ae3df06db16dc09fc644506d7a49c4a9',
    'fish/faoareas.parquet': '3ee5a509c9817c72803e980921f87fc0378a6c5bdac1cee4994239f8e9c116f6',
    'fish/stocks.parquet': '8168fc0556265033ce19ca4bb62c3559250b4d5c63932bc74137ec67a100e6cc',
    'sea-life/species.parquet': 'ed34c481f06e7b81af0fdca8f38309b13184b83afc87ed357710f5ff3e369df6',
    'sea-life/families.parquet': '8ee7c031b84585ae1f4b3381a927357201d9f07447e8da49046d9f8274f5576c',
    'sea-life/country.parquet': '95dc14880a229d8a384948ab23d174b04b15bd481ede37202ca000ec3a7464ef',
    'sea-life/countref.parquet': '400057d9bc5d984e44664b5235e04263efd1ca1bb15785ed9c9a12dbe0398af9',
    'sea-life/countfao.parquet': '58d0ddd7564bb1e721cb0da39653638050dd047676df7cdb2b4a235ab2015f7c',
    'sea-life/faoareas.parquet': '947696f5b6e55d3ba1fb72278d7d2584013651950983f690a0b52d82cabd4ba0',
    'sea-life/stocks.parquet': '24415aaa67e8e224b29717ae0cf12758a327f5cbd272a585c11d7389fead3d3f',
}
FISH = {7898, 7777, 7878, 7745}
NATIVE = {'native', 'endemic'}
BINOMIAL = re.compile(r'[A-Z][a-z]+ [a-z][a-z-]+')
# Parts of larger territories with distinct country table entries.
ISLANDS = {
    '152': 'Chile', '152A': 'Easter Island', '218A': 'Galapagos', '260B': 'Bassas da India',
    '260C': 'Crozet Islands', '260J': 'Juan de Nova Island', '620A': 'Madeira', '620B': 'Azores',
    '724A': 'Canary Islands', '826E': 'Ascension', '840A': 'Alaska', '840B': 'Hawaii',
    'I04': 'Prince Edward Islands', 'I11': 'Macquarie Island', 'I16': 'Andaman and Nicobar',
}
INLAND = {
    'Brunei Daruss.': 'Brunei', 'Taiwan/ChTaipei': 'Taiwan',
    'Congo (Brazza.)': 'Republic of the Congo', 'Congo (DR;Kin.)': 'Democratic Republic of the Congo',
    'Salvador [El]': 'El Salvador', 'Falk./Malv. Is.': 'Falkland Islands',
    'Ivory coast': 'Ivory Coast', 'Korea (North)': 'North Korea', 'Korea (South)': 'South Korea',
    'Macau / Macao': 'Macau', 'Reunion [La]': 'Réunion', 'Sudan (North)': 'Sudan',
    'UK Gr. Britain': 'United Kingdom', 'US of America': 'United States',
}


def verify(folder, fetch):
    for part, digest in HASHES.items():
        path = folder / part
        if not path.exists() and fetch:
            path.parent.mkdir(parents=True, exist_ok=True)
            temp = path.with_suffix('.part')
            url = ROOT.format(DATASETS[path.parent.name]) + path.name
            subprocess.run(['curl', '-fSsL', '--max-filesize', '10000000',
                            '--max-time', '120', '-o', str(temp), url], check=True)
            if hashlib.sha256(temp.read_bytes()).hexdigest() != digest:
                raise ValueError('Review changed table ' + part)
            temp.replace(path)
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError('Unexpected table ' + part)


def countries(items, waters):
    lookup, extra = areas()
    regions = json.loads(Path('regions.js').read_text().split('=', 1)[1].strip()[:-1])
    for key in ('Alaska', 'Hawaii'):
        lookup[key], = [i for i, region in enumerate(regions) if region[0] == key]
    inland, marine = {}, {}
    for row in items:
        code, short, iso = row['C_Code'], row['PAESE'], row['ISO3Alpha']
        for name in [INLAND.get(short), row['Note'], short]:
            if name in lookup or name in extra:
                inland[code] = lookup.get(name, name)
                break
        key = ':' + ISLANDS[code] if code in ISLANDS else iso
        if key not in waters['sea']:
            continue
        label, numeric, sectors = waters['sea'][key]
        if key == iso and (not numeric or numeric != row['ISO1Num']):
            continue
        for area, (x, y) in sectors.items():
            marine[code, int(area)] = [x, y, label, int(area)]
    return inland, marine


def verified_species(table, is_fish, aliases):
    families = {r['FamCode']: r['Family'] for r in table('families', 'FamCode Family')}
    # Exclude historical and captive-only taxa from native-water suggestions.
    former = {r['SpecCode'] for r in table('stocks', 'SpecCode IUCN_Code')
              if r['IUCN_Code'] in ('EX', 'EW')}
    species = table('species', 'Genus Species SpecCode FamCode TaxIssue Saltwater Fresh')
    names = Counter(f"{s['Genus']} {s['Species']}" for s in species)
    wanted = {name for name, count in names.items() if count == 1 and BINOMIAL.fullmatch(name)}
    index = c.index(wanted, {1})
    accepted = {}
    for s in species:
        spec = s['SpecCode']
        name = f"{s['Genus']} {s['Species']}"
        if spec in former or s['TaxIssue'] or name not in wanted:
            continue
        candidates = [i for i in index[1, name] if 33208 in c.ancestors(i)]
        alias = aliases.get(spec if is_fish else -spec)
        if alias:
            tid, synonym = alias
            if candidates or synonym != name:
                raise ValueError(f'Aquatic synonym now has a competing name: {name}')
            accepted[spec] = (tid, s['Fresh'], s['Saltwater'])
            continue
        if len(candidates) != 1:
            continue
        tid, = candidates
        lineage = c.ancestors(tid)
        if bool(FISH.intersection(lineage)) != is_fish:
            continue
        if [c.name(i) for i in lineage if c.ranks[i] == 2] != [s['Genus']]:
            continue
        if [c.name(i) for i in lineage if c.ranks[i] == 3] != [families.get(s['FamCode'])]:
            continue
        assert spec > 0 and spec not in accepted
        accepted[spec] = (tid, s['Fresh'], s['Saltwater'])
    return accepted


def references(rowset):
    # Any conflicting presence or origin for the same unit requires review.
    included, disputed = set(), set()
    for r in rowset:
        place = r.get('AreaCode', r.get('C_Code'))
        pair = r['SpecCode'], place
        valid = (r['Status'] or '').lower() in NATIVE and (
            r.get('CurrentPresence', 'present') or '').lower() == 'present'
        (included if valid else disputed).add(pair)
    return included - disputed


def limited(items):
    # Preserve breadth across seas for cosmopolitan animals. Interleave
    # equally supported sectors, then subsample if still above the UI limit.
    out = []
    groups = defaultdict(list)
    for code in sorted(items, key=str):
        groups[code.split('/')[0] if str(code).startswith('@') else 'inland'].append(code)
    for i in range(max(map(len, groups.values()))):
        out.extend(group[i] for group in groups.values() if i < len(group))
    # Lead with a coastal or country reference, never a vast offshore
    # statistical area when finer native records are available.
    out.sort(key=lambda v: str(v).startswith('@') and '/' not in v)
    return out if len(out) <= 12 else [out[round(i * (len(out)-1) / 11)] for i in range(12)]


def tables(folder):
    def table(file, names):
        return pq.read_table(folder / (file + '.parquet'), columns=names.split()).to_pylist()
    return table


def assemble(folder, waters, directory, matches, aliases):
    table = tables(folder)
    is_fish = folder.name == 'fish'
    valid = verified_species(table, is_fish, aliases)
    inland, marine = countries(table('countref', 'C_Code PAESE Note ISO1Num ISO3Alpha'), waters)
    reports = table('country', 'SpecCode C_Code Status CurrentPresence Freshwater Saltwater')
    present = references(reports)
    seas = references(table('faoareas', 'SpecCode AreaCode Status'))
    coastal = set()
    found = defaultdict(set)
    for r in reports:
        spec, code = r['SpecCode'], r['C_Code']
        if spec not in valid or (spec, code) not in present:
            continue
        _, fresh, salt = valid[spec]
        if fresh and r['Freshwater'] and code in inland:
            found[spec].add(inland[code])
        if salt and r['Saltwater']:
            coastal.add((spec, code))

    narrowed = set()
    for r in table('countfao', 'SpecCode C_Code AreaCode'):
        spec, code, area = r['SpecCode'], r['C_Code'], r['AreaCode']
        if (spec, code) not in coastal or (spec, area) not in seas or (code, area) not in marine:
            continue
        marker = f'@{area}/{code}'
        location = marine[code, area]
        assert directory.setdefault(marker, location) == location
        found[spec].add(marker)
        narrowed.add((spec, area))
    for spec, area in seas - narrowed:
        if spec not in valid or not valid[spec][2] or str(area) not in waters['areas']:
            continue
        name, x, y = waters['areas'][str(area)]
        marker = f'@{area}'
        directory[marker] = [x, y, name, area]
        found[spec].add(marker)

    print(folder.name, len(valid), 'validated names,', len(found), 'with native reports')
    for spec, places in found.items():
        tid = valid[spec][0]
        assert tid not in matches
        # Positive record numbers are FishBase. Negative are SeaLifeBase.
        code = spec if is_fish else -spec
        matches[tid] = ['aquatic', code, limited(places)]
        if code in aliases:
            matches[tid].append(aliases[code])


def habitat_table(folder, table):
    """Let the basin importer check salinity without loading the geospatial and
    parquet libraries in the same environment. Only export habitat flags.
    """
    species = table('species', 'SpecCode Genus Species Fresh Brack Saltwater')
    output = folder / 'fish-habitats.tsv'
    temp = output.with_suffix('.part')
    with temp.open('w', encoding='utf-8') as fp:
        for row in sorted(species, key=lambda x: x['SpecCode']):
            name = f"{row['Genus']} {row['Species']}"
            if not BINOMIAL.fullmatch(name):
                continue
            scope = ('fresh' if row['Fresh'] else 'brackish' if row['Brack'] else
                     'marine' if row['Saltwater'] else 'unknown')
            fp.write(f"{row['SpecCode']}\t{name}\t{scope}\n")
    temp.replace(output)


def build(cache, folder, fetch, names=None):
    verify(cache, fetch)
    waters = json.loads((folder / 'waters.json').read_text())
    c.load()
    sources = name_references((name == 'fish', tables(cache / name)) for name in DATASETS)
    if names:
        export_names(names, sources, folder / 'water-names.tsv')
        print('Review the name matches in', folder / 'water-names.tsv')
        return
    aliases = load_names(sources)
    habitat_table(folder, tables(cache / 'fish'))
    directory, matches = {}, {}
    for name in DATASETS:
        assemble(cache / name, waters, directory, matches, aliases)
    print(sum(len(row) == 4 for row in matches.values()), 'native-water reports under listed synonyms')
    output = folder / 'aquatic.tsv.gz'
    part = output.with_suffix('.part')
    with part.open('wb') as data, gzip.GzipFile(
            fileobj=data, filename='', mode='wb', compresslevel=6, mtime=0) as out:
        for tid, row in sorted(matches.items()):
            encoded = json.dumps(row, ensure_ascii=False, separators=(',', ':'))
            out.write(f'{tid}\t{encoded}\n'.encode())
    (folder / 'offshore.json').write_text(json.dumps(directory, ensure_ascii=False, sort_keys=True) + '\n')
    part.replace(output)
    print(len(matches), 'matched species,', len(directory), 'marine regions')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path, help='Parent of the fish/ and sea-life/ caches')
    cli.add_argument('folder', type=Path, help='Location of waters.json and output files')
    cli.add_argument('--fetch', action='store_true', help='Retrieve missing, pinned tables')
    cli.add_argument('--names', type=Path, help='Generate water-names.tsv for review from NCBI names.dmp')
    args = cli.parse_args()
    build(args.cache, args.folder, args.fetch, args.names)
