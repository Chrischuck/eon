"""Find explicitly public-domain natural history prints at build time.

Only query the named collections. A file category, an independent label
(title or caption), a biological checklist and local taxonomy must agree.
The browser uses the resulting, locally reviewed collection without a network.
"""
import argparse
from collections import Counter, defaultdict
import hashlib
import html
import json
from pathlib import Path
import re
import runpy
import subprocess
import time
from urllib.parse import urlencode, urlsplit

import journey_catalog as c

PLANTARUM = 'Plantarum indigenarum et exoticarum icones ad vivum coloratae'
PLANTARUM_YEARS = (1788, 1789, 1790, 1791, 1792, 1792)
PLANTARUM_TITLE = (PLANTARUM + ', oder, Sammlung nach der Natur gemalter Abbildungen '
                   'inn- und ausländlischer Pflanzen, für Liebhaber und Beflissene der Botanik')
ANON_SCAN = 'PD-scan (PD-anon-expired)'
LINDENIA = 'Lindenia Iconographie des Orchidees'
SYLVA = 'Pierre-Joseph Redouté, North American Sylva illustrations'
OLD_ART = 'Author died more than 100 years ago public domain images'
BOOKS = {
    'hartinger': 'Atlas der Alpenflora',
    'blanco': 'Flora de Filipinas',
    'japonica': 'Flora Japonica',
    'masclef': 'Atlas des plantes de France',
    'wallich': 'Plantae Asiaticae Rariores',
    'raver': 'Duane Raver',
    'clarke': 'Illustrations of fish by Frank Edward Clarke',
    'thome': 'Thomé, Flora von Deutschland',
    'kohler': 'Köhlers Medizinal-Pflanzen',
    'lindman': 'Bilder ur Nordens Flora',
}
# A collection name alone is insufficient for these historical atlases.
# Use the creator or publisher credit recorded on each source file.
FLORA_CREDITS = {
    'sowerby': r'James Sowerby|Sowerby, James; Boswell, John T[.].*Sowerby, John E.*',
    'edwards': (r'(?:J[.]|John )?Lindley(?:, John; Ridgway, James| [(].*[)])?|'
                r'Botanical Register(?:, Sarah Ann Drake)?|Sarah (?:Ann |Anne )?Drake(?: [(]1803–1857[)])?|'
                r'Sarah Elizabeth Hay-Williams|M[.] ?Hart'),
    'hartinger': r'Anton Hartinger|Dalla Torre, K[.] W[.] von; Deutscher Alpenverein .*',
    'blanco': r'Francisco Manuel Blanco .*|Fr[.] Manuel Blanco .*',
    'japonica': r'Philipp Franz von Siebold and Joseph Gerhard Zuccarini',
    'masclef': r'Amédée Masclef',
    'wallich': r'Nathaniel (?:Wolff )?Wallich.*|Wallich, N[.].*|Vishnupersaud',
}
AMSTERDAM = 'Iconographia Zoologica'
COLLECTIONS = {
    'amsterdam': AMSTERDAM,
    'cooke': 'Illustrations of British Fungi (Hymenomycetes), to serve as an atlas to the "Handbook of British Fungi"',
    'kawahara': 'Kawahara Collection at Naturalis Biodiversity Center',
}
# Check the contributing catalogue against the appropriate local lineage.
CHECKLISTS = {1008: 8457, 1108: 6752, 2144: 6683, 2073: 155619}
COOKE_RIGHTS = ('PD Old', 'PD-old-100', 'PD-old-70-expired',
                               'Author died more than 100 years ago public domain images')
BINOMIAL = r'[A-Z][a-z]+ [a-z][a-z-]+'
SPECIES = re.compile('(' + BINOMIAL + ') - botanical illustrations')
FISH = re.compile('(' + BINOMIAL + ')(?: illustrations)?')
RIGHTS = ('PD-old-100-expired', 'PD-old-95-expired', 'PD-old-90-expired',
          'PD-old-80-expired', 'PD-old-70-expired', 'PD-scan (PD-old-auto-expired)',
          'PD-Art (PD-old-auto-expired)', 'PD Old')
RAVER = ('PD US FWS', 'PD US Government', 'PD US NOAA', 'PD-author')
HERE = Path(__file__).parent
dutch = runpy.run_path(str(HERE / 'museum-batava.py'))


