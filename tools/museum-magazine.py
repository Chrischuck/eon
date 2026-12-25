"""Prepare public-domain botanical prints after checking both modern and older names."""
from argparse import ArgumentParser
import json
from pathlib import Path
import re
import runpy
from urllib.parse import urlsplit

import journey_catalog as c

HERE = Path(__file__).resolve().parent
LIBRARY = runpy.run_path(str(HERE / 'museum-commons.py'))
FLORA = runpy.run_path(str(HERE / 'museum-flora.py'))
LEDGER = HERE / 'magazine-reviewed.tsv'
IPNI = re.compile(r'\d+-\d+')


BATEMAN = 'James Bateman - The Orchidaceae of Mexico and Guatemala'


ORCHID_YEARS = (1882, 1883, 1884, 1885, 1886, 1887, 1888, 1889, 1891, 1893, 1897)
ORCHID_RIGHTS = 'PD-scan (PD-old-70-expired)'


def read_captions(path):
    labels = {}
    for i, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        number, _, name = line.partition('\t')
        if (not re.fullmatch(r'[1-9]\d{0,2}', number) or int(number) > 528
                or int(number) in labels or not re.fullmatch(LIBRARY['BINOMIAL'], name)):
            raise ValueError(f'Check the plate number and printed name on line {i} of {path}')
        labels[int(number)] = name
    if not labels:
        raise ValueError('Empty orchid caption list')
    return labels


def orchid_records(cache, fetch, approved, review, labels):
    """The scans are numbered. Read the printed names from each reviewed sheet."""
    for volume, year in enumerate(ORCHID_YEARS, 1):
        category = f'The Orchid Album ({year})'
        for page in LIBRARY['pages'](cache, category, fetch):
            if 'imageinfo' not in page:
                continue
            image, = page['imageinfo']

            def field(name):
                return LIBRARY['label'](image['extmetadata'].get(name, {}).get('value', ''))

            title = page['title'].removeprefix('File:')
            prefix = f'R. Warner & B.S. Williams - The Orchid Album - volume {volume:02d} - plate '
            number = re.fullmatch(re.escape(prefix) + r'(\d{3}) \(' + str(year) + r'\)\.jpg', title)
            if not number or not 48 * (volume - 1) < int(number[1]) <= 48 * volume:
                continue
            groups = set(field('Categories').split('|'))
            if ({category, 'CC-PD-Mark', ORCHID_RIGHTS, 'PD-old-70-expired',
                 'Files from the Biodiversity Heritage Library'} - groups
                    or field('License') != 'pd' or field('LicenseShortName') != 'Public domain'
                    or field('Copyrighted') != 'False' or field('Restrictions')
                    or image['mime'] != 'image/jpeg' or field('DateTimeOriginal') != str(year)):
                continue
            if volume <= 2:
                if (not re.fullmatch(r'www\.biodiversitylibrary\.org/pageimage/\d+', field('Credit'))
                        or 'John Nugent Fitch' not in field('ImageDescription')):
                    continue
            elif (not re.fullmatch(r'https://www\.flickr\.com/photos/biodivlibrary/\d+', field('Credit'))
                  or 'Flickr images reviewed by FlickreviewR' not in groups):
                continue
            names = [m[1] for g in groups if (m := LIBRARY['SPECIES'].fullmatch(g))]
            if len(names) != 1:
                continue
            latin, = names
            book = f'orchidalbum-{volume}-{int(number[1])}'
            saved = approved.get(f'{page["pageid"]}-{book}')
            if not review and not saved:
                continue
            # The machine-readable description can be a whole book title or
            # faulty OCR. The review ledger records the transcribed binomial
            # (a dash when identical). Repeat the Kew join on every rebuild.
            earlier = saved.split('\t')[5] if saved else '-'
            caption = latin if earlier == '-' else earlier
            if labels:
                if int(number[1]) not in labels:
                    continue
                caption = labels[int(number[1])]
            width = 1280 if image['width'] >= 1280 else 500
            url = image.get('thumburl', '').split('?')[0]
            if (not url.startswith('https://thumb.wikimedia.org/wikipedia/commons/thumb/')
                    or image.get('thumbwidth') != 500 or '/500px-' not in url
                    or not 300 <= image['height'] * width / image['width'] <= 3482):
                continue
            yield dict(book=book, title=title, page=page['pageid'], kind='jpg',
                       latin=latin, basis='caption', width=width, url=url.replace('/500px-', f'/{width}px-'),
                       rights=ORCHID_RIGHTS, original=image['sha1'], caption=caption,
                       pendingCaption=not (saved or labels))


