"""Match accepted species to the 2026 Catalogue of Life Base release.

Uses Distribution.tsv and the published country of a name-bearing type.
The country of a type is deliberately weaker evidence than a distribution.
No specimen coordinates, collector names or specimen notes are exported.
"""
import argparse
from collections import Counter
from functools import lru_cache
import gzip
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile

import journey_catalog as c
from checklist_names import ChecklistNames, NAMES
from checklist_pairs import MutualNames
from checklist_regions import bioregions, published_places

CHECKSUM = '78f7894175652561d36b72a56a0bbeeda3c85d78309f9db5f2f39eb136a8dc82'
KINGDOMS = {33208: b'Animalia', 33090: b'Plantae', 4751: b'Fungi',
            2: b'Bacteria', 2157: b'Archaea'}
REJECT = re.compile(r'\b(?:except|extinct|introduced|uncertain|possibly|cultivated|'
                    r'escaped|probably|formerly|doubtful|fossil|captivity)\b|[?]', re.I)


def metadata(z):
    """Credit the underlying checklist where specified. Skip unspecified rights."""
    sources = {}
    for name in z.namelist():
        if not re.fullmatch(r'source/\d+.yaml', name):
            continue
        fields = dict(re.findall('^(key|title|versionDoi|doi|license): (.+)$',
                                 z.read(name).decode(), re.M))
        if fields.get('license') not in ('cc by', 'cc0'):
            continue
        doi = fields.get('versionDoi', fields.get('doi'))
        key = int(fields['key'])
        assert name == f'source/{key}.yaml'
        label = fields['title'].strip('"\' ')
        assert len(label) > 1 and not re.search(r'[\t<>]', label), (key, label)
        url = 'https://doi.org/' + doi if doi else 'https://www.checklistbank.org/dataset/' + str(key)
        assert not re.search(r'["<>\s]', url)
        sources[key] = [label, url, fields['license'].upper()]
    return sources


def columns(stream, expected):
    header = next(stream).decode('utf-8-sig').rstrip('\n\r').split('\t')
    assert [header[i] for i in expected] == ['col:' + name for name in expected.values()]
    return len(header)


def match(z, aliases, pairs):
    """Unique binomial, family and kingdom on both sides. Exclude extinct taxa."""
    names = {}
    latin = re.compile('[A-Z][a-z-]+ [a-z][a-z-]+')
    for tid, rank in enumerate(c.ranks):
        if rank != 1:
            continue
        label = c.name(tid)
        if not latin.fullmatch(label):
            continue
        lineage = c.ancestors(tid)
        kingdom = next((KINGDOMS[k] for k in lineage if k in KINGDOMS), None)
        family = next((i for i in lineage if c.ranks[i] == 3), None)
        if not family or not kingdom:
            continue
        key = (label.encode(), c.name(family).encode(), kingdom)
        names[key] = tid if key not in names else None
    print('Eligible names', len(names), flush=True)
    c.ancestors.cache_clear()
    wanted = {}
    with z.open('NameUsage.tsv') as stream:
        size = columns(stream, {0: 'ID', 3: 'sourceID', 4: 'parentID', 6: 'status', 7: 'scientificName',
                                8: 'authorship', 9: 'rank', 10: 'notho',
                                13: 'genericName', 14: 'infragenericEpithet', 15: 'specificEpithet',
                                16: 'infraspecificEpithet', 46: 'extinct', 57: 'family', 65: 'kingdom'})
        for line in stream:
            row = line.rstrip(b'\r\n').split(b'\t')
            if len(row) != size or row[9] != b'species':
                continue
            name = row[13] + b' ' + row[15]
            pairs.observe(row, name)
            if row[6] != b'accepted':
                continue
            aliases.observe(row, name)
            if row[10] or row[16] or row[46] not in (b'', b'false'):
                continue
            if row[7] != name and row[7] != row[13] + b' (' + row[14] + b') ' + row[15]:
                continue
            tid = names.get((name, row[57], row[65]))
            if not tid or not re.fullmatch(b'[A-Z0-9]{2,12}', row[0]):
                continue
            wanted[tid] = row[0] if tid not in wanted else None
    result = {value: key for key, value in wanted.items() if value}
    print('Unambiguous matches', len(result), flush=True)
    return result


# Five insect catalogues also publish WGSRPD codes in text fields.
# Elsewhere e.g. "IND" may be an ISO code, and numbers are ambiguous.
COMPACT = {1046, 1054, 1142, 1143, 1144}


