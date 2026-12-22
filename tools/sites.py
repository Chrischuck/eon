import pygplates as g, csv,glob,json,base64,gzip
from collections import defaultdict
rot=g.RotationModel(glob.glob('sources/Rotations/*/*.rot'))
partition=g.PlatePartitioner('sources/StaticPolygons/static_polygons.gpmlz',rot)
dates={s['interval_name']:(float(s['t_age']),float(s['b_age'])) for s in csv.DictReader(open('sources/stages.csv'))}
plates={}
locations={}
data=defaultdict(dict)
hits=0
for line in open('sources/sites.tsv'):
    record,y,x,old,new,phylum,cl,order,family,genus,sp=line.rstrip('\n').split('\t')
    if old not in dates:old=old.partition(" ")[2]
    if new and new not in dates:new=new.partition(" ")[2] or "unknown"
    if not (family or order or genus) or old not in dates or (new and new not in dates):continue
    lo,hi=dates[new or old][0],dates[old][1]
    if hi-lo>45 or hi<lo or hi>550:continue
    age=(hi+lo)/2
    pt=(float(y),float(x))
    if abs(pt[0])>90 or abs(pt[1])>180: continue
    if pt not in plates:
        f=partition.partition_point(g.PointOnSphere(*pt))
        plates[pt]=f.get_feature().get_reconstruction_plate_id() if f else None
    pid=plates[pt]
    if pid is None:continue
    if (pt,age) not in locations:
        r=rot.get_rotation(age,pid,use_identity_for_missing_plate_ids=False)
        locations[pt,age]=(r*g.PointOnSphere(*pt)).to_lat_lon() if r else None
    if locations[pt,age] is None:continue
    y,x=locations[pt,age]
    hits+=1
    for j,taxon in enumerate([order,family,genus]):
        if not taxon or ' ' in taxon:continue
        key=(int(x/6),int(y/6),int(age/4))
        if key not in data[taxon]:
            data[taxon][key]=[round(x,1),round(y,1),lo,hi,int(record.split(':')[-1])]
print(hits,len(data),sum(len(d) for d in data.values()),flush=True)
# Separate compressed buckets keep each lookup small on phones.
buckets=defaultdict(dict)
for name,rows in data.items():
    buckets[name[:2]][name]=list(rows.values())
out={k:base64.b64encode(gzip.compress(json.dumps(v,separators=(',',':')).encode(),4)).decode() for k,v in buckets.items()}
open('sites.js','w').write('const fossils='+json.dumps(out)+';')
