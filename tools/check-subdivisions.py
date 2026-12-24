"""Verify the regional markers against Natural Earth 1:10m v5.1.1.

Run during a data refresh with pyshp and shapely installed. The public
viewer and its release tests only use the reviewed table.
"""
import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import shapefile
from shapely.geometry import Point, shape

from checklist_regions import subdivisions


DIGEST = 'efc59726337323058f9446210adc96673179cd344e053666ee3d28cb58ba2b05'
PREFIX = 'ne_10m_admin_1_states_provinces.'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    filename = parser.parse_args().archive
    if sha256(filename.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Expected Natural Earth 1:10m admin-1 states and provinces v5.1.1')
    names, sites, features = subdivisions()
    visited = set()
    with ZipFile(filename) as archive:
        files = {ext: BytesIO(archive.read(PREFIX + ext)) for ext in ('shp', 'shx', 'dbf')}
    with shapefile.Reader(**files) as world:
        for item in world.iterRecords():
            key = features.get(item.ne_id)
            if key is None:
                continue
            assert key not in visited and item.iso_3166_2 == key
            assert item.iso_a2 == key.split('-')[0]
            boundary = shape(world.shape(item.oid).__geo_interface__)
            # A geometric centroid can land offshore, even for a mainland
            # province. Test actual containment on its largest component.
            region = max(boundary.geoms, key=lambda g: g.area) if boundary.geom_type == 'MultiPolygon' else boundary
            point = Point(*sites[names[key]])
            assert region.contains(point), names[key]
            visited.add(key)
    assert visited == set(names), 'Missing subdivision'
    print('Verified', len(visited), 'locations against Natural Earth boundaries')


if __name__ == '__main__':
    main()
