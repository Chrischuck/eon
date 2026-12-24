"""Build geographic references from public, CC0 expert maps.

Match terrestrial reptiles by unique binomial, family and branch. For fishes
require an unambiguous valid name in a fish lineage. A basin is evidence of
a report somewhere in that drainage, never a range boundary or a sighting.
"""
import argparse
import csv
from collections import defaultdict
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
from zipfile import ZipFile

import shapefile
import shapely
from shapely.geometry import shape
import journey_catalog as c

BASINS = '27a98c143876a446136c7dbeb9d091981ad5b9ad14de16bcf350746c3e47ffba'
GARD = {
    'dbf': '463edcf27b1a4a86635171051445e617f67e33e4c006e1f3c20800780c0dbb92',
    'shp': '2b795b9a1cc8d07ebce999511efba3020dd1010bfb5b0cb87c2837d61cba4411',
    'shx': '07ea1d25fdf86aa28ec4bcdce0940fba5834e5025676bff43cdd847c7676f159',
    'prj': 'a02a27b1d1982c8516d83398e85a3c8b1aef1713c13ef4d84d7bde17430c07c4',
}
LATIN = re.compile(r'[A-Z][a-z]+ [a-z][a-z-]+')
FISH = {7898, 7777, 7878, 7745}


def verify(path, digest):
    checksum = hashlib.sha256()
    with path.open('rb') as f:
        for data in iter(lambda: f.read(1024**2), b''):
            checksum.update(data)
    if checksum.hexdigest() != digest:
        raise ValueError(f'Unexpected data for {path.name}')


def write(path, matches):
    part = path.with_suffix('.part')
    with part.open('wb') as out, gzip.GzipFile(
            fileobj=out, filename='', mode='wb', compresslevel=6, mtime=0) as f:
        for tid, row in sorted(matches.items()):
            data = json.dumps(row, separators=(',', ':'), ensure_ascii=False)
            f.write(f'{tid}\t{data}\n'.encode())
    part.replace(path)
    print(path.name, len(matches), 'taxa', path.stat().st_size, 'bytes', flush=True)


def spread(seq, n):
    if len(seq) <= n:
        return seq
    if n == 1:
        return seq[:1]
    return [seq[round(i * (len(seq)-1) / (n-1))] for i in range(n)]


# An older record may use a retired FishBase identifier. Use a
# documented exception only when the newer table has no matching entry.
# https://www.fishbase.se/Fieldguide/FieldGuideSummary.php?c_code=364&genusname=Leiognathus&speciesname=brevirostris
RETIRED_COASTAL = {('Leiognathus brevirostris', 4810): 'brackish'}


def read_habitats(folder):
    source = folder / 'fish-habitats.tsv'
    if not source.is_file():
        raise ValueError('Run tools/map-aquatic.py first to prepare fish-habitats.tsv')
    codes, names = {}, defaultdict(list)
    for line in source.read_text(encoding='utf-8').splitlines():
        key, latin, scope = line.split('\t')
        code = int(key)
        assert code > 0 and code not in codes and LATIN.fullmatch(latin)
        assert scope in ('fresh', 'marine', 'brackish', 'unknown')
        codes[code] = (latin, scope)
        names[latin].append((code, scope))
    assert codes
    return codes, names


def habitat_conflict(latin, code, codes, names):
    """Block an inland marker when the basin record conflicts with habitat.

    A river survey can include species from a delta or the adjacent coast.
    A code surviving a name change can veto an inland point. Never transfer
    the new taxon's name, locations or status to the catalog entry.
    """
    current = names.get(latin, [])
    if len(current) == 1:
        key, scope = current[0]
        if scope == 'fresh':
            return None
        if scope in ('marine', 'brackish'):
            return key, scope, 'name'
    if code in codes:
        _, scope = codes[code]
        if scope in ('marine', 'brackish'):
            return code, scope, 'code'
    elif (latin, code) in RETIRED_COASTAL:
        return code, RETIRED_COASTAL[latin, code], 'review'
    return None


