import mapbox_vector_tile as m,math,json
data={}
for name,id in [('gecko',5221283),('tick',2183299),('pop',2440735),('sea',7674056),('redfoot',9533689)]:
    layer=next(iter(m.decode(open(f'sources/{id}.hi.mvt','rb').read()).values()))
    points=[]
    for f in layer['features']:
        ring=f['geometry']['coordinates'][0][:-1]
        x,y=[sum(coords)/len(ring)/layer['extent'] for coords in zip(*ring)]
        if not 0<=x<1:continue
        lon=360*x-180
        lat=math.degrees(math.atan(math.sinh(math.pi*(2*y-1))))
        years=[int(k) for k in f['properties'] if k.isnumeric() and 1800<=int(k)<=2026]
        if years:points.append([round(lon,2),round(lat,2),min(years)])
    data[name]=[id,sorted(points,key=lambda p:p[-1])]
    print(name,len(points),data[name][1][:3])
open('observations.js','w').write('const observations='+json.dumps(data)+';')
