"""Prepare reviewed color plates of fishes from digitized museum collections."""
from argparse import ArgumentParser
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
import runpy
import subprocess

import pyarrow.parquet as pq

import journey_catalog as c

HERE = Path(__file__).resolve().parent
LIBRARY = runpy.run_path(str(HERE / 'museum-commons.py'))
LEDGER = HERE / 'fishes-reviewed.tsv'
SYNONYMS = '1a0dd2a7118da2d24a7ac8e7d4227505dbe3c5c487f94a161298a57ce4fda060'
COLLECTIONS = {
    'porto': ('The Fishes of Porto Rico', '38',
              '(1902) Fishes of Porto Rico, Bulletin of the United States Fish Commission',
              'Barton Warren Evermann / Millard Caleb Marsh', ('630',)),
    'hawaii': ('Shore Fishes of the Hawaiian Islands (1905)', '42',
               '(1905) Shore Fishes of the Hawaiian Islands, with a General',
               'David Starr Jordan / Barton Warren Evermann', ('840B',)),
    'samoa': ('The Fishes of Samoa (book)', '39',
              '(1906) Fishes of Samoa : Description of the Species Found in the Archipelago',
              'David Starr Jordan / Alvin Seale', ('016', '882')),
}
AQUATIC = runpy.run_path(str(HERE / 'map-aquatic.py'))
NAME = re.compile(r'[A-Z][a-z]+ [a-z][a-z-]+')


# Transcribed from the numbered plates in the Journal des Museum Godeffroy.
# A sheet can label several unrelated fishes. Do not infer the name from
# the order of the figures or the order of the scientific names in Commons.
SOUTH_SEAS = 'Fische der Südsee (Journal des Museum Godeffroy)'
ISLANDS = ('016', '090', '184', '242', '258', '296', '316', '520', '540',
           '548', '570', '583', '584', '585', '598', '612', '776', '798',
           '840B', '876', '882')
SHEETS = {
    11724931: ('85', 'Caranx ascensionis', 'Caranx lugubris'),
    11724951: ('88', 'Caranx ferdau', 'Ferdauia ferdau'),
    11727869: ('120b', 'Mugil axillaris', 'Moolgarda seheli'),
    11733068: ('122b', 'Eleotris godeffroyi', 'Calumia godeffroyi'),
    11735998: ('161', 'Pseudoscarus brevifilis', 'Scarus altipinnis'),
}


def pacific(cache, fetch):
    """Check complete sheets and individually catalogued details separately."""
    for page in LIBRARY['pages'](cache, SOUTH_SEAS, fetch):
        if 'imageinfo' not in page:
            continue
        image, = page['imageinfo']

        def field(key):
            return LIBRARY['label'](image['extmetadata'].get(key, {}).get('value', ''))

        title = page['title'].removeprefix('File:')
        url = image['url'].split('?')[0]
        groups = set(field('Categories').split('|'))
        if (field('License') != 'pd' or field('LicenseShortName') != 'Public domain'
                or field('Copyrighted') != 'False' or field('Restrictions')
                or {SOUTH_SEAS, 'CC-PD-Mark'} - groups
                or image['mime'] != 'image/jpeg' or image['size'] > 1000000
                or not url.startswith('https://upload.wikimedia.org/wikipedia/commons/')
                or not 400 <= image['width'] <= 4096 or not 200 <= image['height'] <= 4096):
            continue
        if page['pageid'] in SHEETS:
            locator, printed, name = SHEETS[page['pageid']]
            match = re.fullmatch(r'JournalMuseumGodo?effroyHeft[IVX]+FischederSudseeHeft[IVX0-9]+Taf(\d+)\.jpg', title)
            rights = 'PD-old-70-expired' if 'PD-old-70-expired' in groups else 'PD Old'
            if (not match or match[1] != locator.rstrip('abcd') or rights not in groups
                    or not re.search(r'Museum Godo?effroy|biodiversitylibrary\.org', field('Credit'))):
                continue
        else:
            name = printed = field('ImageDescription')
            rights = 'PD-scan (PD-old-70)'
            if (not NAME.fullmatch(name) or title not in (name + '.jpg', name + '1.jpg')
                    or {rights, 'Author died more than 70 years ago public domain images'} - groups
                    or 'biodiversitylibrary.org' not in field('Credit')):
                continue
            locator = name.split()[1]
        if name in groups or name + ' illustrations' in groups:
            yield dict(page=page['pageid'], book='godeffroy-' + locator, latin=name, printed=printed,
                       title=title, rights=rights, original=image['sha1'], url=url,
                       kind='jpg', width=image['width'], height=image['height'])


