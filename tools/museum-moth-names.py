"""Join an offline UKMoths systematic list to reviewed British Entomology plates.

Use only single, exact binomials. The catalogue and source volume stay the
authority for the plate. A common name is a search aid, never a range claim.
"""
from argparse import ArgumentParser
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
import re


class SpeciesLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.names = defaultdict(set)
        self.fields = {}
        self.field = self.url = ''

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.fields = {}
            self.url = dict(attrs).get('href') or ''
            self.field = ''
        if self.url and tag in ('em', 'strong'):
            self.field = tag
            self.fields.setdefault(tag, []).append('')

    def handle_data(self, data):
        if self.field:
            self.fields[self.field][-1] += data

    def handle_endtag(self, tag):
        if tag == self.field:
            self.field = ''
        if tag != 'a':
            return
        latin, common = (self.fields.get(k, []) for k in ('em', 'strong'))
        if len(latin) == len(common) == 1:
            species = latin[0].strip()
            name = ' '.join(common[0].split())
            if (re.fullmatch('[A-Z][a-z]+ [a-z-]+', species)
                    and re.fullmatch("[A-Z][A-Za-z '’.-]{1,79}", name)
                    and self.url == '/species/' + species.lower().replace(' ', '-') + '/'):
                self.names[species].add(name)
        self.field = self.url = ''


def extract(text, ledger):
    guide = SpeciesLinks()
    guide.feed(text)
    guide.close()
    for line in ledger.splitlines():
        taxon, _, latin, *_ = line.split('\t')
        names = guide.names[latin]
        if len(names) == 1:
            yield '\t'.join((taxon, latin, next(iter(names))))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('systematic_list', type=Path)
    args = parser.parse_args()
    ledger = '\n'.join(Path(__file__).with_name(file).read_text(encoding='utf-8').rstrip('\r\n')
                       for file in ('curtis-reviewed.tsv', 'wings-reviewed.tsv'))
    for row in extract(args.systematic_list.read_text(encoding='utf-8'), ledger):
        print(row)
