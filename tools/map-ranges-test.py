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

# Honor evidence of freshwater use even for a migratory fish. A
# code-only conflict must never imply that two names are synonyms.
check = source['habitat_conflict']
codes = {106: ('Marine oldname', 'marine'), 107: ('Inland species', 'fresh')}
fresh = {'Migrating species': [(10, 'fresh')]}
for flags in ('marine', 'brackish'):
    assert check('Coastal species', 97, {}, {'Coastal species': [(98, flags)]}) == (98, flags, 'name')
assert check('Migrating species', 106, codes, fresh) is None
assert check('Unnamed fish', 108, codes, {}) is None
assert check('Old combination', 106, codes, {}) == (106, 'marine', 'code')
assert check('Inland species', 107, codes, {}) is None
assert check('Multiple fish', 109, codes, {'Multiple fish': [(98, 'marine'), (99, 'fresh')]}) is None
assert check('Leiognathus brevirostris', 4810, {}, {}) == (4810, 'brackish', 'review')
print('Verified coastal exclusions, freshwater exceptions and retired basin codes')
