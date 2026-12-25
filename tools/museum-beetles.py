#!/usr/bin/env python3
"""Match the numbered adults in Reitter's Fauna Germanica to the Eon catalogue."""
from argparse import ArgumentParser
from pathlib import Path
import json
import re
import runpy
import tempfile

LIBRARY = runpy.run_path(str(Path(__file__).with_name('museum-commons.py')))
CATEGORY = 'Reitter - Die Käfer des Deutschen Reichs'
PUBLISHERS = {1027, 1032, 1039, 1146, 1166, 1190, 1204, 2144, 307245}
RIGHTS = ('PD Old', 'PD-old-100-expired', 'Author died more than 70 years ago public domain images')
VOLUMES = ('I', 'II', 'III', 'IV', 'V')
ADULT = r'\badult(?: female| male)?(?:, f\. [a-z]+)?(?:, dorsal view| from dorsal)\b'
UNCERTAIN = re.compile(r'\?|\b(?:cf|aff|sensu|misapplied|unidentified|uncertain|possibly|probably|verification needed)\b', re.I)
# Historical authors also used this name for Carabus problematicus.
HOLD = {'Carabus catenulatus'}


def caption(plate, number, text, tags):
    """Find the dorsal adult in one numbered caption. Some rows contain only parts."""
    if text.count(' = ') != 1 or UNCERTAIN.search(text.partition(' (')[0]):
        return
    old, current = text.split(' = ', 1)
    name = re.match(r'([A-Z][a-z]+ [a-z][a-z-]+)\b', current)
    old = old.replace(' [sic]', '')
    label = re.match(r'([A-Z][a-z]+) ((?:[1-9]\d?)?[A-Za-zÄÖÜäöü-]+)\b', old.replace('[', '').replace(']', ''))
    if not name or not label or name[1] not in tags or name[1] in HOLD:
        return
    printed = label[1] + ' ' + label[2].lower()
    if old.startswith(('Panagaeus crux major ', '[Lebia] crux minor ')):
        printed += ' ' + old.split()[2]
    # Plate 17 shows a magnified adult at 5c. The lettered drawings
    # 5b and 9b–13b are uncolored outlines. Use the colored dorsal
    # adults at their printed size for 9–13, without copying a variant.
    if plate == 17 and (number == 5 or 9 <= number <= 13):
        if (f'{number}a: adult, size comparison, {number}b: adult, dorsal view)' in current
                and not UNCERTAIN.search(current)):
            if number == 5 and name[1] == 'Poecilus versicolor':
                yield name[1], printed, '5c'
            elif number >= 9 and name[1].startswith('Pterostichus '):
                yield name[1], printed, f'{number}a'
        return
    # On plate 75 the transcription prefixes all the parts with 2.
    # The printed female is labelled 1m. Figure 2 is M. hippocastani.
    if (plate, number, name[1]) == (75, 1, 'Melolontha melolontha'):
        if '2m: adult female, dorsolateral view' in current:
            yield name[1], printed, '1m'
        return
    # The caption for 12 repeats the subfigure numbering for 7.
    # Rhinomias is labelled simply 12 on the plate.
    if (plate, number, name[1]) == (155, 12, 'Rhinomias forticornis'):
        if '7a: adult, dorsal view' in current:
            yield name[1], printed, '12'
        return
    parts = list(re.finditer(r'\b(\d+)([a-z]):\s*', current))
    if not parts:
        # Both adults share the same caption. Use the left-hand beetle
        # marked 7a on the original sheet, with its own reviewed crop.
        if (plate, number, old, current) == (
                37, 7, 'Agabus nitidus F.', 'Agabus biguttatus (Olivier, 1795), adults, dorsal view'):
            yield name[1], printed, '7a'
        elif re.search(ADULT, current) and not UNCERTAIN.search(current):
            yield name[1], printed, str(number)
        return
    # Subfigure letters refer to the printed captions, independent of
    # where the beetles, larvae and enlarged mouthparts sit on the page.
    for j, mark in enumerate(parts):
        if int(mark[1]) != number:
            continue
        stop = parts[j+1].start() if j+1 < len(parts) else len(current)
        part = current[mark.end():stop]
        if (re.search(ADULT, part) and not UNCERTAIN.search(part)
                and not re.search(r'\b(?:of|on|in) adult\b|\b(?:elytr[ao]|head|mandible|tarsus|antenna)\b', part)):
            yield name[1], printed, str(number) + mark[2]


