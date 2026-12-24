"""Verify the cited specimens and propose a small offline country table.

Use the candidates produced by map-index.py --review-collections. With
--verify, look up public occurrence IDs, in bounded, paced groups. Store only
the metadata needed to check the match. Never use the location of a museum,
an inferred GBIF coordinate or the collector's address as collection data.
"""
from argparse import ArgumentParser
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path
import subprocess
import time
from urllib.parse import urlencode

from collection_places import naturalis, publisher_info, region, region_names, checked_area, TABLE

FIELDS = ('key', 'datasetKey', 'occurrenceID', 'catalogNumber', 'species', 'genus', 'family',
          'phylum', 'basisOfRecord', 'occurrenceStatus', 'countryCode', 'year', 'issues', 'license')
ENDPOINT = 'https://api.gbif.org/v1/occurrence/search?'


def lookup(dataset, ids):
    query = urlencode({'datasetKey': dataset, 'occurrenceID': ids, 'limit': 150}, doseq=True)
    if len(query) > 4000:
        raise ValueError('Long request')
    raw = subprocess.run(['curl', '--fail', '--silent', '--show-error', '--max-time', '45',
                          '--max-filesize', '6000000', '--retry', '3', '--retry-max-time', '100',
                          '--compressed', '--user-agent', 'EonAtlas/1.0 (+https://github.com/Chrischuck/eon)',
                          ENDPOINT + query], check=True, stdout=subprocess.PIPE).stdout
    data = json.loads(raw)
    if not data['endOfRecords'] or data['count'] != len(data['results']):
        raise ValueError('Unexpected occurrence result size')
    found = {v: [] for v in ids}
    for row in data['results']:
        if row['datasetKey'] != dataset or row['occurrenceID'] not in found:
            raise ValueError('Unexpected occurrence returned')
        found[row['occurrenceID']].append({key: row.get(key) for key in FIELDS})
    return found


def verify(rows, folder, sources, fetch):
    saved = folder / 'specimen-links.jsonl'
    indexed = {}
    if saved.exists():
        for line in saved.read_text().splitlines():
            key, ref, items = json.loads(line)
            indexed[key, ref] = items
    todo = defaultdict(set)
    for row in rows:
        key, ref = row[4], row[6]
        if (key, ref) not in indexed:
            todo[key].add(ref)
    if todo and not fetch:
        raise ValueError('The local index is incomplete. Use --verify for public GBIF lookups.')
    for key, items in sorted(todo.items()):
        pending = sorted(items)
        size = 32 if naturalis(key) else 60
        for start in range(0, len(pending), size):
            time.sleep(1)
            found = lookup(sources[key]['dataset'], pending[start:start + size])
            with saved.open('a', encoding='utf-8') as log:
                for ref, subset in found.items():
                    indexed[key, ref] = subset
                    log.write(json.dumps([key, ref, subset], separators=(',', ':')) + '\n')
            print(key, min(start + size, len(pending)), 'of', len(pending), flush=True)
    return indexed


# When the archive names an island, a matching code for its country may
# corroborate it. Keep the island anchor instead of jumping to the mainland.
ISLAND_CODES = {'Guadeloupe': 'GP', 'Hawaii': 'US', 'Canary Is.': 'ES', 'Réunion': 'RE',
                'Galápagos': 'EC', 'Azores': 'PT', 'Selvagens': 'PT', 'Madeira': 'PT',
                'Easter Is.': 'CL', 'Queensland': 'AU', 'Martinique': 'MQ', 'Tasmania': 'AU',
                'New South Wales': 'AU', 'South Australia': 'AU', 'French Guiana': 'GF',
                'Mayotte': 'YT', 'Svalbard': 'SJ', 'Great Britain': 'GB', 'Nicobar Is.': 'IN',
                'Socotra': 'YE'}
PROBLEMS = {'COUNTRY_COORDINATE_MISMATCH', 'COORDINATE_COUNTRY_MISMATCH', 'COUNTRY_MISMATCH',
            'TAXON_MATCH_FUZZY', 'TAXON_MATCH_HIGHERRANK', 'TAXON_MATCH_NONE',
            'OCCURRENCE_INVALID', 'BASIS_OF_RECORD_INVALID'}


# Review flags for evidence that passes the format and name checks but
# conflicts with a published account. Records remain in withheld.tsv.
# Orthalicus muelleri: Aarhus 34196 says Brazil, Thompson's checklist
# (Florida Museum Bulletin 50, p. 105) records the name in Mexico.
# Philalanka pirrieana: Aarhus 30552 says Cuba. Raheem et al. (2014),
# account 129, give the Western Ghats. For Sonorella, hold the Colorado
# and Oregon records but retain the Arizona records for the same species.
# See the source links in docs/geography.md.
ON_HOLD = {3416265209: 'review locality', 3416270069: 'review locality',
           2451527071: 'review locality', 2451535731: 'review locality'}


