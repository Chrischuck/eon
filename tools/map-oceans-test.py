"""Test identity and location safeguards without the upstream archives."""
from pathlib import Path
from tempfile import TemporaryDirectory

from aquatic_names import authority
import journey_catalog as c
from marine_names import match, read_names, select_names, unique_taxa

c.load()
tid, latin, alt = 76919, 'Acantholatris monodactylus', 'Nemadactylus monodactylus'
name = (alt, 281654, 'Animalia', 'Chordata', 'Teleostei', 'Perciformes',
        'Cheilodactylidae', 'Nemadactylus')
assert unique_taxa([name, name]) == {alt: name}
assert not unique_taxa([name, (alt, 2033, *name[2:])])
assert not unique_taxa([name, ('Other name', *name[1:])])
assert not unique_taxa([(*name[:-1], 'Wrong')])
options = {tid: {(alt, 'synonym')}}
assert dict(select_names({alt: name}, {alt: tid}, options)) == {alt: tid}
assert not dict(select_names({alt: name}, {alt: 0}, options))
assert not dict(select_names({alt: name, latin: None}, {alt: tid}, options))
assert not dict(select_names({alt: name}, {alt: tid}, {tid: {(alt, 'in-part')}}))
assert not dict(select_names({alt: name}, {alt: tid}, {tid: options[tid] | {('Other name', 'synonym')}}))

lineage = {3: name[6], 4: name[5], 5: name[4], 6: name[3]}
row = [''] * 75
row[0], row[3], row[7], row[8] = '4668N', '1010', alt, '(Carmichael, 1819)'
row[13], row[15] = alt.split()
row[64], row[65] = name[3], name[2]
row[68] = 'https://www.marinespecies.org/aphia.php?p=taxdetails&id=281654'
writer = {authority(row[8])}


def test(record=row, taxon=latin, tree=lineage, authors=writer, sources=(1010,)):
    return match(tid, taxon, name, tree, authors, [record], sources)


assert test() == [tid, latin, name[1], alt, 'registry', 'Chordata', '4668N', 1010, row[8]]
assert not test(authors={'carmichael1818'})
assert not test(authors=writer | {'later1900'})
assert not test(sources=())
assert not test(tree={**lineage, 3: 'Other family'})
assert not match(tid, latin, name, lineage, writer, [row, row], {1010})
for index, value in [(68, row[68] + '1'), (68, row[68].replace('www.marinespecies.org', 'example.org')),
                     (46, 'true'), (7, latin), (10, 'x'), (16, 'variety'), (65, 'Fungi')]:
    changed = row.copy()
    changed[index] = value
    assert not test(changed), (index, value)
assert test(taxon=alt, tree={**lineage, 3: 'Other family'})[4] == 'registry'
assert match(tid, alt, name, lineage, set(), [], {})[4] == 'lineage'
assert not match(tid, alt, name, {3: name[6], 4: name[5]}, set(), [], {})
assert not match(tid, alt, name, {**lineage, 3: ''}, set(), [], {})
assert not match(tid, latin, name, lineage, writer, [], {1010})

names = read_names()
assert names[tid] == test()
with TemporaryDirectory() as tmp:
    duplicate = Path(tmp) / 'names.tsv'
    duplicate.write_text(('\t'.join(map(str, test())) + '\n') * 2)
    try:
        read_names(duplicate)
    except AssertionError:
        pass
    else:
        raise AssertionError('Duplicate marine identity accepted')
print('Verified marine name ownership, registry identifiers and', len(names), 'reviewed records')