# The German atlas often prints two taxa side by side. Each line selects a
# figure, transcribes its name and records the standardized botanical author
# of that name. A historical name alone can refer to several different plants.
def thome_records(cache, fetch, approved, review):
    figures = {}
    for line in (HERE / 'thome-figures.tsv').read_text(encoding='utf-8').splitlines():
        slug, latin, caption, author = line.split('\t')
        page, book = slug.split('-', 1)
        if (not re.fullmatch(r'[1-9]\d{2,9}-thome-[1-9]\d{0,2}(?:-[ab])?', slug)
                or page in figures or not all(re.fullmatch(LIBRARY['BINOMIAL'], n) for n in (latin, caption))
                or not author.strip()):
            raise ValueError('Invalid or repeated Thomé sheet ' + slug)
        figures[page] = (book, latin, caption, author)
    category = LIBRARY['BOOKS']['thome'] + ' (original)'
    for page in LIBRARY['pages'](cache, category, fetch):
        key = str(page['pageid'])
        if key not in figures:
            continue
        book, latin, caption, author = figures[key]
        if not review and f'{key}-{book}' not in approved:
            continue
        image, = page['imageinfo']

        def field(name):
            return LIBRARY['label'](image['extmetadata'].get(name, {}).get('value', ''))

        title = page['title'].removeprefix('File:')
        groups = set(field('Categories').split('|'))
        names = [m[1] for g in groups if (m := LIBRARY['SPECIES'].fullmatch(g))]
        multiple = book.endswith(('-a', '-b'))
        width = image['width']
        if ({category, 'CC-PD-Mark', 'PD-scan (PD-old-auto-expired)', 'PD-old-100-expired'} - groups
                or field('License') != 'pd' or field('LicenseShortName') != 'Public domain'
                or field('Copyrighted') != 'False' or field('Restrictions') or image['mime'] != 'image/jpeg'
                or any(re.search('disputed|misidentified|unidentified |wrong species|deletion requests', g, re.I)
                       for g in groups)
                or not title.startswith('Illustration ') or not title.endswith('.jpg')
                or latin not in names or len(names) != (2 if multiple else 1)
                or not 1280 <= width <= 2048 or not width < image['height'] <= 3482):
            continue
        yield dict(book=book, title=title, page=page['pageid'], kind='jpg', latin=latin,
                   basis='caption', width=width, url=image['url'].split('?')[0], rights='PD-old-100-expired',
                   original=image['sha1'], caption=caption, author=author)


def thome_match(row, names, accepted):
    """The author belongs to the printed name, which may be a synonym."""
    printed = row['caption']
    labelled = [s for s in names.get(printed, []) if s['rank'] == 'Species' and s['authority'] == row['author']]
    if len(labelled) != 1 or not IPNI.fullmatch(accepted['key']):
        return
    original, = labelled
    if (original['family'] != accepted['family'] or original['accepted'] != accepted['id']
            or not IPNI.fullmatch(original['key'])):
        return
    if printed == row['latin']:
        if original['id'] == accepted['id']:
            return accepted['family'], accepted['key'], '-', '-'
    elif original['status'] == 'Synonym' and original['key'] != accepted['key']:
        return accepted['family'], accepted['key'], printed, original['key']


