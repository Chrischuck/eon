"""Geographic names whose meaning depends on the publishing checklist."""
import csv
from pathlib import Path
import re

TABLE = Path('assets/geography/bioregions.tsv')


def bioregions():
    labels, sites, codes = {}, {}, set()
    with TABLE.open(encoding='utf-8') as stream:
        for publisher, term, code, name, lon, lat in csv.reader(stream, delimiter='\t'):
            key = int(publisher), term
            x, y = float(lon), float(lat)
            assert key not in labels and key[0] in (2130, 2144)
            assert code not in codes and (re.fullmatch(r'[1-9]\d?[ab]?', code) if key[0] == 2130 else code == '-')
            assert term and name and name not in sites and -180 <= x <= 180 and -90 <= y <= 90
            labels[key] = (name,)
            sites[name] = [x, y]
            codes.add(code)
    return labels, sites
