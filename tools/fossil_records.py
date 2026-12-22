"""Turn a VertNet PBDB archive into plate-reconstructed, named occurrences for later joins."""
import csv,glob,gzip,math,re,zipfile
from pathlib import Path
import pygplates as pg
rot=pg.RotationModel(glob.glob('sources/Rotations/*/*.rot'))
partition=pg.PlatePartitioner('sources/StaticPolygons/static_polygons.gpmlz',rot)
stages={r['interval_name']:(float(r['t_age']),float(r['b_age'])) for r in csv.DictReader(open('sources/stages.csv'))}
plates={}
points={}
path=Path('sources/reconstructed.tsv.gz')
total=0
with zipfile.ZipFile('sources/pbdb.zip') as z, z.open('occurrence.txt') as stream, gzip.open(path.with_suffix('.tmp'),'wt',compresslevel=2) as output:
    columns=next(stream).decode().rstrip().split('\t')
    assert [columns[i] for i in (74,91,119,155,159,161)]==['country','decimalLatitude','earliestAgeOrLowestStage','order','specificEpithet','taxonRank']
    for line in stream:
        row=line.rstrip(b'\r\n').split(b'\t')
        if len(row)<162 or not row[91] or not row[92] or not row[119]:continue
        older=row[119].decode();younger=row[120].decode() or older
        # Only named intervals from the source scale. Never strip a qualifier or assign a point age.
        if older not in stages or younger not in stages:continue
        lo,hi=stages[younger][0],stages[older][1]
        if not 0<=lo<hi<=550 or hi-lo>45:continue
        if not any(row[155:158]):continue
        pt=(float(row[91]),float(row[92]))
        if not (-90<=pt[0]<=90 and -180<=pt[1]<=180):continue
        if pt not in plates:
            f=partition.partition_point(pg.PointOnSphere(*pt))
            plates[pt]=f.get_feature().get_reconstruction_plate_id() if f else None
        pid=plates[pt]
        if pid is None:continue
        age=(lo+hi)/2
        if (pt,age) not in points:
            rotator=rot.get_rotation(age,pid,use_identity_for_missing_plate_ids=False)
            points[pt,age]=(rotator*pg.PointOnSphere(*pt)).to_lat_lon() if rotator else None
        if points[pt,age] is None:continue
        y,x=points[pt,age]
        kingdom,phylum,cl,order,family,genus=[u.decode() for u in row[152:158]]
        epithet=row[159].decode()
        direct=row[161]==b'species' and not row[129] and re.fullmatch('[a-z][a-z-]+',epithet) and re.fullmatch('[A-Z][a-z]+',genus)
        sp=genus+' '+epithet if direct else ''
        record=row[0].split(b':')[-1].decode()
        if not record.isdigit():continue
        output.write('\t'.join(map(str,[record,round(x,1),round(y,1),lo,hi,kingdom,phylum,cl,order,family,genus,sp,row[74].decode(),row[125].decode()]))+'\n')
        total+=1
        if total%200000==0:print(total,flush=True)
path.with_suffix('.tmp').replace(path)
print('Projected',total)
