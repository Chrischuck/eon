"""Build tiny representative indexes. Never transfer a portrait across a family boundary."""
import json
from pathlib import Path
from collections import Counter, defaultdict
import journey_catalog as c
c.load()
silhouettes=json.loads(Path('silhouettes.js').read_text().partition('=')[2].strip().rstrip(';'))
featured=[481883,44386,9606,9771,8688,50047]
lineages={i:[a for a in c.ancestors(i)] for i in featured}
counts=Counter()
for i,r in enumerate(c.ranks):
    if r==1:counts[c.parents[i]]+=1
# Prefer a member of a well-represented genus. This is only a named example.
candidates=defaultdict(list)
for key,row in silhouettes.items():
    i=int(key)
    assert c.ranks[i]==1 and c.name(i)==row[0] and 10239 not in c.ancestors(i)
    if i==9606 or row[5]:continue # No human defaults or ambiguous outlines for relatives.
    chain=c.ancestors(i)
    genus=next(a for a in chain if c.ranks[a]==2)
    family=next((a for a in chain if c.ranks[a]==3),None)
    # Include intermediate named clades, down to a subgenus or species group.
    # Never climb beyond family. Without a family, stop at genus.
    for a in chain:
        if a in (2,2157,2759,131567):break
        if c.ranks[a]!=1:candidates[a].append((-counts[genus],i))
        if a==(family or genus):break
examples={i:min(v)[1] for i,v in candidates.items()}
out='const featuredAncestors='+json.dumps(lineages)+', comparisonTaxa='+json.dumps(examples,sort_keys=True,separators=(',',':'))+';\n'
Path('form-index.js').write_text(out)
print('Groups with illustrated members',Counter(c.ranks[i] for i in examples))
