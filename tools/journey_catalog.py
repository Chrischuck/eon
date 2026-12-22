"""Read the actual shipped WASM index. A rank plus name is a candidate, never a join by itself."""
from collections import defaultdict
from functools import lru_cache
import base64, gzip, json, pathlib, struct, sys
from array import array
P=pathlib.Path
def unpack(buf):
    a=array('I',buf)
    if sys.byteorder!='little':a.byteswap()
    return a
def load():
    global parents,ranks,offset,names
    t,n,size,chunks=json.loads(P('catalog.js').read_text().split('=',1)[1].strip().rstrip(';'))
    parents,ranks,offset=[gzip.decompress(base64.b64decode(c)) for c in chunks]
    names=b''.join(gzip.decompress(base64.b64decode(P(f'catalog-names-{i}.js').read_text().split('"')[1])) for i in range(2))
    parents,offset=unpack(parents),unpack(offset)
    assert len(ranks)==n and len(names)==size and ranks.count(1)==t
def name(i):
    k=offset[i]
    return names[k:names.index(0,k)].split(b'|',1)[0].decode()
@lru_cache(maxsize=300000)
def ancestors(i):
    parent=parents[i]
    return (parent,)+ancestors(parent) if parent>1 and parent!=i else ()
def index(wanted,levels):
    out=defaultdict(list)
    for i,r in enumerate(ranks):
        if r in levels and (latin:=name(i)) in wanted:out[(r,latin)].append(i)
    return out
def pack(data, file, symbol, bins=256):
    result=[{} for _ in range(bins)]
    for key,value in sorted(data.items()):result[key%bins][key]=value
    def dump(x):
        return json.dumps(x,separators=(',',':'),ensure_ascii=False).encode()
    items=[base64.b64encode(gzip.compress(dump(group),6,mtime=0)).decode() if group else '' for group in result]
    P(file).write_text('const '+symbol+'='+json.dumps(items,separators=(',',':'))+';\n')
    print(file,len(data),P(file).stat().st_size,flush=True)
