"""Check ambiguous geographic inputs without the upstream archives."""
from pathlib import Path
import runpy

import journey_catalog as c
from map_inventories import matched

data = runpy.run_path(str(Path(__file__).with_name('map-checklist.py')))
lookup = data['area_lookup']()
assert lookup(b'iso', b'TW', b'TWN') == (414,)
assert lookup(b'iso', b'TWN', b'TWN') == ()
assert lookup(b'tdwg', b'JAP-HN', b'') == ('Honshu',)
assert lookup(b'tdwg', b'CZE-SL', b'') == lookup(b'tdwg', b'CZE-SK', b'') == (429,)
assert lookup(b'tdwg', b'84', b'') == (579,)
assert lookup(b'tdwg', b'83', b'') == ('Western South America',)
assert lookup(b'tdwg', b'JAP-XX', b'') == ()
assert lookup(b'text', b'', b'Georgia') == ()
assert lookup(b'text', b'', b'Madagascar (extinct)') == ()
for raw, key in ((b'TAIOO', 314), (b'JAPHN', 'Honshu'), (b'KORSK', 424),
                 (b'MLYPM', 'Peninsular Malaysia'), (b'84', 579)):
    assert lookup(b'text', b'', raw, True) == (key,)
    assert lookup(b'text', b'', raw) == ()
assert lookup(b'text', b'', b'JAPXX', True) == ()
assert lookup(b'text', b'', b'INDIA', True) == lookup(b'text', b'', b'India')

c.load()
tid = 3226893
name = c.name(tid)
idx = c.index({name}, {1})
genus = name.split()[0]
family = next(c.name(k) for k in c.ancestors(tid) if c.ranks[k] == 3)
row = (name, genus, family, 'Animalia', 't0028499')
assert list(matched([row], idx)) == [(tid, row[-1])]
assert not list(matched([row, row], idx))
assert not list(matched([row], {(1, name): [tid, 999]}))
for i, bad in ((1, 'Other'), (2, 'Otheridae'), (3, 'Plantae')):
    assert not list(matched([row[:i] + (bad,) + row[i+1:]], idx))
print('Checked TDWG hierarchies, text-code scope, ambiguous names and regional checklist joins')