def rejected(row, matches, info, proof=None):
    tid, latin, family, phylum, source, number, ref, year, location, iso, area, subdivision = row
    if len(matches) != 1:
        return 'missing or ambiguous ID'
    match, = matches
    if (not isinstance(match['key'], int) or match['key'] <= 0 or
            match['datasetKey'] != info['dataset'] or match['occurrenceID'] != ref or
            match['catalogNumber'] != number):
        return 'different specimen'
    if match['key'] in ON_HOLD:
        return ON_HOLD[match['key']]
    if (match['basisOfRecord'] != 'PRESERVED_SPECIMEN' or
            match['occurrenceStatus'] not in ('DETECTED', 'PRESENT')):
        return 'basis of record'
    license_path = '/publicdomain/zero/1.0/' if info['license'] == 'CC0' else '/licenses/by/4.0/'
    if license_path not in (match['license'] or ''):
        return 'license'
    if match['species'] != latin or match['genus'] != latin.split()[0]:
        return 'species'
    if set(match['issues'] or []) & PROBLEMS:
        return 'flagged match or geography'
    if year and match['year'] and year != match['year']:
        return 'year'
    code = match['countryCode']
    places, countries = region_names()
    parent = region(source, location, iso)
    if parent is None or checked_area(parent, subdivision) != area:
        return 'unknown area'
    if code and countries.get(code) not in (area, parent) and not any(
            places.get(n) in (area, parent) and value == code for n, value in ISLAND_CODES.items()):
        return 'country'
    if match['phylum'] != phylum:
        return 'classification'
    if match['family'] != family:
        if (not proof or proof[:2] != [tid, latin] or
                proof[4:7] != [family, match['family'], phylum] or not match['family']):
            return 'classification'
    return None


def crosscheck(candidates, indexed, sources, names, checklist):
    """Reconcile species across two classifications, without changing either family."""
    import journey_catalog as c
    from checklist_authors import ancestry, compare
    from marine_names import local_names, checklists

    # Every cited occurrence must use the same GBIF family, even when
    # several areas belong to the same species. Only the family may differ.
    families = defaultdict(set)
    held = {}
    for row in candidates:
        tid, latin, family, phylum, key, _, ref = row[:7]
        matches = indexed[key, ref]
        if len(matches) != 1:
            continue
        item, = matches
        if item['species'] != latin or item['phylum'] != phylum:
            continue
        families[tid].add(item['family'])
        if item['family'] and item['family'] != family and rejected(row, matches, sources[key]) == 'classification':
            held[latin] = tid
    if not held:
        return {}, {}
    owners, options, authors = local_names(names, held)
    selected = {latin: tid for latin, tid in held.items()
                if owners.get(latin) == tid and len(families[tid]) == 1
                and (latin, 'scientific name') in options[tid] and authors[tid, latin] - {''}}
    listings, publishers = checklists(checklist, selected)
    c.load()
    pairs = {}
    for latin, tid in sorted(selected.items()):
        if c.name(tid) != latin or c.ranks[tid] != 1:
            continue
        proof = compare(tid, latin, ancestry(tid), authors[tid, latin], listings[latin], publishers)
        if proof and proof[5] in families[tid] and proof[4] != '-' and proof[5] != '-':
            pairs[tid] = proof
    uses = Counter(row[2] for row in pairs.values())
    return {tid: row for tid, row in pairs.items() if uses[row[2]] == 1}, publishers


def propose(folder, fetch, names, checklist):
    sources = publisher_info()
    candidates = json.loads((folder / 'candidates.json').read_text())
    indexed = verify(candidates, folder, sources, fetch)
    pairs, publishers = crosscheck(candidates, indexed, sources, names, checklist)
    reasons = Counter()
    accepted = []
    withheld = []
    for row in candidates:
        key, ref = row[4], row[6]
        matches = indexed[key, ref]
        why = rejected(row, matches, sources[key], pairs.get(row[0]))
        if why:
            reasons[why] += 1
            withheld.append([row[0], row[1], key, row[5], why])
        else:
            accepted.append([*row, matches[0]['key']])
    # Do not send the camera to a mainland anchor as well as the island
    # or province when the national record adds no geographic precision.
    parents = {(row[0], region(row[4], row[8], row[9])) for row in accepted if row[11]}
    places, countries = region_names()
    for row in accepted:
        for island, code in ISLAND_CODES.items():
            if places.get(island) == row[10] and code in countries:
                parents.add((row[0], countries[code]))
    filtered = []
    for row in accepted:
        if (row[0], row[10]) in parents and not row[11]:
            # Certain territories have their own country code. Keep that
            # anchor when it is itself the most specific named place.
            if not any(places.get(n) == row[10] for n in ISLAND_CODES):
                reasons['broader area'] += 1
                withheld.append([row[0], row[1], row[4], row[5], 'broader area'])
                continue
        filtered.append(row)
    accepted = filtered
    if not accepted or len({r[-1] for r in accepted}) != len(accepted):
        raise ValueError('Empty import or duplicate occurrence')
    tables = [(TABLE.name, accepted), ('withheld.tsv', withheld)]
    occurrences = defaultdict(list)
    for row in accepted:
        if row[0] in pairs:
            occurrences[row[0]].append(row[-1])
    checked = [[*pairs[tid], ','.join(map(str, sorted(keys)))]
               for tid, keys in sorted(occurrences.items())]
    refs = {row[9] for row in checked}
    tables.append(('collection-names.tsv', checked))
    (folder / 'collection-credits.json').write_text(json.dumps(
        {k: publishers[k] for k in sorted(refs)}, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print('Family disagreements with independent name support', len(checked))
    for name, records in tables:
        with (folder / name).open('w', encoding='utf-8', newline='') as stream:
            csv.writer(stream, delimiter='\t', lineterminator='\n', quoting=csv.QUOTE_NONE).writerows(records)
    print(len(accepted), 'areas for', len({row[0] for row in accepted}), 'species')
    print('Selected', dict(Counter(row[4] for row in accepted)))
    print('Held for review', dict(reasons))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--verify', action='store_true', help='Check new occurrence IDs online')
    parser.add_argument('--names', type=Path, default=Path('sources/studio/ncbi/names.dmp'),
                        help='NCBI names.dmp for authorship checks')
    parser.add_argument('--checklist', type=Path, default=Path('sources/studio/geo/col-2026.zip'),
                        help='Catalogue of Life archive for authorship checks')
    args = parser.parse_args()
    propose(args.folder, args.verify, args.names, args.checklist)
