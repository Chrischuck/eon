#!/usr/bin/env python3
"""Check each Amsterdam butterfly or moth against its labelled mount and named species."""
from argparse import ArgumentParser
from pathlib import Path
import re
import runpy

C = runpy.run_path(str(Path(__file__).with_name('museum-commons.py')))
COLLECTION = 'Lepidoptera in Iconographia Zoologica'
MOUNT = (r' - (?:- )?Print - Iconographia Zoologica - Special Collections University of Amsterdam'
         r' - UBAINV0274 \d{3} \d{2} \d{4}(?: \(P II, Tab III\))?[.]tiff?')
CHECKLISTS = {1046, 55353, 55434, 185410, 219318}
RIGHTS = ('PD-Art (PD-old-70-expired)', 'PD-Art (PD-old-100-expired)')
# Only the named figure may use one of these historical spellings. These
# are transcriptions on a mount, never new search aliases. See docs/sources.md.
EARLIER = {'Arctia festiva': 'hebe', 'Rapala iarbus': 'jarbas', 'Phocides pigmalion': 'pygmalion'}


def verify(page, row):
    _, _, name, _, sha1, heading, proof, epithet, digest, *box = row
    image, = page['imageinfo']
    title = page['title'].removeprefix('File:')

    def field(key):
        return C['label'](image['extmetadata'].get(key, {}).get('value', ''))

    tags = set(field('Categories').split('|'))
    rights = next((tag for tag in RIGHTS if tag in tags), None)
    expected = {'CC-PD-Mark', COLLECTION, name, 'Artworks with known accession number',
                'Images from the Special Collections of the University of Amsterdam'}
    caption = field('ImageDescription')
    stated = re.search(r'(?<![a-zA-Z-])' + re.escape(name) + r'(?![a-zA-Z-])', caption)
    if (not re.fullmatch(C['BINOMIAL'], name) or not re.fullmatch(re.escape(heading) + MOUNT, title)
            or not rights or not expected <= tags
            or any(re.search('misidentif|disputed|deletion requests|wrong species', tag, re.I) for tag in tags)
            or field('Credit') != 'Iconographia Zoologica' or field('Copyrighted') != 'False'
            or field('License') != 'pd' or field('LicenseShortName') != 'Public domain'
            or field('Restrictions') or image['sha1'] != sha1 or image['mime'] != 'image/tiff'
            or image['width'] < 1200 or len(box) != 4 or not re.fullmatch('[a-f0-9]{64}', digest)
            or proof != ('caption' if stated else 'inscription') or (not stated and caption != heading)
            or epithet != EARLIER.get(name, name.split()[1])):
        raise ValueError('Review changed name, source or rights for ' + title)
    url = image['thumburl'].split('?')[0].replace('/lossy-page1-500px-', '/lossy-page1-1280px-')
    return dict(latin=name, title=title, book='wings', page=page['pageid'], basis=proof,
                rights=rights, url=url, original=sha1, kind='jpg')


def prepare(cache, directory, catalogue, fetch=False):
    reviews = {}
    for line in Path(__file__).with_name('wings-reviewed.tsv').read_text().splitlines():
        row = line.split('\t')
        page = int(row[1].split('-')[0])
        if page in reviews or row[1] != f'{page}-wings':
            raise ValueError('Duplicate or invalid page ' + row[1])
        reviews[page] = row
    figures = [verify(p, reviews[p['pageid']]) for p in C['pages'](cache, COLLECTION, fetch)
               if p['pageid'] in reviews]
    expected = {page: (int(row[0]), row[3]) for page, row in reviews.items()}
    C['prepare_figures'](figures, directory, catalogue, 'wings', 7088, CHECKLISTS, reviewed=expected)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('directory', type=Path)
    cli.add_argument('--catalogue', type=Path, required=True)
    cli.add_argument('--fetch', action='store_true', help='Fetch uncached metadata from Commons')
    args = cli.parse_args()
    prepare(args.cache, args.directory, args.catalogue, args.fetch)
