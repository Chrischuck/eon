"""Country-level evidence from preserved, catalogued museum specimens.

The optional collector reads pinned Darwin Core archives. Only collection
areas, years, names and public catalogue identifiers leave the local cache.
The normal packer needs only the reviewed table and its source register.
"""
from collections import Counter, defaultdict
import csv
from functools import lru_cache
import hashlib
import io
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
import zipfile

import journey_catalog as c
from area_codes import areas

ROOT = Path('assets/geography')
SOURCES = ROOT / 'collection-sources.json'
TABLE = ROOT / 'collection-specimens.tsv'
BINOMIAL = re.compile('[A-Z][a-z-]+ [a-z][a-z-]+')
CATALOG = re.compile(r'[A-Za-z0-9][A-Za-z0-9 .:/_-]{0,64}')
UUID = re.compile(r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}')
EXCLUDE = re.compile(r'\b(fossil\w*|subfossil\w*|pleistocene|pliocene|miocene|holocene|'
                     r'captive|aquarium|market|aquaculture|imported|zoo|collection locality unknown)\b', re.I)
UNCERTAIN = re.compile(r'[?†]|\b(?:aff|cf|sp|spp|nr|uncertain|unverified|tentative|dubious)\b', re.I)
# The Danish museum appends a region code to some country names. Strip
# only reviewed codes in this dataset and require a full geographic match.
NHMD = re.compile(r' (?:Ar|AuM|AuT|CIP|EB|EIO|Et|L|M|NEP|NO|NWP|O|Pal|Pan|SEP|SO|SWA|TEA|TWA|WIO)$')
# Spellings found in the country field. Never search collector notes or
# use the country of the museum itself.
ALTERNATIVES = {
    'Nederland': 'Netherlands', 'Haïti': 'Haiti', 'Canary Islands': 'Canary Is.',
    'Congo, Democratic Republic of the': 'Democratic Republic of the Congo',
    'Cape Verde isl.': 'Cape Verde', 'Cap Verde': 'Cape Verde', 'Savage Islands': 'Selvagens',
    'Galapagos Islands': 'Galápagos', 'Islas Galapagos': 'Galápagos', 'Hawaiian Ids.': 'Hawaii',
    'Solomon Ids.': 'Solomon Islands', 'Isla de Pascua (= Easter Id.)': 'Easter Is.',
    'México': 'Mexico', 'Nueva Caledonia': 'New Caledonia', 'Nouvelle-Caledonie': 'New Caledonia',
    'Polynesie Francaise': 'French Polynesia', 'Brasil': 'Brazil', 'Repubblica Italiana': 'Italy',
    'U. S. A.': 'USA', 'U.S.A.': 'USA', 'U.S.A': 'USA', 'U. K.': 'United Kingdom',
    'Myanmar (Burma)': 'Myanmar', 'Fiji Islands': 'Fiji', 'Socialist Republic of Vietnam': 'Vietnam',
    'US Virgin Islands': 'United States Virgin Islands',
    'Virgin Islands of the United States': 'United States Virgin Islands',
    'Micronesia, Federated States of': 'Federated States of Micronesia',
    'Nicobar Islands': 'Nicobar Is.',
    'Kingdom of Denmark': 'Denmark', 'Kingdom of Norway': 'Norway',
    'Republic of the Philippines': 'Philippines', 'Independent State of Papua New Guinea': 'Papua New Guinea',
}
ISLANDS = {'Azores', 'Hawaii', 'Canary Is.', 'Easter Is.', 'Galápagos', 'Madeira',
           'Selvagens', 'Tristan da Cunha', 'Socotra', 'Svalbard', 'Nicobar Is.',
           'New South Wales', 'Queensland', 'South Australia', 'Tasmania', 'New Guinea', 'Great Britain'}