def basins(folder):
    habitats = read_habitats(folder)
    withheld = []
    archive = folder / 'freshwater.zip'
    verify(archive, BASINS)
    names = defaultdict(dict)
    numbers = defaultdict(set)
    points = {}
    with ZipFile(archive) as z:
        parts = {k: io.BytesIO(z.read('Basin042017_3119.'+k)) for k in ('shp', 'shx', 'dbf')}
        with shapefile.Reader(**parts) as layer:
            for obj in layer.iterShapeRecords():
                key = obj.record.BasinName
                assert key and key not in points
                geom = shape(obj.shape.__geo_interface__)
                main = max(shapely.get_parts(geom), key=lambda p: p.area)
                p = main.representative_point()
                points[key] = [round(p.x, 3), round(p.y, 3), key.replace('.', ' ')]
        assert len(points) == 3119
        with z.open('Occurrence_Table.csv') as f:
            rows = csv.reader(io.TextIOWrapper(f, encoding='latin-1'), delimiter=';')
            assert next(rows)[5:] == ['6.Fishbase.Valid.Species.Name', '7.Occurrence.Status']
            for area, original, status, _, code, accepted, validity in rows:
                latin = accepted.replace('.', ' ')
                if validity != 'valid' or not LATIN.fullmatch(latin) or not code.isdigit():
                    continue
                assert status in ('native', 'exotic') and area in points
                numbers[latin].add(code)
                # The database standardizes historical names. Avoid guessing
                # which current species a record under an older name meant.
                if original != accepted:
                    continue
                value = int(status == 'exotic')
                if names[latin].setdefault(area, value) != value:
                    names[latin][area] = -1
    matches = {}
    ids = c.index(set(names), {1})
    for latin, areas in names.items():
        found = [i for i in ids[1, latin] if FISH.intersection(c.ancestors(i))]
        if len(found) != 1 or len(numbers[latin]) != 1:
            continue
        native, exotic = (sorted(a for a, s in areas.items() if s == k) for k in (0, 1))
        if not native and not exotic:
            continue
        code = int(next(iter(numbers[latin])))
        conflict = habitat_conflict(latin, code, *habitats)
        if conflict:
            withheld.append((found[0], latin, code, *conflict))
            continue
        # Always include native drainages first. Keep a sample of introduced
        # drainages and the full counts for the evidence panel.
        home = spread(native, 12 - min(3, len(exotic)))
        sampled = home + spread(exotic, 12-len(home))
        refs = [[*points[k], areas[k]] for k in sampled]
        matches[found[0]] = ['basin', refs, len(native), len(exotic)]
    write(folder/'basin.tsv.gz', matches)
    report = folder / 'basin-review.tsv'
    with report.open('w', encoding='utf-8', newline='') as fp:
        csv.writer(fp, delimiter='\t', lineterminator='\n').writerows(sorted(withheld))
    print('Withheld', len(withheld), 'inland references. Review', report)


def country_labels():
    entries = json.loads(Path('sources/countries50.geojson').read_bytes())['features']
    labels = [feature['properties']['NAME_EN'] for feature in entries]
    tree = shapely.STRtree([shape(feature['geometry']) for feature in entries])

    def label(p):
        hits = tree.query(p, predicate='within')
        return labels[hits[0]] if len(hits) == 1 else ''

    return label


def encode(ring):
    """Polyline with signed deltas in hundredths of a degree, longitude first."""
    data, points = [], []
    for x, y in ring.coords[:-1]:
        pair = round(100*x), round(100*y)
        if not points or pair != points[-1]:
            points.append(pair)
    if len(set(points)) < 3:
        return ''
    prev = (0, 0)
    for pt in points:
        for a, b in zip(pt, prev):
            delta = a - b
            value = 2*delta if delta >= 0 else -2*delta-1
            while value >= 32:
                data.append(chr(95+(value & 31)))
                value >>= 5
            data.append(chr(63+value))
        prev = pt
    return ''.join(data)


