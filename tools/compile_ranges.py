"""Build an offline regional index from WCVP 16 and MDD 2.5. Never infer absence or occupancy."""
from collections import defaultdict
import csv,io,json,zipfile
import shapely
from shapely.geometry import shape
import journey_catalog as c
c.load()
# Unique binomial within the source kingdom plus an exact family match.
def read_table(archive,path,separator=','):
    with zipfile.ZipFile('sources/'+archive) as z, z.open(path) as f:
        yield from csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig'),delimiter=separator,quoting=csv.QUOTE_NONE if separator=='|' else csv.QUOTE_MINIMAL)
regions=[]
region_keys={}
def area(name,geom,code):
    if geom.geom_type=='MultiPolygon':geom=max(geom.geoms,key=lambda p:p.area)
    pt=geom.representative_point()
    ix=len(regions)
    regions.append([name,round(pt.x,2),round(pt.y,2),code])
    return ix
for f in json.load(open('sources/level3.geojson'))['features']:
    props=f['properties']
    code=props['LEVEL3_COD']
    region_keys[code]=area(props['LEVEL3_NAM'],shape(f['geometry']),code)
country={}
for f in json.load(open('sources/countries50.geojson'))['features']:
    p=f['properties']
    ix=area(p['NAME_EN'],shape(f['geometry']),p['ADM0_A3'])
    for key in ['NAME_EN','NAME_LONG','NAME','ADMIN','NAME_CIAWF']:
        if p[key]:country[p[key]]=ix
for k,v in {"Cote d'Ivoire":"Côte d'Ivoire","United States":"United States of America","Czech Republic":"Czechia","Laos":"Lao PDR","Cape Verde":"Cabo Verde","Swaziland":"Eswatini","Republic of the Congo":"Congo","Turkey":"Türkiye","East Timor":"Timor-Leste","Burma":"Myanmar"}.items():
    if k not in country and v in country:country[k]=country[v]
plants={}
for r in read_table('wcvp.zip','wcvp_names.csv','|'):
    if r['taxon_rank']!='Species' or r['taxon_status']!='Accepted' or r['genus_hybrid'] or r['species_hybrid']:continue
    latin=r['taxon_name']
    if len(latin.split())==2:
        plants[r['plant_name_id']]=(latin,r['family'],r['powo_id'],r['lifeform_description'],r['climate_description'])
mammals={r['sciName'].replace('_',' '):r for r in read_table('MDD.zip','MDD/MDD_v2.5_6904species.csv') if r['extinct']=='0' and r['domestic']=='0'}
index=c.index(set(mammals)|{p[0] for p in plants.values()},{1})
def resolve(latin,family,group):
    candidates=[i for i in index.get((1,latin),[]) if group in c.ancestors(i) and any(c.ranks[a]==3 and c.name(a)==family for a in c.ancestors(i))]
    if len(candidates)==1:return candidates[0]
data={}
matches={}
for k,(latin,family,identifier,form,climate) in plants.items():
    i=resolve(latin,family,33090)
    if i:matches[k]=(i,identifier,form,climate)
for r in read_table('wcvp.zip','wcvp_distribution.csv','|'):
    k=r['plant_name_id']
    if k not in matches or r['extinct']!='0' or r['location_doubtful']!='0' or r['introduced'] not in ('0','1'):continue
    i,identifier,form,climate=matches[k]
    ix=region_keys.get(r['area_code_l3'])
    if ix is None:continue
    group=data.setdefault(i,['kew',identifier,[],[],form,climate])
    target=group[2+int(r['introduced'])]
    if ix not in target:target.append(ix)
print('Plant species',len(data),flush=True)
for latin,r in mammals.items():
    i=resolve(latin,r['family'],40674)
    if not i or 'Marine' in r['biogeographicRealm']:continue
    places=[country[s] for s in r['countryDistribution'].split('|') if s in country and '?' not in s]
    if places:data[i]=['mdd',r['id'],places,[],r['biogeographicRealm'].replace('|',', '),r['authoritySpeciesYear']]
print('With mammals',len(data))
c.pack(data,'range-index.js','rangeIndex',512)
c.P('regions.js').write_text('const regions='+json.dumps(regions,separators=(',',':'))+';\n')
c.P('sources/region-keys.json').write_text(json.dumps({k:v[0] for k,v in data.items()}))
for i in [9694,3311,9612,3702]:print(c.name(i),str(data.get(i))[:160])
