"""Count strongest shared rank across the catalog. These are indexed candidates, not validated ancestral links."""
import json
from collections import Counter
from functools import lru_cache
import journey_catalog as c
c.load()
keys={int(k):v for k,v in json.load(open('sources/fossil-keys.json')).items()}
geo={int(k):v for k,v in json.load(open('sources/region-keys.json')).items()}
@lru_cache(None)
def match(k):
    if k<=1:return 0
    if k==10239:return -1
    if k in keys:return c.ranks[k]
    return match(c.parents[k])
results=Counter()
for k,r in enumerate(c.ranks):
    if r!=1:continue
    rank=1 if k in keys else match(c.parents[k])
    results['catalog']+=1
    category={-1:'viral',0:'noFossils',1:'species',2:'genus',3:'family',4:'order',5:'class'}[rank]
    results[category]+=1
    if k in geo:results[geo[k]]+=1
    if k in geo or rank>0:results['either']+=1
    if k in geo and rank>0:results['both']+=1
    if 0<rank<=3 or k in geo:results['closeOrMapped']+=1
print(results)
c.P('coverage.json').write_text(json.dumps(results,indent=2)+'\n')
