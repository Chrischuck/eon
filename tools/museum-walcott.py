#!/usr/bin/env python3
"""Resolve single-species Walcott watercolors from the Smithsonian Open Access SAAM export."""
import argparse
from collections import Counter
import csv
import json
from pathlib import Path
import re
import runpy
import subprocess
import time

import journey_catalog as c

ROOT = 'https://smithsonian-open-access.s3-us-west-2.amazonaws.com/metadata/edan/saam/'
SOURCE = 'Smithsonian American Art Museum'
IMAGE = 'https://ids.si.edu/ids/deliveryService?id='
LATIN = r'[A-Z][a-z]+ [a-z][a-z-]+'
NUMBER = r'1970\.355\.[1-9]\d{0,3}'
PLANT = runpy.run_path(str(Path(__file__).with_name('museum-flora.py')))


def cache_index(folder, fetch):
    """Cache just the SAAM unit. Verify the manifest and unit before following any URLs."""
    folder.mkdir(parents=True, exist_ok=True)

    def from_s3(name, url):
        target = folder / name
        if target.exists():
            return target.read_text(encoding='utf-8')
        if not fetch:
            raise FileNotFoundError(f'{target} is missing. Use --fetch for a new cache.')
        staged = folder / (name + '.part')
        subprocess.run(['curl', '--fail', '--silent', '--show-error', '--compressed',
                        '--max-filesize', '6400000', '--max-time', '40', '--retry', '2',
                        '--retry-max-time', '60', '--proto', '=https', '--user-agent',
                        'EonMuseum/1.0 (+https://github.com/Chrischuck/eon)', '-o', str(staged), url],
                       check=True)
        text = staged.read_text(encoding='utf-8')
        if not text or (name != 'saam.txt' and any(json.loads(x)['unitCode'] != 'SAAM'
                                                   for x in text.splitlines())):
            raise ValueError('Bad SAAM response')
        staged.replace(target)
        time.sleep(0.5)
        return text

    urls = from_s3('saam.txt', ROOT + 'index.txt').splitlines()
    if urls != [f'{ROOT}{i:02x}.txt' for i in range(256)]:
        raise ValueError('Unexpected Smithsonian unit index')
    for i, url in enumerate(urls):
        for line in from_s3(f'saam{i:02x}.txt', url).splitlines():
            if 'Walcott, Mary Vaux' in line:
                yield json.loads(line)


def values(row, field, label):
    return [x.get('content') for x in row.get(field, []) if x.get('label') == label]


def watercolor(row):
    obj = row['content']
    d, i, f = (obj[k] for k in ('descriptiveNonRepeating', 'indexedStructured', 'freetext'))
    accession = d['record_ID'].removeprefix('saam_')
    artwork = re.fullmatch(r'https://americanart\.si\.edu/collections/search/artwork/\?id=([1-9]\d{3,6})',
                           d.get('record_link', ''))
    if not (artwork and re.fullmatch(NUMBER, accession) and row['unitCode'] == d['unit_code'] == 'SAAM'
            and row['url'] == 'edanmdm:saam_' + accession and d['data_source'] == SOURCE
            and values(f, 'identifier', 'Object number') == [accession]
            and values(f, 'creditLine', 'Credit Line') == [SOURCE + ', Gift of the artist']
            and i.get('name') == ['Walcott, Mary Vaux'] and i.get('object_type') == ['Paintings']
            and values(f, 'physicalDescription', 'Medium') == ['watercolor on paper']
            and values(f, 'objectRights', 'Restrictions & Rights') == ['CC0']
            and d.get('metadata_usage', {}).get('access') == 'CC0'):
        return
    media = d.get('online_media', {}).get('media', [])
    if len(media) != 1:
        return
    image, = media
    source = image.get('idsId', '')
    if not (re.fullmatch(r'SAAM-' + re.escape(accession) + r'_[1-3]', source)
            and image['type'] == 'Images' and image['usage']['access'] == 'CC0'
            and image['id'] == 'media:' + source and image['content'] == IMAGE + source
            and min(image['width'], image['height']) >= 800):
        return
    title = d['title']['content']
    subject = re.fullmatch(r"[A-Za-z '’-]+ \((" + LATIN + r")\)", title)
    name = subject[1] if subject else title
    topics = values(f, 'topic', 'Topic')
    if (not re.fullmatch(LATIN, name) or len(title) > 160
            or re.search(r'\b(?:hybrid|mixed|group|and|detail|species)\b', title, re.I)
            or name not in i.get('topic', []) or 'Study\\botanical study\\' + name not in topics
            or len(topics) > 2):
        return
    return dict(name=name, title=title, accession=accession, media=source, artwork=artwork[1])


def check_account(pages, plate, leaf, name, printed):
    """Verify the description, which is bound separately from the artwork."""
    volume, index = divmod(plate - 1, 80)
    # Book I inserts descriptions 24A, 31A, 56A. The account for
    # plate 229 in book III occupies two leaves.
    extra = (sum(plate > p for p in (24, 31, 56)) if volume == 0
             else int(volume == 2 and plate > 229))
    expected = (16, 14, 14, 14, 16)[volume] + index + extra
    if leaf != expected:
        raise ValueError(f'Incorrect page for Walcott plate {plate}')
    if not pages:
        return
    page = pages[volume][leaf]
    heading = ' '.join((word.text or '') for word in page.iter('WORD'))[:124]
    # In this scan the initial "Si" is transcribed as "S7z".
    if plate == 238:
        heading = heading.replace('S7zsyrinchium', 'Sisyrinchium')

    def letters(text):
        return re.sub('[^a-z]', '', text.lower())

    if letters(name + printed) not in letters(heading):
        raise ValueError(f'Check the name and botanical author on plate {plate}')