@lru_cache(maxsize=1)
def region_names():
    """Reuse Eon's existing country and island anchors, including formal names."""
    regions = json.loads(Path('regions.js').read_text().split('=', 1)[1].strip()[:-1])
    places, more = areas()
    countries = {}
    for i, feature in enumerate(json.loads(Path('sources/countries50.geojson').read_text())['features'], 369):
        item = feature['properties']
        assert regions[i][0] == item['NAME_EN']
        code = item['ISO_A2']
        if item['NAME_EN'] in ('France', 'Norway', 'Kosovo', 'Taiwan'):
            code = item['ISO_A2_EH']
        if re.fullmatch('[A-Z]{2}', code):
            assert code not in countries
            countries[code] = i
        long_name = item.get('FORMAL_EN')
        if long_name and long_name not in places:
            places[long_name] = i
    for i, row in enumerate(regions[:369]):
        if row[0] in ISLANDS:
            places[row[0]] = i
    for text in more:
        places.setdefault(text, text)
    for short, long in ALTERNATIVES.items():
        if long in places:
            places[short] = places[long]
    for key in ('Georgia', 'Congo', 'Korea'):
        places.pop(key, None)
    return places, countries


def region(source, location, code):
    places, countries = region_names()
    if source.split('-', 1)[0] == 'nhmd':
        location = NHMD.sub('', location)
    if source == 'kznm' and location in ('RÃ©union', 'SÃ£o TomÃ© and PrÃ­ncipe'):
        location = location.encode('latin1').decode('utf8')
    actual = places.get(location)
    stated = countries.get(code)
    if code and (stated is None or (location and actual != stated)):
        return None
    return actual if location else stated


# Match only whole field values that occur under the specified parent.
# An old collection can give a mainland country with a remote island in
# a second field. The globe should use the area actually on the label.
SUBAREAS = {
    'US': {
        'Hawaii': ('Hawaii', 'Sandwich Islands', 'Hawaiian Islands'),
        'United States Virgin Islands': ('Virgin Islands of the United States',),
    },
    'ES': {
        'Canary Is.': ('Canary Islands', 'Islas Canarias', 'Canarias', 'La Gomera'),
        'Baleares': ('Mallorca', 'Balearic Islands'),
    },
    'PT': {
        'Madeira': ('Madeira', 'Arquipélago da Madeira', 'Porto Santo'),
        'Selvagens': ('Selvagens', 'Selvagem Grande'),
        'Azores': ('Açores', 'Azores', 'Faial'),
    },
    'EC': {'Galápagos': ('Galapagos', 'Galápagos', 'Provincia de Galapagos', 'Galapagos Islands')},
    'FR': {
        'New Caledonia': ('New Caledonia', 'Nouvelle-Calédonie'),
        'French Polynesia': ('French Polynesia', 'Polynésie française'),
        'Réunion': ('Réunion', 'La Réunion'),
        'French Guiana': ('French Guiana', 'Guyane'),
    },
    'IN': {
        'Nicobar Is.': ('Nicobaren', 'Nicobar Islands', 'Nicobar'),
        'Andaman Is.': ('Andamanen', 'Andaman Islands', 'Andaman'),
    },
    'AU': {
        'Victoria': ('Victoria', 'State of Victoria'),
        'Queensland': ('Queensland', 'State of Queensland'),
        'Western Australia': ('Western Australia', 'West Australia'),
        'South Australia': ('South Australia',),
        'Tasmania': ('Tasmania',),
        'New South Wales': ('New South Wales',),
    },
    'ID': {
        'Jawa': ('Java', 'Jawa'), 'Sumatera': ('Sumatra', 'Sumatera'),
        'Borneo': ('Borneo', 'Kalimantan'), 'Maluku': ('Maluku', 'Moluccas', 'Provinsi Maluku Utara'),
        'Sulawesi': ('Sulawesi', 'Celebes', 'South Sulawesi'),
        'Lesser Sunda Is.': ('Bali', 'Lombok', 'Nusa Tenggara Timur', 'Nusa Tenggara Barat'),
    },
    'MY': {'Borneo': ('Sabah', 'Sarawak', 'Borneo')},
    'JP': {'Nansei-shoto': ('Okinawa', 'Okinawa Prefecture', 'Ryukyu Islands'),
           'Ogasawara-shoto': ('Bonin Islands', 'Ogasawara Islands')},
    'RU': {'Sakhalin': ('Sakhalin',)},
}
DIVISION_FIELDS = ('island', 'islandGroup', 'stateProvince', 'county', 'locality')
US_STATES = (
    'Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|'
    'Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|'
    'Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|'
    'New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|'
    'South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|'
    'Wisconsin|Wyoming'
).split('|')


