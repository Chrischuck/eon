"""Prepare individually reviewed paintings from Bresadola's Iconographia Mycologica."""

from argparse import ArgumentParser
from collections import defaultdict
from pathlib import Path
import re
import runpy
import subprocess
import time

import journey_catalog as c

HERE = Path(__file__).resolve().parent
LIBRARY = runpy.run_path(str(HERE / 'museum-commons.py'))
CATEGORY = 'Iconographia Mycologica, vol. I-XXVI'
LEDGER = HERE / 'bresadola-reviewed.tsv'
RIGHTS = ('Author died more than 90 years ago public domain images',
          'Author died more than 80 years ago public domain images')
# The collection also includes later volumes. Restrict this reader to the
# first 800 numbered paintings (volumes I through XVI, by December 1930).
# See https://www2.muse.it/bresadola/iconographia.asp?lang=eng
VOLUMES = 'I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI'.split()


INDEX = 'https://www2.muse.it/bresadola/'


def heading(cache, key, fetch):
    """Read only the textual index. The images come from Commons."""
    if not re.fullmatch(r'[A-Z]|\d{2}_03_\d{3}', key):
        raise ValueError('Invalid index key')
    file = cache / f'index-{key}.html'
    if not file.exists():
        if not fetch:
            raise ValueError(f'Use --fetch to cache {file}')
        url = INDEX + ('iconographia.asp?pt=IS&fl=' if len(key) == 1 else 'iconographia_lt.asp?pn=') + key
        time.sleep(2.5)
        data = subprocess.check_output([
            'curl', '--fail', '--silent', '--show-error', '--max-time', '45', '--max-filesize', '800000',
            '--user-agent', LIBRARY['dutch']['AGENT'], url
        ])
        marker = b'iconographia_lt.asp?pn=' if len(key) == 1 else b'<h5>Tab.'
        if marker not in data or b'Iconographia Mycologica' not in data:
            raise ValueError('Unexpected historical index page ' + key)
        with file.open('xb') as out:
            out.write(data)
    return file.read_text(encoding='latin1')


def bind_index(rows, cache, fetch, review):
    """Cross-check the original plate number, figure and printed name."""
    cache.mkdir(exist_ok=True)
    if not review:
        pages = {s.split('\t')[1].split('-')[0] for s in LEDGER.read_text(encoding='utf-8').splitlines()}
        rows = [r for r in rows if str(r['page']) in pages]
    by_name = defaultdict(set)
    for letter in sorted({row['latin'].split()[1][0].upper() for row in rows}):
        html = heading(cache, letter, fetch)
        for ref, species, genus in re.findall(
                r'pn=(\d\d_03_\d\d\d)">([^<]*)</i> \(<i>([^<]*)</i>\)', html):
            by_name[genus + ' ' + species.replace('-', '').lower()].add(ref)
    for row in rows:
        latin = row['latin'].replace('-', '')
        refs = by_name[latin]
        if len(refs) != 1:
            continue
        ref, = refs
        volume, _, leaf = ref.split('_')
        if int(volume) != int(row['book'].split('-')[1]):
            continue
        html = heading(cache, ref, fetch)
        tab = re.search(r'<h5>Tab[.] (\d+)[^<]*</h5>((?:<p>.*?</p>)+)', html)
        if not tab or (int(tab[1]) - 1) // 50 + 1 != int(volume):
            continue
        subjects = re.findall(r'<p>(?:(\d+)[.] )?<i>([^<]*)</i>', tab[2])
        parts = [part for part, name in subjects if name.replace('-', '').lower() == latin.lower()]
        if (len(parts) != 1 or parts[0] != row['section'] or (len(subjects) > 1 and not parts[0])):
            continue
        del row['section']
        part = '-' + parts[0] if parts[0] else ''
        row['book'] = f'bresadola-{int(volume)}-{tab[1]}-{leaf}{part}'
        yield row