def book_labels(directory=None):
    """A checked authority can disambiguate a name for that watercolor alone."""
    result, pages, numbers = {}, [], set()
    if directory:
        import xml.etree.ElementTree as xml
        for volume in ('I', 'II', 'III', 'IV', 'V'):
            path = directory / f'NorthAmericanwi{volume}Walc_djvu.xml'
            pages.append(list(xml.parse(path).iter('OBJECT')))
    with Path(__file__).with_name('walcott-labels.tsv').open(encoding='utf-8') as file:
        for accession, plate, leaf, name, printed, authority, key in csv.reader(file, delimiter='\t'):
            if (not re.fullmatch(NUMBER, accession) or accession in result or not 1 <= int(plate) <= 400
                    or not 1 <= int(leaf) <= 279 or not re.fullmatch(LATIN, name) or not printed
                    or not authority or not re.fullmatch(r'\d+-\d+', key)):
                raise ValueError('Invalid book reference ' + accession)
            if int(plate) in numbers:
                raise ValueError('Repeated plate ' + plate)
            numbers.add(int(plate))
            check_account(pages, int(plate), int(leaf), name, printed)
            result[accession] = (name, authority, key)
    return result


def prepare(folder, scans, kew, usda, books=None):
    seen, rows = set(), []
    for item in scans:
        candidate = watercolor(item)
        if candidate:
            if candidate['accession'] in seen:
                raise ValueError('Repeated object number')
            seen.add(candidate['accession'])
            rows.append(candidate)
    if not rows:
        raise ValueError('No single-species watercolors found')
    names = {r['name'] for r in rows}
    plant = PLANT['plant_names'](kew, names)
    common = PLANT['common_names'](usda)
    wanted = names | {r['name'] for r in plant['accepted'].values()}
    c.load()
    index = c.index(wanted, {1})
    result, report = [], Counter()
    labels = book_labels(books)
    for row in rows:
        original = row['name']
        catalog = [r for r in plant['taxa'].get(original, []) if r['rank'] == 'Species']
        reference = labels.get(row['accession'])
        if reference:
            catalog = [r for r in catalog if (original, r['authority'], r['key']) == reference]
            if len(catalog) != 1:
                raise ValueError('Changed botanical authority for ' + row['accession'])
        if len(catalog) != 1:
            report['ambiguous or absent in WCVP'] += 1
            continue
        match, = catalog
        accepted = plant['accepted'].get(match['accepted'], {})
        if not (accepted.get('rank') == 'Species' and accepted['family'] == match['family']
                and re.fullmatch(LATIN, accepted['name']) and re.fullmatch(r'\d+-\d+', accepted['key'])):
            report['no accepted species'] += 1
            continue
        latin, family = accepted['name'], accepted['family']
        if match['status'] == 'Accepted' and original == latin and match['id'] == match['accepted']:
            basis = 'accepted'
        elif (match['status'] == 'Synonym' and match['homotypic'] and original != latin
              and re.fullmatch(r'\d+-\d+', match['key'])):
            basis = 'homotypic'
        else:
            report['unverified label change'] += 1
            continue
        ids = [i for i in index[1, latin] if 58023 in c.ancestors(i)]
        if len(ids) != 1 or (basis == 'homotypic' and any(i != ids[0] for i in index[1, original])):
            report['no unique local species'] += 1
            continue
        tid, = ids
        path = c.ancestors(tid)
        if ([c.name(i) for i in path if c.ranks[i] == 3] != [family]
                or [c.name(i) for i in path if c.ranks[i] == 2] != [latin.split(' ')[0]]):
            report['classification mismatch'] += 1
            continue
        choices = [r for r in common.get(latin, []) if r['family'] == family]
        choice = choices[0] if len(choices) == 1 and choices[0]['english'] != latin else {}
        result.append(dict(**row, id=tid, latin=latin, family=family, basis=basis,
                           key=accepted['key'], printedKey=match['key'],
                           common=choice.get('english'), code=choice.get('code', '-')))
    result.sort(key=lambda r: (r['basis'], int(r['artwork'])))
    folder.mkdir(parents=True, exist_ok=True)
    staged = folder / 'metadata.json.tmp'
    staged.write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
    staged.replace(folder / 'metadata.json')
    print('Independently labeled scans', len(rows), 'verified', len(result), 'species', len({r['id'] for r in result}),
          dict(Counter(r['basis'] for r in result)), dict(report))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('directory', type=Path)
    cli.add_argument('--kew', type=Path, required=True)
    cli.add_argument('--usda', type=Path, required=True)
    cli.add_argument('--books', type=Path, help='Verify the cited accounts in five local DjVu XML files')
    cli.add_argument('--fetch', action='store_true', help='Fetch missing Smithsonian index files')
    args = cli.parse_args()
    prepare(args.directory, cache_index(args.cache, args.fetch), args.kew, args.usda, args.books)
