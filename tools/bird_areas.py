"""Map IOC v15.2 text to reporting areas without guessing a country.

Areas with a BR- code are manual reference points for geographic names.
They are not observations or estimates of a population's center of gravity.
See https://www.worldbirdnames.org/new/ioc-lists/range-terminology/
"""
from collections import defaultdict
import re
import xml.etree.ElementTree as ET
import zipfile

GENERAL = {
    'NA': ('North America', -100, 45), 'MA': ('Middle America', -93, 17),
    'SA': ('South America', -60, -12), 'AF': ('Africa', 18, 2),
    'PAL': ('Palearctic', 74, 52), 'OR': ('South and Southeast Asia', 100, 13),
    'AU': ('Australasia', 143, -17), 'PO': ('Pacific Ocean', -163, 0),
    'AO': ('Atlantic Ocean', -32, 9), 'IO': ('Indian Ocean', 76, -20),
    'AN': ('Antarctica', 40, -80), 'SO': ('Southern Ocean', 18, -64)
}
# Named regions, mountain chains and island groups not included in Natural Earth.
# Format: display label, longitude, latitude, optional other checklist spellings.
PLACES = [
    ('Amazon basin', -63, -4, 'Amazonia'), ('Andes', -73, -14),
    ('Atlantic Forest', -45, -22), ('Patagonia', -69, -47), ('Chaco', -61, -23),
    ('Yucatán Peninsula', -89, 19, 'Yucatan Pen.', 'Yucatán Pen.'),
    ('Hispaniola', -71.5, 19), ('Caribbean', -73, 17), ('Greater Antilles', -76, 19),
    ('Lesser Antilles', -61.4, 15), ('Siberia', 104, 62),
    ('Europe', 15, 51), ('Asia', 91, 41), ('Eurasia', 60, 50),
    ('Sahara', 12, 24), ('Sahel', 3, 14), ('Horn of Africa', 44, 8),
    ('Congo Basin', 21, 0), ('Gulf of Guinea', 3, 2), ('East Africa', 37, -1),
    ('Himalayas', 85, 28, 'Himalaya'), ('Western Ghats', 75, 13),
    ('Malay Peninsula', 102, 5, 'Malay Pen.'), ('Indochina', 105, 16),
    ('Sundas', 114, -3), ('Greater Sundas', 112, -1), ('Lesser Sundas', 120, -8.5),
    ('Maluku', 128, -2, 'Moluccas'), ('Halmahera', 128, 0.7), ('Seram', 129.4, -3.1),
    ('Bali', 115.1, -8.4), ('Flores', 121, -8.6), ('Lombok', 116.3, -8.6),
    ('Timor', 125, -9), ('Sumba', 119.9, -9.7), ('Sumbawa', 118, -8.6),
    ('Sula Islands', 125, -1.9, 'Sula Is.', 'Sula Arch.'), ('Taliabu', 124.7, -1.8),
    ('Luzon', 121, 16), ('Mindanao', 125, 7.8), ('Mindoro', 121, 12.9),
    ('Palawan', 118.5, 9.7), ('Visayas', 123, 11),
    ('Cebu', 123.8, 10.4), ('Negros', 123, 10), ('Panay', 122.5, 11.2),
    ('New Britain', 150.5, -5.7), ('New Ireland', 152.7, -3.7),
    ('Bougainville', 155.4, -6.2), ('Guadalcanal', 159.9, -9.7),
    ('Solomon Archipelago', 159, -8, 'Solomon Is.', 'Solomons'), ('Aru Islands', 134.5, -6.1, 'Aru Is.'),
    ('Polynesia', -155, -16), ('Melanesia', 166, -15), ('Micronesia region', 150, 8, 'Micronesia'),
    ('Marianas', 145.6, 16, 'Mariana Is.'), ('Society Islands', -150.5, -17, 'Society Is.'),
    ('Marquesas Islands', -139.4, -9, 'Marquesas Is.'), ('Tuamotu Archipelago', -143, -17, 'Tuamotu Is.'),
    ('Arctic Ocean', 0, 84), ('Southern Africa', 25, -26),
    ('South Georgia Island', -36.8, -54.3, 'South Georgia'), ('Falkland Islands', -59.2, -51.7, 'Falkland Is.')
]
ALIAS = {
    'USA': 'united states of america', 'U.S.A.': 'united states of america',
    'US': 'united states of america', 'UK': 'united kingdom',
    'Britain': 'united kingdom', 'England': 'united kingdom', 'Scotland': 'united kingdom',
    'C America': 'middle america', 'Central America': 'middle america',
    'N America': 'north america', 'S America': 'south america',
    'Russian Far East': 'russia', 'Hawaiian Islands': 'hawaii', 'Hawaiian Is.': 'hawaii',
    'Galapagos': 'galápagos', 'Sumatra': 'sumatera', 'Java': 'jawa',
    'DR Congo': 'democratic republic of the congo', 'DRC': 'democratic republic of the congo',
    'Burma': 'myanmar', 'Tahiti': 'society islands'
}