def botanical_areas(places, level3):
    """Decode only recognized WGSRPD edition 2 combinations, at most
    as specifically as reported. The local table lists the 61 larger
    areas, exceptional suffixes and reviewed finer regional matches.
    """
    base = Path('assets/geography')
    result = dict(level3)
    suffixes = {key: ['OO'] for key in level3}
    exact = {}
    for line in (base / 'tdwg.tsv').read_text().splitlines():
        code, value = line.split('\t')
        if code.isdigit():
            result[code] = places[value.casefold()]
        elif code in level3:
            suffixes[code] = value.split()
        else:
            assert re.fullmatch('[A-Z]{3}-[A-Z]{2}', code)
            exact[code] = places[value.casefold()]
    for key, units in suffixes.items():
        for unit in units:
            code = key + '-' + unit
            result[code] = exact.pop(code, level3[key])
    assert not exact and len(result) == 61 + 369 + 609
    # The printed second edition uses SL for Slovakia, the text table SK.
    result['CZE-SL'] = result['CZE-SK']
    return result


def area_lookup():
    regions = json.loads(Path('regions.js').read_text().split('=', 1)[1].strip()[:-1])
    places = {r[0].casefold(): i for i, r in enumerate(regions)}
    level3 = {row[3]: i for i, row in enumerate(regions[:369])}
    world = json.loads(Path('sources/countries50.geojson').read_text())['features']
    iso = {}
    for i, country in enumerate(world, 369):
        p = country['properties']
        assert p['NAME_EN'] == regions[i][0]
        code = p['ISO_A2']
        if p['NAME_EN'] in ('France', 'Norway', 'Kosovo', 'Taiwan'):
            code = p['ISO_A2_EH']
        if re.fullmatch('[A-Z]{2}', code):
            assert code not in iso
            iso[code] = i
    for key, name in {'GF': 'French Guiana', 'RE': 'Réunion', 'CX': 'Christmas I.'}.items():
        if name.casefold() in places:
            iso.setdefault(key, places[name.casefold()])
    iso.update({'SJ': 'Svalbard and Jan Mayen', 'BQ': 'Bonaire, Sint Eustatius, and Saba'})
    for key in ('Georgia', 'Congo', 'Victoria', 'New York', 'Washington'):
        places.pop(key.casefold(), None)
    for key in json.loads(Path('assets/geography/areas.json').read_text()):
        places.setdefault(key.casefold(), key)
    for key in json.loads(Path('assets/geography/checklist-areas.json').read_text()):
        places.setdefault(key.casefold(), key)
    # Natural Earth groups several islands with their administering country.
    # Only add a code when a separate region with the correct name exists.
    for code, place in {'GP': 'Guadeloupe', 'MQ': 'Martinique', 'YT': 'Mayotte',
                        'CC': 'Cocos (Keeling) I.'}.items():
        iso.setdefault(code, places[place.casefold()])
    local, _ = bioregions()
    botanical = botanical_areas(places, level3)
    for name, code in {'United States': 'US', 'USA': 'US', 'China': 'CN', 'UK': 'GB',
                       'Vietnam': 'VN', 'Czechia': 'CZ', 'Russian Federation': 'RU',
                       'Democratic Republic of Congo': 'CD', 'Bahamas': 'BS', 'Cape Verde': 'CV'}.items():
        places[name.casefold()] = iso[code]

    aliases = {
        'Europe & Northern Asia (excluding China)': 'Europe and northern Asia outside China',
        'Westpalaearctic': 'Western Palearctic', 'Eastpalaearctic': 'Eastern Palearctic',
        'West Palearctic': 'Western Palearctic', 'East Palearctic': 'Eastern Palearctic',
        'Palaearctic': 'Palearctic', 'Neotropic': 'Neotropics', 'Oriental': 'Indomalaya',
        'Neotropical': 'Neotropics', 'East Pacific': 'Eastern Pacific Ocean',
        'West Pacific': 'Western Pacific Ocean', 'TWN': 'Taiwan', 'Sicily': 'Sicilia',
        'D. R. Congo [Zaire]': 'Democratic Republic of the Congo', "Primor'ye": 'Primorye',
        'Bosnia-Herzegovina': 'Bosnia and Herzegovina', 'ESP-00 (Canary Is. aggregation)': 'Canary Is.',
        'AfroTropical': 'Afrotropics', 'Australasian': 'Australasia',
        'East Palearctic region': 'Eastern Palearctic', 'West Palearctic region': 'Western Palearctic',
        'Galapagos': 'Galápagos', 'Canary Islands': 'Canary Is.', 'Xizang': 'Tibet',
        'Madagascan(Madagascar)': 'Madagascar', 'Australia: Western Australia': 'Western Australia',
        'Afrotropic': 'Afrotropics', 'Rep. South Africa': 'South Africa',
        'W-Cape Prov.': 'Western Cape', 'E-Cape Prov.': 'Eastern Cape',
        'South-East Asia': 'Southeast Asia', 'South East Asia': 'Southeast Asia',
        'DR Congo': 'Democratic Republic of the Congo', 'Zaire': 'Democratic Republic of the Congo',
        'NE-Brazil': 'Brazil Northeast', 'SE-Brazil': 'Brazil Southeast', 'N-Brazil': 'Brazil North',
        'S-Brazil': 'Brazil South', 'WC-Brazil': 'Brazil West-Central',
        'Irian Jaya': 'Papua, western New Guinea', 'West Indian Ocean': 'Indian Ocean, western basin',
        'Western Indian Ocean': 'Indian Ocean, western basin', 'W. Indian Ocean': 'Indian Ocean, western basin',
        'Java': 'Jawa', 'Sumatra': 'Sumatera', 'South Asia': 'Southern Asia', 'West Africa': 'Western Africa'
    }
    for name, target in aliases.items():
        places[name.casefold()] = places[target.casefold()]

    coded, scoped = published_places(places, botanical, iso)
    assert not scoped.keys() & local.keys()
    assert all(not REJECT.search(text) for _, text in scoped)
    iso.update(coded)
    local.update(scoped)

    @lru_cache(maxsize=75000)
    def get(kind, key, area, compact=False, source=0):
        if kind == b'iso':
            region = iso.get(key.decode())
            return () if region is None else (region,)
        if kind == b'tdwg':
            region = botanical.get(key.decode())
            return () if region is None else (region,)
        if kind not in (b'text', b'mrgid'):
            return ()
        text = area.decode().strip()
        if kind == b'text' and not key:
            if (source, text) in local:
                return local[source, text]
            # Spider Mites Web exports country codes as text. Elsewhere
            # IN, AZ and MO could instead be US state abbreviations.
            if source == 1082 and re.fullmatch('[A-Z]{2}', text):
                code = 'GB' if text == 'UK' else text
                return (iso[code],) if code in iso else ()
        if kind == b'text' and (compact or source in COMPACT):
            # Decode a list only when every element is a complete known
            # code. Keep the existing text lookup for ordinary names.
            parts = text.split(',') if source in (1046, 1143) else [text]
            codes = [v[:3] + '-' + v[3:] if re.fullmatch('[A-Z]{5}', v) else v for v in parts]
            if all(v in botanical for v in codes):
                return tuple(dict.fromkeys(botanical[v] for v in codes))
        if text.casefold() in places:
            return (places[text.casefold()],)
        if REJECT.search(text):
            return ()
        # Only whole geographic names. An expression such as "Australia
        # (Queensland)" can specify a smaller area within a known parent.
        # Keep commas within parentheses out of the top-level split.
        result = []
        for part in re.split(r'[,;|](?![^()]*\))', text):
            label = part.strip().casefold()
            if label in places:
                result.append(places[label])
                continue
            match = re.fullmatch(r'([^()]+?)\s*\(([^()]+)\)', label)
            if match and match[1] in places:
                # Parentheses also contain historic names and ambiguous
                # subunits. Keep only the unambiguous parent geography.
                result.append(places[match[1]])
        return tuple(dict.fromkeys(result))

    return get