@lru_cache(maxsize=1)
def subdivisions():
    regions = json.loads(Path('regions.js').read_text().split('=', 1)[1].strip()[:-1])
    small = {r[0]: i for i, r in enumerate(regions[:369])}
    names, codes = region_names()
    lookup = defaultdict(dict)
    for iso, groups in SUBAREAS.items():
        for name, variants in groups.items():
            target = small.get(name, names.get(name))
            assert target is not None, name
            for label in variants:
                lookup[codes[iso]][label] = target
    for state in US_STATES:
        if state in small:
            lookup[codes['US']][state] = small[state]
    return dict(lookup)


def refine(area, read):
    lookup = subdivisions().get(area, {})
    for field in DIVISION_FIELDS:
        label = read(field)
        if label in lookup:
            # A bare city name like "Washington" is not state evidence.
            if label in US_STATES and field != 'stateProvince':
                continue
            return lookup[label], field + '=' + label
    return area, ''


def checked_area(area, division):
    if not division:
        return area
    field, label = division.split('=', 1)
    assert field in DIVISION_FIELDS
    target, token = refine(area, lambda key: label if field == key else '')
    assert token == division
    return target


def publisher_info():
    publications = json.loads(SOURCES.read_text())
    for key, info in publications.items():
        assert re.fullmatch('[a-z0-9-]+', key)
        assert UUID.fullmatch(info['dataset']) and info['license'] in ('CC0', 'CC BY')
        assert re.fullmatch(r'10\.15468/[a-z0-9]+', info['doi'])
        assert info['title'] and info['attribution'] and info['archive'].startswith('https://')
    return publications


def targets(records, regional):
    # One exact name, one local species and a matching genus, family and
    # phylum. Reject ambiguous binomials even if the other ID has a map.
    missing = {}
    for i, rank in enumerate(c.ranks):
        if rank != 1 or i in records or i in regional:
            continue
        name = c.name(i)
        if BINOMIAL.fullmatch(name) and 33208 in c.ancestors(i):
            missing[name] = i
    unique = c.index(missing, (1,))
    result = {}
    for name, tid in missing.items():
        if len(unique[1, name]) != 1:
            continue
        chain = c.ancestors(tid)
        genus, family, phylum = (next((c.name(i) for i in chain if c.ranks[i] == r), '') for r in (2, 3, 6))
        if genus == name.split()[0] and family and phylum:
            order = next((c.name(i) for i in chain if c.ranks[i] == 4), '')
            result[name] = tid, family, phylum, order
    return result


def archive_rows(folder, key, info):
    """Read only the occurrence table and use the archive's own field indices."""
    file = folder / (key + '.zip')
    digest = hashlib.sha256()
    with file.open('rb') as stream:
        for chunk in iter(lambda: stream.read(262144), b''):
            digest.update(chunk)
    if digest.hexdigest() != info['sha256'] or file.stat().st_size != info['bytes']:
        raise ValueError(f'Review the new {key} archive before changing its fingerprint')
    with zipfile.ZipFile(file) as archive:
        core = ET.fromstring(archive.read('meta.xml')).find('{*}core')
        assert core.get('rowType').endswith('/Occurrence')
        fields = core.findall('{*}field')
        ix = {v.get('term').split('/')[-1]: int(v.get('index')) for v in fields if v.get('index')}
        defaults = {v.get('term').split('/')[-1]: v.get('default', '') for v in fields if not v.get('index')}
        required = {'occurrenceID', 'catalogNumber', 'family', 'genus', 'specificEpithet', 'phylum', 'country'}
        if required - ix.keys() or 'basisOfRecord' not in ix.keys() | defaults.keys():
            raise ValueError('Missing identification columns for ' + key)
        delim = core.get('fieldsTerminatedBy', r'\t').replace(r'\t', '\t')
        quote = core.get('fieldsEnclosedBy', '') or None
        text = archive.open(core.find('{*}files/{*}location').text)
        with io.TextIOWrapper(text, encoding='utf-8-sig', newline='') as stream:
            reader = csv.reader(stream, delimiter=delim, quotechar=quote)
            if core.get('ignoreHeaderLines', '0') == '1':
                next(reader)
            for row in reader:
                if len(row) > max(ix.values()):
                    yield row, ix, defaults


