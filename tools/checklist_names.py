"""Link Catalogue of Life distributions through unambiguous NCBI synonyms.

The NCBI dump is only needed when regenerating the small review table.
A normal rebuild validates every link against the local catalog and the
pinned CoL release while matching primary names.
"""
import csv
from pathlib import Path
import re

import journey_catalog as c
from aquatic_names import BINOMIAL, authority, export_names


NAMES = Path('assets/geography/checklist-names.tsv')


def candidates(dump):
    """Bound the CoL join by names with a potential species-level link."""
    names = set()
    with dump.open('rb') as f:
        for line in f:
            if not line.endswith(b'\t|\tsynonym\t|\n'):
                continue
            key, raw, _, _ = line.split(b'\t|\t')
            tid = int(key)
            if tid < len(c.ranks) and c.ranks[tid] == 1:
                name = raw.decode()
                if BINOMIAL.fullmatch(name) and BINOMIAL.fullmatch(c.name(tid)):
                    names.update((raw, c.name(tid).encode()))
    return names


def reviewed_names(source):
    with source.open(encoding='utf-8', newline='') as f:
        for key, current, code, other, family, author in csv.reader(f, delimiter='\t'):
            yield int(key), current, code, other, family, author


class ChecklistNames:
    def __init__(self, kingdoms, sources, *, dump=None, source=NAMES):
        self.kingdoms = kingdoms
        self.sources = set(sources) | {0}
        self.dump = dump
        self.source = source
        self.names = (candidates(dump) if dump else
                      {s.encode() for _, cur, _, other, _, _ in reviewed_names(source)
                       for s in (cur, other)})
        self.refs = {}
        self.realms = {}
        self.contested = set()

    def observe(self, row, name):
        """Count even ineligible accepted usages as competing names."""
        if name not in self.names:
            return
        code, family, writer = row[0].decode(), row[57].decode(), row[8].decode()
        allowed = (not row[10] and not row[16] and row[46] in (b'', b'false')
                   and row[7] in (name, row[13] + b' (' + row[14] + b') ' + row[15])
                   and bool(re.fullmatch('[A-Z0-9]{2,12}', code))
                   and int(row[3] or 0) in self.sources)
        if code in self.realms:
            self.contested.add(code)
        self.realms[code] = row[65]
        self.refs.setdefault(name.decode(), []).append((code, family, writer, allowed))

    def eligible(self, tid, current, code, family):
        if not (1 < tid < len(c.ranks) and c.ranks[tid] == 1 and BINOMIAL.fullmatch(current)
                and c.name(tid) == current and family and code not in self.contested):
            return False
        path = c.ancestors(tid)
        return ([c.name(k) for k in path if c.ranks[k] == 3] == [family]
                and [self.kingdoms[k] for k in path if k in self.kingdoms] == [self.realms[code]])

    def links(self, direct):
        """Never displace the regular match, including alternate uses of an ID."""
        if self.dump:
            export_names(self.dump, self.refs, self.source, accept=self.eligible)
        result, seen = {}, set(direct.values())
        for tid, current, code, other, family, writer in reviewed_names(self.source):
            if (tid in seen or code.encode() in direct or code in result or current in self.refs
                    or not BINOMIAL.fullmatch(other) or not authority(writer)
                    or self.refs.get(other) != [(code, family, writer, True)]
                    or not self.eligible(tid, current, code, family)):
                raise ValueError(f'Conflicting checklist identity for {tid} or {code}')
            result[code] = (tid, other)
            seen.add(tid)
        return result