def subjects(page):
    if len(page.get('imageinfo', [])) != 1:
        return
    image, = page['imageinfo']
    metadata = image['extmetadata']

    def field(key):
        return LIBRARY['label'](metadata.get(key, {}).get('value', ''))

    tags = set(field('Categories').split('|'))
    source = re.match(r'Fauna Germanica: Die Käfer des deutschen Reiches \(vol\. (I|II|III|IV|V), pl\. ([1-9]\d{0,2})\)', field('Credit'))
    rights = next((s for s in RIGHTS if s in tags), None)
    kind = {'image/jpeg': 'jpg', 'image/png': 'png'}.get(image['mime'])
    title = page['title'][5:]
    if (not source or not kind or not title.lower().endswith('.' + kind)
            or not rights or not {CATEGORY, 'CC-PD-Mark'} <= tags
            or any(re.search('misidentif|disputed|deletion requests|wrong species', tag, re.I) for tag in tags)
            or field('Artist') not in ('Edmund Reitter', 'Edmund Reitter (1845–1920)', 'Edmund Reitter, K.G. Lutz')
            or field('Copyrighted') != 'False' or field('Restrictions')
            or field('LicenseShortName') != 'Public domain' or field('License') != 'pd'
            or not 820 <= image['width'] <= 4000 or not 1150 <= image['height'] <= 5500
            or image['size'] > 8_500_000):
        return
    description = metadata.get('ImageDescription', {}).get('value', '')
    lists = re.findall(r'<ol>(.*?)</ol>', description, re.S)
    if len(lists) != 1 or '<ol' in lists[0] or lists[0].count('<li ') > 0:
        return
    items = re.findall(r'<li>(.*?)</li>', lists[0], re.S)
    volume, plate = VOLUMES.index(source[1])+1, int(source[2])
    for number, item in enumerate(items, 1):
        for latin, printed, figure in caption(plate, number, LIBRARY['label'](item), tags):
            yield dict(page=page['pageid'], book=f'reitter-{volume}-{plate}-{figure}', latin=latin,
                       printed=printed, basis='caption', title=title, rights=rights, kind=kind,
                       width=image['width'], height=image['height'], original=image['sha1'],
                       url=image['url'].split('?')[0])


def identity(row):
    return LIBRARY['outline_record'](row) + '\t' + row['code'] + '\t' + row['printed']


def build(args):
    rows = [q for page in LIBRARY['pages'](args.cache, CATEGORY, args.fetch) for q in subjects(page)]
    with tempfile.TemporaryDirectory() as tmp:
        LIBRARY['prepare_figures'](rows, Path(tmp), args.catalogue, 'beetles', 7041, PUBLISHERS)
        verified = json.loads((Path(tmp) / 'beetles.json').read_text(encoding='utf-8'))
    if args.review:
        published = {int(s.split('\t')[0]) for file in [
            *Path('assets/museum/albums').glob('*/manifest.tsv'), Path('assets/museum/plates.tsv')]
            for s in file.read_text(encoding='utf-8').splitlines() if s.split('\t')[0].isdigit()}
        picked = [dict(q, review=identity(q)) for q in verified if q['id'] not in published]
        target = 'beetle-candidates.json'
    else:
        ledger = Path(__file__).with_name('reitter-reviewed.tsv')
        records = ledger.read_text(encoding='utf-8').splitlines()
        selected = {'\t'.join(line.split('\t')[:13]) for line in records}
        picked = [q for q in verified if identity(q) in selected]
        if not picked or len(records) != len(picked) or len(picked) != len({q['id'] for q in picked}):
            raise ValueError('Missing, changed or duplicate adult beetle. Review each plate and caption.')
        target = 'beetles.json'
    args.directory.mkdir(parents=True, exist_ok=True)
    if args.cache_scans:
        LIBRARY['cache_outlines'](picked, args.directory)
    tmp = args.directory / (target + '.tmp')
    tmp.write_text(json.dumps(picked, ensure_ascii=False), encoding='utf-8')
    tmp.replace(args.directory / target)
    print(len(picked), 'beetles in', target)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--catalogue', type=Path, required=True)
    parser.add_argument('--review', action='store_true')
    parser.add_argument('--cache-scans', action='store_true')
    parser.add_argument('--fetch', action='store_true')
    build(parser.parse_args())
