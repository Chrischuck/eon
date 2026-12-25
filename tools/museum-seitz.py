#!/usr/bin/env python3
"""Find labelled species on the color plates of Seitz's Macrolepidoptera of the World."""
from argparse import ArgumentParser
from pathlib import Path
import json
import re
import runpy
import tempfile

LIBRARY = runpy.run_path(str(Path(__file__).with_name('museum-commons.py')))
CATEGORY = 'The Macrolepidoptera of the World '
PUBLISHERS = {1046, 55353, 55434, 185410, 219318}
# Numbers read from the top of the scanned sheets. Archive leaf numbers
# include front matter and unnumbered leaves. They are not plate numbers.
PLATES = {
    1: {
        8970998: 10, 8971019: 15, 8971021: 16, 8971038: 25, 8971040: 26,
        8971131: 74, 8971132: 75, 8971134: 76, 8971135: 77, 8971140: 78,
        8971141: 79, 8971144: 80, 8971146: 81, 8971148: 82,
    },
    2: {
        9032172: 4, 9032174: 5, 9032179: 6, 9032182: 7, 9032184: 8,
        9032197: 10, 9032296: 29, 9032299: 30, 9032307: 31, 9032323: 34,
        9032371: 45, 9032378: 46, 9032385: 47,
    },
    3: {
        9032479: 10, 9032495: 12,
    },
    5: {
        8971416: 27, 8971418: 28, 8971419: 29, 8971473: 59, 8971610: 121,
        8971611: 122, 8971615: 123, 8971617: 124, 8971619: 125, 8971620: 126,
        8971622: 127, 8971625: 129, 8971628: 131, 8971630: 132, 8971687: 164,
        8971688: 165,
    },
}


def read_inscriptions():
    """Read reviewed exceptions to the spelling in a sheet's modern caption."""
    records = {}
    for line in Path(__file__).with_name('seitz-inscriptions.tsv').read_text().splitlines():
        key, label, status = line.split('\t')
        if (key in records or not re.fullmatch(r'[1-9]\d+-seitz-[1235]-[1-9]\d{0,2}-[a-z]{2,32}', key)
                or not re.fullmatch('[a-z]{2,32}', label) or key.endswith('-' + label)
                or status not in ('approved', 'hold')):
            raise ValueError('Invalid plate inscription: ' + line)
        records[key] = label if status == 'approved' else None
    return records


INSCRIPTIONS = read_inscriptions()


def subjects(volume, page):
    number = PLATES[volume].get(page['pageid'])
    if not number or len(page.get('imageinfo', [])) != 1:
        return
    image, = page['imageinfo']
    metadata = image['extmetadata']

    def field(key):
        return LIBRARY['label'](metadata.get(key, {}).get('value', ''))

    tags = set(field('Categories').split('|'))
    title = page['title'][5:]
    caption = field('ImageDescription')
    credit = field('Credit')
    if volume == 2:
        # The plates credit Seitz as editor and leave the artist unnamed.
        if (field('Artist') != 'Unknown. (Editor: Adalbert Seitz)'
                or credit != 'The Macrolepidoptera of the World'
                or not re.fullmatch(r'Diegrossschmette02seit [0-9]{4}\.jpg', title)
                or not re.search(r'(Vol\. 2\b|Band 2:)', caption)):
            return
    elif field('Artist') not in ('Adalbert Seitz', 'Adalbert Seitz (ed.)'):
        return
    if (image['mime'] != 'image/jpeg' or not title.lower().endswith('.jpg')
            or not {CATEGORY + str(volume), 'PD Old', 'CC-PD-Mark'} <= tags
            or any(re.search('misidentif|disputed|deletion requests|wrong species', tag, re.I) for tag in tags)
            or field('Copyrighted') != 'False' or field('Restrictions')
            or field('LicenseShortName') != 'Public domain' or field('License') != 'pd'
            or not 1500 <= image['width'] <= 4000 or not 1150 <= image['height'] <= 5500
            or image['size'] > 8_500_000):
        return
    if volume == 3:
        if ('The Macrolepidoptera of the World) Vol. 3 ' not in credit
                or not caption.startswith(f'Plate {number}:')):
            return
    elif volume != 2:
        item = {1: 'macrolepidoptera01seitz', 5: 'macrolepidoptera15seit'}[volume]
        if credit.rstrip('/') != 'https://archive.org/details/' + item:
            return
    listed = re.search(r'Fauna[A-Za-z]+Plate(\d+)', title)
    if listed and int(listed[1]) != number:
        return
    # A file tag on its own is not enough. Require an independent
    # binomial in the transcribed caption and an unambiguous epithet.
    names = [name for name in sorted(tags) if re.fullmatch(LIBRARY['BINOMIAL'], name)]
    epithets = [name.split()[1] for name in names]
    for latin, epithet in zip(names, epithets):
        if epithets.count(epithet) != 1 or not re.fullmatch(r'[a-z]{2,32}', epithet):
            continue
        if not re.search(r'(?<![a-zA-Z-])' + re.escape(latin) + r'(?![a-zA-Z-])', caption):
            continue
        book = f'seitz-{volume}-{number}-{epithet}'
        printed = INSCRIPTIONS.get(f"{page['pageid']}-{book}", epithet)
        if printed is None:
            continue
        yield dict(page=page['pageid'], book=book, latin=latin,
                   printed=printed, basis='caption', title=title, rights='PD Old', kind='jpg',
                   width=image['width'], height=image['height'], original=image['sha1'],
                   url=image['url'].split('?')[0])


def identity(row):
    return LIBRARY['outline_record'](row) + '\t' + row['code'] + '\t' + row['printed']


def build(args):
    rows = [
        q for volume in PLATES
        for page in LIBRARY['pages'](args.cache, CATEGORY + str(volume), args.fetch)
        for q in subjects(volume, page)
    ]
    with tempfile.TemporaryDirectory() as tmp:
        LIBRARY['prepare_figures'](rows, Path(tmp), args.catalogue, 'seitz', 7088, PUBLISHERS)
        verified = json.loads((Path(tmp) / 'seitz.json').read_text(encoding='utf-8'))
    if args.review:
        published = {int(s.split('\t')[0]) for file in [
            *Path('assets/museum/albums').glob('*/manifest.tsv'), Path('assets/museum/plates.tsv')]
            for s in file.read_text(encoding='utf-8').splitlines() if s.split('\t')[0].isdigit()}
        picked = [dict(q, review=identity(q)) for q in verified if q['id'] not in published]
        target = 'seitz-candidates.json'
    else:
        ledger = Path(__file__).with_name('seitz-reviewed.tsv')
        records = ledger.read_text(encoding='utf-8').splitlines()
        selected = {'\t'.join(line.split('\t')[:13]) for line in records}
        picked = [q for q in verified if identity(q) in selected]
        if not picked or len(records) != len(picked) or len(picked) != len({q['id'] for q in picked}):
            raise ValueError('Missing, changed or duplicate butterfly or moth. Review each plate and caption.')
        target = 'seitz.json'
    args.directory.mkdir(parents=True, exist_ok=True)
    if args.cache_scans:
        LIBRARY['cache_outlines'](picked, args.directory)
    tmp = args.directory / (target + '.tmp')
    tmp.write_text(json.dumps(picked, ensure_ascii=False), encoding='utf-8')
    tmp.replace(args.directory / target)
    print(len(picked), 'Seitz figures in', target)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--catalogue', type=Path, required=True)
    parser.add_argument('--review', action='store_true')
    parser.add_argument('--cache-scans', action='store_true')
    parser.add_argument('--fetch', action='store_true')
    build(parser.parse_args())