def specimen_year(year, date):
    """A single stated year, including dates on both ends of the same year."""
    parts = date.split('/')
    years = {int(v[:4]) for v in parts if re.match(r'^\d{4}(?:$|-)', v)}
    if year and year.isdigit():
        years.add(int(year))
    if len(years) == 1:
        value, = years
        if 1700 <= value <= 2026:
            return value
    return 0


NATURALIS_INSECTS = {'naturalis-' + v.lower(): v
                     for v in ('Hemiptera', 'Coleoptera', 'Lepidoptera', 'Diptera', 'Hymenoptera')}


def naturalis(key):
    return key == 'naturalis' or key in NATURALIS_INSECTS


def specimen(key, identity, latin, read):
    tid, family, phylum, order = identity
    if key in NATURALIS_INSECTS:
        # These order-specific archives can have an empty phylum.
        # Require the exact insect order on both sides and the expected
        # phylum in the local lineage and on GBIF's specimen record.
        if (read('kingdom') != 'Animalia' or read('order') != order or order != NATURALIS_INSECTS[key]
                or phylum != 'Arthropoda' or read('phylum') not in ('', phylum)
                or read('class') not in ('', 'Insecta')):
            return
    elif read('phylum').casefold() != phylum.casefold():
        return
    if (read('basisOfRecord').replace(' ', '').casefold() != 'preservedspecimen' or
            read('family').casefold() != family.casefold() or
            read('kingdom').casefold() not in ('', 'animalia') or
            read('occurrenceStatus').casefold() not in ('', 'present') or
            read('taxonRank').casefold() not in ('', 'species') or
            read('identificationQualifier') or read('infraspecificEpithet') or read('informationWithheld')):
        return
    full = re.sub(r' \([A-Z][a-z-]+\) ', ' ', read('scientificName'), count=1)
    if full and (not (full == latin or full.startswith(latin + ' ')) or UNCERTAIN.search(full)):
        return
    if UNCERTAIN.search(read('identificationRemarks')) or any(
            EXCLUDE.search(read(f)) for f in ('eventRemarks', 'locationRemarks', 'occurrenceRemarks',
                                              'preparations', 'establishmentMeans', 'habitat')):
        return
    for field in ('rights', 'license'):
        license_text = read(field)
        if license_text and not re.search(r'(?:/publicdomain/zero/|/licenses/by/4\.0|^CC0|^CC BY 4\.0)', license_text):
            return
    label = read('country')
    iso = read('countryCode').upper()
    area = region(key, label, iso)
    if area is None:
        return
    parent = area
    area, subdivision = refine(parent, read)
    _, countries = region_names()
    if parent == countries['US'] and not subdivision:
        # A US label alone can refer to distant islands and territories.
        return
    if ((parent == countries['GB'] and read('island') == 'Sandwich Islands') or
            (parent == countries['AU'] and read('island') == 'New Guinea') or
            (parent == countries['ES'] and read('stateProvince') == 'Selvagem Grande')):
        return
    number = read('catalogNumber')
    ref = read('occurrenceID')
    if not CATALOG.fullmatch(number) or number.lower() in ('unknown', 'n/a', 'none', 'unregistered'):
        return
    if not (UUID.fullmatch(ref) or (naturalis(key) and
            ref == 'https://data.biodiversitydata.nl/naturalis/specimen/' + number)):
        return
    year = specimen_year(read('year'), read('eventDate'))
    return [tid, latin, family, phylum, key, number, ref, year, label, iso, area, subdivision]