def volumes(last, collections=False):
    yield from BOOKS.items()
    for n in range(1, last + 1):
        title = 'The' if n < 15 else "Curtis's"
        yield 'curtis-' + str(n), title + ' Botanical Magazine, Volume ' + str(n)
    for edition in (1863, 1867):
        yield 'sowerby', f'English botany, or, Coloured figures of British plants ({edition})'
    for n in range(15, 34):
        yield f'edwards-{n}', f"Edwards's Botanical Register, vol. {n}"
    for n, year in enumerate(PLANTARUM_YEARS, start=1):
        yield f'plantarum-{n}', f'{PLANTARUM}, vol. {n} ({year})'
    yield 'sylva', SYLVA
    for year in range(1892, 1897):
        yield f'lindenia-{year}', f'{LINDENIA} ({year})'
    if collections:
        yield from COLLECTIONS.items()


def pages(directory, title, fetch):
    """Read the Commons API cache in its original pagination order."""
    tag = hashlib.sha256(title.encode()).hexdigest()[:12]
    continuation = {}
    seen = set()
    for i in range(1, 165 if title == AMSTERDAM else 65):
        query = dict(dutch['QUERY'], gcmtitle='Category:' + title, gcmlimit=40, **continuation)
        file = directory / f'scan-{tag}-{i}.json'
        raw = json.loads(dutch['get'](file, dutch['API'] + '?' + urlencode(query), fetch))
        # Some volume categories contain no files at the top level.
        if raw == {'batchcomplete': True} and raw['batchcomplete'] is True:
            return
        for page in raw['query']['pages']:
            if page['ns'] != 6 or page['pageid'] in seen:
                raise ValueError('Invalid file in ' + file.name)
            seen.add(page['pageid'])
            yield page
        if 'continue' not in raw:
            return
        continuation = raw['continue']
    raise ValueError('Unexpected number of records for ' + title)


def label(value):
    return ' '.join(html.unescape(re.sub('<[^>]*>', '', value)).split())


def printed_name(name):
    # Historical binomials often capitalize the epithet or use a ligature.
    name = name.replace('æ', 'ae').capitalize()
    return name if re.fullmatch(BINOMIAL, name) else None


def plantarum_name(caption):
    match = re.search(r' Original-Bildunterschrift: (.+?) – ', caption)
    return printed_name(match[1]) if match else None


def sylva_name(caption):
    old = re.search(r'\bcaption: (.+)', caption, re.I)
    if not old:
        return None
    # Reject an unreadable original label. A second scientific name needs
    # independent verification, even when the new name is on the file.
    match = re.search(r'\b([A-Z][a-zæ]+ [A-Za-zæ-]+)[."]?[)]?[.]?$', old[1])
    return printed_name(match[1]) if match else None


