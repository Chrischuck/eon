from glob import glob
import pygplates as g,json
rot=g.RotationModel(glob('sources/Rotations/*/*.rot'))
partition=g.PlatePartitioner('sources/StaticPolygons/static_polygons.gpmlz',rot)
# Approximate modern coordinates of fossil-bearing districts, not exact dig sites.
places={
  'Dominican amber':[19.5,-70.6,16],
  'Baltic amber':[54.9,20,46],
  'Myanmar amber':[26.36,96.72,99],
  'Nilpena':[-30.84,138.1,555],
  'Burgess Shale':[51.43,-116.48,508],
  'Rhynie':[57.33,-2.83,410],
  'Chengjiang':[24.67,102.98,518],
  'Ellesmere Island':[77.17,-86.25,375],
  'Joggins':[45.7,-64.45,315],
  'Patagonia':[-39.5,-68.6,95],
  'Northern Pakistan':[33.6,72,50],
  'Wadi Al-Hitan':[29.26,30.03,37],
  'Somerset Island':[73.4,-93.5,1047],
  'South Wales':[51.45,-3.4,200],
  'Dolomites':[46.38,11.93,240],
}
data={}
for name,(y,x,t) in places.items():
    point=g.PointOnSphere(y,x)
    pid=partition.partition_point(point).get_feature().get_reconstruction_plate_id()
    b,l=(rot.get_rotation(t,pid)*point).to_lat_lon()
    data[name]=[x,y,pid,t,round(l,2),round(b,2)]
print(data)
open('localities.js','w').write('const localities='+json.dumps(data)+';')