def collect(folder, records, regional):
    """Stage one traceable example per species and reporting area for review."""
    wanted = targets(records, regional)
    best = {}
    seen = set()
    ambiguous = set()
    for key, info in publisher_info().items():
        counts = Counter()
        for row, ix, defaults in archive_rows(folder, key, info):
            counts['rows'] += 1
            name = row[ix['genus']].strip() + ' ' + row[ix['specificEpithet']].strip()
            if name not in wanted:
                continue

            def read(k):
                return row[ix[k]].strip() if k in ix else defaults.get(k, '')
            item = specimen(key, wanted[name], name, read)
            if not item:
                continue
            tid, _, _, _, _, number, ref, year, _, _, place, _ = item
            ident = (key, ref)
            if ident in seen:
                ambiguous.add(ident)
            seen.add(ident)
            counts['eligible'] += 1
            # Use one public citation per area. The number of matching
            # specimen lots cannot be interpreted as population size.
            priority = (-year, key, number, ref)
            group = tid, place
            if group not in best or priority < best[group][0]:
                best[group] = priority, item
        print(key, dict(counts), flush=True)
    current = [item for _, item in best.values() if (item[4], item[6]) not in ambiguous]
    current.sort(key=lambda a: (a[0], -a[7], a[4], a[5]))
    print('Review', len(current), 'collection areas for', len({row[0] for row in current}), 'species')
    (folder / 'candidates.json').write_text(json.dumps(current, ensure_ascii=False, separators=(',', ':')) + '\n')


def reviewed(records, regional, credits):
    """Fail on a changed identification, conflicting map, or stale region."""
    publications = publisher_info()
    result = defaultdict(list)
    seen = set()
    used = Counter()
    with TABLE.open(encoding='utf-8', newline='') as stream:
        for fields in csv.reader(stream, delimiter='\t', quoting=csv.QUOTE_NONE):
            key, latin, family, phylum, source, number, ref, year, label, iso, anchor, subdivision, occurrence = fields
            tid = int(key)
            assert tid not in records and tid not in regional, f'Review existing map for {latin}'
            assert c.ranks[tid] == 1 and c.name(tid) == latin and BINOMIAL.fullmatch(latin)
            chain = c.ancestors(tid)
            assert 33208 in chain and any(c.ranks[i] == 2 and c.name(i) == latin.split()[0] for i in chain)
            for rank, expected in ((3, family), (6, phylum)):
                assert any(c.ranks[i] == rank and c.name(i) == expected for i in chain)
            if source in NATURALIS_INSECTS:
                assert phylum == 'Arthropoda'
                assert any(c.ranks[i] == 4 and c.name(i) == NATURALIS_INSECTS[source] for i in chain)
            assert CATALOG.fullmatch(number)
            assert UUID.fullmatch(ref) or (naturalis(source) and
                ref == 'https://data.biodiversitydata.nl/naturalis/specimen/' + number)
            assert occurrence.isdigit() and 0 < int(occurrence) < 2**53 and occurrence not in seen
            seen.add(occurrence)
            assert year == '0' or 1700 <= int(year) <= 2026
            place = checked_area(region(source, label, iso), subdivision)
            assert place is not None and str(place) == anchor, f'Review {label} in {source}'
            assert not any(loc[0] == place for loc in result[tid])
            result[tid].append([place, int(year), source, number, int(occurrence)])
            used[source] += 1
    for source in used:
        info = publications[source]
        credit = 'museum:' + source
        assert credit not in credits
        credits[credit] = [info['attribution'], 'https://doi.org/' + info['doi'], info['license']]
    return result, used


def family_names(listings, credits):
    """Tie a changed family to the reviewed authority and the specific public occurrence IDs."""
    from checklist_authors import verify_name

    publications = json.loads((ROOT / 'collection-credits.json').read_text(encoding='utf-8'))
    result, codes, refs = {}, set(), set()
    with (ROOT / 'collection-names.tsv').open(encoding='utf-8', newline='') as stream:
        for fields in csv.reader(stream, delimiter='\t', quoting=csv.QUOTE_NONE):
            key, latin, code, author, local, listed, phylum, rank, group, source, ids = fields
            tid, rank = int(key), int(rank)
            assert local != '-' and listed != '-' and local != listed
            verify_name(tid, latin, code, author, local, listed, phylum, rank, group)
            assert tid in listings and tid not in result and code not in codes
            assert ids == ','.join(str(i) for i in sorted(row[4] for row in listings[tid]))
            assert credits.setdefault(source, publications[source]) == publications[source]
            codes.add(code)
            refs.add(source)
            result[tid] = [code, tid, local, listed, author, int(source), rank, group]
    assert set(publications) == refs
    return result
