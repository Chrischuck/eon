"""Prepare metadata for public-domain Flora Batava sheets, volumes 1–21.

Use the modern name index from the Koninklijke Bibliotheek together with
Wikimedia Commons file credits. Keep a cache for review. No images are
downloaded by this step. Run without --fetch to repeat the match offline.
"""
import argparse
from collections import Counter, defaultdict
import hashlib
import html
import runpy
import json
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import urlencode, urlsplit

KB = 'https://www.kb.nl/ontdekken-bewonderen/topstukken/flora-batava-bladerboeken/index-op-huidige-botanische-naam'
API = 'https://commons.wikimedia.org/w/api.php'
AGENT = 'EonAtlas/1.0 (https://github.com/Chrischuck/eon; museum plate sourcing)'
ALBUM = 'Category:Jan Kops - Flora Batava, Volume '
VOLUMES = range(1, 22)
QUERY = dict(action='query', format='json', formatversion='2', maxlag=5,
             generator='categorymembers', gcmtype='file', gcmlimit=45,
             prop='imageinfo', iiprop='url|size|extmetadata|sha1|mime', iiurlwidth=500)


def get(file, url, fetch):
    if not file.exists():
        if not fetch:
            raise ValueError(f'Missing {file}. Use --fetch to cache the public metadata.')
        for wait in (2, 20, 65):
            time.sleep(wait)
            download = subprocess.run([
                'curl', '--fail', '--show-error', '--silent', '--location',
                '--user-agent', AGENT, '--max-filesize', '6000000', '--max-time', '75', url
            ], stdout=subprocess.PIPE)
            if download.returncode:
                continue
            data = download.stdout
            if file.suffix == '.json':
                item = json.loads(data)
                if 'error' in item:
                    if item['error']['code'] not in ('maxlag', 'ratelimited'):
                        raise ValueError(item['error']['code'])
                    continue
                if not item.get('query', {}).get('pages'):
                    raise ValueError('No pages in ' + file.name)
            elif b'florabatava01/page/' not in data:
                raise ValueError('Unexpected KB index')
            with file.open('xb') as f:
                f.write(data)
            break
        else:
            raise ValueError('Metadata not available for ' + file.name)
    return file.read_text(encoding='utf-8')


def pages(directory, fetch):
    for volume in VOLUMES:
        continuation = {}
        names = set()
        for batch in range(1, 8):
            query = dict(QUERY, gcmtitle=ALBUM + str(volume), **continuation)
            file = directory / f'volume-{volume:02}-{batch}.json'
            item = json.loads(get(file, API + '?' + urlencode(query), fetch))
            for row in item['query']['pages']:
                if row['ns'] != 6 or row['pageid'] in names:
                    raise ValueError(f'Unexpected category entry in {file}')
                names.add(row['pageid'])
                yield volume, row
            if 'continue' not in item:
                break
            continuation = item['continue']
        else:
            raise ValueError('Unexpected number of batches')
        print('Volume', volume, 'files', len(names), flush=True)


def cache(folder, fetch):
    folder.mkdir(parents=True, exist_ok=True)
    get(folder / 'index.html', KB, fetch)
    return list(pages(folder, fetch))


INDEX_SHA = '55877f3aa327efd5db21edb3484054b2ee67a6187ec00d8c286e333b08f2650b'
NAME = r'[A-Z][a-z]+ [a-z][a-z-]+'
FILE = re.compile(r'File:(' + NAME + r') — Flora Batava — Volume v(\d+)\.jpg')
LINK = re.compile(r'href="https://galerij\.kb\.nl/kb\.html#/nl/florabatava(\d+)/page/(\d+)/[^"]+">([^<]+)</a>')