def scans(cache, fetch, book):
    category, prefix, credit, authors, _ = COLLECTIONS[book]
    for page in LIBRARY['pages'](cache, category, fetch):
        if 'imageinfo' not in page:
            continue
        image, = page['imageinfo']
        meta = image['extmetadata']

        def field(key):
            return LIBRARY['label'](meta.get(key, {}).get('value', ''))

        url = image['url'].split('?')[0]
        if (field('License') != 'pd' or field('LicenseShortName') != 'Public domain'
                or field('Copyrighted') != 'False' or field('Restrictions')
                or image['mime'] != 'image/jpeg' or image['size'] > 1000000
                or not url.startswith('https://upload.wikimedia.org/wikipedia/commons/')
                or not 400 <= image['width'] <= 4096 or not 200 <= image['height'] <= 4096):
            continue
        title = page['title'].removeprefix('File:')
        groups = set(field('Categories').split('|'))
        result = re.match(r'FMIB (' + prefix + r'[0-9]{3}) (' + NAME.pattern + r')\b', title)
        if (not result or {category, 'PD-UWASH-FMIB', 'Images from the Freshwater and Marine Image Bank'} - groups
                or field('Artist') != authors
                or credit not in field('Credit')
                or not re.match(re.escape(result[2]) + r'\b', field('ImageDescription'))):
            continue
        for group in sorted(groups):
            name = group.removesuffix(' illustrations')
            if NAME.fullmatch(name):
                yield dict(page=page['pageid'], book=book + '-' + result[1], latin=name, printed=result[2],
                           title=title, rights='PD-UWASH-FMIB', original=image['sha1'], url=url,
                           kind='jpg', width=image['width'], height=image['height'])