def candidate(page, book, category, *, magazine=False):
    image, = page['imageinfo']
    extra = image['extmetadata']
    def get(key):
        return extra.get(key, {}).get('value', '')
    groups = set(get('Categories').split('|'))
    animal = book == 'kawahara'
    clarke = book == 'clarke'
    mounted = book == 'amsterdam'
    fish = book in ('raver', 'clarke')
    fungus = book == 'cooke'
    series, _, volume = book.partition('-')
    plantarum = series == 'plantarum'
    sylva = book == 'sylva'
    lindenia = series == 'lindenia'
    allowed = COOKE_RIGHTS if fungus else RAVER if fish else RIGHTS
    if mounted:
        allowed = ('PD-Art (PD-old-70-expired)',)
    if clarke:
        allowed = ('PD-Art (PD-old-100)', 'PD-old-100')
    if plantarum:
        allowed = (ANON_SCAN,)
    if sylva:
        allowed = (OLD_ART,)
    if magazine:
        # Separately reviewed, early volumes. Keep these editions out of
        # the general print queue until the actual cutouts are checked.
        if (series != 'curtis' or not 1 <= int(volume) <= 146 or 'CC-PD-Mark' not in groups
                or get('Attribution') or not get('Credit') or not get('Artist')
                or any(v in groups for v in RIGHTS)):
            return
        allowed = ('PD-Art (PD-old-70)', 'PD-Art (PD-old-100)')
    rights = next((v for v in allowed if v in groups), None)
    if (not rights or category not in groups or get('License') != 'pd'
            or get('LicenseShortName') != 'Public domain' or get('Copyrighted') != 'False'
            or get('Restrictions') or image['mime'] not in (('image/tiff',) if mounted else ('image/jpeg', 'image/png'))):
        return
    if any(re.search(r'(disputed|deletion requests|misidentified|unidentified |wrong species)', g, re.I)
           for g in groups):
        return
    if mounted:
        if (category != AMSTERDAM or label(get('Credit')) != AMSTERDAM
                or not {'Images from the Special Collections of the University of Amsterdam',
                        'Artworks with known accession number', 'CC-PD-Mark', 'PD-old-70-expired'} <= groups):
            return
    if lindenia:
        credit = label(get('Artist'))
        if (volume not in {str(y) for y in range(1892, 1897)}
                or category != f'{LINDENIA} ({volume})' or get('DateTimeOriginal') != volume
                or not {'Files from the Biodiversity Heritage Library', 'CC-PD-Mark'} <= groups
                or rights != 'PD-old-70-expired'
                or not all(person in credit for person in ('Goossens, Alphonse', 'Linden, Lucien',
                                                           'Rodigas, Emile', 'Cogniaux, Alfred'))):
            return
    if series in FLORA_CREDITS and not re.fullmatch(FLORA_CREDITS[series], label(get('Artist'))):
        return
    if plantarum:
        if (volume not in {str(i) for i in range(1, len(PLANTARUM_YEARS) + 1)}
                or not {'Files from the Biodiversity Heritage Library', 'PD-anon-expired',
                        'Flickr images reviewed by FlickreviewR'} <= groups
                or label(get('Artist')) != 'Unknown authorUnknown author'
                or not re.fullmatch('File:' + re.escape(PLANTARUM_TITLE) + r' \(\d{10,11}\)[.]jpg', page['title'])):
            return
        year = PLANTARUM_YEARS[int(volume) - 1]
        if (label(get('DateTimeOriginal')) != str(year)
                or category != f'{PLANTARUM}, vol. {volume} ({year})'):
            return
    elif sylva:
        if (category != SYLVA or 'CC-PD-Mark' not in groups or 'North American Sylva' not in groups
                or label(get('DateTimeOriginal')) != '1819'
                or not re.search(r'Pierre[- ]Joseph Redouté \((?:illustrator|artist)\)', label(get('Artist')))):
            return
    elif animal:
        if ('Media donated by Naturalis Biodiversity Center' not in groups or
                rights != 'PD-old-100-expired' or 'CC-PD-Mark' not in groups or
                not re.fullmatch(r'File:Naturalis Biodiversity Center - RMNH\.ART\.\d+ - .+ - '
                                 r'Kawahara Keiga - 1823 - 1829 - Siebold Collection - pencil drawing - water colour\.jpeg',
                                 page['title'])):
            return
    elif fungus:
        date = label(get('DateTimeOriginal'))
        if (label(get('Artist')).split(' Public domain')[0].rstrip('.') != 'Mordecai Cubitt Cooke' or 'CC-PD-Mark' not in groups
                or not re.match(r'^(?:188[1-9]|1890|between 1888 and 1890)(?:$|date QS:)', date)
                or 'Cooke' not in page['title']):
            return
    elif clarke:
        if (label(get('Artist')) != 'Frank Edward Clarke'
                or not {'PD-New Zealand', 'CC-PD-Mark', 'Paintings in Te Papa'} <= groups
                or not re.fullmatch(r'https?://collections[.]tepapa[.]govt[.]nz/object/\d+/?',
                                    label(get('Credit')), re.I)):
            return
    elif fish:
        artist = label(get('Artist'))
        if not re.search(r'\bRaver\b', artist, re.I):
            return
        if rights == 'PD-author' and 'Fish and Wildlife Service' not in artist:
            return
    elif 'CC-PD-Mark' not in groups and not rights.endswith('-expired'):
        return
    if not (image.get('thumbwidth') == 500 and (88 if fish or animal else 380) <= image['thumbheight'] <= 1360):
        return
    original = animal or clarke or (fungus and 500 <= min(image['width'], image['height'])
                          and max(image['width'], image['height']) <= 2560 and image['size'] < 1000000)
    url = image['url' if original else 'thumburl']
    if mounted:
        # A mounted clipping occupies only part of the archival TIFF.
        # Use a larger first-page preview for the many fine legs and setae.
        if (min(image['width'], image['height']) < 1280
                or not url.startswith('https://thumb.wikimedia.org/wikipedia/commons/thumb/')
                or '/lossy-page1-500px-' not in url or not urlsplit(url).path.endswith('.jpg')):
            return
        url = url.split('?')[0].replace('/lossy-page1-500px-', '/lossy-page1-1280px-')
    elif clarke:
        # The original keeps narrow fin rays legible even if only a small
        # fraction of this sheet will be included in the final plate.
        if not (url.startswith('https://upload.wikimedia.org/wikipedia/commons/')
                and image['mime'] == 'image/jpeg' and 800 <= min(image['width'], image['height'])
                and max(image['width'], image['height']) <= 7800 and image['size'] < 5000000
                and image['width'] * image['height'] <= 40000000):
            return
    elif animal:
        # A watercolor can occupy a small part of the sheet. Use the museum
        # file at its native size and verify it against the source digest.
        if not (url.startswith('https://upload.wikimedia.org/wikipedia/commons/')
                and 640 <= min(image['width'], image['height'])
                and max(image['width'], image['height']) <= 2048 and image['size'] < 1000000):
            return
    elif fungus and original:
        if not url.startswith('https://upload.wikimedia.org/wikipedia/commons/'):
            return
    elif urlsplit(url).netloc == 'upload.wikimedia.org':
        # Small originals can be served directly instead of upscaled.
        if not (270 <= image['width'] <= 500 and 88 <= image['height'] <= 1360
                and image['size'] < 1000000 and
                urlsplit(url).path == urlsplit(image['url']).path and
                url.startswith('https://upload.wikimedia.org/wikipedia/commons/')):
            return
    elif not url.startswith('https://thumb.wikimedia.org/wikipedia/commons/thumb/'):
        return
    names = set()
    for group in groups:
        hit = (FISH if fish or animal or fungus or mounted else SPECIES).fullmatch(group)
        if fungus and not hit:
            hit = SPECIES.fullmatch(group)
        if not hit:
            continue
        name = hit[1]
        if (fish or animal or mounted) and name.split(' ')[1] in ('illustrations', 'images', 'fish', 'fishes', 'drawings', 'paintings'):
            continue
        names.add(name)
    if len(names) != 1:
        return
    latin, = names
    title = page['title'].removeprefix('File:')
    if len(title) > (210 if plantarum else 190) or any(s in title for s in ('/', '<', '>', '#', '|', '\t')):
        return
    caption = label(get('ImageDescription'))
    if re.search(r'(?:\b(?:subsp|ssp|var|cf|aff|hybrid|hybrids|cultivar|aggregate)\b|×|\?)',
                 title + ' ' + caption[:120], re.I):
        return
    # Require a complete binomial. File numbers may immediately follow.
    match = re.compile(r'(?<![a-z-])' + re.escape(latin) + r'(?![a-z-])', re.I)
    in_title = match.search(title)
    in_caption = match.search(caption[:180])
    if mounted:
        if (latin not in groups or caption != latin or not re.fullmatch(re.escape(latin) +
                r' - - Print - Iconographia Zoologica - Special Collections University of Amsterdam'
                r' - UBAINV0274 [0-9]{3} [0-9]{2} [0-9]{4}[.]tif', title)):
            return
    if clarke:
        # Several files use the specimen's historical determination. Accept
        # that only after review, never by assuming the modern category wins.
        neutral = re.fullmatch(r'Southern Pacific fishes illustrations by F[.]E[.] Clarke \d+(?: \d+)?[.]jpg', title)
        if (not in_caption or not (in_title or neutral)
                or not re.search(r'\bFrank Edward Clarke\b', caption)
                or re.search(r'\b(?:probably|possibly|attributed|unknown)\b', caption, re.I)):
            return
    if lindenia:
        if (not re.fullmatch(r'Lindenia - Iconographie des Orchidees - plate \d{3}\.jpg', title)
                or not in_caption or not re.search(r'LINDEN\s*I\s*A', caption[:80], re.I)):
            return
    if plantarum:
        # Distinguish the modern editor's explicit determination from
        # names occurring only in the old caption or a book description.
        head = f'Illustration aus der Publikation {PLANTARUM} ({volume}. Jahrgang, {year}) '
        if (not caption.startswith(head) or not plantarum_name(caption)
                or not re.search(r' (?:Botanische|Moderne) Zuordnung: ' + re.escape(latin) + '$', caption)
                or '?' in caption):
            return
        in_caption = True
    if sylva:
        if (not in_caption or not re.fullmatch(r'NAS-\d{3} ' + re.escape(latin) + r'[.]png', title)
                or ('caption:' in caption.lower() and not sylva_name(caption))):
            return
    if series == 'edwards':
        # Some plates are cross-listed in multiple volumes or have a
        # disputed determination in the description.
        volume = re.search(r'Edwards (?:vol|v)[.]? (\d+)', title)
        if (volume and book != 'edwards-' + volume[1]) or re.search(
                r'\b(?:not|confused|misidentified|erroneous|misapplied)\b', caption, re.I):
            return
    if fungus:
        # These editions often juxtapose unrelated species and varieties.
        # Require the name in the file title and the plate description.
        # The latter may put the subgenus in parentheses between the names.
        in_title = match.search(re.sub(r'-+Cooke(?=[.-])', ' Cooke', title))
        normalized = re.sub(r'\s+\([A-Z/]+\)\s+', ' ', caption.replace('LACTAR1US', 'LACTARIUS'))
        in_caption = match.search(normalized)
        if (not in_title or not in_caption or
                re.search(r'\b(?:fig\.\s*2|synonym|detail)\b|\bvar\.|©', caption, re.I)):
            return
    if not (in_title or in_caption):
        return
    # Multiple subjects, dissected details and plates identified only
    # by a common name are poor candidates for a whole-organism portrait.
    if re.search(r'\b(?:details?|dissected|skull|cross.section|hybrid|collage|'
                 r'composite image|montage|seeds only|detailansicht)\b', title, re.I):
        return
    source = 'both' if in_title and in_caption else 'title' if in_title else 'caption'
    kind = 'png' if image['mime'] == 'image/png' else 'jpg'
    return dict(latin=latin, book=book, title=title, page=page['pageid'], rights=rights,
                basis=source, url=url, kind=kind, original=image['sha1'], caption=caption[:300 if plantarum or sylva else 240])


