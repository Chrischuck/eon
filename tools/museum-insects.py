#!/usr/bin/env python3
"""Find captioned insect drawings in the eight volumes of John Curtis's British Entomology."""
from argparse import ArgumentParser
from pathlib import Path
import re
import runpy

C = runpy.run_path(str(Path(__file__).with_name('museum-commons.py')))
TITLE = 'British Entomology Volume {} (John Curtis)'
PLATE = re.compile(r'Britishentomologyvolume([1-8])Plate([1-9]\d{0,2}[ab]?)\.jpg')
BINOMIAL = re.compile(r'[A-Z][a-z]+ [a-z][a-z-]+')
RIGHTS = ('Author died more than 100 years ago public domain images', 'PD Old')
CHECKLISTS = {1005, 1021, 1031, 1032, 1037, 1039, 1055, 1065, 1068, 1101, 1103, 1120, 1133, 1146,
              1190, 1204, 2141, 2144, 2207, 2362, 54937, 55353, 55434, 124661, 125101, 185410, 219318, 307245, 315660}


def insect(page, volume):
    title = page['title'][5:]
    match = PLATE.fullmatch(title)
    if not match or int(match[1]) != volume:
        return None
    image, = page['imageinfo']

    def field(key):
        return C['label'](image['extmetadata'].get(key, {}).get('value', ''))

    tags = set(field('Categories').split('|'))
    rights = next((r for r in RIGHTS if r in tags), None)
    if (not rights or not {TITLE.format(volume), 'CC-PD-Mark'} <= tags
            or any(re.search('misidentified|disputed|deletion requests|wrong species', v, re.I)
                   for v in tags)
            or field('Artist').lower() not in ('curtis', 'john curtis')
            or not re.match(r'https://(?:www\.)?biodiversitylibrary\.org(?:/|$)', field('Credit'))
            or field('Copyrighted') != 'False' or field('Restrictions')
            or field('LicenseShortName') != 'Public domain' or field('License') != 'pd'
            or image['mime'] != 'image/jpeg' or not 700 <= image['width'] <= 2400
            or not 1200 <= image['height'] <= 4000):
        return None
    # Keep the insect caption separate from the plant and its synonyms.
    caption = re.split(r'\b(?:the )?plant\b', field('ImageDescription'), flags=re.I)[0]
    if ('John Curtis' not in caption or 'British Entomology' not in caption or
            re.search(r'\?|\b(?:cf|aff|sensu|misapplied|unidentified|possibly|probably)\b', caption, re.I)):
        return None
    names = [name for name in tags if BINOMIAL.fullmatch(name) and
             re.search(r'(?<![A-Za-z-])' + re.escape(name) + r'(?![A-Za-z-])', caption)]
    if len(names) != 1:
        return None
    return dict(latin=names[0], title=title, book=f'insects-{volume}-{match[2]}',
                page=page['pageid'], basis='caption', rights=rights, original=image['sha1'],
                url=image['url'].split('?')[0], kind='jpg')


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('directory', type=Path)
    cli.add_argument('--catalogue', type=Path, required=True)
    cli.add_argument('--fetch', action='store_true', help='Fetch missing Commons metadata')
    args = cli.parse_args()
    labels = []
    for volume in range(1, 9):
        for p in C['pages'](args.cache, TITLE.format(volume), args.fetch):
            row = insect(p, volume)
            if row:
                labels.append(row)
    C['prepare_figures'](labels, args.directory, args.catalogue, 'insects', 50557, CHECKLISTS)
