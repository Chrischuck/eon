"""Build an offline, CC0-only silhouette library from an immutable PhyloPic build."""
from pathlib import Path
import argparse, base64, collections, concurrent.futures, json, re, subprocess, time
import journey_catalog as c
parser=argparse.ArgumentParser()
parser.add_argument('--build',type=int,default=564)
parser.add_argument('--download',action='store_true',help='Fetch missing public metadata and matching CC0 thumbnails')
parser.add_argument('--metadata',action='store_true')
args=parser.parse_args()
cache=Path('sources')/('phylo-'+str(args.build))
cache.mkdir(parents=True,exist_ok=True)
base=f'https://api.phylopic.org/images?build={args.build}'
filt='&filter_license_by=false'
def read(url,path):
    if not path.exists() and args.download:
        time.sleep(.18)
        data=subprocess.run(['curl','--max-time','30','-fsSL','--retry','2',url],capture_output=True,check=True).stdout
        if path.suffix=='.json':json.loads(data)
        else:assert data.startswith(b'\x89PNG\r\n\x1a\n') and int.from_bytes(data[16:20],'big')==192 and int.from_bytes(data[20:24],'big')==192
        path.write_bytes(data)
    return path.read_bytes()
def page(n):
    data=json.loads(read(base+'&embed_items=true&embed_specificNode=true'+filt+f'&page={n}',cache/f'nodes-{n}.json'))
    assert data['index']==n and data['build']==args.build
    return data['_embedded']['items']
info=json.loads(read(base+filt,cache/'info.json'))
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    items=[item for batch in pool.map(page,range(info['totalPages'])) for item in batch]
assert len(items)==info['totalItems']==len({item['uuid'] for item in items})
print(len(items),'PhyloPic images in build',args.build,flush=True)
print(collections.Counter(it['_links']['license']['href'] for it in items))
if args.metadata:quit()
c.load()
cc0='https://creativecommons.org/publicdomain/zero/1.0/'
approved={}
for it in items:
    links=it['_links']
    if links['license']['href']!=cc0:continue
    node=it['_embedded']['specificNode']['_links']
    title=links['specificNode']['title']
    ids=set()
    for link in node.get('external',[]):
        m=re.fullmatch(r'/resolve/ncbi\.nlm\.nih\.gov/taxid/(\d+)\?build=\d+',link['href'])
        if m:ids.add(int(m[1]))
    if len(ids)!=1:continue
    k=ids.pop()
    if k>=len(c.ranks) or c.ranks[k]!=1 or title!=c.name(k):continue
    if not re.fullmatch('[A-Z][a-z]+ [a-z][a-z-]+',title):continue
    path=c.ancestors(k)
    if 10239 in path or not any(c.ranks[x]==2 and c.name(x)==title.split()[0] for x in path):continue
    uuid=it['uuid']
    if not re.fullmatch('[a-f0-9-]{36}',uuid):continue
    if not any(t['href']==f'https://images.phylopic.org/images/{uuid}/thumbnail/192x192.png' for t in links['thumbnailFiles']):continue
    primary=uuid in (node.get('primaryImage') or {}).get('href','')
    approved.setdefault(k,[]).append((title,uuid,links['contributor']['title'],primary))
print('Matching NCBI species',len(approved),flush=True)
def download(row):
    name,uuid,creator,primary=row
    try:
        return read(f'https://images.phylopic.org/images/{uuid}/thumbnail/192x192.png',cache/f'{uuid}.png')
    except (subprocess.CalledProcessError,AssertionError,FileNotFoundError):
        print('missing or invalid',name,uuid,flush=True)
        return None
allrows=[row for group in approved.values() for row in group]
with concurrent.futures.ThreadPoolExecutor(6) as pool:
    files={row[1]:data for row,data in zip(allrows,pool.map(download,allrows)) if data}
if len(files)!=len(allrows):raise SystemExit('Incomplete cache. Re-run --download to retry.')

# Analyze the alpha footprints without altering the original CC0 files.
import numpy as np
from PIL import Image
from io import BytesIO
def fingerprint(data):
    with Image.open(BytesIO(data)) as im:
        assert im.size==(192,192)
        alpha=np.asarray(im.convert('RGBA'))[:,:,3]
    y,x=np.nonzero(alpha>127)
    if len(x)<40 or len(x)>36000:return None
    left,top,right,bottom=int(x.min()),int(y.min()),int(x.max()),int(y.max())
    span=max(right-left,bottom-top)+1
    mask=np.zeros((48,48),dtype=bool)
    mask[((y-(top+bottom)/2)*48/span+24).astype(int),((x-(left+right)/2)*48/span+24).astype(int)]=True
    # Store a compact comparison signature, plus the occupied bounds for UI centering.
    bits=lambda m:int.from_bytes(np.packbits(m).tobytes(),'little')
    return bits(mask),bits(mask[:,::-1]),[left,top,right,bottom]
def overlap(first,second):
    a=first[0]
    return max((a&b).bit_count()/(a|b).bit_count() for b in second[:2])
records={}
review=[]
for k,group in approved.items():
    masks={r[1]:fingerprint(files[r[1]]) for r in group}
    valid=[r for r in group if masks[r[1]]]
    if not valid:continue
    def score(row):
        return sum(overlap(masks[row[1]],masks[other[1]]) for other in valid)/len(valid)
    name,uuid,creator,primary=best=max(valid,key=lambda r:(score(r),r[3],r[1]))
    uncertain=len(valid)>1 and (score(best)*len(valid)-1)/(len(valid)-1)<.42
    if uncertain:review.append(dict(id=k,name=name,chosen=uuid,variants=len(valid)))
    records[k]=[name,uuid,creator,base64.b64encode(files[uuid]).decode('ascii'),masks[uuid][2],uncertain]
Path('silhouettes.js').write_text('const silhouettes='+json.dumps(records,sort_keys=True,separators=(',',':')).replace('<',r'\u003c')+';\n')
Path('portrait-review.json').write_text(json.dumps(review,indent=2)+'\n')
print(len(records),'matched silhouettes',len(allrows),'assets',len(review),'shape flags')