def title_taxon(row):
    """The printed binomial may differ from a modern identification."""
    if row['book'].startswith('plantarum-'):
        return plantarum_name(row['caption'])
    if row['book'] == 'sylva':
        return sylva_name(row['caption'])
    if row['book'].startswith('edwards-'):
        old = re.search(r'\b(?:Orig[.]|as) (' + BINOMIAL + r')\b', row['title'] + ' ' + row['caption'])
        if not old:
            old = re.match(r'(' + BINOMIAL + r'),?\s*=', row['caption'])
        if old:
            return old[1]
    if row['book'] in ('blanco', 'hartinger') and row['basis'] == 'caption':
        old = re.match(r'(' + BINOMIAL + r') (?:Atlas Alpenflora|Blanco)', row['title'])
        if old:
            return old[1]
    return None


def conflicting_editions(rows):
    # Cropped, retouched and original scans of a plate can be catalogued
    # under different species. Stop before choosing one of those scans.
    by_plate = defaultdict(list)
    for row in rows:
        if row['book'] == 'blanco':
            number = re.search(r'Blanco(\d+[.]\d+[a-z]?)\b', row['title'])
            if number:
                by_plate[number[1]].append(row)
    return {r['page'] for group in by_plate.values()
            if len({r['latin'] for r in group}) > 1 for r in group}


