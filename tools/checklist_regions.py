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


SUBDIVISIONS = TABLE.with_name('subdivisions.tsv')
PLACES = TABLE.with_name('checklist-places.tsv')


def subdivisions():
    """Reviewed Natural Earth features. Never resolve an unqualified name here."""
    names, sites, features = {}, {}, {}
    with SUBDIVISIONS.open(encoding='utf-8') as stream:
        for code, feature, label, lon, lat in csv.reader(stream, delimiter='\t'):
            x, y = float(lon), float(lat)
            assert re.fullmatch(r'[A-Z]{2}-[A-Z0-9]{1,3}', code) and code not in names
            assert feature.isdigit() and int(feature) not in features
            assert label and label not in sites and -180 <= x <= 180 and -90 <= y <= 90
            names[code] = label
            sites[label] = [x, y]
            features[int(feature)] = code
    return names, sites, features


def published_places(places, botanical, countries):
    """Match the whole literal as supplied. Each list has been reviewed in context.

    The same token can be a country, a state or part of a range expression.
    Keep ISO keys, WGSRPD botanical codes and publisher-specific text separate.
    """
    names, _, _ = subdivisions()
    catalogs = {'ne': names, 'w': botanical, 'iso': countries, 'area': places}
    coded, labels, used = {}, {}, set()
    with PLACES.open(encoding='utf-8') as stream:
        for scope, term, *references in csv.reader(stream, delimiter='\t', quoting=csv.QUOTE_NONE):
            resolved = []
            for ref in references:
                kind, value = ref.split(':', 1)
                if kind == 'ne':
                    used.add(value)
                resolved.append(catalogs[kind][value.casefold() if kind == 'area' else value])
            assert term and term == term.strip() and '?' not in term
            assert resolved and len(resolved) == len(set(resolved)), (scope, term)
            if scope == 'iso':
                assert term not in coded and term not in countries and len(resolved) == 1
                assert re.fullmatch(r'[A-Z]{2}-[A-Z0-9]{1,3}', term)
                coded[term] = resolved[0]
            else:
                for publisher in scope.split():
                    key = int(publisher), term
                    assert key[0] > 0 and key not in labels
                    labels[key] = tuple(resolved)
    assert used == names.keys(), 'Unreferenced subdivision'
    return coded, labels
