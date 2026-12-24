#!/usr/bin/env python3
"""Identify numbered figures in G. B. Sowerby II's Illustrated Index of British Shells."""
from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path
import re
import runpy

import journey_catalog as c

C = runpy.run_path(str(Path(__file__).with_name('museum-commons.py')))
TITLE = 'Illustrated Index of British Shells'
ROMAN = 'I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI XXII XXIII XXIV'.split()
NUMBER = re.compile(r'(?<!\S)(\d{1,2}\*?(?:, \d{1,2})*),? (?=[A-ZÆ][a-zæ]+ )')
TAXON = re.compile(r'([A-Z][a-z]+ [a-z][a-z-]+)(?: \([^()]{1,60}\))?$')
ARTIST = 'George Brettingham Sowerby II'
SOURCE = 'illustratedindex00sowe'
MOLLUSCABASE = 1130


def figures(page):
    """Require a keyed entry and a separate species category, including on crowded sheets."""
    title = page['title'][5:]
    match = re.fullmatch(TITLE + r' Plate (0[1-9]|1\d|2[0-4])\.jpg', title)
    if not match:
        return
    plate = int(match[1])
    image, = page['imageinfo']

    def field(key):
        return C['label'](image['extmetadata'].get(key, {}).get('value', ''))

    categories = set(field('Categories').split('|'))
    rights = 'PD-old-100-expired'
    if (field('Artist') != ARTIST or field('DateTimeOriginal') != '1859'
            or not re.search(r'https://archive\.org/(?:details|stream)/' + SOURCE + r'(?=["#])',
                             image['extmetadata'].get('Credit', {}).get('value', ''))
            or field('Copyrighted') != 'False'
            or field('LicenseShortName') != 'Public domain' or field('License') != 'pd'
            or field('Restrictions') or not {TITLE, rights, 'CC-PD-Mark'} <= categories
            or any(re.search('misidentified|disputed|deletion requests|wrong species', v, re.I)
                   for v in categories)
            or image['mime'] != 'image/jpeg' or not 1300 <= image['width'] <= 1600
            or not 2000 <= image['height'] <= 2800):
        return
    caption = field('ImageDescription')
    heading = TITLE + '. Plate '
    # The title and printed plate XIX agree. Its Commons caption repeats
    # XVIII, but the key (Nassa, Mangelia) belongs to XIX in the book.
    if (plate == 19 and page['pageid'] == 27413291 and '1 Nassa reticulata' in caption
            and '4 Mangelia turriculata' in caption):
        caption = caption.replace(heading + 'XVIII.', heading + 'XIX.', 1)
    if not caption.startswith(heading + ROMAN[plate - 1] + '.'):
        return
    # Sowerby's index lists Otina as XVI.25. The print shows 25 below
    # this shell. The online key has a typographic error for that entry.
    if plate == 16 and page['pageid'] == 27225143:
        caption = caption.replace('85 Otina otis Turton Otina ovata 26 Trichotropis',
                                  '25 Otina otis Turton Otina ovata 26 Trichotropis', 1)
    positions = list(NUMBER.finditer(caption))
    used = set()
    for index, item in enumerate(positions):
        end = positions[index+1].start() if index+1 < len(positions) else len(caption)
        label = caption[item.end():end].strip()
        match = TAXON.search(label)
        if ('*' in item[1] or not match or not match.start() or match[1] not in categories
                or re.search(r'(?<!\d)\d{1,2}(?!\d)', label[:match.start()])
                or re.search(r'\?|(?:var|sensu|part|cf|non|unresolved)\b', label, re.I)):
            continue
        for number in map(int, item[1].split(', ')):
            if number in used or not 1 <= number <= 48:
                raise ValueError(f'Invalid figure on {title}')
            used.add(number)
            yield dict(latin=match[1], title=title, book=f'shells-{plate}-{number}',
                       page=page['pageid'], basis='caption', rights=rights, original=image['sha1'],
                       url=image['url'].split('?')[0], kind='jpg')


def prepare(rows, directory, archive):
    wanted = {r['latin'] for r in rows}
    if not wanted:
        raise ValueError('No eligible shell labels found')
    taxa = C['catalogue_names'](archive, wanted, {MOLLUSCABASE})
    c.load()
    index = c.index(wanted, {1})
    report = Counter()
    result = []
    for row in rows:
        latin = row['latin']
        source, family, key = taxa.get((latin, b'Animalia'), (None, '', ''))
        if source != MOLLUSCABASE:
            report['no unique MolluscaBase species'] += 1
            continue
        ids = [tid for tid in index[1, latin] if 6447 in c.ancestors(tid)]
        if len(ids) != 1:
            report['no unique local mollusc'] += 1
            continue
        tid, = ids
        lineage = c.ancestors(tid)
        if ([c.name(i) for i in lineage if c.ranks[i] == 3] != [family]
                or [c.name(i) for i in lineage if c.ranks[i] == 2] != [latin.split()[0]]):
            report['classification mismatch'] += 1
            continue
        result.append(dict(**row, id=tid, key='col-' + key, family=family, code=str(source)))
    if not result:
        raise ValueError('No shell figures passed the species checks')
    result.sort(key=lambda x: tuple(map(int, x['book'].split('-')[1:])))
    directory.mkdir(parents=True, exist_ok=True)
    temporary = directory / 'shells.json.tmp'
    temporary.write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
    temporary.replace(directory / 'shells.json')
    print(len(result), 'verified figures for', len({r['id'] for r in result}), 'species', dict(report))


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('directory', type=Path)
    cli.add_argument('--catalogue', type=Path, required=True)
    cli.add_argument('--fetch', action='store_true', help='Fetch missing Commons metadata')
    args = cli.parse_args()
    labels = [r for page in C['pages'](args.cache, TITLE, args.fetch) for r in figures(page)]
    prepare(labels, args.directory, args.catalogue)
