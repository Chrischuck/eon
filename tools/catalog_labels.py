# Common names can cross taxonomic boundaries when old names collide.
# Match the identifier, Latin name and supplied alias together. If a new
# taxonomy release has already corrected the label, keep its wording.
# References for each decision are collected in docs/sources.md.
LABELS = {
    40316: ('Ctenodrilus serratus', 'sawtooth elbow crab', ()),
    795474: ('Oedipina nica', 'Nicaraguan worm lizard',
             ('Jinotega worm salamander', 'Nicaraguan worm lizard')),
    1053695: ('Apristurus ampliceps', 'roughskin catfish', ('roughskin catshark',)),
    1562751: ('Anolis phyllorhinus', 'leaf-nosed bat', ('leaf-nosed anole', 'bat anole')),
    3036909: ('Akialoa stejnegeri', 'kauai amakihi', ('Kauai akialoa',)),
}


def common_names(tid, scientific, names):
    match = LABELS.get(tid)
    if not match or scientific != match[0].encode():
        return names
    _, original, preferred = match
    remaining = [s for s in names if s.lower() != original.lower().encode()]
    if len(remaining) == len(names):
        return names
    return list(dict.fromkeys([s.encode() for s in preferred] + remaining))


def name_record(tid, parent, rank, scientific, names):
    names = common_names(tid, scientific, names)
    record = b'|'.join([scientific, *dict.fromkeys(names)])
    # Preserve the existing offsets in this snapshot. The correction belongs
    # only to the moray genus under Muraeninae. See docs/sources.md.
    if (tid, parent, rank, record) == (189497, 182222, 2, b'Echidnella'):
        record = b'Echidna'.ljust(len(record), b'\0')
    return record + b'\0'