def records(z, matched, sources):
    lookup = area_lookup()
    result, skipped, uses = {}, Counter(), Counter()
    type_sites = {}
    for types in [False, True]:
        fn = 'TypeMaterial.tsv' if types else 'Distribution.tsv'
        with z.open(fn) as stream:
            size = columns(stream, {1: 'nameID', 2: 'sourceID', 4: 'status', 7: 'country'} if types else
                           {0: 'taxonID', 1: 'sourceID', 2: 'areaID', 3: 'area', 4: 'gazetteer',
                            5: 'establishmentMeans', 6: 'degreeOfEstablishment', 8: 'threatStatus'})
            for line in stream:
                row = line.rstrip(b'\r\n').split(b'\t')
                if len(row) != size:
                    continue
                key = row[1 if types else 0]
                tid = matched.get(key)
                if not tid:
                    continue
                source = int(row[2 if types else 1] or 0)
                if source and source not in sources:
                    continue
                if types:
                    if not row[7] or row[4] not in (b'holotype', b'lectotype', b'neotype', b'type'):
                        continue
                    areas = lookup(b'iso', row[7], b'')
                    if not areas:
                        continue
                    assert len(areas) == 1
                    # A distribution takes precedence. Keep the country
                    # associated with the name as independent evidence.
                    if tid in result:
                        code, regions = result[tid]
                        if regions and next(iter(regions.values()))[0] != 3:
                            assert code == key.decode()
                            site = (areas[0], source, row[4].decode())
                            type_sites.setdefault(tid, set()).add(site)
                            uses[source] += 1
                        continue
                    flag = 3
                else:
                    if row[5] == b'uncertain' or row[6] == b'cultivated' or row[8]:
                        continue
                    flag = 2 if row[5] == b'introduced' else 1 if row[5] == b'native' else 0
                    areas = lookup(row[4], row[2], row[3], source=source)
                    if not areas:
                        skipped[row[3][:120]] += 1
                if not areas:
                    continue
                group = result.setdefault(tid, (key.decode(), {}))[1]
                for area in areas:
                    existing = group.get(area)
                    if not existing or existing[0] == 0 and flag:
                        group[area] = (flag, source)
                        uses[source] += 1
        print(fn, len(result), 'species', flush=True)
    print('Most frequent unmatched terms', skipped.most_common(25), flush=True)
    return result, {k: sources[k] for k in sorted(uses) if k}, type_sites


