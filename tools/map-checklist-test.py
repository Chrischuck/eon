"""Check ambiguous geographic inputs without the upstream archives."""
from io import StringIO
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory

import journey_catalog as c
from aquatic_names import from_dump
from checklist_names import ChecklistNames
from checklist_authors import compare, reviewed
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
# A state and a country share a name, as do unrelated subdivisions.
assert lookup(b'iso', b'GE', b'') == (526,)
assert lookup(b'iso', b'FR-H', b'') == (77,)
assert lookup(b'iso', b'IT-88', b'') == (282,)
assert lookup(b'iso', b'RU-KK', b'') == ('Republic of Khakassia, Russia',)
assert lookup(b'iso', b'GB-ZZZ', b'') == ()
for publisher, term, mapped in (
        (1046, 'JAW,SUL,SUM', (147, 306, 307)),
        (1046, '36', ('China',)),
        (1171, 'USA: Washington', (351,)),
        (1171, 'Brazil: Rondonia', ('Rondônia, Brazil',)),
        (1049, 'JP, Honshū', ('Honshu',)),
        (1049, 'US, Georgia', (114,)),
        (1049, 'IN, Punjab', ('Punjab, India',)),
        (1005, 'Australia (NSW, Vic).', (234, 345)),
        (1027, 'Australian(Queensland, New South Wales)', (268, 234)),
        (125101, 'Chiapas', ('Chiapas, Mexico',)),
        (1166, 'Sulawesi Selatan', ('Sulawesi Selatan, Indonesia',))):
    raw = term.encode()
    assert lookup(b'text', b'', raw, source=publisher) == mapped
    assert lookup(b'text', b'', raw, source=987654) == ()
    assert lookup(b'text', b'', raw+b'?', source=publisher) == ()
    assert lookup(b'mrgid', b'', raw, source=publisher) == ()
for name in ('New York', 'Washington', 'Georgia', 'Amazonas', 'Punjab', 'Victoria', 'Córdoba'):
    assert lookup(b'text', b'', name.encode(), source=2317) == ()
assert lookup(b'text', b'', b'JAW,SUL,ZZZ', source=1046) == ()
assert lookup(b'text', b'', b'USA: California (except north)', source=1171) == ()
assert lookup(b'text', b'unknown', b'US, Georgia', source=1049) == ()
assert lookup(b'text', b'', b'District of Columbia: Georgia', source=1049) == ()
assert lookup(b'text', b'', b'Madagascar (extinct)') == ()
for code, place in ((b'IN', 513), (b'MO', 565), (b'GP', 'Guadeloupe')):
    assert lookup(b'text', b'', code, source=1082) == lookup(b'iso', code, b'') == (place,)
    assert lookup(b'text', b'', code, source=315880) == ()
assert lookup(b'text', b'', b'UK', source=1082) == lookup(b'iso', b'GB', b'') == (400,)
assert lookup(b'text', b'', b'AN', source=1082) == ()
assert lookup(b'text', b'', b'IN?', source=1082) == ()
assert lookup(b'text', b'', b'BORSB,BORSR,MLYPM', source=1143) == ('Sabah', 'Sarawak', 'Peninsular Malaysia')
assert lookup(b'text', b'', b'BORSB,MLYZZ', source=1143) == ()
assert lookup(b'text', b'', b'BORSB,BORSR,MLYPM') == ()
assert lookup(b'text', b'', b'VIEOO', source=1143) == (346,)
for publisher, term, label in ((2144, b'Antarctica/Southern Ocean', 'Antarctica and the Southern Ocean'),
                               (2130, b'Cape', 'Cape region of southern Africa'),
                               (2130, b'Malaysian', 'Malaysian biogeographic region')):
    assert lookup(b'text', b'', term, source=publisher) == (label,)
    assert lookup(b'text', b'', term, source=1141) == ()
    assert lookup(b'text', b'', term + b'?', source=publisher) == ()
    assert lookup(b'text', b'unknown', term, source=publisher) == ()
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

# An exact NCBI synonym and author/date can recover a historical combination.
# A similar spelling or a second use of either name cannot.
taxon, latin, alias = 53278, 'Hesperosciurus griseus', 'Sciurus griseus'
table = '53278\tHesperosciurus griseus\t4VNDB\tSciurus griseus\tSciuridae\tOrd, 1818\n'


def names_line(kind, value, key=taxon):
    return f'{key}\t|\t{value}\t|\t\t|\t{kind}\t|\n'


def usage(fields=None):
    row = [b''] * 66
    row[0], row[3], row[7] = b'4VNDB', b'2144', b'Sciurus griseus'
    row[8], row[13], row[15] = b'Ord, 1818', b'Sciurus', b'griseus'
    row[57], row[65] = b'Sciuridae', b'Animalia'
    for key, value in (fields or {}).items():
        row[key] = value
    return row


def check_links(source, observations, expected, direct=None):
    test = ChecklistNames(data['KINGDOMS'], {2144}, source=source)
    for source_row in observations:
        test.observe(source_row, source_row[7])
    try:
        result = test.links(direct or {})
    except ValueError:
        assert not expected
    else:
        assert expected and result == {'4VNDB': (taxon, alias)}
    return test


