"""Check ambiguous geographic inputs without the upstream archives."""
from io import StringIO
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory

import journey_catalog as c
from aquatic_names import from_dump
from checklist_names import ChecklistNames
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
