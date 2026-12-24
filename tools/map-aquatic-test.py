"""Verify conservative name matches against the offline catalog."""
from io import StringIO
from tempfile import TemporaryDirectory
from pathlib import Path

import journey_catalog as c
import aquatic_names as a

c.load()
taxon, latin, code = 270556, 'Hemiodopsis gracilis', 13113
alias, family, author = 'Hemiodus gracilis', 'Hemiodontidae', 'Günther, 1864'
record = (code, family, author, True)
refs = {alias: [record]}


def entry(tid, text, kind):
    return f'{tid}\t|\t{text}\t|\t\t|\t{kind}\t|\n'


lines = (entry(taxon, latin, 'scientific name') +
         entry(taxon, alias, 'synonym') +
         entry(taxon, alias + ' Gunther, 1864', 'authority'))
expected = [(taxon, latin, code, alias, family, author)]
assert list(a.from_dump(StringIO(lines), refs)) == expected
assert not a.eligible(taxon, latin, -code, family)
assert not a.eligible(taxon, alias, code, family)
assert not a.eligible(taxon, latin, code, 'Characidae')
assert not a.eligible(9606, 'Homo sapiens', code, 'Hominidae')
for changed in [
        lines.replace('synonym', 'includes'),
        lines.replace('synonym', 'misspelling'),
        lines.replace('Gunther, 1864', 'Gunther, 1865'),
        lines.replace('Gunther', 'Smith'),
        lines.replace(latin, 'Hemiodopsis other'),
        lines + entry(51182, alias, 'scientific name'),
        lines + entry(taxon, alias + ' Smith, 1864', 'authority')]:
    assert not list(a.from_dump(StringIO(changed), refs))
for wrong in [
        {alias: [record, record]},
        {alias: [(code, family, author, False)]},
        {alias: [record], latin: [record]},
        {alias: [(code, family, '', True)]},
        {alias: [(code, 'Characidae', author, True)]}]:
    assert not list(a.from_dump(StringIO(lines), wrong))

with TemporaryDirectory() as tmp:
    row = '\t'.join(map(str, expected[0])) + '\n'
    path = Path(tmp) / 'proof.tsv'
    path.write_text(row)
    assert a.load_names(refs, path) == {code: (taxon, alias)}
    for bad in [row + row, row.replace(author, 'Unknown, 1864'), row.replace(alias, latin)]:
        path.write_text(bad)
        try:
            a.load_names(refs, path)
        except ValueError:
            pass
        else:
            raise AssertionError('Accepted a conflicting name')
print('Verified NCBI synonyms, dates, homonyms, status, taxonomy and record ownership')