def outlines(parts):
    # Preserve the largest components. Keep holes with their own polygon.
    # Very small island ranges may collapse at this precision. Retain their
    # regional markers in all cases, without inflating a tiny outline.
    shapes = []
    for part in parts[:32]:
        if part.area < 0.00015:
            continue
        tol = min(0.055, 0.032 * part.area**0.5)
        reduced = part.simplify(tol, preserve_topology=False)
        shapes.extend(p for p in shapely.get_parts(reduced) if p.geom_type == 'Polygon' and not p.is_empty)
    shapes.sort(key=lambda p: p.area, reverse=True)
    rings = []
    left = 256
    for poly in shapes:
        if left < 5:
            break
        small = poly
        tolerance = 0.08
        while shapely.get_num_coordinates(small) > left and tolerance < 20:
            small = poly.simplify(tolerance, preserve_topology=False)
            tolerance *= 1.55
        if small.is_empty or small.geom_type != 'Polygon' or shapely.get_num_coordinates(small) > left:
            continue
        outer = encode(small.exterior)
        if outer:
            rings.append(outer)
            rings.extend(code for hole in small.interiors if (code := encode(hole)))
            left -= shapely.get_num_coordinates(small)
    return rings


# These lineages have no family rank in this NCBI snapshot. Require a
# unique node and verify the spelling before using the name.
UNRANKED = {223784: 'Liolaemidae', 43602: 'Opluridae',
            184160: 'Pseudoxyrhophiidae', 184162: 'Psammophiidae'}

# Older family names on the 2022 maps. Keep the replacement narrow.
# Other families with similar spellings and newly split groups need
# independent evidence. Sources and examples are in docs/geography.md.
FAMILY_NAMES = {
    'Dactyloidae': (3843548, 'Anolidae'),
    'Xenodermatidae': (186592, 'Xenodermidae'),
    'Pareatidae': (173536, 'Pareidae'),
    'Trogonophiidae': (94418, 'Trogonophidae'),
    'Bolyeridae': (1542756, 'Bolyeriidae'),
}

# Wider historical families on 2022 outlines. Each row specifies the
# single accepted local node and the genera reviewed in this edition.
# Never allow every member of an older group to supply another's map.
HISTORIC_FAMILIES = {
    'Colubridae': {
        186544: ('Calamariidae', 'Calamaria Calamorhabdium Collorhabdium Etheridgeum '
                 'Macrocalamus Pseudorabdion Rabdion'),
        1331680: ('Sibynophiidae', 'Scaphiodontophis Sibynophis'),
        1390229: ('Dipsadidae', 'Atractus Helicops Ninia Rhadinella'),
        169862: ('Natricidae', 'Blythia Helophis Opisthotropis Rhabdophis '
                 'Rhabdops Smithophis Thamnophis'),
        1419189: ('Grayiidae', 'Grayia'),
        2811533: ('Cyclocoridae', 'Cyclocorus Myersophis'),
    },
    'Dipsadinae': {
        1390229: ('Dipsadidae', 'Adelphicos Apostolepis Dipsas Philodryas Rhadinella'),
    },
    'Natricidae': {
        2811533: ('Cyclocoridae', 'Hologerrhum'),
    },
    'Lamprophiidae': {
        184160: ('Pseudoxyrhophiidae', 'Alluaudina Amplorhinus Brygophis Compsophis Ditypophis '
                 'Dromicodryas Duberria Heteroliodon Ithycyphus Langaha Leioheterodon Liophidium '
                 'Liopholidophis Lycodryas Madagascarophis Micropisthodon Pararhadinaea '
                 'Parastenophis Phisalixella Pseudoxyrhopus Thamnosophis'),
        184162: ('Psammophiidae', 'Dipsina Hemirhagerrhis Malpolon Mimophis Psammophis '
                 'Psammophylax Rhamphiophis'),
        8598: ('Atractaspididae', 'Atractaspis Homoroselaps'),
        3839232: ('Prosymnidae', 'Prosymna'),
        3839233: ('Pseudaspididae', 'Buhoma Pseudaspis Pythonodipsas'),
        3843550: ('Micrelapidae', 'Brachyophis Micrelaps'),
        3843551: ('Psammodynastidae', 'Psammodynastes'),
        2811533: ('Cyclocoridae', 'Oxyrhabdium'),
    },
    'Boidae': {
        196245: ('Erycidae', 'Eryx'),
        3843544: ('Candoiidae', 'Candoia'),
        3843547: ('Ungaliophiidae', 'Exiliboa Lichanura Ungaliophis'),
        3843546: ('Sanziniidae', 'Acrantophis Sanzinia'),
        3843545: ('Charinaidae', 'Charina'),
        3843543: ('Calabariidae', 'Calabaria'),
    },
    'Gymnophthalmidae': {3843549: ('Alopoglossidae', 'Alopoglossus')},
    'Phyllodactylidae': {8561: ('Gekkonidae', 'Gymnodactylus')},
    'Anguidae': {2024737: ('Diploglossidae', 'Ophiodes')},
    'Xenotyphlopidae': {34978: ('Typhlopidae', 'Xenotyphlops')},
}


