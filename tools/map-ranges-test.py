"""Exercise name joins on the bundled taxonomy, without the GARD archive."""
from pathlib import Path
import runpy

import journey_catalog as c

source = runpy.run_path(str(Path(__file__).with_name('map-ranges.py')))
identity = source['reptile_identity']
c.load()
for rows in source['HISTORIC_FAMILIES'].values():
    for node, (name, genera) in rows.items():
        assert c.name(node) == name
        assert c.ranks[node] == 3 or source['UNRANKED'].get(node) == name
        assert len(set(genera.split())) == len(genera.split())

for tid, latin, family in (
        (1898127, 'Madagascarophis lolo', 'Lamprophiidae'),
        (184164, 'Malpolon monspessulanus', 'Lamprophiidae'),
        (184168, 'Pseudaspis cana', 'Lamprophiidae'),
        (2056556, 'Cyclocorus nuchalis', 'Colubridae'),
        (1898127, 'Madagascarophis lolo', 'Pseudoxyrhophiidae'),
        (51850, 'Acrantophis dumerili', 'Boidae'),
        (1720245, 'Calamaria septentrionalis', 'Colubridae'),
        (298114, 'Gymnodactylus geckoides', 'Phyllodactylidae'),
        (43600, 'Liolaemus scapularis', 'Liolaemidae'),
        (44148, 'Oplurus saxicola', 'Opluridae'),
        (28377, 'Anolis carolinensis', 'Dactyloidae'),
        (46278, 'Xenodermus javanicus', 'Xenodermatidae'),
        (46309, 'Pareas nuchalis', 'Pareatidae'),
        (51857, 'Casarea dussumieri', 'Bolyeridae'),
        (261506, 'Trogonophis wiegmanni', 'Trogonophiidae'),
        (302466, 'Eublepharis turcmenicus', 'Eublepharidae')):
    assert identity(tid, latin, family), latin
    assert not identity(tid, latin + ' minor', family)
    assert not identity(tid, latin, 'Otheridae')
    assert not identity(tid, latin.split()[0], family)
assert not identity(2056556, 'Cyclocorus nuchalis', 'Lamprophiidae')
assert not identity(2056556, 'Cyclocorus nuchalis', 'Natricidae')
assert not identity(1898127, 'Madagascarophis lolo', 'Colubridae')
assert not identity(184164, 'Malpolon monspessulanus', 'Colubridae')
assert not identity(1546062, 'Xylophis captaini', 'Xenodermatidae')
assert not identity(28377, 'Anolis carolinensis', 'Iguanidae')
assert not identity(43600, 'Liolaemus scapularis', 'Opluridae')
assert not identity(51857, 'Bolyeria multocarinata', 'Bolyeridae')
assert not identity(9606, 'Homo sapiens', 'Hominidae')
assert not identity(9031, 'Gallus gallus', 'Phasianidae')
print('Verified reptile family names, unranked groups, mismatches and branch boundaries')