def bateman_records(cache, fetch):
    """Require the printed plate number, illustrator, subject and institution credit."""
    for page in LIBRARY['pages'](cache, BATEMAN, fetch):
        if not page.get('imageinfo'):
            continue
        image, = page['imageinfo']
        meta = image['extmetadata']

        def field(name):
            return LIBRARY['label'](meta.get(name, {}).get('value', ''))

        groups = set(field('Categories').split('|'))
        rights = 'PD-Art (PD-old-70)'
        if ({BATEMAN, 'CC-PD-Mark', rights} - groups
                or field('License') != 'pd' or field('Copyrighted') != 'False'
                or field('LicenseShortName') != 'Public domain' or field('Restrictions')
                or field('Attribution') or image['mime'] != 'image/jpeg'
                or any(re.search('retouched|extracted|misidentified|disputed|deletion requests', g, re.I)
                       for g in groups)):
            continue
        title = page['title'].removeprefix('File:')
        caption = field('ImageDescription')
        names = [g.removesuffix(' - botanical illustrations') for g in groups
                 if re.fullmatch(LIBRARY['BINOMIAL'] + r' - botanical illustrations', g)]
        if len(names) != 1:
            continue
        latin, = names
        if (not re.match(re.escape(latin) + r'\b', title)
                or not re.match('Illustration of ' + re.escape(latin) + r'\b', caption)
                or not title.lower().endswith('.jpg') or len(title) > 190
                or not re.search(r'Miss Drake|Augusta Innes Withers|Samuel Holden|M[.] Gauci', field('Artist'))
                or not re.match(r'(?:183[789]|184[0-3]|between 1837 and 1843)(?:$|date QS:)', field('DateTimeOriginal'))):
            continue
        credit = field('Credit')
        match = re.search(r'The Orchidaceae of Mexico and Guatemala"?, pl[.] (XXII|[1-9]\d?)[.]? '
                          r'\(http://www[.]botanicus[.]org/page/769\d{3}\)', credit)
        if not match or not credit.startswith('James Bateman'):
            continue
        number = 22 if match[1] == 'XXII' else int(match[1])
        if number > 40:
            continue
        # The archival images can exceed 20 million pixels. Review and
        # reproduce the exact Commons thumbnail used for extraction.
        width = 1280 if image['width'] >= 1280 else 500
        url = image.get('thumburl', '').split('?')[0]
        if (not url.startswith('https://thumb.wikimedia.org/wikipedia/commons/thumb/')
                or '/500px-' not in url or image.get('thumbwidth') != 500
                or not 300 <= image['height'] * width / image['width'] <= 3482):
            continue
        yield dict(book=f'bateman-{number}', title=title, page=page['pageid'], kind='jpg',
                   latin=latin, basis='both', width=width, url=url.replace('/500px-', f'/{width}px-'),
                   rights=rights, original=image['sha1'], caption=caption)


def records(cache, fetch, volumes):
    for book, category in LIBRARY['volumes'](146):
        if book not in volumes:
            continue
        for page in LIBRARY['pages'](cache, category, fetch):
            if 'imageinfo' not in page:
                continue
            source = LIBRARY['candidate'](page, book, category, magazine=True)
            if source is None:
                continue
            image, = page['imageinfo']
            width = image['width']
            url = source['url'].split('?')[0]
            if not 270 <= width <= 20000:
                continue
            if width >= 1280:
                url = url.replace('/500px-', '/1280px-')
            expected = min(width, 1280 if width >= 1280 else 500)
            host = 'upload' if width <= 500 and '/thumb/' not in url else 'thumb'
            if (urlsplit(url).hostname != host + '.wikimedia.org' or not url.startswith('https://')
                    or not 300 <= image['height'] * expected / width <= 3482):
                continue
            yield dict(**{**source, 'url': url}, width=expected)


def additional_names(row):
    if row['book'].startswith(('orchidalbum-', 'thome-')):
        return {row['caption']} - {row['latin']}
    words = row['title'].replace('-Curtis', ' Curtis').replace('_', ' ') + ' ' + row['caption']
    result = set()
    for text in re.findall(r'(?<![a-zA-Z])([A-Z][a-z]{2,20} [a-z][a-z-]{2,25})\b', words):
        if text != row['latin'] and not re.match(
            r'(?:Reproduction|Artwork|Illustration|Original|Image|File|Downloaded|The|Sierra|Synonym|'
            r'Botanical|New|Common|This|From|Species|Curtis|Description|Source|Drawing|Volume|Page|After|Magazine|Text) ', text
        ):
            result.add(text.rstrip('-'))
    return result


def match(row, names):
    name = row['latin']
    local = [s for s in names.get(name, []) if s['rank'] == 'Species']
    accepted = [s for s in local if s['status'] == 'Accepted' and s['id'] == s['accepted']]
    if len(accepted) != 1:
        return
    item, = accepted
    if row['book'].startswith('thome-'):
        return thome_match(row, names, item)
    if (not IPNI.fullmatch(item['key']) or any(s['family'] != item['family']
                                              or s['accepted'] != item['id'] for s in local)):
        return
    previous = []
    for text in additional_names(row):
        old = [s for s in names.get(text, []) if s['rank'] == 'Species']
        if (len(old) != 1 or old[0]['accepted'] != item['id'] or not IPNI.fullmatch(old[0]['key'])
                or old[0]['status'] not in ('Synonym', 'Illegitimate', 'Orthographic')):
            return
        previous.append((text, old[0]['key']))
    if len(previous) > 1:
        return
    return item['family'], item['key'], *(previous[0] if previous else ('-', '-'))


