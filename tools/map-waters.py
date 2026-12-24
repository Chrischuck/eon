"""Choose reference points in ocean reporting regions, never biological samples.

Inputs are the FAO major fishing areas and the low-resolution EEZ v12 from
Marine Regions. The public product includes only derived reference points.
Run once per boundary release with Shapely 2.1+ and pyshp 2.3.
"""
import argparse
from collections import defaultdict, Counter
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

import shapefile
import shapely
from shapely.geometry import Point, shape

# Pin the geometry and attributes, not ZIP timestamps added by the WFS.
SOURCES = {
    'fao-major': ('ea7873e0297ac20ccadcf5d840984da92818e7138ee06fbf2ff64e3e6fe616cd',
                  'dd045c4b8c7f748305ca27130efca5be1e74141a08a6d9a17000b92a1569d7ee'),
    'eez-lr': ('016c1e5bf6b037d0d282c25440fe6ef218de795e1253356c8ea4617dcd8e63c3',
               'edf342a0bb4eab4c4d9c56ec4a736373984ec80b958e7631418c589adfd77e7e')
}
ZONES = {18, 21, 27, 31, 34, 37, 41, 47, 48, 51, 57, 58, 61, 67, 71, 77, 81, 87, 88}


def records(folder, key):
    path = folder / (key + '.zip')
    with ZipFile(path) as z:
        for ext, digest in zip(('.shp', '.dbf'), SOURCES[key]):
            name, = [s for s in z.namelist() if s.endswith(ext)]
            if hashlib.sha256(z.read(name)).hexdigest() != digest:
                raise ValueError('Review changed features in ' + name)
    encoding = 'latin-1' if key == 'fao-major' else 'utf-8'
    with shapefile.Reader(str(path), encoding=encoding) as db:
        for item in db.iterShapeRecords():
            if item.shape.shapeType == shapefile.NULL:
                continue  # a table entry without a polygon supplies no reference point
            geometry = shape(item.shape.__geo_interface__)
            if not geometry.is_valid:
                geometry = shapely.make_valid(geometry)
            yield item.record, geometry


def polygons(g):
    if g.geom_type == 'Polygon':
        if g.area > .01:
            yield g
    elif hasattr(g, 'geoms'):
        for child in g.geoms:
            yield from polygons(child)


def anchor(parts):
    # A point well inside the largest piece stays in water after rounding.
    # Avoid small border slivers produced by different coastline resolutions.
    largest = max(parts, key=lambda s: s.area, default=None)
    if largest is None:
        return
    disk = shapely.maximum_inscribed_circle(largest, tolerance=.01)
    if disk.length < .05:
        return
    x, y = (round(v, 2) for v in disk.coords[0])
    assert largest.contains(Point(x, y)) and -180 <= x <= 180 and -90 < y < 90
    return x, y


def build(folder):
    areas = defaultdict(list)
    names = {}
    for row, geometry in records(folder, 'fao-major'):
        assert row.F_LEVEL == 'MAJOR' and row.F_STATUS == 'endorsed'
        code = int(row.F_CODE)
        assert names.setdefault(code, row.F_NAME) == row.F_NAME
        areas[code].extend(polygons(geometry))
    assert names.keys() == ZONES
    major = {k: [names[k], *anchor(parts)] for k, parts in areas.items()}
    territories = [(r, g) for r, g in records(folder, 'eez-lr') if r.POL_TYPE == '200NM']
    codes = Counter(r.ISO_TER1 for r, _ in territories)
    sea = {}
    for r, boundary in territories:
        # Use a territory's own identifier, never its sovereign's. Exclude
        # overlapping claims and joint regimes. Distinguish island groups
        # without unique ISO codes using the exact territory label.
        key = r.ISO_TER1 if r.ISO_TER1 and codes[r.ISO_TER1] == 1 else ':' + r.TERRITORY1
        assert len(key) >= 3 and key not in sea
        sectors = {}
        shapely.prepare(boundary)
        for code, parts in areas.items():
            pieces = [p for g in parts if boundary.intersects(g)
                      for p in polygons(boundary.intersection(g))]
            point = anchor(pieces)
            if point:
                assert boundary.contains(Point(*point))
                sectors[code] = point
        sea[key] = [r.TERRITORY1, r.UN_TER1, sectors]
    result = {'areas': major, 'sea': sea}
    (folder / 'waters.json').write_text(json.dumps(result, sort_keys=True, indent=1) + '\n')
    print(len(major), 'FAO areas,', len(sea), 'territories,',
          sum(len(row[2]) for row in sea.values()), 'offshore reference points')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path)
    build(cli.parse_args().folder)