def quality(row):
    """Choose one rendition for review when Commons has several editions."""
    title = row['title'].lower()
    return (row['basis'] == 'caption', 'original' in title, 'clean' not in title,
            row['kind'] != 'png', row['basis'] != 'both', row['page'])


def sources(folder, through, fetch, collections=False):
    folder.mkdir(parents=True, exist_ok=True)
    result, seen = [], set()
    for book, title in volumes(through, collections):
        count = 0
        start = len(result)
        for row in pages(folder, title, fetch):
            count += 1
            item = candidate(row, book, title)
            if item and item['page'] not in seen:
                result.append(item)
                seen.add(item['page'])
        if book in ('hartinger', 'blanco', 'sowerby') or book.startswith('edwards-'):
            result[start:] = sorted(result[start:], key=quality)
        print(book, count, 'files', len(result), 'cumulative candidate labels', flush=True)
    return result


def checklist(directory, needed):
    import pyarrow.parquet as pq
    pinned = runpy.run_path(str(HERE / 'map-aquatic.py'))['HASHES']
    def data(file, fields):
        name = file + '.parquet'
        path = directory / name
        if hashlib.sha256(path.read_bytes()).hexdigest() != pinned['fish/' + name]:
            raise ValueError('Changed FishBase snapshot ' + name)
        return pq.read_table(path, columns=fields.split()).to_pylist()
    families = {r['FamCode']: r['Family'] for r in data('families', 'FamCode Family')}
    fish = defaultdict(list)
    for r in data('species', 'SpecCode Genus Species FamCode TaxIssue FBname'):
        name = f"{r['Genus']} {r['Species']}"
        if name in needed and not r['TaxIssue']:
            fish[name].append([families[r['FamCode']], str(r['SpecCode']), r['FBname']])
    return fish


