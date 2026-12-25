"""Build the offline map. Runtime lookups need only the public, packed result.

One shard holds the ID membership bits. For a record with no direct evidence
the browser can then find the nearest supported ancestor in its existing WASM
lineage, without loading a table per ancestor or copying a locality to every
relative. All context records identify the species that supplied each point.
"""
import argparse
import base64
import csv
from collections import Counter, defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import re

import journey_catalog as c
import fish_history
import plant_history
import plant_regions
import collection_places
from checklist_regions import bioregions, subdivisions
from map_inventories import inventories

ASSETS = Path('assets/geography')
BINS = 1024
RANKS = {2: 'genus', 3: 'family', 4: 'order', 5: 'class', 6: 'phylum', 7: 'kingdom',
         8: 'domain', 10: 'clade'}


def dump(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode()


def identity(tid, latin):
    assert c.ranks[tid] == 1 and c.name(tid) == latin and 131567 in c.ancestors(tid), (tid, latin)


def checklist(records, bird_file):
    """Review areas by hand. Accept a changed name only with a validated crosswalk."""
    names = {}
    for row in csv.reader(Path('assets/museum/album-names.tsv').open(), delimiter='\t'):
        if row[0] == 'bird':
            names[(row[1], row[2])] = (row[3], None)
    for row in csv.reader(Path('assets/museum/bird-names.tsv').open(), delimiter='\t'):
        names[(row[0], row[1])] = (row[2], row[3])
    birds = {}
    if bird_file:
        data = json.loads(bird_file.read_text())
        assert data['taxonomy'] == 'AviList v2026'
        birds = {item['scientificName']: item for item in data['species']}
    for row in csv.reader((ASSETS / 'bird-areas.tsv').open(), delimiter='\t', quoting=csv.QUOTE_NONE):
        key, name, accepted, avibase, place, anchors = row
        tid = int(key)
        identity(tid, name)
        assert tid not in records and 8782 in c.ancestors(tid) and place
        assert re.fullmatch('avibase-[0-9A-F]{8}', avibase)
        if name != accepted:
            target, source = names[key, name]
            assert target == accepted and source in (None, avibase)
        if bird_file:
            assert birds[accepted]['ids']['avibase'] == avibase and birds[accepted]['range']['text']
        sites = json.loads(anchors)
        assert sites and all(-180 <= x <= 180 and -90 <= y <= 90 and label for x, y, label in sites)
        records[tid] = dump(['checklist', place, accepted, avibase, sites])


def curated(records, bird_file):
    checklist(records, bird_file)
    individual = json.loads((ASSETS / 'studies.json').read_text())
    for item in [*individual, *fish_history.studies()]:
        tid = item['id']
        identity(tid, item['latin'])
        assert tid not in records and item['place'] and item['description'] and item['sites']
        assert item.get('status') in (None, 'EW', 'EX', 'CR(PE)', 'historical', 'recovery', 'region')
        for title, url in item['sources']:
            assert title and url.startswith('https://') and not re.search(r'[\s<>"\\]', url)
        for x, y, label, ref in item['sites']:
            assert -180 <= x <= 180 and -90 <= y <= 90 and label and 0 <= ref < len(item['sources'])
        records[tid] = dump(['study', item['place'], item['description'], item['sources'],
                             item['sites'], item.get('status')])
    for group, branch in (('birds', 8782), ('mammals', 40674)):
        with (ASSETS / f'former-{group}.tsv').open() as stream:
            for key, latin, ref, raw in csv.reader(stream, delimiter='\t', quoting=csv.QUOTE_NONE):
                tid, sites = int(key), json.loads(raw)
                identity(tid, latin)
                assert tid not in records and branch in c.ancestors(tid)
                assert (ref in ('ioc', 'avilist') if branch == 8782 else re.fullmatch(r'1\d{6}', ref))
                assert sites and all(-180 <= x <= 180 and -90 <= y <= 90 and label for x, y, label in sites)
                records[tid] = dump(['past', ref, sites])
    samples = defaultdict(list)
    seen = set()
    for row in csv.reader((ASSETS / 'specimens.tsv').open(), delimiter='\t'):
        taxon, name, lon, lat, country, year, museum, key, dataset = row
        tid, x, y = int(taxon), float(lon), float(lat)
        identity(tid, name)
        assert tid not in records and key not in seen and re.fullmatch(r'[1-9][0-9]+', key)
        assert re.fullmatch(r'[0-9a-f-]{36}', dataset) and re.fullmatch('[A-Z]{2}', country)
        assert -180 <= x <= 180 and -90 <= y <= 90 and not (x*2 % 1 or y*2 % 1)
        assert 1800 <= int(year) <= 2026 and museum
        seen.add(key)
        samples[tid].append([x, y, country, int(year), museum, int(key), dataset])
    for tid, points in samples.items():
        assert 1 <= len(points) <= 6
        records[tid] = dump(['voucher', points])
    print('Published records', len(records), 'including', len(seen), 'museum vouchers', flush=True)


def regional_records():
    table = json.loads(Path('range-index.js').read_text().split('=', 1)[1].strip()[:-1])
    result = {}
    for part in table:
        for key, rec in json.loads(gzip.decompress(base64.b64decode(part))).items():
            source, _, home, away, *_ = rec
            result[int(key)] = dump(['area', source, (home or away)[0]])
    return result


def modern_studies(records):
    """Collect independent data for living species with curated regions.

    Keep historical and reintroduced populations in place so they cannot
    acquire an alternate modern map from a sampled locality.
    """
    keys = [tid for tid, row in records.items()
            if row.startswith(b'["study"') and json.loads(row)[5] in (None, 'region')]
    return {tid: records.pop(tid) for tid in keys}


def restore_studies(records, studies, additional):
    # Keep this evidence separate until outlines and waters are resolved.
    # Comparisons are flat, so the visitor can switch directly to any view.
    checklists = {}
    for tid, study in studies.items():
        earlier = records.get(tid)
        other = additional.pop(tid, None)
        # A checklist can take precedence over an archive with only
        # country-level records. Preserve both sources in either order.
        samples = (b'["grid"', b'["archive"')
        if earlier and other:
            if earlier.startswith(b'["catalogue"') and other.startswith(samples):
                earlier, other = other, earlier
            if earlier.startswith(samples) and other.startswith(b'["catalogue"'):
                checklists[tid] = other
        if earlier and earlier.startswith((b'["grid"', b'["archive"', b'["catalogue"', b'["ocean"')):
            additional[tid] = earlier
        records[tid] = study
    return checklists


def gridded(folder, records, areas, preview):
    import numpy as np
    with np.load(folder/'cube/samples.npz', allow_pickle=False) as raw:
        progress = int(raw['processed'])
        if progress != 1737 and not preview:
            raise ValueError(f'Incomplete data cube ({progress}/1737). Use --preview only for local testing.')
        usable = (raw['lowest'] == raw['highest']) & (raw['ids'] > 0)
        rows = zip(raw['ids'][usable].tolist(), raw['lowest'][usable].tolist(), raw['scores'][usable])
        for tid, key, samples in rows:
            # Supplement broad IOC breeding areas with reported occurrences.
            # Preserve the checklist separately so both remain inspectable.
            if tid in records or (tid in areas and not areas[tid].startswith(b'["area","ioc"')):
                continue
            points = sorted((v for v in samples.tolist() if v), reverse=True)
            if points:
                records[tid] = dump(['grid', key, points])
        print('Unique species from cube', int(np.sum(usable)), 'batches', progress, flush=True)
    return progress


def archive_records(folder, records, areas, preview):
    files = ['insdc'] + ['ena-' + name for name in (
        'archaea', 'botany', 'invertebrates', 'vertebrates', 'bacteria')]
    for name in files:
        filename = folder / (name + '.tsv.gz')
        if not filename.is_file() and preview:
            continue
        before = len(records)
        with gzip.open(filename, 'rb') as f:
            for line in f:
                key, sample = line.rstrip().split(b'\t')
                tid = int(key)
                if tid not in records and tid not in areas:
                    assert c.ranks[tid] == 1 and sample.startswith(b'[[')
                    records[tid] = b'["archive",' + sample + b']'
        print(name, len(records) - before, 'new matches', flush=True)


def catalogues(folder, records, areas, preview, additional):
    """Use literature distributions ahead of sample localities.

    Type localities and barcode clusters only fill gaps. For these sources
    never displace an exact NCBI sample or an attributed distribution.
    """
    credits, used, synonyms = {}, set(), {}
    for source in ('col', 'ants', 'clusters', 'ocean', 'materials'):
        file = folder / (source + '.tsv.gz')
        if not file.exists() and preview:
            continue
        if source == 'col':
            credits = json.loads((folder / 'col-sources.json').read_text())
        counts = Counter()
        with gzip.open(file, 'rb') as f:
            for line in f:
                key, raw = line.rstrip().split(b'\t')
                tid = int(key)
                row = json.loads(raw)
                assert c.ranks[tid] == 1
                if tid in areas:
                    continue
                new = tid not in records
                better = row[0] == 'ants' or row[0] == 'catalogue' and row[2][0][1] != 3
                prior = records.get(tid, b'')
                if row[0] == 'catalogue':
                    used.update(str(ref) for _, _, ref in row[2] if ref)
                    if isinstance(row[1], list):
                        assert row[1][1] == tid and row[1][2] != c.name(tid) and tid not in synonyms
                        synonyms[tid] = raw
                        continue
                    if prior.startswith(b'["grid"') or (not better and prior.startswith(b'["archive"')):
                        additional[tid] = raw
                    elif prior.startswith(b'["archive"'):
                        additional[tid] = prior
                if not new and not (better and prior.startswith(b'["archive"')):
                    if prior.startswith(b'["catalogue"') and row[0] in ('material', 'ocean'):
                        assert c.name(tid) == row[1] if row[0] == 'material' else source == 'ocean'
                        additional.setdefault(tid, raw)
                    continue
                if row[0] == 'catalogue':
                    assert source == 'col'
                elif row[0] == 'ocean':
                    assert source == 'ocean' and row[1] and row[2] and new
                elif row[0] == 'ants':
                    assert 36668 in c.ancestors(tid)
                elif source == 'materials':
                    assert new and row[0] in ('material', 'tagged')
                    assert c.name(tid) == row[1] and 33208 in c.ancestors(tid)
                    assert (' sp. ' in row[1]) == (row[0] == 'tagged')
                else:
                    assert row[0] == 'cluster' and c.name(tid).endswith(' ' + row[1])
                records[tid] = raw
                counts['new' if new else 'upgraded'] += 1
        print(source, dict(counts), flush=True)
    return {key: credits[key] for key in sorted(used)}, synonyms


def marine_supplement(folder, records, areas, credits, preview):
    """Only fill gaps after direct studies, checklists and native waters."""
    path = folder / 'ocean-extra.tsv.gz'
    if preview and not path.is_file():
        return {}
    import marine_names
    reviewed = marine_names.read_names()
    exceptions = {}
    with (ASSETS / 'sea-review.tsv').open(encoding='utf-8') as f:
        for key, latin, excluded, note, link in csv.reader(f, delimiter='\t'):
            tid = int(key)
            assert reviewed[tid][1] == latin and reviewed[tid][4] == 'registry'
            assert tid not in exceptions and note and link.startswith('https://')
            exceptions[tid] = (set(map(int, excluded.split(','))), note, link)
    sources = json.loads((ASSETS / 'sea-credits.json').read_text())
    counts = Counter()
    with gzip.open(path, 'rb') as stream:
        for line in stream:
            key, raw = line.rstrip().split(b'\t')
            tid = int(key)
            _, latin, aphia, name, method, _, code, source, _ = reviewed.pop(tid)
            kind, ref, cells = json.loads(raw)
            assert kind == 'ocean' and ref == aphia and cells
            if tid in records or tid in areas:
                continue
            if source:
                label = sources[str(source)]
                assert credits.setdefault(str(source), label) == label
                ref = [aphia, tid, name if name != latin else None, code, source]
            if tid in exceptions:
                excluded, note, link = exceptions[tid]
                assert excluded < {code % 65536 for code in cells}
                cells = [code for code in cells if code % 65536 not in excluded]
                ref.extend((note, link))
            records[tid] = dump(['ocean', ref, cells])
            counts['synonym' if latin != name else method] += 1
    assert not reviewed
    print('Extra marine records', dict(counts), flush=True)
    return dict(counts)


def classified_records(records, areas, credits):
    """Apply the author-verified table only to uncovered animal species."""
    import checklist_authors as authors
    for key, row in json.loads(authors.SOURCES.read_text()).items():
        assert credits.setdefault(key, row) == row
    counts = Counter()
    for tid, ref, points in authors.reviewed():
        assert tid not in records and tid not in areas, ('Review overlapping source', tid)
        records[tid] = dump(['catalogue', ref, points])
        counts['type' if points[0][1] == 3 else 'distribution'] += 1
    return dict(counts)


def checklist_synonyms(synonyms, records, additional):
    """Apply only after direct evidence, preserving the opening map and its focus."""
    counts = Counter()
    for tid, raw in synonyms.items():
        if tid not in records:
            records[tid] = raw
            counts['primary'] += 1
        elif tid not in additional and records[tid].startswith((
                b'["grid"', b'["archive"', b'["ocean"', b'["gard"', b'["basin"')):
            additional[tid] = raw
            counts['alternate'] += 1
    print('Checklist records under synonyms', dict(counts), flush=True)
    return dict(counts)


def distribution_maps(folder, records, areas, preview):
    """Prefer mapped ranges to individual samples, preserving both layers.

    For cited field studies and vouchers put the dataset second. Never
    override a historic range or describe a reintroduction as native.
    """
    for source in ('gard', 'basin'):
        file = folder / (source + '.tsv.gz')
        if not file.exists() and preview:
            continue
        counts = Counter()
        with gzip.open(file, 'rb') as f:
            for line in f:
                key, data = line.rstrip().split(b'\t')
                tid, row = int(key), json.loads(data)
                assert row[0] == source and c.ranks[tid] == 1
                ancestors = c.ancestors(tid)
                if source == 'gard':
                    assert 8457 in ancestors and 8782 not in ancestors
                else:
                    assert set(ancestors).intersection({7898, 7777, 7878, 7745})
                if tid in areas and not areas[tid].startswith(b'["area","vert"'):
                    continue
                if tid in records:
                    previous = json.loads(records[tid])
                    if previous[0] == 'voucher' or (
                            previous[0] == 'study' and previous[5] in (None, 'region')):
                        previous.append(row)
                        row = previous
                        counts['secondary'] += 1
                    elif previous[0] in ('grid', 'archive', 'catalogue', 'ocean', 'material'):
                        row.append(previous)
                        counts['both'] += 1
                    else:
                        continue
                else:
                    counts['new'] += 1
                records[tid] = dump(row)
        print(source, dict(counts), flush=True)


def aquatic_maps(folder, records, areas, preview):
    """Give occurrence reports a second view of the published native waters.

    The original camera target stays unchanged for existing records.
    Never displace a published outline, a river basin or a curated study.
    """
    file = folder / 'aquatic.tsv.gz'
    if not file.exists() and preview:
        return {}, {}, {}
    directory = json.loads((folder / 'offshore.json').read_text())
    counts, names = Counter(), Counter()
    used = {}
    with gzip.open(file, 'rb') as f:
        for line in f:
            key, data = line.rstrip().split(b'\t')
            tid = int(key)
            if tid in areas:
                continue
            earlier = records.get(tid)
            if earlier and not earlier.startswith((b'["grid"', b'["archive"', b'["ocean"', b'["catalogue"')):
                if not earlier.startswith(b'["study"'):
                    continue
                study = json.loads(earlier)
                if len(study) != 6 or study[5] not in (None, 'region'):
                    continue
            row = json.loads(data)
            assert row[0] == 'aquatic' and row[1] and 0 < len(row[2]) <= 12
            assert c.ranks[tid] == 1 and 33208 in c.ancestors(tid)
            for key in row[2]:
                if str(key).startswith('@'):
                    used[key] = directory[key]
            origin = 'fishbase' if row[1] > 0 else 'sealifebase'
            assert len(row) in (3, 4)
            if len(row) == 4:
                assert row[3][0] == tid and row[3][1] != c.name(tid)
                names[origin + ('Alternate' if earlier else 'Primary')] += 1
            if earlier:
                records[tid] = earlier[:-1] + b',' + data + b']'
                counts[origin + 'Alternate'] += 1
            else:
                records[tid] = data
                counts[origin + 'Primary'] += 1
    print('Native waters', dict(counts), flush=True)
    print('Native waters under synonyms', dict(names), flush=True)
    return used, dict(counts), dict(names)


def comparison_layers(records, additional, study_checklists):
    """Keep up to three views on an entry, with one owner per source."""
    widths = {'archive': 2, 'grid': 3, 'catalogue': 3, 'ocean': 3,
              'study': 6, 'gard': 4, 'basin': 4}
    counts = Counter()
    for tid, other in additional.items():
        row = json.loads(records[tid])
        kind = row[0]
        width = widths.get(kind)
        if not width:
            continue
        second = other.split(b'"', 2)[1].decode()
        assert second != kind
        if len(row) > width:
            assert len(row) == width + 1
            middle = row[width][0]
            assert middle not in (kind, second)
        else:
            assert len(row) == width
        records[tid] = records[tid][:-1] + b',' + other + b']'
        counts[f'{kind}/{second}'] += 1
        # A basin, outline or native waters view takes the third slot
        # when present. Otherwise keep the previously available checklist.
        if tid in study_checklists and len(row) == width:
            assert kind == 'study' and second in ('grid', 'archive')
            records[tid] = records[tid][:-1] + b',' + study_checklists[tid] + b']'
            counts['study/catalogue'] += 1
    print('Comparison layers', dict(counts), flush=True)
    return dict(counts)


def reference_links(records, areas):
    for row in csv.reader(Path('assets/museum/synonyms.tsv').open(), delimiter='\t'):
        key, name, target, alternate, source, *disagreement = row
        tid, related = int(key), int(target)
        identity(tid, name)
        identity(related, alternate)
        if tid in records or tid in areas or related not in records:
            continue
        # A linked name may be disputed. Keep its provenance visible and
        # do not offer an alternate layer under the selected name.
        example = json.loads(records[related])
        if example[0] == 'gard':
            example = example[:3] + [[]]
        else:
            length = {'study': 6, 'voucher': 2, 'basin': 4, 'grid': 3, 'archive': 2,
                      'ocean': 3, 'catalogue': 3}.get(example[0], len(example))
            example = example[:length]
        records[tid] = dump(['link', related, alternate, source, example,
                             disagreement[0] if disagreement else None])


def single_record(data):
    """Keep the citation and one recognizable area for each example."""
    row = json.loads(data)
    if row[0] in ('study', 'checklist'):
        row[4] = row[4][:1]
        del row[6:]
    elif row[0] in ('voucher', 'archive', 'ants', 'inventory', 'museum'):
        row[1] = row[1][:1]
        del row[2:]
    elif row[0] == 'gard':
        # Never paint a relative's outline on the selected species.
        row = ['gard', row[1], row[2][:1], []]
    elif row[0] == 'basin':
        row = ['basin', row[1][:1], row[2], row[3]]
    elif row[0] in ('grid', 'cluster', 'catalogue', 'ocean', 'material', 'aquatic'):
        row[2] = row[2][:1]
        if row[0] in ('grid', 'ocean', 'catalogue'):
            del row[3:]
    return row


def match_groups(records, areas):
    # Select up to three named examples for each branch. Always use the
    # closest supported branch even if a broader group has more records.
    examples = {}
    exclude = {9606, 436495, 37349, 9275, 187135, 13266}
    excluded_status = set()
    for tid, data in records.items():
        if data.startswith(b'["tagged"'):
            # A provisional code is meaningful only for that sample.
            exclude.add(tid)
        if data.startswith(b'["museum"') and len(json.loads(data)) > 2:
            # A species-level name check cannot resolve which family
            # should inherit an example. Keep the specimen on its own map.
            exclude.add(tid)
        if data.startswith(b'["past"'):
            excluded_status.add(tid)
        if data.startswith(b'["study"'):
            kind = json.loads(data)[5]
            if kind in ('EW', 'EX', 'CR(PE)', 'historical'):
                excluded_status.add(tid)
            if kind == 'recovery':
                exclude.add(tid)
    exclude |= excluded_status
    binomial = re.compile(r'[A-Z][a-z-]+ [a-z][a-z-]+')
    def provenance(tid):
        if tid in records:
            return records[tid]
        return areas[tid]

    candidates = set(records) | areas.keys()
    # Prefer regional studies and vouchers over raw sampling records.
    def priority(tid):
        row = provenance(tid)
        if row.startswith((b'["study"', b'["checklist"', b'["voucher"')):
            return (0, tid)
        if row.startswith(b'["archive"'):
            return (2, tid)
        if row.startswith(b'["museum"'):
            # Country-level specimens can be examples for a closer group.
            # Keep more precise sources first within the same group.
            return (3, tid)
        return (1, tid)
    for tid in sorted(candidates, key=priority):
        if tid in exclude or not binomial.fullmatch(c.name(tid)):
            continue
        data = provenance(tid)
        if data.startswith((b'["link"', b'["plantName"', b'["area","ioc"')):
            continue
        for ancestor in c.ancestors(tid):
            if c.ranks[ancestor] not in RANKS or ancestor == 131567:
                continue
            group = examples.setdefault(ancestor, [])
            if len(group) < 3:
                group.append(tid)
    # Unnamed species can carry direct ID-matched evidence. They can also
    # support a close group with no named species at all.
    for tid in sorted(candidates):
        if tid in exclude or provenance(tid).startswith((b'["link"', b'["plantName"', b'["area","ioc"')):
            continue
        for ancestor in c.ancestors(tid):
            if c.ranks[ancestor] in RANKS and ancestor != 131567 and ancestor not in examples:
                examples[ancestor] = [tid]

    counts, context, direct_sources = Counter(), Counter(), Counter()
    used = set()
    for tid, rank in enumerate(c.ranks):
        if rank != 1:
            continue
        lineage = c.ancestors(tid)
        if 131567 not in lineage:
            continue
        counts['searchable'] += 1
        if tid in candidates:
            source = provenance(tid).split(b'"', 2)[1].decode()
            if tid in excluded_status:
                counts['historical'] += 1
            elif source == 'cluster':
                counts['clusters'] += 1
            elif source == 'tagged':
                counts['sampleLabels'] += 1
            elif source in ('link', 'plantName'):
                counts['nameLink'] += 1
            else:
                counts['direct'] += 1
                if source == 'area':
                    source = json.loads(areas[tid])[1]
                direct_sources[source] += 1
            continue
        node = next((i for i in lineage if i in examples), None)
        if node is None:
            raise ValueError(f'No map context for {tid} {c.name(tid)}')
        used.add(node)
        counts['relatives'] += 1
        context[RANKS[c.ranks[node]]] += 1
    for node in used:
        donors = [[key, c.name(key), single_record(provenance(key))] for key in examples[node]]
        records[node] = dump(['context', donors])
    return dict(counts=counts, directSources=direct_sources, sharedRank=context,
                supportedBranches=len(used))


MAP_WIDTHS = {'study': 6, 'archive': 2, 'voucher': 2, 'grid': 3, 'ocean': 3,
              'catalogue': 3, 'gard': 4, 'basin': 4}


def type_layers(folder, records, credits, preview):
    """Offer the type country separately, only beside its own distribution."""
    source = folder / 'col-types.json'
    if preview and not source.exists():
        return {}
    publications = json.loads((folder / 'col-sources.json').read_text())
    totals = Counter()
    for key, (code, region, publisher, kind) in json.loads(source.read_text()).items():
        tid = int(key)
        data = records.get(tid)
        if not data or b'["catalogue",' not in data:
            continue
        row = json.loads(data)
        width = MAP_WIDTHS[row[0]]
        distribution, = [layer for layer in (row, *row[width:]) if layer[0] == 'catalogue']
        identity = distribution[1]
        assert (identity[0] if isinstance(identity, list) else identity) == code
        assert distribution[2][0][1] != 3 and len(row) <= width + 2
        assert kind in ('holotype', 'lectotype', 'neotype', 'type')
        if publisher:
            credits[str(publisher)] = publications[str(publisher)]
        row.append(['type', identity, region, publisher, kind])
        records[tid] = dump(row)
        totals[kind] += 1
    print('Separate type countries', dict(totals), flush=True)
    return dict(totals)


def comparison_entries(records):
    """Count each switchable entry once, after all views have been attached."""
    entries, triple, four = Counter(), Counter(), Counter()
    for data in records.values():
        if b',["' not in data:
            continue
        kind = data.split(b'"', 2)[1].decode()
        if kind not in MAP_WIDTHS:
            continue
        extra = json.loads(data)[MAP_WIDTHS[kind]:]
        if extra:
            entries[kind] += 1
        if len(extra) >= 2:
            # A type country belongs to the checklist. Keep it last and
            # separate from a study, a sample series and a distribution.
            assert len(extra) == 2 or (len(extra) == 3 and extra[-1][0] == 'type')
            order = '/'.join([kind, *(view[0] for view in extra)])
            counts = four if len(extra) == 3 else triple
            counts[order] += 1
    return dict(entries), dict(triple), dict(four)


def search_names(records):
    """Index only verified synonyms used in the published map layers."""
    wanted, owners = defaultdict(set), {}
    for table in ('water-names.tsv', 'checklist-names.tsv', 'checklist-pairs.tsv', 'sea-names.tsv'):
        with (ASSETS / table).open(encoding='utf-8') as stream:
            for key, latin, _, alias, *_ in csv.reader(stream, delimiter='\t', quoting=csv.QUOTE_NONE):
                if latin == alias:
                    continue
                tid = int(key)
                if owners.setdefault(alias, tid) != tid:
                    raise ValueError(f'Conflicting search aliases for {alias}')
                wanted[tid].add(alias)
    result = {}
    for tid in sorted(wanted):
        if tid not in records:
            continue
        row = json.loads(records[tid])
        published = set()
        for layer in [row, *row[1:]]:
            if not isinstance(layer, list) or not layer:
                continue
            if layer[0] == 'aquatic' and len(layer) == 4:
                published.add(layer[3][1])
            if layer[0] == 'ocean' and isinstance(layer[1], list) and layer[1][2]:
                published.add(layer[1][2])
            if layer[0] == 'catalogue' and isinstance(layer[1], list) and layer[1][2]:
                published.add(layer[1][2])
        if published:
            assert published <= wanted[tid]
            result[tid] = sorted(published)
    return result


def pack(records, stats, credits, offshore):
    bits = bytearray((len(c.ranks) + 7)//8)
    blocks = [bytearray(b'{') for _ in range(BINS)]
    for tid in sorted(records):
        bits[tid//8] |= 1 << (tid % 8)
        bucket = blocks[tid % BINS]
        bucket.extend(b'"%d":' % tid + records[tid] + b',')
    directory = json.loads((ASSETS / 'areas.json').read_text())
    additional = json.loads((ASSETS / 'checklist-areas.json').read_text())
    assert not directory.keys() & additional.keys()
    directory.update(additional)
    _, regions = bioregions()
    assert not directory.keys() & regions.keys()
    directory.update(regions)
    _, areas, _ = subdivisions()
    assert not directory.keys() & areas.keys()
    directory.update(areas)
    assert not directory.keys() & offshore.keys()
    directory.update(offshore)
    metadata = [base64.b64encode(bits).decode(), directory, credits]
    blocks[0].extend(b'"0":' + dump(metadata) + b',')
    folder = ASSETS / 'maps'
    folder.mkdir(exist_ok=True)
    digest, total = hashlib.sha256(), 0
    for i, bucket in enumerate(blocks):
        bucket[-1] = 125
        encoded = base64.b64encode(gzip.compress(bucket, 6, mtime=0))
        digest.update(encoded + b'\n')
        script = b'mapIndex[%d]="' % i + encoded + b'";\n'
        total += len(script)
        (folder / f'{i}.js').write_bytes(script)
    # Folder and single-file editions can display the first outline
    # before any map files are opened or inflated.
    gecko = json.loads(records[481883])
    assert gecko[0] == 'gard'
    directory = dict(length=BINS, gecko=gecko[:4], sha256=digest.hexdigest())
    Path('map-names.js').write_bytes(b'const mapNames=' + dump(search_names(records)) + b';\n')
    packed = b'const mapIndex=' + dump(directory) + b';\n'
    Path('map-index.js').write_bytes(packed)
    Path('map-coverage.json').write_text(json.dumps(stats, indent=2, sort_keys=True) + '\n')
    print(total, 'bytes in', BINS, 'map shards', stats, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--preview', action='store_true')
    parser.add_argument('--review-collections', type=Path, metavar='DIR',
                        help='Stage new museum records in this archive folder without changing the app')
    parser.add_argument('--review-plant-names', type=Path, metavar='FILE',
                        help='Write Kew name matches for gaps left after all other sources')
    parser.add_argument('--birds', type=Path, help='Also verify Avibase IDs in the original metadata')
    args = parser.parse_args()
    if args.review_plant_names and (args.preview or args.review_collections):
        parser.error('Plant name preparation requires a complete map build')
    c.load()
    records = {}
    curated(records, args.birds)
    studies = modern_studies(records)
    areas = regional_records()
    progress = gridded(args.folder, records, areas, args.preview)
    archive_records(args.folder, records, areas, args.preview)
    additional = {}
    credits, synonyms = catalogues(args.folder, records, areas, args.preview, additional)
    study_checklists = restore_studies(records, studies, additional)
    distribution_maps(args.folder, records, areas, args.preview)
    offshore, native, names = aquatic_maps(args.folder, records, areas, args.preview)
    for tid, listings in inventories(args.folder, records, areas, credits, args.preview).items():
        record = dump(['inventory', listings])
        if tid in records:
            additional[tid] = record
        else:
            records[tid] = record
    linked = checklist_synonyms(synonyms, records, additional)
    marine = marine_supplement(args.folder, records, areas, credits, args.preview)
    classifications = classified_records(records, areas, credits)
    comparisons = comparison_layers(records, additional, study_checklists)
    type_countries = type_layers(args.folder, records, credits, args.preview)
    reference_links(records, areas)
    # WCVP flags a local loss, not necessarily global extinction. These
    # records only fill gaps, and must never mask other geographic evidence.
    for tid, latin, _, _, ref, _, sites in plant_history.reviewed():
        assert tid not in records and tid not in areas, f'Review new evidence for {latin}'
        records[tid] = dump(['past', 'kew:' + ref, sites])
    if args.review_collections:
        collection_places.collect(args.review_collections, records, areas)
        return
    museums, specimens = collection_places.reviewed(records, areas, credits)
    identities = collection_places.family_names(museums, credits)
    for tid, listings in museums.items():
        row = ['museum', listings]
        if tid in identities:
            row.append(identities[tid])
        records[tid] = dump(row)
    print('Museum records', len(museums), 'species', sum(specimens.values()), 'areas', flush=True)
    # Consult the name crosswalk only after direct, historical and
    # specimen records. Do not displace any record or donate a linked map.
    if args.review_plant_names:
        rows = plant_regions.generate(lambda key: key not in records and key not in areas)
        args.review_plant_names.write_text(''.join(rows), encoding='utf-8')
        return
    plant_links = plant_regions.pack(records, areas, dump)
    print('Plant names', plant_links, flush=True)
    print('Computing shared branches', flush=True)
    stats = match_groups(records, areas)
    stats['plantNames'] = plant_links
    stats['cubeBatches'] = progress
    stats['collectionAreas'] = specimens
    stats['collectionAuthorities'] = len(identities)
    stats['marineSupplement'] = marine
    stats['checklistAuthors'] = classifications
    stats['nativeWaters'] = native
    stats['waterSynonyms'] = names
    stats['checklistSynonyms'] = linked
    stats['comparisons'] = comparisons
    stats['typeCountries'] = type_countries
    stats['comparisonEntries'], stats['threeViews'], stats['fourViews'] = comparison_entries(records)
    pack(records, stats, credits, offshore)


if __name__ == '__main__':
    main()