def aliases(folder, names, fetch):
    path = folder / 'synonyms.parquet'
    if fetch and not path.exists():
        template = AQUATIC['ROOT']
        temp = path.with_suffix('.part')
        subprocess.run(['curl', '-fSsL', '--max-filesize', '15000000', '--max-time', '120',
                        '-o', str(temp), template.format('fb') + path.name], check=True)
        if hashlib.sha256(temp.read_bytes()).hexdigest() != SYNONYMS:
            raise ValueError('Review changed FishBase synonyms')
        temp.replace(path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != SYNONYMS:
        raise ValueError('Unexpected FishBase synonym table')
    result = defaultdict(list)
    cols = 'SynGenus SynSpecies Status SpecCode SynCode'.split()
    for batch in pq.read_table(path, columns=cols).to_batches(16000):
        for genus, epithet, status, key, old in zip(*(col.to_pylist() for col in batch.columns)):
            if genus and epithet and genus + ' ' + epithet in names:
                result[genus + ' ' + epithet].append((status, str(key), str(old)))
    return result


def local_fishes(folder):
    """A historical name can now apply to a different population."""
    path = folder / 'country.parquet'
    if hashlib.sha256(path.read_bytes()).hexdigest() != AQUATIC['HASHES']['fish/country.parquet']:
        raise ValueError('Unexpected FishBase country table')
    regions = sorted(set(ISLANDS) | {code for *_, codes in COLLECTIONS.values() for code in codes})
    cols = ['SpecCode', 'C_Code', 'Status', 'CurrentPresence']
    data = pq.read_table(path, columns=cols, filters=[('C_Code', 'in', regions)])
    return AQUATIC['references'](data.to_pylist())


def candidates(records, folder, fetch):
    native = local_fishes(folder)
    wanted = {row['latin'] for row in records}
    printed = {row['printed'] for row in records if row['printed'] != row['latin']}
    fish = LIBRARY['checklist'](folder, wanted | printed)
    synonyms = aliases(folder, printed, fetch)
    c.load()
    index = c.index(wanted, {1})
    for row in records:
        name, earlier = row['latin'], row['printed']
        if len(fish[name]) != 1 or len(index[1, name]) != 1:
            continue
        family, key, common = fish[name][0]
        book = row['book'].split('-')[0]
        codes = ISLANDS if book == 'godeffroy' else COLLECTIONS[book][-1]
        if not any((int(key), code) in native for code in codes):
            continue
        tid, = index[1, name]
        branch = c.ancestors(tid)
        if (not any(x in branch for x in (7898, 7777, 7878, 7745))
                or not any(c.ranks[x] == 3 and c.name(x) == family for x in branch)
                or not any(c.ranks[x] == 2 and c.name(x) == name.split()[0] for x in branch)):
            continue
        old, basis = '-', 'both'
        if earlier != name:
            # Even a valid synonym may also have been misapplied to a different fish.
            if fish[earlier] or len(synonyms[earlier]) != 1:
                continue
            (status, target, old), = synonyms[earlier]
            if status != 'synonym' or key != target:
                continue
            basis = 'synonym'
        yield dict(**row, id=tid, family=family, key=key, common=common, old=old, basis=basis, code='-')


def slug(item):
    return str(item['page']) + '-' + item['book']


def line(item, box):
    return '\t'.join(str(value) for value in (
        item['id'], slug(item), item['latin'], item['family'], item['key'], item['printed'],
        item['old'], item['basis'], item['rights'], item['original'], item['width'], item['height'],
        *box, item['title']))


def prepare(cache, output, fish, fetch, review):
    records = [item for book in COLLECTIONS for item in scans(cache, fetch, book)]
    records.extend(pacific(cache, fetch))
    if review:
        published = {int(s.split('\t')[0]) for f in [
            *Path('assets/museum/albums').glob('*/manifest.tsv'), Path('assets/museum/plates.tsv')]
            for s in f.read_text(encoding='utf-8').splitlines() if s.split('\t')[0].isdigit()}
        results = [row for row in candidates(records, fish, fetch) if row['id'] not in published]
        for row in results:
            row['review'] = line(row, (0, 0, row['width'], row['height']))
        target = 'fish-candidates.json'
    else:
        approved = LEDGER.read_text(encoding='utf-8').splitlines()
        entries = {s.split('\t')[1]: s for s in approved}
        if not entries or len(entries) != len(approved):
            raise ValueError('Empty or duplicate fish review')
        records = [r for r in records if slug(r) in entries]
        results = []
        for row in candidates(records, fish, fetch):
            saved = entries.get(slug(row))
            if not saved or line(row, saved.split('\t')[12:16]) != saved:
                continue
            entries.pop(slug(row))
            results.append(row)
        if entries or len(results) != len({s['id'] for s in results}):
            raise ValueError('Missing, changed or repeated fish ' + ', '.join(entries)[:200])
        target = 'fishes.json'
    output.mkdir(parents=True, exist_ok=True)
    stage = output / (target + '.tmp')
    stage.write_text(json.dumps(results, ensure_ascii=False), encoding='utf-8')
    stage.replace(output / target)
    print(len(results), 'fish records in', target)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--fish', type=Path, required=True)
    cli.add_argument('--fetch', action='store_true', help='Fetch missing metadata and FishBase synonyms')
    cli.add_argument('--review', action='store_true', help='Write only review candidates')
    args = cli.parse_args()
    prepare(args.cache, args.output, args.fish, args.fetch, args.review)