def prepare_figures(rows, directory, archive, collection, clade, publishers, synonyms=None, reviewed=None):
    """Join reviewed collections to a unique accepted species in the expected lineage."""
    wanted = {r['latin'] for r in rows}
    if not wanted:
        raise ValueError('No eligible labels for ' + collection)
    taxa = catalogue_names(archive, wanted, publishers, synonyms)
    c.load()
    index = c.index(wanted, {1})
    report = Counter()
    result = []
    for row in rows:
        latin = row['latin']
        source, family, key = taxa.get((latin, b'Animalia'), (None, '', ''))
        if source not in publishers:
            report['no unique accepted species'] += 1
            continue
        ids = [tid for tid in index[1, latin] if clade in c.ancestors(tid)]
        if len(ids) != 1:
            report['no unique local species'] += 1
            continue
        tid, = ids
        lineage = c.ancestors(tid)
        if ([c.name(i) for i in lineage if c.ranks[i] == 3] != [family]
                or [c.name(i) for i in lineage if c.ranks[i] == 2] != [latin.split()[0]]):
            report['classification mismatch'] += 1
            continue
        result.append(dict(**row, id=tid, key='col-' + key, family=family, code=str(source)))
    if reviewed is not None:
        confirmed = {row['page']: (row['id'], row['key']) for row in result}
        if confirmed != reviewed or len(result) != len(reviewed):
            raise ValueError('Recheck reviewed taxon IDs and catalogue keys for ' + collection)
    if not result:
        raise ValueError('No figures passed the species checks')
    result.sort(key=lambda x: tuple(int(i) for i in re.findall(r'\d+', x['book'])))
    directory.mkdir(parents=True, exist_ok=True)
    temporary = directory / f'{collection}.json.tmp'
    temporary.write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
    temporary.replace(directory / f'{collection}.json')
    print(len(result), 'verified figures for', len({r['id'] for r in result}), 'species', dict(report))


def outline_record(item):
    return '\t'.join(str(v) for v in (
        item['id'], str(item['page']) + '-' + item['book'], item['latin'], item['family'], item['key'],
        item['basis'], item['rights'], item['original'], item['width'], item['height'], item['title']))


def cache_outlines(rows, output):
    """Cache only the original public-domain scans selected for this review."""
    for row in rows:
        ext = row['kind']
        limit = 8_500_000 if row['book'].startswith(('reitter-', 'jacobson-', 'seitz-')) else {'jpg': 1_000_000, 'png': 5_000_000}[ext]
        if not row['url'].startswith('https://upload.wikimedia.org/wikipedia/commons/'):
            raise ValueError('Require a Commons original')
        file = output / f"original-{int(row['page'])}.{ext}"
        if file.is_file():
            if file.stat().st_size > limit or hashlib.sha1(file.read_bytes()).hexdigest() != row['original']:
                raise ValueError(f'Changed cached scan {file}')
            continue
        time.sleep(2.3)
        image = subprocess.check_output([
            'curl', '--fail', '--show-error', '--silent', '--max-filesize', str(limit),
            '--max-time', '75', '--user-agent', dutch['AGENT'], row['url']
        ])
        signature = b'\x89PNG\r\n\x1a\n' if ext == 'png' else b'\xff\xd8'
        if (len(image) > limit or not image.startswith(signature)
                or (ext == 'jpg' and not image.endswith(b'\xff\xd9'))
                or hashlib.sha1(image).hexdigest() != row['original']):
            raise ValueError(f"Check original scan {row['page']}")
        stage = file.with_suffix('.' + ext + '.tmp')
        stage.write_bytes(image)
        stage.replace(file)


