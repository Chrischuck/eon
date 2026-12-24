"""Shared geographic references for public locality records."""
import json
import math
from pathlib import Path

ALIASES = {
    'USA': 'United States of America', 'United States': 'United States of America',
    'China': "People's Republic of China", 'Viet Nam': 'Vietnam', 'Bahamas': 'The Bahamas',
    'Czechia': 'Czech Republic', 'Gambia': 'The Gambia', 'Micronesia': 'Federated States of Micronesia',
    'Cote d\'Ivoire': 'Ivory Coast', 'Côte d\'Ivoire': 'Ivory Coast', 'Swaziland': 'Eswatini',
    'Viet-Nam': 'Vietnam', 'Macedonia': 'North Macedonia', 'Republic of Korea': 'South Korea',
    'Democratic Republic of Congo': 'Democratic Republic of the Congo', 'Zaire': 'Democratic Republic of the Congo',
    'Türkiye': 'Turkey', 'Timor-Leste': 'East Timor',
    'Sao Tome and Principe': 'São Tomé and Príncipe', 'Cape Verde Islands': 'Cape Verde',
    'Russian Federation': 'Russia', 'Falkland Islands (Islas Malvinas)': 'Falkland Islands',
    'Virgin Islands, U.S.': 'United States Virgin Islands', 'Macao': 'Macau',
    'Burma': 'Myanmar', 'UK': 'United Kingdom', 'Iran (Islamic Republic of)': 'Iran',
    'South Georgia and the South Sandwich': 'South Georgia and the South Sandwich Islands',
    'Turkiye': 'Turkey', 'State of Palestine': 'Palestine',
    'Aland': 'Åland', 'Cabo Verde': 'Cape Verde',
    'South Georgia and South Sandwich Islands': 'South Georgia and the South Sandwich Islands',
    'French Southern Territories': 'French Southern and Antarctic Lands',
    'Kerguelen Archipelago': 'Kerguelen', 'USA Arctic Ocean': 'Arctic Ocean',
    'Curacao': 'Curaçao', 'Reunion': 'Réunion', 'Christmas Island': 'Christmas I.'
}


def cell(lat, lon):
    """One-degree map cell. Pin neither precise collection sites nor (0,0)."""
    try:
        x, y = float(lon), float(lat)
        if -180 <= x < 180 and -90 <= y < 90 and max(abs(x), abs(y)) >= 1:
            return 1 + math.floor(x + 180) + 360 * math.floor(y + 90)
    except ValueError:
        pass
    return 0


def areas():
    regions = json.loads(Path('regions.js').read_text().split('=', 1)[1].strip()[:-1])
    lookup = {r[0]: i for i, r in enumerate(regions) if i >= 369}
    for i, (name, *_rest) in enumerate(regions):
        if name in {'Korea', 'Netherlands Antilles', 'Réunion', 'Christmas I.', 'Svalbard', 'Borneo', 'French Guiana', 'Kerguelen'}:
            lookup[name] = i
    extra = json.loads(Path('assets/geography/areas.json').read_text())
    lookup.update({k: lookup[v] for k, v in ALIASES.items()})
    return lookup, extra