with TemporaryDirectory() as d:
    f = Path(d) / 'names.tsv'
    f.write_text(table)
    test = check_links(f, [usage()], True)
    for edits in ({8: b'Ord, 1817'}, {57: b'Otheridae'}, {65: b'Plantae'}, {3: b'54'},
                  {10: b'hybrid'}, {16: b'ssp'}, {46: b'true'}):
        check_links(f, [usage(edits)], False)
    check_links(f, [usage(), usage()], False)
    check_links(f, [usage()], False, {b'X1': taxon})
    f.write_text(table + table)
    check_links(f, [usage()], False)
    rows = (names_line('scientific name', latin) + names_line('synonym', alias)
            + names_line('authority', alias + ' (Ord, 1818)'))

    def match(lines):
        return list(from_dump(StringIO(lines), test.refs, accept=test.eligible))

    assert match(rows) == [(taxon, latin, '4VNDB', alias, 'Sciuridae', 'Ord, 1818')]
    assert not match(rows.replace('synonym', 'misspelling'))
    assert not match(rows.replace('1818', '1819'))
    assert not match(rows + names_line('includes', alias, 10090))
print('Checked checklist name ownership, family, kingdom, authorship and exclusions')


# A cross-family transfer requires an exact name and authority, a phylum
# and an order or class. A duplicate accepted usage disqualifies the record.
def verify(fields=None, *, same=False, ambiguous=False, authors=None):
    values = {6: b'accepted', 9: b'species', 60: b'Rodentia', 62: b'Mammalia',
              64: b'Chordata', **(fields or {})}
    row = [v.decode() for v in usage(values)]
    lineage = {2: 'Sciurus', 4: 'Rodentia', 5: 'Mammalia', 6: 'Chordata'}
    if same:
        lineage[3] = 'Sciuridae'
    return compare(1, 'Sciurus griseus', lineage, {'ord1818'} if authors is None else authors,
                   [row] * (2 if ambiguous else 1), {2144})


assert verify() and verify({60: b''}) and verify({62: b''})
assert not verify(same=True) and not verify(ambiguous=True)
assert not verify(authors=set()) and not verify(authors={'ord1818', 'ord1820'})
for invalid in [{0: b'?'}, {3: b'000'}, {6: b'synonym'}, {7: b'Sciurus carolinensis'},
                {8: b'Ord, 1817'}, {8: b'Ord'}, {9: b'variety'}, {10: b'hybrid'}, {13: b'Other'},
                {16: b'colorata'}, {46: b'true'}, {60: b'', 62: b''}, {64: b'Arthropoda'},
                {65: b'Plantae'}]:
    assert not verify(invalid), invalid
verified = list(reviewed())
assert len(verified) >= 827
assert all(tid not in {1031279, 3369954, 3369955} for tid, *_ in verified)
print('Verified', len(verified), 'checklist records with different or missing families')


# Reciprocal names require an explicit synonym on each side. Shared family,
# a name with similar spelling or an old name filed under a different ID
# can never establish identity.
from checklist_pairs import identity, MutualNames

def mutual(*, current=None, alternate=None, multiple=False, extra=False, authors=None):
    accepted = usage({9: b'species', **(alternate or {})})
    alias_of = usage({0: b'4VNA', 4: b'4VNDB', 6: b'synonym', 7: latin.encode(),
                      13: b'Hesperosciurus', 9: b'species', **(current or {})})
    rows = {latin: [[field.decode() for field in alias_of]],
            alias: [[field.decode() for field in accepted]] * (1 + multiple)}
    if extra:
        rows['Sciurus example'] = rows[alias]
    return identity(taxon, latin, {alias, 'Sciurus example'}, rows, authors or {}, {2144}, data['KINGDOMS'])


# Supply a properly flagged accepted row. Untyped, competing and obsolete
# entries all fail, including another usage with identical spelling.
assert not mutual()
def verified_pair(**kwargs):
    kwargs['alternate'] = {6: b'accepted', **kwargs.get('alternate', {})}
    return mutual(**kwargs)


assert verified_pair()[:5] == (taxon, latin, '4VNDB', alias, 'Sciuridae')
for bad in [{6: b'accepted'}, {6: b'misapplied'}, {4: b'4VNDY'}, {0: b'4VNDB'}, {3: b'1234'},
            {57: b'Muridae'}, {65: b'Plantae'}, {7: b'Sciurus griseus'}, {10: b'hybrid'},
            {16: b'variant'}, {46: b'true'}, {8: b''}, {9: b'genus'}]:
    assert not verified_pair(current=bad), bad
    if 6 not in bad and 4 not in bad and 0 not in bad and 7 not in bad:
        assert not verified_pair(alternate=bad), bad
assert not verified_pair(extra=True)
assert not verified_pair(multiple=True)
assert not verified_pair(authors={(taxon, latin): {'ord1817'}})
assert not verified_pair(authors={(taxon, alias): {'ord1819'}})
assert not verified_pair(alternate={8: b'L.'}, authors={(taxon, alias): {'ord1818'}})
assert verified_pair(alternate={8: b'Ord'}, authors={(taxon, alias): {'ord1818'}})
assert len(MutualNames().pairs) >= 2369
print('Verified reciprocal checklist identity and conflicting source exclusions')