def bird_areas(regions, countries):
    # Existing region indices also occur in island routes and other data.
    # Only append. Never renumber existing polygons to make room for new labels.
    by_name = {r[0].lower(): i for i, r in enumerate(regions)}
    by_name.update({s.lower(): i for s, i in countries.items() if len(s) >= 4})
    by_name.pop('georgia', None)  # country or US state
    by_name.pop('congo', None)    # basin or either country
    by_name.pop('victoria', None)
    general = {}
    for code, (name, x, y) in GENERAL.items():
        general[code] = len(regions)
        by_name[name.lower()] = len(regions)
        regions.append([name, x, y, 'BR-' + code])
    for name, x, y, *others in PLACES:
        i = by_name.get(name.lower())
        if i is None:
            i = len(regions)
            regions.append([name, x, y, 'BR-' + str(i)])
            by_name[name.lower()] = i
        for term in others:
            by_name[term.lower()] = i
    for name, target in ALIAS.items():
        if target in by_name:
            by_name[name.lower()] = by_name[target]
    keys = (s for s in by_name if len(s) >= 4 or s.upper() in ALIAS)
    pattern = re.compile(r'(?<!\w)(' + '|'.join(re.escape(s) for s in sorted(keys, key=lambda s: (-len(s), s))) + r')(?!\w)', re.I)

    def resolve(value):
        general_text, separator, detail = value.partition(':')
        codes = [k.strip() for k in general_text.split(',') if k.strip() in general] if separator else []
        if not separator:
            detail = value
        # Avoid reporting negative qualifiers or off-island reference points.
        detail = re.split(r'\b(?:except|excluding|formerly|extirpated|extinct|migrates?|nonbreeding)\b',
                          detail, flags=re.I)[0]
        detail = re.sub(r'\([^)]*\)', ' ', detail)
        found = []
        for match in pattern.finditer(detail):
            name = match.group(0)
            if name.lower() in ('us', 'uk', 'drc') and not name.isupper():
                continue
            if re.search(r'\b(?:off|[acensw]{1,3} of|north of|east of|south of|west of)\s*$',
                         detail[:match.start()], re.I):
                continue
            # Short island names can be ambiguous on different continents.
            if name.lower() in ('flores', 'timor', 'bali', 'negros', 'panay') and not {'OR', 'AU'} & set(codes):
                continue
            ix = by_name[name.lower()]
            if ix not in found:
                found.append(ix)
        # A code is evidence only for the labelled region, never a country
        # within it. A worldwide record with no named places needs another source.
        return found[:18] or [general[code] for code in codes]

    return resolve


def ioc_species(filename):
    """Read names, families, breeding areas and the separate status column."""
    NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    with zipfile.ZipFile(filename) as z:
        ss=[]
        if 'xl/sharedStrings.xml' in z.namelist():
            root=ET.fromstring(z.read('xl/sharedStrings.xml'))
            for si in root.findall('m:si',NS):
                ss.append(''.join(t.text or '' for t in si.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t')))
        cur_fam=''
        for _,el in ET.iterparse(z.open('xl/worksheets/sheet1.xml'),events=('end',)):
            if el.tag=='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}row':
                # Sparse worksheet rows omit unused cells. Column A, for
                # example, exists in only a subset of the species records.
                vals=defaultdict(str)
                for cell in el.findall('m:c',NS):
                    col=cell.attrib['r'].rstrip('0123456789')
                    t=cell.attrib.get('t');v=cell.find('m:v',NS)
                    if v is not None and v.text:
                        vals[col]=ss[int(v.text)] if t=='s' else v.text
                el.clear()
                rk=vals['E'].strip()
                if rk=='Family':cur_fam=vals['H'].replace('Family ','').strip()
                elif rk=='Species':
                    sci=vals['H'].strip()
                    br=vals['J'].strip()
                    if len(sci.split())==2 and br:
                        yield sci,cur_fam,br,vals['F'].strip()
