#!/usr/bin/env python3
"""Suggest caption matches in Jacobson sheets. Never updates an approval ledger."""
from argparse import ArgumentParser
from collections import defaultdict
from pathlib import Path
import hashlib
import json
import re
import runpy
import sys

BEETLES = runpy.run_path(str(Path(__file__).with_name('museum-beetles.py')))
# Reject fragments without a genus, and don't guess at spelling corrections.
ENTRY = re.compile(r'(?<![\w.])([1-9]\d?)[.]\s+([A-Z][a-z]*)([.]?)\s+([a-z][a-z-]+)(?=[.,\s]|$)')


def suggested(items, tags):
    found = defaultdict(list)
    species = {s for s in tags if re.fullmatch(r'[A-Z][a-z]+ [a-z][a-z-]+', s) and s != 'Extracted images'}
    # Keep each OCR block separate. Adjacent columns may not be consecutive.
    for item in items:
        if item['box'][1] < .72:
            continue
        text = re.sub(r'(?<=[a-z])-\n(?=[a-z])', '', item['text'])
        for m in ENTRY.finditer(text):
            number, prefix, short, epithet = m.groups()
            if re.match(r'\s+(?:var|subsp|ssp|ab|f)[.]', text[m.end():]):
                continue
            matches = [s for s in species if s.split()[1] == epithet and
                       (s.split()[0].startswith(prefix) if short else s.split()[0] == prefix)]
            found[int(number)].append(matches[0] if len(matches) == 1 else None)
    return {k: v[0] for k, v in sorted(found.items()) if len(v) == 1 and v[0]}


def proposals(cache, folder):
    captions = BEETLES['jacobson_captions']()
    for page in BEETLES['LIBRARY']['pages'](cache, BEETLES['JACOBSON'], False):
        sheet = BEETLES['jacobson_sheet'](page)
        if not sheet:
            continue
        stem, tags, source = sheet
        scan = folder / ('original-' + str(source['page']) + '.jpg')
        labels = scan.with_suffix('.jpg.labels.json')
        if not labels.exists():
            continue
        if hashlib.sha1(scan.read_bytes()).hexdigest() != source['original']:
            raise ValueError('Changed Jacobson source ' + str(scan))
        blocks = json.loads(labels.read_text(encoding='utf-8'))
        for number, name in suggested(blocks, tags).items():
            slug = f'{stem}-{number}'
            if captions.get(slug, name) is not None:
                yield f'{slug}\t{name}'


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path, help='Local Commons API metadata')
    cli.add_argument('scans', type=Path, help='Original sheets and .jpg.labels.json files')
    args = cli.parse_args()
    rows = list(proposals(args.cache, args.scans))
    if not rows:
        cli.error('No suggestions. Check the scans and caption locations.')
    print('\n'.join(rows))
    print(f'{len(rows)} suggestions. Compare every number with the printed key before review.', file=sys.stderr)
