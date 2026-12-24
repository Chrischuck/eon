#!/usr/bin/env python3
"""Verify Redouté mounts, edition credits and Kew identifications before the offline import."""
from argparse import ArgumentParser
from collections import defaultdict
import json
from pathlib import Path
import re
import runpy

import journey_catalog as c

HERE = Path(__file__).resolve().parent
COMMONS = runpy.run_path(str(HERE / 'museum-commons.py'))
PLANTS = runpy.run_path(str(HERE / 'museum-flora.py'))
BOOK = 'Les liliacées, vol. '
ENHANCED = 'Les liliacées, vols. 1-8 - modified'
RIGHTS = {'PD-Art (PD-old-100)', 'PD-Art (PD-old-70)', 'PD-old-70-expired',
          'PD-Art (PD-old-auto-expired)', 'Author died more than 100 years ago public domain images'}


def check_page(page, row, collection):
    _, _, name, _, _, printed, _, original, _, width, title = row
    image, = page['imageinfo']

    def field(key):
        return COMMONS['label'](image['extmetadata'].get(key, {}).get('value', ''))

    tags = set(field('Categories').split('|'))
    caption = field('ImageDescription')
    raw = collection == ENHANCED
    if raw:
        valid = (field('Artist') == 'Rawpixel' and field('License') == 'cc-by-sa-4.0'
                 and field('LicenseUrl').removesuffix('/') == 'https://creativecommons.org/licenses/by-sa/4.0'
                 and field('AttributionRequired') == 'true' and field('Copyrighted') == 'True'
                 and 'Images from Rawpixel' in tags and field('Credit') == 'Own work'
                 and 'Pierre Joseph Redouté' in caption and 'Digitally enhanced by rawpixel' in caption)
    else:
        valid = (field('License') == 'pd' and field('LicenseShortName') == 'Public domain'
                 and field('Copyrighted') == 'False' and 'CC-PD-Mark' in tags and RIGHTS & tags
                 and 'Redouté' in field('Artist') and name + ' - botanical illustrations' in tags)
    # Older captions can use a single historical name. prepare() checks
    # that name against the same accepted species and the reviewed Kew key.
    labels = [name, printed] if raw and printed != '-' else [name]
    cited = any(re.search(r'(?<![a-zA-Z-])' + re.escape(s) + r'(?![a-zA-Z-])', caption)
                for s in labels)
    if (not valid or collection not in tags or field('Restrictions') or field('Attribution')
            or any(re.search('misidentif|disputed|wrong species|deletion requests', t, re.I) for t in tags)
            or page['title'] != 'File:' + title or image['sha1'] != original
            or not cited
            or width not in ('500', '1280') or image['width'] < int(width) * .9
            or image['mime'] != ('image/png' if title.endswith('.png') else 'image/jpeg')):
        raise ValueError('Recheck file, rights and identification for ' + title)
    return image['thumburl'].split('?')[0].replace('/500px-', f'/{width}px-')


def prepare(cache, output, kew, fetch=False):
    groups = defaultdict(dict)
    wanted = set()
    for line in (HERE / 'lilies-reviewed.tsv').read_text(encoding='utf-8').splitlines():
        row = line.split('\t')
        page, book, volume = row[1].split('-')
        if book != 'lilies' or not re.fullmatch('enhanced|[1-8]', volume):
            raise ValueError('Bad source ' + row[1])
        collection = ENHANCED if volume == 'enhanced' else BOOK + volume
        if int(page) in groups[collection]:
            raise ValueError('Duplicate page ' + page)
        groups[collection][int(page)] = row
        wanted.update((row[2], row[5]))
    wanted.discard('-')
    c.load()
    idx = c.index(wanted, {1})
    plants = PLANTS['plant_names'](kew, wanted)['taxa']
    result = []
    for collection, reviews in groups.items():
        for page in COMMONS['pages'](cache, collection, fetch):
            row = reviews.pop(page['pageid'], None)
            if not row:
                continue
            taxon, slug, name, family, ipni, printed, earlier, *_ = row
            url = check_page(page, row, collection)
            tid = int(taxon)
            lineage = c.ancestors(tid)
            if ([i for i in idx[1, name] if 58023 in c.ancestors(i)] != [tid]
                    or [c.name(i) for i in lineage if c.ranks[i] == 3] != [family]
                    or [c.name(i) for i in lineage if c.ranks[i] == 2] != [name.split()[0]]):
                raise ValueError('Check local species assignment for ' + name)
            taxa = [s for s in plants.get(name, []) if s['rank'] == 'Species']
            accepted, = [s for s in taxa if s['status'] == 'Accepted' and s['id'] == s['accepted']]
            if (accepted['key'] != ipni or any(s['family'] != family or s['accepted'] != accepted['id']
                                                 for s in taxa)):
                raise ValueError('Ambiguous Kew name ' + name)
            if printed != '-':
                old, = [s for s in plants.get(printed, []) if s['rank'] == 'Species']
                # Kew explicitly cites this plate under Kniphofia pumila.
                # The older genus Veltheimia now belongs in another family.
                transferred = (slug == '14674391-lilies-4' and old['authority'] == 'Redouté'
                               and old['key'] == '543445-1' and ipni == '537078-1'
                               and old['family'] == 'Asparagaceae' and family == 'Asphodelaceae')
                # Two basionyms now sit under genera in other families.
                # Confirm both the type and the exact pair of IPNI records.
                moved = (old['homotypic'] and (slug, old['key'], ipni) in {
                    ('75325956-lilies-enhanced', '429537-1', '534207-1'),
                    ('75326267-lilies-enhanced', '538182-1', '77083484-1'),
                })
                if (old['key'] != earlier or old['accepted'] != accepted['id']
                        or (old['family'] != family and not transferred and not moved)
                        or old['status'] not in ('Synonym', 'Illegitimate')):
                    raise ValueError('Recheck the printed name ' + printed)
            result.append(dict(id=tid, slug=slug, latin=name, proof=row[3:], url=url))
        if reviews:
            raise ValueError('Missing scans for ' + collection)
    if not result or len(result) != len({r['id'] for r in result}):
        raise ValueError('Expected unique species')
    output.mkdir(parents=True, exist_ok=True)
    temp = output / 'metadata.json.tmp'
    temp.write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
    temp.replace(output / 'metadata.json')
    print(len(result), 'labelled plant prints')


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--kew', type=Path, required=True)
    cli.add_argument('--fetch', action='store_true', help='Fetch missing Commons collection records')
    args = cli.parse_args()
    prepare(args.cache, args.output, args.kew, args.fetch)