def reptile_identity(tid, latin, family):
    """Check the full name, genus, family and non-avian branch together."""
    if c.ranks[tid] != 1 or c.name(tid) != latin:
        return False
    line = c.ancestors(tid)
    if 8457 not in line or 8782 in line:
        return False
    genus = latin.split(' ')[0]
    if [c.name(j) for j in line if c.ranks[j] == 2] != [genus]:
        return False
    ranked = [j for j in line if c.ranks[j] == 3]
    if not ranked:
        ranked = [j for j in line if c.ranks[j] == 0 and j in UNRANKED
                  and UNRANKED[j] == c.name(j)]
    if len(ranked) != 1:
        return False
    node = ranked[0]
    name = c.name(node)
    if name == family or FAMILY_NAMES.get(family) == (node, name):
        return True
    historical = HISTORIC_FAMILIES.get(family, {}).get(node)
    return bool(historical and historical[0] == name and genus in historical[1].split())


def reptiles(folder):
    root = folder / 'Gard_1_7_ranges'
    for ext, digest in GARD.items():
        verify(root.with_suffix('.'+ext), digest)
    label = country_labels()
    matches = {}
    with shapefile.Reader(str(root)) as reader:
        records = reader.records()
        assert len(records) == len({r.binomial for r in records}) == 10914
        names = c.index({r.binomial for r in records}, {1})
        for i, item in enumerate(records):
            if i % 1000 == 0:
                print('GARD', i, len(matches), flush=True)
            if not LATIN.fullmatch(item.binomial):
                continue
            found = [tid for tid in names[1, item.binomial]
                     if reptile_identity(tid, item.binomial, item.family)]
            if len(found) != 1:
                continue
            assert re.fullmatch(r'R[0-9]{5}', item.TaxonID)
            geom = shape(reader.shape(i).__geo_interface__)
            parts = sorted((p for p in shapely.get_parts(geom) if p.area > 0),
                           key=lambda p: p.area, reverse=True)
            if not parts:
                continue
            # Names locate these example points. They do not claim that the
            # source distribution stops at any named national border.
            sites = []
            for p in parts[:24]:
                if len(sites) >= 5:
                    break
                point = p.representative_point()
                if not p.covers(point):
                    continue
                x, y = round(point.x, 2), round(point.y, 2)
                assert -180 <= x <= 180 and -90 <= y <= 90
                if any(abs(x-a) < 1 and abs(y-b) < 1 for a, b, _ in sites):
                    continue
                sites.append([x, y, label(point)])
            if sites:
                matches[found[0]] = ['gard', item.TaxonID, sites, outlines(parts)]
    write(folder/'gard.tsv.gz', matches)
    print('Maps with outlines', sum(bool(row[3]) for row in matches.values()))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--only', choices=['reptiles', 'basins'])
    args = parser.parse_args()
    c.load()
    if args.only != 'reptiles':
        basins(args.folder)
    if args.only != 'basins':
        reptiles(args.folder)
