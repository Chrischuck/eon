"""Index occurrence samples by unambiguous NCBI taxon and keep their original provenance."""
from collections import defaultdict,Counter
from functools import lru_cache
import gzip,json,math
import journey_catalog as c
c.load()
def rows():
    with gzip.open('sources/reconstructed.tsv.gz','rt') as stream:
        for line in stream:yield line.rstrip('\n').split('\t')
wanted=set()
for r in rows():wanted.update(r[7:12])
wanted.discard('')
byname=c.index(wanted,{1,2,3,4,5})
@lru_cache(maxsize=240000)
def matches(kingdom,phylum,cl,order,family,genus,sp):
    result=[]
    expected={'Animalia':33208,'Plantae':33090,'Fungi':4751}.get(kingdom)
    # Taxonomy labels below the matched rank never serve as independent confirmation.
    hierarchy=[phylum,cl,order,family,genus,sp]
    for n in range(5,0,-1):
        ids=byname.get((6-n,hierarchy[n]),())
        if len(ids)!=1:continue
        k=ids[0]
        ancestors=c.ancestors(k)
        if 10239 in ancestors or (expected and expected not in ancestors):continue
        lineage={c.name(a) for a in ancestors}
        if not any(t and t in lineage for t in hierarchy[:min(n,4)]):continue
        if n==5 and (genus not in lineage or not family or family not in lineage):continue
        if n==4 and family and family not in lineage:continue
        result.append(k)
    return result

sites=defaultdict(dict)
count=Counter()
for rec,x,y,lo,hi,kg,ph,cl,order,family,genus,sp,country,formation in rows():
    # Conservative quality-control exclusions for records older than the supported branch.
    # Excluding a record here is not a claim about the precise date of divergence.
    if order=='Testudines' and (float(lo)>245 or family=='Testudinidae' and float(lo)>66):continue
    if cl=='Mammalia' and float(lo)>230 or cl=='Aves' and float(lo)>175:continue
    if order=='Carnivora' and float(lo)>75 or order=='Primates' and float(lo)>85:continue
    targets=matches(kg,ph,cl,order,family,genus,sp)
    if not targets:continue
    lo,hi,x,y,rec=float(lo),float(hi),float(x),float(y),int(rec)
    taxon=sp or genus or family or order
    record=[x,y,lo,hi,rec,taxon,country,formation]
    for k in targets:
        count[k]+=1
        rank=c.ranks[k]
        # Sample by actual interval and spatial cell, prefer named records.
        scale=(2,4,7,12,20)[rank-1]
        key=(lo,hi,math.floor(x/scale),math.floor(y/scale))
        group=sites[k]
        if key not in group or (sp and ' ' not in group[key][5]):group[key]=record
def samples(items,limit):
    # Round-robin across age bins, preserving even rare ages.
    strata=defaultdict(list)
    for record in items:strata[(record[2],record[3])].append(record)
    keys=sorted(strata,reverse=True)
    if len(keys)>limit:keys=[keys[round(i*(len(keys)-1)/(limit-1))] for i in range(limit)]
    selected=[]
    while keys and len(selected)<limit:
        for k in keys:
            selected.append(strata[k].pop())
            if len(selected)==limit:break
        keys=[k for k in keys if strata[k]]
    return selected
data={k:[count[k],samples(group.values(),(60,60,80,85,70)[c.ranks[k]-1])] for k,group in sites.items()}
c.pack(data,'fossil-index.js','fossilIndex',512)
c.P('sources/fossil-keys.json').write_text(json.dumps({k:[count[k],len(v[1])] for k,v in data.items()}))
print(Counter(c.ranks[k] for k in data),sum(len(v[1]) for v in data.values()))
for k in [50047,904181,8487,8459,9694,9688,3311,3310]:
    print(k,c.name(k),count[k],data.get(k,[0,[]])[1][:1])
