from array import array
import base64,gzip
N=5000000
parents=array('I',[0])*N
ranks=bytearray(N)
levels=[b'species',b'genus',b'family',b'order',b'class',b'phylum',b'kingdom',b'domain',b'subspecies',b'clade']
for line in open('sources/nodes.dmp','rb'):
    a,b,c,_=line.split(b'\t|\t',3)
    parents[int(a)]=int(b)
    if c in levels:ranks[int(a)]=levels.index(c)+1
offset=array('I',[0])*N
buf=bytearray(b'\0')
count=0
# Group before writing. NCBI synonyms can precede the scientific name.
# Prefer the GenBank common name for display, retaining the others for search.
def append_taxon(key,scientific,common):
    if not scientific:return 0
    # The two Wilson names refer to different Hawaiian honeycreepers.
    # Use IOC's label here. The living amakihi has its own record 570635
    # under Hemignathus kauaiensis. See docs/sources.md.
    if key==3036909 and scientific==b'Akialoa stejnegeri':
        common=[b'Kauai akialoa' if s.lower()==b'kauai amakihi' else s for s in common]
    offset[key]=len(buf)
    buf.extend(b'|'.join([scientific,*dict.fromkeys(common)])+b'\0')
    return int(ranks[key]==1)
k=0
scientific=None
common=[]
for line in open('sources/names.dmp','rb'):
    a,name,_,kind=line.rstrip(b'\n\t|').split(b'\t|\t')
    taxon=int(a)
    if taxon!=k:
        count+=append_taxon(k,scientific,common)
        k=taxon
        scientific=None
        common=[]
    if kind==b'scientific name':scientific=name
    elif kind==b'genbank common name':common.insert(0,name)
    elif kind==b'common name':common.append(name)
count+=append_taxon(k,scientific,common)
print(count,len(buf),flush=True)
from pathlib import Path
import json
def encode(data):
    return base64.b64encode(gzip.compress(bytes(data),4,mtime=0)).decode()
# Separate gzip streams keep the search worker incremental on phones.
meta=[count,N,len(buf),[encode(x) for x in (parents,ranks,offset)]]
Path('catalog.js').write_text('const speciesData='+json.dumps(meta,separators=(',',':'))+';\n')
for i,chunk in enumerate([buf[:len(buf)//2],buf[len(buf)//2:]]):
    Path(f'catalog-names-{i}.js').write_text('speciesData[3].push("'+encode(chunk)+'");\n')