def candidates(rows, archive):
    c.load()
    index = c.index({r['latin'] for r in rows}, {1})
    wanted = set()
    selected = []
    for r in rows:
        latin = r['latin']
        ids = [i for i in index[1, latin] if 58023 in c.ancestors(i)]
        if len(ids) != 1:
            continue
        wanted.add(latin)
        wanted.update(additional_names(r))
        selected.append((ids[0], r))
    names = FLORA['plant_names'](archive, wanted)['taxa']
    for tid, row in selected:
        result = match(row, names)
        if not result:
            continue
        family, key, earlier, old = result
        if row['book'].startswith('orchidalbum-') and family != 'Orchidaceae':
            continue
        lineage = c.ancestors(tid)
        if ([c.name(v) for v in lineage if c.ranks[v] == 3] != [family] or
                [c.name(v) for v in lineage if c.ranks[v] == 2] != [row['latin'].split()[0]]):
            continue
        yield dict(**row, id=tid, family=family, key=key, earlier=earlier, old=old, code='-', common=None)


def slug(r):
    return str(r['page']) + '-' + r['book']


def line(r, digest):
    return '\t'.join([str(r['id']), slug(r), r['latin'], r['family'], r['key'], r['earlier'], r['old'],
                      r['basis'], r['rights'], r['original'], str(r['width']), digest, r['title']])


def prepare(cache, output, kew, fetch=False, review=False, collection=None, captions=None):
    if captions and (not review or collection != 'orchidalbum'):
        raise ValueError('Use --captions with --review --collection orchidalbum')
    if collection and not review:
        raise ValueError('Select a collection only in review mode')
    approved = {s.split('\t')[1]: s for s in LEDGER.read_text(encoding='utf-8').splitlines()} if LEDGER.exists() else {}
    books = {s.partition('-')[2] for s in approved}
    if review:
        books = {f'curtis-{v}' for v in range(1, 147)} if collection in (None, 'curtis') else set()
    pages = [p for p in records(cache, fetch, books) if review or slug(p) in approved]
    if (review and collection in (None, 'bateman')) or any(b.startswith('bateman-') for b in books):
        pages.extend(p for p in bateman_records(cache, fetch) if review or slug(p) in approved)
    if (review and collection in (None, 'orchidalbum')) or any(b.startswith('orchidalbum-') for b in books):
        labels = read_captions(captions) if captions else {}
        pages.extend(orchid_records(cache, fetch, approved, review, labels))
    if (review and collection in (None, 'thome')) or any(b.startswith('thome-') for b in books):
        pages.extend(thome_records(cache, fetch, approved, review))
    results = list(candidates(pages, kew))
    if review:
        published = {int(s.split('\t')[0]) for f in [
            *Path('assets/museum/albums').glob('*/manifest.tsv'), Path('assets/museum/plates.tsv')]
            for s in f.read_text(encoding='utf-8').splitlines() if s.split('\t')[0].isdigit()}
        results = [p for p in results if p['id'] not in published]
        target = 'magazine-candidates.json'
    else:
        for item in results:
            published = approved.pop(slug(item))
            if line(item, published.split('\t')[11]) != published:
                raise ValueError('Changed botanical plate ' + slug(item))
        if approved or not results or len(results) != len({p['id'] for p in results}):
            raise ValueError('Missing or repeated botanical plate ' + ', '.join(approved)[:200])
        target = 'magazine.json'
    output.mkdir(parents=True, exist_ok=True)
    stage = output / (target + '.tmp')
    stage.write_text(json.dumps(results, ensure_ascii=False), encoding='utf-8')
    stage.replace(output / target)
    print(len(results), 'botanical prints in', target)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--kew', type=Path, required=True)
    cli.add_argument('--fetch', action='store_true', help='Fetch missing Commons metadata')
    cli.add_argument('--review', action='store_true', help='Prepare candidates without changing published metadata')
    cli.add_argument('--collection', choices=['curtis', 'bateman', 'orchidalbum', 'thome'], help='Limit the review to one source')
    cli.add_argument('--captions', type=Path, help='Tab-separated plate numbers and printed binomials for The Orchid Album')
    args = cli.parse_args()
    prepare(args.cache, args.output, args.kew, args.fetch, args.review, args.collection, args.captions)
