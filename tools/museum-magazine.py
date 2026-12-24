"""Prepare public-domain Curtis prints after checking both modern and older names."""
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


def prepare(cache, output, kew, fetch=False, review=False):
    approved = {s.split('\t')[1]: s for s in LEDGER.read_text(encoding='utf-8').splitlines()} if LEDGER.exists() else {}
    books = {s.partition('-')[2] for s in approved}
    if review:
        books.update(f'curtis-{v}' for v in range(1, 147))
    pages = [p for p in records(cache, fetch, books) if review or slug(p) in approved]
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
    print(len(results), 'Curtis prints in', target)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--kew', type=Path, required=True)
    cli.add_argument('--fetch', action='store_true', help='Fetch missing Commons metadata')
    cli.add_argument('--review', action='store_true', help='Prepare candidates without changing published metadata')
    args = cli.parse_args()
    prepare(args.cache, args.output, args.kew, args.fetch, args.review)