def write_outlined(rows, output, collection, ledger, review, scans):
    """Keep proposed subjects out of the published set until their exact scans are approved."""
    if review:
        published = {int(s.split('\t')[0]) for file in [
            *Path('assets/museum/albums').glob('*/manifest.tsv'), Path('assets/museum/plates.tsv')]
            for s in file.read_text(encoding='utf-8').splitlines() if s.split('\t')[0].isdigit()}
        results = [row for row in rows if row['id'] not in published]
        for item in results:
            item['review'] = outline_record(item)
        target = collection.removesuffix('s') + '-candidates.json'
    else:
        approved = ledger.read_text(encoding='utf-8').splitlines()
        keep = set(approved)
        results = [row for row in rows if outline_record(row) in keep]
        if not results or len(keep) != len(approved) or len(keep) != len(results) or len(keep) != len(
                {p['id'] for p in results}):
            raise ValueError('Review missing, changed or duplicate ' + collection + ' print')
        target = collection + '.json'
    output.mkdir(parents=True, exist_ok=True)
    if scans:
        cache_outlines(results, output)
    stage = output / (target + '.tmp')
    stage.write_text(json.dumps(results, ensure_ascii=False), encoding='utf-8')
    stage.replace(output / target)
    print(len(results), 'illustrations in', target)


def catalogue_names(archive, wanted, publishers=CHECKLISTS, synonyms=None):
    """Check binomial, status, family, kingdom and publisher in the pinned CoL release."""
    from zipfile import ZipFile
    rules = runpy.run_path(str(HERE / 'map-checklist.py'))
    digest = hashlib.sha256()
    with archive.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1 << 20), b''):
            digest.update(chunk)
    if digest.hexdigest() != rules['CHECKSUM']:
        raise ValueError('Unknown Catalogue of Life edition')
    found = defaultdict(list)
    epithets = {name.split()[1].encode() for name in wanted}
    # Some editions print an older combination. Check both name usages
    # against the same frozen checklist while the table is open.
    required = {key.encode(): value for key, value in (synonyms or {}).items()}
    with ZipFile(archive) as z:
        sources = rules['metadata'](z)
        with z.open('NameUsage.tsv') as stream:
            size = rules['columns'](stream, {0: 'ID', 3: 'sourceID', 4: 'parentID', 6: 'status',
                                            7: 'scientificName',
                                            9: 'rank', 10: 'notho', 13: 'genericName', 14: 'infragenericEpithet',
                                            15: 'specificEpithet', 16: 'infraspecificEpithet', 46: 'extinct',
                                            57: 'family', 65: 'kingdom'})
            for line in stream:
                row = line.rstrip(b'\r\n').split(b'\t')
                if required and len(row) == size and row[0] in required:
                    source, printed, accepted = required.pop(row[0])
                    if (source not in publishers or source not in sources
                            or row[3] != str(source).encode() or row[6] != b'synonym'
                            or row[4] != accepted.encode() or row[7] != printed.encode()
                            or row[9] != b'species' or row[10] or row[16] or row[65] != b'Animalia'):
                        raise ValueError('Invalid illustrated synonym ' + printed)
                if len(row) != size or row[15] not in epithets or row[6] != b'accepted' or row[9] != b'species':
                    continue
                if row[10] or row[16] or row[46] not in (b'', b'false'):
                    continue
                name = row[13] + b' ' + row[15]
                if row[7] not in (name, row[13] + b' (' + row[14] + b') ' + row[15]):
                    continue
                latin = name.decode()
                if latin not in wanted or not re.fullmatch(b'[A-Z0-9]{2,12}', row[0]):
                    continue
                publisher = int(row[3] or 0)
                found[latin, row[65]].append((publisher, row[57].decode(), row[0].decode()))
    if required:
        raise ValueError('Missing illustrated synonyms: ' + str(list(required)))
    return {pair: hits[0] for pair, hits in found.items() if len(hits) == 1
            and hits[0][0] in sources and hits[0][0] in publishers}


