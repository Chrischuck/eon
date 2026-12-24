#!/usr/bin/env python3
"""Verify hand-colored fish from Bleeker's atlas against the FishBase checklist."""
from argparse import ArgumentParser
from pathlib import Path
import re
import runpy

C = runpy.run_path(str(Path(__file__).with_name('museum-commons.py')))
ATLAS = 'Atlas ichthyologique des Indes orientales néerlandaises'
CREDIT = 'Bleeker, Atlas ichthyologique des Indes Orientales Néerlandaises,'
TITLE = (r' - (?:1864|1866-1872|1873-1876|1876-1877) - Print - Iconographia Zoologica'
         r' - Special Collections University of Amsterdam - UBA01 IZ\d{8}[.]tif')
RIGHTS = ('PD-Art (PD-old-70-expired)', 'PD-Art (PD-old-auto-expired)')
FISHBASE = 1010


def fish(page, review):
    _, _, latin, key, original, printed, synonym, _, *box = review
    title = page['title'].removeprefix('File:')
    image, = page['imageinfo']

    def field(k):
        return C['label'](image['extmetadata'].get(k, {}).get('value', ''))

    tags = set(field('Categories').split('|'))
    rights = next((tag for tag in RIGHTS if tag in tags), None)
    required = {ATLAS, 'CC-PD-Mark', 'Images from the Special Collections of the University of Amsterdam',
                'Artworks with known accession number', latin}
    if (len(box) != 4 or not rights or not required <= tags
            or any(re.search('misidentif|disputed|wrong species|deletion requests', tag, re.I) for tag in tags)
            or field('Copyrighted') != 'False' or field('Restrictions') or field('License') != 'pd'
            or field('LicenseShortName') != 'Public domain' or image['mime'] != 'image/tiff'
            or image['sha1'] != original or image['width'] < 1280
            or not field('Credit').startswith(CREDIT) or field('ImageDescription') != printed
            or not re.fullmatch(re.escape(printed) + TITLE, title)
            or not re.fullmatch(C['BINOMIAL'], printed) or not re.fullmatch(C['BINOMIAL'], latin)
            or (synonym == '-') != (latin == printed) or not key.startswith('col-')):
        raise ValueError('Review changed identification, source or license for ' + title)
    url = image['thumburl'].split('?')[0].replace('/lossy-page1-500px-', '/lossy-page1-1280px-')
    return dict(page=page['pageid'], book='bleeker', title=title, latin=latin, kind='jpg',
                rights=rights, url=url, original=original,
                basis='both' if synonym == '-' else 'synonym')


def prepare(cache, directory, catalogue, fetch=False):
    reviews, synonyms = {}, {}
    for line in Path(__file__).with_name('bleeker-reviewed.tsv').read_text().splitlines():
        row = line.split('\t')
        page = int(row[1].split('-')[0])
        if page in reviews or row[1] != f'{page}-bleeker':
            raise ValueError('Duplicate or invalid review ' + row[1])
        reviews[page] = row
        if row[6] != '-':
            if row[6] in synonyms:
                raise ValueError('Duplicate synonym ' + row[6])
            synonyms[row[6]] = (FISHBASE, row[5], row[3].removeprefix('col-'))
    labels = [fish(p, reviews[p['pageid']]) for p in C['pages'](cache, ATLAS, fetch)
              if p['pageid'] in reviews]
    if len(labels) != len(reviews):
        raise ValueError('Missing archival source. Check the reviewed file IDs.')
    reviewed = {page: (int(row[0]), row[3]) for page, row in reviews.items()}
    C['prepare_figures'](labels, directory, catalogue, 'bleeker', 7898, {FISHBASE}, synonyms, reviewed)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--catalogue', type=Path, required=True)
    parser.add_argument('--fetch', action='store_true', help='Fetch missing Commons metadata')
    args = parser.parse_args()
    prepare(args.cache, args.directory, args.catalogue, args.fetch)
