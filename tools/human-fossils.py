"""Build the offline specimen directory. Keep factual fields and original links only."""
import html
import json
from pathlib import Path
import re
import subprocess
import time

folder = Path('sources/smithsonian')
folder.mkdir(exist_ok=True, parents=True)
base = 'https://humanorigins.si.edu/evidence/human-fossils/fossils'

def page(slug):
    file = folder / ((slug or 'index') + '.html')
    if not file.exists():
        time.sleep(.35)
        data = subprocess.check_output(['curl', '-fsSL', '--retry', '2', '--max-time', '15',
                                        base + ('/' + slug if slug else '')])
        if b'page-title' not in data:
            raise ValueError(slug)
        file.write_bytes(data)
    return file.read_text()

def plain(s):
    value = ' '.join(html.unescape(re.sub(r'<[^>]+>', '', s)).split())
    return '' if value == 'Views Field Is Empty' else value.replace('Abotu ', 'About ')

rows = []
for slug in sorted(set(re.findall(r'href="/evidence/human-fossils/fossils/([a-zA-Z0-9%-]+)"', page('')))):
    data = page(slug)
    title = plain(re.search(r'<h1 class="page-title">(.*?)</h1>', data, re.S)[1])
    details = {plain(k).rstrip(':'): plain(v) for k,v in re.findall(
        r'<div class="artifact-details"><strong>(.*?)</strong>(.*?)</div>', data, re.S)}
    record = dict(slug=slug, name=title, alias=details.get('Nickname',''),
                  taxon=details.get('Species',''), site=details.get('Site',''),
                  date=details.get('Age',''), year=details.get('Year of Discovery',''))
    print(title, record['site'], record['taxon'], record['date'], flush=True)
    rows.append(record)
if len(rows) < 90:
    raise ValueError('Incomplete specimen index')
Path('specimens.js').write_text('const humanFossils=' + json.dumps(rows,ensure_ascii=False,
    separators=(',',':')).replace('<','\\u003c') + ';\n')