def prepare(rows, folder, kew, usda, fish, archive=None):
    plant = runpy.run_path(str(HERE / 'museum-flora.py'))
    wanted = {row['latin'] for row in rows}
    printed = {title_taxon(row) for row in rows} - {None}
    conflicts = conflicting_editions(rows)
    taxa = plant['plant_names'](kew, wanted | printed)['taxa']
    us_names = plant['common_names'](usda)
    fish_names = checklist(fish, wanted)
    needed = {row['latin'] for row in rows if row['book'] in COLLECTIONS}
    catalog = catalogue_names(archive, needed) if archive and needed else {}
    c.load()
    index = c.index(wanted, {1})
    output, rejected = [], Counter()
    for row in rows:
        name = row['latin']
        if row['page'] in conflicts:
            rejected['conflicting plate labels'] += 1
            continue
        animal = row['book'] in ('raver', 'clarke', 'kawahara', 'amsterdam')
        fungus = row['book'] == 'cooke'
        root = 4751 if fungus else 33208 if animal else 58023
        selected = [i for i in index[1, name] if root in c.ancestors(i)]
        if len(selected) != 1:
            rejected['no unique local match'] += 1
            continue
        tid, = selected
        lineage = c.ancestors(tid)
        families = [c.name(i) for i in lineage if c.ranks[i] == 3]
        genera = [c.name(i) for i in lineage if c.ranks[i] == 2]
        if len(families) != 1 or genera != [name.split(' ')[0]]:
            rejected['genus or family'] += 1
            continue
        family, = families
        common, code = None, '-'
        if fungus or row['book'] == 'amsterdam' or (row['book'] == 'kawahara' and not {7898, 7777, 7878, 7745}.intersection(lineage)):
            kingdom = b'Fungi' if fungus else b'Animalia'
            pub, group, taxon = catalog.get((name, kingdom), (0, '', ''))
            if row['book'] == 'amsterdam' and pub not in (1108, 2144):
                rejected['unreviewed animal checklist'] += 1
                continue
            if CHECKLISTS.get(pub) not in lineage or group != family:
                rejected['no unique checklist match'] += 1
                continue
            key, code = 'col-' + taxon, str(pub)
        elif animal:
            candidates = fish_names.get(name, [])
            if not ({7898, 7777, 7878, 7745}.intersection(lineage) and len(candidates) == 1
                    and candidates[0][0] == family):
                rejected['no exact family match in FishBase'] += 1
                continue
            key, common = candidates[0][1:]
        else:
            if row['book'].startswith('lindenia-') and family != 'Orchidaceae':
                rejected['not an orchid'] += 1
                continue
            local = [t for t in taxa.get(name, []) if t['rank'] == 'Species']
            eligible = [t for t in local if t['family'] == family and t['status'] == 'Accepted'
                        and t['id'] == t['accepted'] and re.fullmatch(r'\d+-\d+', t['key'])]
            if len(eligible) != 1:
                rejected['no accepted Kew match'] += 1
                continue
            known, = eligible
            if any(t['family'] != family or t['accepted'] != known['id'] for t in local):
                rejected['ambiguous botanical name'] += 1
                continue
            earlier = title_taxon(row)
            if earlier:
                previous = {t['accepted'] for t in taxa.get(earlier, []) if t['rank'] == 'Species'}
                if previous != {known['id']}:
                    rejected['unverified historical label'] += 1
                    continue
            key = known['key']
            choices = [n for n in us_names.get(name, []) if n['family'] == family]
            if len(choices) == 1 and choices[0]['english'] != name:
                common, code = choices[0]['english'], choices[0]['code']
        output.append(dict(**row, id=tid, key=key, family=family, code=code, common=common))
    folder.mkdir(parents=True, exist_ok=True)
    staged = folder / 'metadata.json.tmp'
    staged.write_text(json.dumps(output, ensure_ascii=False), encoding='utf-8')
    staged.replace(folder / 'metadata.json')
    print('Verified labels including duplicates', len(output), dict(rejected))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path, help='Local Commons API cache')
    cli.add_argument('directory', type=Path, help='Local plate cache')
    cli.add_argument('--curtis', type=int, default=0, choices=range(147), metavar='0–146')
    cli.add_argument('--fetch', action='store_true')
    cli.add_argument('--kew', type=Path, required=True)
    cli.add_argument('--usda', type=Path, required=True)
    cli.add_argument('--fish', type=Path, required=True)
    cli.add_argument('--catalogue', type=Path, help='CoL Base ZIP for the natural history collections')
    args = cli.parse_args()
    prepare(sources(args.cache, args.curtis, args.fetch, bool(args.catalogue)), args.directory,
            args.kew, args.usda, args.fish, args.catalogue)