def modern_index(folder):
    """Only use single-subject pages with one unambiguous name per volume."""
    data = (folder / 'index.html').read_bytes()
    if hashlib.sha256(data).hexdigest() != INDEX_SHA:
        raise ValueError('Review the revised KB botanical name index')
    records = [(int(v), int(n), html.unescape(x).strip())
               for v, n, x in LINK.findall(data.decode())]
    if len(records) != 2400:
        raise ValueError('Incomplete KB index')
    subjects = Counter((v, n) for v, n, label in records)
    entries = defaultdict(list)
    for v, n, label in records:
        if v not in VOLUMES:
            continue
        found = re.fullmatch('(' + NAME + r')(?: (?:subsp|var)\. ([a-z-]+))?', label)
        if found:
            name, sub = found.groups()
            # Mark the entire species as ambiguous in this volume if its
            # name occurs twice or only in an ambiguous plate.
            usable = subjects[v, n] == 1 and (not sub or sub == name.split()[1])
            entries[v, name].append([n, label] if usable else None)
    return {key: rows[0] for key, rows in entries.items() if len(rows) == 1 and rows[0]}


def public_sheet(v, page, catalog, allowed):
    # The category also includes covers, tables, indexes and non-plate files.
    title = FILE.fullmatch(page['title'])
    if not title or int(title[2]) != v:
        return
    picture, = page['imageinfo']
    meta = picture['extmetadata']
    def value(key):
        return meta.get(key, {}).get('value', '')
    def plain(key):
        return ' '.join(html.unescape(re.sub('<[^>]*>', '', value(key))).split())
    groups = value('Categories').split('|')
    year = re.findall(r'\b(?:18\d\d|1901)\b', plain('ObjectName'))
    if (value('License') != 'pd' or value('LicenseShortName') != 'Public domain'
            or value('Copyrighted') != 'False' or value('Restrictions')
            or 'PD-old-100-expired' not in groups
            or 'Jan Kops - Flora Batava, Volume ' + str(v) not in groups
            or len(year) != 1 or picture['mime'] != 'image/jpeg'):
        return
    url = picture.get('thumburl', '')
    parsed = urlsplit(url)
    if (parsed.scheme != 'https' or parsed.netloc != 'thumb.wikimedia.org'
            or not parsed.path.startswith('/wikipedia/commons/thumb/')
            or picture.get('thumbwidth') != 500 or not 400 <= picture.get('thumbheight', 0) <= 1350):
        return
    caption = plain('ImageDescription')
    if not caption or len(caption) > 450 or re.search(r'[?=×]|\b(?:fig(?:ure)?s?|agg|incl|pro parte|sensu)\b', caption, re.I):
        return
    shown = re.match('(' + NAME + r')(?=$|[ .,;(])', caption)
    if not shown:
        return
    names = {title[1], shown[1]}
    links = [(latin, catalog[v, latin]) for latin in names if (v, latin) in catalog]
    if len(links) != 1:
        return
    latin, (number, label) = links[0]
    allowed.update(names)
    return dict(latin=latin, source=label, title=title[1], shown=shown[1],
                page=page['pageid'], volume=v, number=number, year=year[0],
                url=url, caption=caption, rights='PD-old-100-expired')


def prepare(folder, records, kew, usda, ncbi):
    catalog = modern_index(folder)
    allowed = {latin for v, latin in catalog}
    sheets = [row for v, page in records if (row := public_sheet(v, page, catalog, allowed))]
    if len({row['page'] for row in sheets}) != len(sheets):
        raise ValueError('Duplicate Commons record')
    shared = runpy.run_path(str(Path(__file__).with_name('museum-flora.py')))
    lookup = shared['plant_names'](kew, allowed)
    lookup['usda'] = shared['common_names'](usda)
    lookup['authorities'] = shared['name_authorities'](ncbi, {x.encode() for x in allowed})
    for name, obj in [('metadata', sheets), ('botany', lookup)]:
        (folder / (name + '.json')).write_text(json.dumps(obj, ensure_ascii=False), encoding='utf-8')
    print('Public domain single-subject candidates', len(sheets), 'of', len(records))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('directory', type=Path)
    cli.add_argument('--fetch', action='store_true')
    cli.add_argument('--kew', type=Path)
    cli.add_argument('--usda', type=Path)
    cli.add_argument('--ncbi', type=Path)
    args = cli.parse_args()
    records = cache(args.directory, args.fetch)
    print('Cached', len(records), 'file records')
    if args.kew or args.usda or args.ncbi:
        if not (args.kew and args.usda and args.ncbi):
            cli.error('Preparing the catalog requires --kew, --usda and --ncbi together')
        prepare(args.directory, records, args.kew, args.usda, args.ncbi)