def source(page):
    image, = page['imageinfo']
    meta = image['extmetadata']

    def field(key):
        return LIBRARY['label'](meta.get(key, {}).get('value', ''))

    groups = set(field('Categories').split('|'))
    rights = next((v for v in RIGHTS if v in groups), None)
    url = image['url'].split('?')[0]
    if (not rights or not {CATEGORY, 'CC-PD-Mark'} <= groups or field('Attribution')
            or field('Artist').split(' Public domain')[0] != 'Giacomo Bresadola'
            or field('License') != 'pd'
            or field('LicenseShortName') != 'Public domain' or field('Copyrighted') != 'False'
            or field('Restrictions') or not url.startswith('https://upload.wikimedia.org/wikipedia/commons/')
            or image['mime'] != 'image/png' or image['size'] > 5_000_000
            or not 500 <= min(image['width'], image['height']) <= max(image['width'], image['height']) <= 4096
            or any(re.search(r'disputed|deletion requests|misidentified|wrong species', g, re.I) for g in groups)):
        return
    credit = field('Credit')
    ref = re.search(r'Iconographia Mycologica”?, vol[.]\s*([IVX]+),.*?Milano (19(?:2[789]|30)), '
                    r'(?:p[.] \+ )?tab[.]\s*(\d{1,3})\b', credit)
    if not ref or ref[1] not in VOLUMES or ref[2] != field('DateTimeOriginal'):
        return
    volume = VOLUMES.index(ref[1]) + 1
    plate = int(ref[3])
    if (plate - 1) // 50 + 1 != volume:
        return
    title = page['title'].removeprefix('File:')
    caption = field('ImageDescription')
    if (not title.endswith('.png') or len(title) > 190 or re.search(r'[/\\#|<>\t]', title)
            or re.search(r'\b(?:subsp|ssp|var|cf|aff|forma|hybrid|synonym|heute|fig|f[.])(?:[.]|\s|$)|'
                         r'\b[12][.] [A-Z]|[?×©]', title + ' ' + caption, re.I)):
        return
    labels = {re.sub(r' (?:(?:- )?botanical illustrations|\(illustrations\)|- illustrations|illustrations)$', '', g)
              for g in groups}
    names = {s for s in labels if re.fullmatch(LIBRARY['BINOMIAL'], s)}
    if len(names) != 1:
        return
    latin, = names
    match = re.compile(r'(?<![a-z-])' + re.escape(latin) + r'(?![a-z-])', re.I)
    # Avoid borrowing a modern name from a category for an older or
    # mixed-species sheet. Reconcile synonyms separately.
    if not match.search(title) or not match.search(caption):
        return
    if set(re.findall(r'\b' + LIBRARY['BINOMIAL'] + r'\b', caption)) != {latin}:
        return
    section = re.match(r'\s*[–-]\s*([1-9])\b', credit[ref.end():])
    return dict(page=page['pageid'], latin=latin, section=section[1] if section else '',
                book=f'bresadola-{volume}-{plate}', title=title,
                basis='both', kind='png', rights=rights, original=image['sha1'], url=url,
                width=image['width'], height=image['height'])


def candidates(cache, archive, fetch):
    rows = [item for page in LIBRARY['pages'](cache, CATEGORY, fetch)
            if 'imageinfo' in page and (item := source(page))]
    names = {item['latin'] for item in rows}
    taxa = LIBRARY['catalogue_names'](archive, names)
    c.load()
    index = c.index(names, {1})
    for item in rows:
        latin = item['latin']
        source_id, family, species_id = taxa.get((latin, b'Fungi'), (None, '', ''))
        if source_id != 2073 or not re.fullmatch(r'[A-Z][a-z]+aceae', family):
            continue
        ids = [tid for tid in index[1, latin] if {4751, 155619}.issubset(c.ancestors(tid))]
        if len(ids) != 1:
            continue
        tid, = ids
        branch = c.ancestors(tid)
        if ([c.name(i) for i in branch if c.ranks[i] == 3] != [family]
                or [c.name(i) for i in branch if c.ranks[i] == 2] != [latin.split()[0]]):
            continue
        yield dict(**item, family=family, key='col-' + species_id, code=str(source_id), id=tid)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--catalogue', type=Path, required=True)
    cli.add_argument('--fetch', action='store_true', help='Fetch missing Commons metadata')
    cli.add_argument('--review', action='store_true', help='Prepare review candidates only')
    cli.add_argument('--cache-scans', action='store_true', help='Verify and cache original PNGs')
    args = cli.parse_args()
    verified = list(candidates(args.cache, args.catalogue, args.fetch))
    verified = list(bind_index(verified, args.cache / 'bresadola', args.fetch, args.review))
    LIBRARY['write_outlined'](verified, args.output, 'mycology', LEDGER, args.review, args.cache_scans)