def write(directory, rows, sources, linked):
    output = directory / 'col.tsv.gz'
    temp = output.with_suffix('.part')
    with temp.open('wb') as out, gzip.GzipFile(filename='', fileobj=out, mode='wb', compresslevel=6, mtime=0) as f:
        for tid, (code, records) in sorted(rows.items()):
            regions = [[i, *v] for i, v in records.items()]
            regions.sort(key=lambda p: ([1, 0, 2, 3][p[1]], str(p[0])))
            identity = [code, *linked[code]] if code in linked else code
            # These records contain one entry per distinct region. Slicing
            # by the internal region number can hide entire continents.
            record = json.dumps(['catalogue', identity, regions], separators=(',', ':'))
            f.write(f'{tid}\t{record}\n'.encode())
    temp.replace(output)
    (directory / 'col-sources.json').write_text(json.dumps(sources, ensure_ascii=False))
    print(output, 'from', len(sources), 'contributing datasets', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--archive', type=Path)
    parser.add_argument('--names', type=Path, help='Regenerate checklist-names.tsv in the build directory')
    args = parser.parse_args()
    path = args.archive or args.directory / 'col-2026.zip'
    digest = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024*1024), b''):
            digest.update(chunk)
    if digest.hexdigest() != CHECKSUM:
        raise ValueError('Expected Catalogue of Life 2026 Base, ChecklistBank 317052')
    with ZipFile(path) as z:
        sources = metadata(z)
        c.load()
        table = args.directory / 'checklist-names.tsv' if args.names else NAMES
        aliases = ChecklistNames(KINGDOMS, sources, dump=args.names, source=table)
        pairs = MutualNames()
        matched = match(z, aliases, pairs)
        linked = aliases.links(matched)
        matched.update({code.encode(): tid for code, (tid, _) in linked.items()})
        reciprocal = pairs.links(matched, sources, KINGDOMS)
        linked.update(reciprocal)
        matched.update({code.encode(): tid for code, (tid, _) in reciprocal.items()})
        print('Verified alternative names', len(linked), 'including', len(reciprocal),
              'reciprocal pairs', flush=True)
        rows, used, type_sites = records(z, matched, sources)
        print('Mapped under synonyms', sum(code in linked for code, _ in rows.values()))
        write(args.directory, rows, used, linked)
        # Do not choose between conflicting type records.
        paired = {k: (rows[k][0], *next(iter(v))) for k, v in sorted(type_sites.items()) if len(v) == 1}
        print('Type countries alongside distributions', len(paired), 'unresolved', len(type_sites)-len(paired))
        target = args.directory / 'col-types.json'
        temp = target.with_suffix('.part')
        temp.write_text(json.dumps(paired, separators=(',', ':')))
        temp.replace(target)


if __name__ == '__main__':
    main()
