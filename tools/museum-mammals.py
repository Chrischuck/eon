"""Match reviewed figures in John Gould's The Mammals of Australia to MDD and Eon."""
from argparse import ArgumentParser
from collections import defaultdict
import csv
import hashlib
import io
from pathlib import Path
import re
import runpy
from zipfile import ZipFile

import journey_catalog as c

HERE = Path(__file__).resolve().parent
LIBRARY = runpy.run_path(str(HERE / 'museum-commons.py'))
MDD = '9ec55472ffd7237131b1bda1284bc4d8ba6ad22ad6e83104d23c193cc7008399'
GOULD = 'The Mammals of Australia (John Gould)'
LEDGER = HERE / 'mammals-reviewed.tsv'
RIGHTS = ('PD-old-100-expired', 'Author died more than 100 years ago public domain images')
# The archive occasionally repeats a neighbouring plate's number. Only
# correct known records where the caption, volume and scan all agree.
# https://www.biodiversitylibrary.org/itemdetails/197159
# https://www.biodiversitylibrary.org/part/312823 (detail first, then full figure)
LOCATORS = {
    3067700: ('Dasyurus geoffroii', 'I', '52', '51'),
    3080609: ('Antechinus flavipes', 'I', '34', '40'),
    3293438: ('Onychogalea unguifera', 'II', '55', '52'),
    3293445: ('Onychogalea unguifera', 'II', '55', '53'),
}


def checklist(archive):
    if hashlib.sha256(archive.read_bytes()).hexdigest() != MDD:
        raise ValueError('Review the Mammal Diversity Database release')
    result = defaultdict(list)
    with ZipFile(archive) as z, z.open('MDD/MDD_v2.5_6904species.csv') as f:
        for row in csv.DictReader(io.TextIOWrapper(f, encoding='utf-8-sig')):
            result[row['sciName'].replace('_', ' ')].append(row)
    return result


def source(page, names):
    image, = page['imageinfo']
    meta = image['extmetadata']

    def field(key):
        return LIBRARY['label'](meta.get(key, {}).get('value', ''))

    url = image['url'].split('?')[0]
    groups = set(field('Categories').split('|'))
    rights = next((s for s in RIGHTS if s in groups), None)
    if (not rights or GOULD not in groups or field('Artist') != 'John Gould'
            or field('License') != 'pd' or field('LicenseShortName') != 'Public domain'
            or field('Copyrighted') != 'False' or field('Restrictions')
            or not url.startswith('https://upload.wikimedia.org/wikipedia/commons/')
            or image['mime'] != 'image/jpeg' or image['size'] > 1000000
            or not 300 <= min(image['width'], image['height']) <= max(image['width'], image['height']) <= 4096):
        return
    title = page['title'].removeprefix('File:')
    caption = field('ImageDescription')
    taxa = {key.removesuffix(' illustrations') for key in groups}.intersection(names)
    if len(taxa) != 1:
        return
    name, = taxa
    if len(names[name]) != 1 or not re.search(r'\b' + re.escape(name) + r'\b', caption):
        return
    animal, = names[name]
    if (animal['flagged'] != '0' or animal['domestic'] != '0'
            or 'Australia' not in animal['countryDistribution'].split('|')):
        return
    refs = set(re.findall(r'\bVol\. (I{1,3}) Plate ([1-9]\d?)\b', field('Credit') + ' ' + caption))
    if len(refs) != 1:
        return
    (roman, number), = refs
    if page['pageid'] in LOCATORS:
        subject, volume, repeated, verified = LOCATORS[page['pageid']]
        if name != subject or roman != volume or number not in (repeated, verified):
            return
        number = verified
    return dict(page=page['pageid'], book=f'gould-{len(roman)}-{number}', latin=name,
                basis='both' if re.search(r'(?<![a-z-])' + re.escape(name) + r'(?![a-z-])', title, re.I)
                else 'caption', title=title, url=url, kind='jpg',
                rights=rights, family=animal['family'], key='mdd-' + animal['id'], code='-',
                common=animal['mainCommonName'], original=image['sha1'], width=image['width'],
                height=image['height'], extinct=animal['extinct'] == '1')


def candidates(cache, archive, fetch):
    names = checklist(archive)
    c.load()
    index = c.index(set(names), {1})
    for page in LIBRARY['pages'](cache, GOULD, fetch):
        if 'imageinfo' not in page:
            continue
        item = source(page, names)
        if not item:
            continue
        name = item['latin']
        if len(index[1, name]) != 1:
            continue
        tid, = index[1, name]
        branch = c.ancestors(tid)
        if (40674 not in branch or not any(c.ranks[k] == 3 and c.name(k) == item['family'] for k in branch)
                or not any(c.ranks[k] == 2 and c.name(k) == name.split()[0] for k in branch)):
            continue
        yield dict(**item, id=tid)


def prepare(cache, output, archive, fetch, review, scans=False):
    rows = list(candidates(cache, archive, fetch))
    LIBRARY['write_outlined'](rows, output, 'mammals', LEDGER, review, scans)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--mdd', type=Path, required=True)
    cli.add_argument('--fetch', action='store_true', help='Fetch missing Commons metadata')
    cli.add_argument('--review', action='store_true', help='Prepare review candidates only')
    cli.add_argument('--cache-scans', action='store_true', help='Download missing original JPEGs and verify checksums')
    args = cli.parse_args()
    prepare(args.cache, args.output, args.mdd, args.fetch, args.review, args.cache_scans)
