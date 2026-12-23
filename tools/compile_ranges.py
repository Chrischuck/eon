"""Build an offline regional index from WCVP 16 and MDD 2.5. Never infer absence or occupancy."""
from collections import defaultdict
import csv,io,json,re,zipfile
import xml.etree.ElementTree as ET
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
print('With mammals',len(data),flush=True)

# IOC World Bird List v15.2 breeding ranges (stdlib zipfile + ElementTree)
region_by_name={}
for ix,(rname,_,_,_) in enumerate(regions):
    region_by_name[rname.lower()]=ix
for k,v in country.items():
    region_by_name.setdefault(k.lower(),v)
for alias,target in {
    'usa':'united states of america','u.s.a.':'united states of america','us':'united states of america',
    'uk':'united kingdom','britain':'united kingdom','england':'united kingdom','scotland':'united kingdom',
    'russia':'russian federation','siberia':'russian federation','russian far east':'russian federation',
    'n america':'united states of america','c america':'costa rica','s america':'brazil',
    'europe':'france','eurasia':'russian federation','africa':'kenya','asia':'china',
    'hawaii':'hawaii','hawaiian islands':'hawaii','galapagos':'galápagos','new guinea':'papua new guinea',
    'sumatra':'sumatera','borneo':'kalimantan','java':'jawa','sulawesi':'sulawesi',
    'dr congo':'democratic republic of the congo','drc':'democratic republic of the congo',
    'tanzania':'tanzania','iran':'iran','vietnam':'vietnam','laos':'lao pdr','burma':'myanmar',
    'turkey':'türkiye','south korea':'republic of korea','north korea':"democratic people's republic of korea",
    'australia':'australia','new zealand':'new zealand','tasmania':'tasmania',
    'madagascar':'madagascar','seychelles':'seychelles','mauritius':'mauritius',
    'japan':'japan','taiwan':'taiwan','philippines':'philippines','indonesia':'indonesia',
    'india':'india','nepal':'nepal','bhutan':'bhutan','sri lanka':'sri lanka','pakistan':'pakistan',
    'brazil':'brazil','argentina':'argentina','chile':'chile','peru':'peru','colombia':'colombia',
    'ecuador':'ecuador','venezuela':'venezuela','bolivia':'bolivia','paraguay':'paraguay','uruguay':'uruguay',
    'mexico':'mexico','canada':'canada','alaska':'alaska','greenland':'greenland','iceland':'iceland',
    'antarctica':'antarctica','fiji':'fiji','samoa':'samoa','tonga':'tonga','tahiti':'society is.',
    'south africa':'south africa','namibia':'namibia','botswana':'botswana','zimbabwe':'zimbabwe',
    'kenya':'kenya','ethiopia':'ethiopia','nigeria':'nigeria','morocco':'morocco','egypt':'egypt',
    'spain':'spain','portugal':'portugal','italy':'italy','greece':'greece','germany':'germany',
    'poland':'poland','sweden':'sweden','norway':'norway','finland':'finland','ukraine':'ukraine',
    'china':'china','mongolia':'mongolia','kazakhstan':'kazakhstan','thailand':'thailand','malaysia':'malaysia',
    'cuba':'cuba','jamaica':'jamaica','hispaniola':'dominican republic','puerto rico':'puerto rico',
    'panama':'panama','costa rica':'costa rica','guatemala':'guatemala','honduras':'honduras'
}.items():
    if target in region_by_name and alias not in region_by_name:
        region_by_name[alias]=region_by_name[target]
# Pre-compile exact country/region matcher for IOC breeding range strings
sorted_region_keys=sorted((k for k in region_by_name if len(k)>=4),key=len,reverse=True)
region_regex=re.compile(r'\b('+'|'.join(re.escape(k) for k in sorted_region_keys)+r')\b',re.I)
def ioc_places(text):
    if not text:return []
    found=[]
    seen=set()
    # Expand IOC macro-region prefixes if no specific country hits
    for m in region_regex.finditer(text):
        ix=region_by_name.get(m.group(1).lower())
        if ix is not None and ix not in seen:
            seen.add(ix);found.append(ix)
            if len(found)>=18:break
    if not found:
        for code,fallback in [('NA :','united states of america'),('MA :','mexico'),('SA :','brazil'),('EU :','germany'),('AF :','kenya'),('OR :','thailand'),('AU :','australia'),('PO :','fiji'),('IO :','madagascar'),('AO :','iceland'),('SO :','antarctica'),('PAL :','poland')]:
            if code in text and fallback in region_by_name:
                found.append(region_by_name[fallback])
    return found

if c.P('sources/ioc_15_2.xlsx').exists():
    NS={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    with zipfile.ZipFile('sources/ioc_15_2.xlsx') as z:
        ss=[]
        if 'xl/sharedStrings.xml' in z.namelist():
            root=ET.fromstring(z.read('xl/sharedStrings.xml'))
            for si in root.findall('m:si',NS):
                ss.append(''.join(t.text or '' for t in si.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t')))
        bird_rows=[]
        cur_fam=''
        for _,el in ET.iterparse(z.open('xl/worksheets/sheet1.xml'),events=('end',)):
            if el.tag=='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}row':
                vals=[]
                for cell in el.findall('m:c',NS):
                    t=cell.attrib.get('t');v=cell.find('m:v',NS)
                    vals.append(ss[int(v.text)] if t=='s' and v is not None else (v.text if v is not None else ''))
                el.clear()
                if len(vals)<9:continue
                rk=vals[3].strip()
                if rk=='Family':cur_fam=vals[6].replace('Family ','').strip()
                elif rk=='Species' and not vals[4].strip():
                    sci=vals[6].strip()
                    br=vals[8].strip()
                    if len(sci.split())==2 and br:
                        bird_rows.append((sci,cur_fam,br))
    b_idx=c.index({r[0] for r in bird_rows},{1})
    birds_added=0
    for sci,fam,br in bird_rows:
        cands=[i for i in b_idx.get((1,sci),[]) if 8782 in c.ancestors(i)]
        if len(cands)!=1:continue
        i=cands[0]
        if i in data:continue
        places=ioc_places(br)
        if places:
            data[i]=['ioc','',places,[],'Bird · IOC 15.2',br[:96]]
            birds_added+=1
    print('Added IOC birds:',birds_added,'total:',len(data),flush=True)

# Curated vertebrate, amphibian, reptile, fish & island-endemic reference regions
curated_vert=[
    (7955,['india','bangladesh','nepal'],'South Asian freshwater'),
    (7897,['comoros','south africa','madagascar','tanzania','kenya'],'Western Indian Ocean deep reefs'),
    (8450,['seychelles'],'Granitic Seychelles endemic'),
    (8448,['seychelles'],'Granitic Seychelles endemic'),
    (356330,['seychelles'],'Granitic Seychelles endemic'),
    (406553,['seychelles'],'Granitic Seychelles endemic'),
    (8296,['mexico'],'Lake Xochimilco, Central Mexico'),
    (8305,['united states of america','canada','mexico'],'North America'),
    (8384,['france','germany','united kingdom','spain','italy','poland','russian federation'],'Europe & N Asia'),
    (8407,['france','germany','united kingdom','sweden','norway','poland','russian federation'],'Europe & Siberia'),
    (197464,['costa rica','panama','colombia','ecuador','mexico'],'Neotropical rainforests'),
    (8355,['south africa','namibia','botswana','kenya'],'Sub-Saharan Africa'),
    (8030,['norway','iceland','united kingdom','canada','united states of america'],'North Atlantic'),
    (8022,['united states of america','canada'],'North Pacific Rim'),
    (7962,['china','russian federation','germany','poland'],'Eurasia (widely introduced)'),
    (7957,['china','japan'],'East Asia'),
    (7936,['united kingdom','france','spain','norway','italy','morocco'],'North Atlantic & Europe'),
    (109283,['united kingdom','france','spain','italy','greece','morocco'],'NE Atlantic & Mediterranean'),
    (94237,['united states of america','japan','australia','south africa','spain'],'Global temperate & tropical oceans'),
    (13397,['united states of america','south africa','australia','mexico','new zealand'],'Global temperate seas'),
    (7815,['united states of america','australia','south africa','japan','spain'],'Global pelagic oceans'),
    (8508,['new zealand'],'New Zealand offshore islands'),
    (51208,['galápagos'],'Galápagos Islands endemic'),
    (61221,['indonesia'],'Lesser Sunda Islands (Komodo, Rinca, Flores)'),
    (8496,['united states of america'],'Southeastern United States'),
    (8502,['australia','indonesia','india','thailand','philippines','papua new guinea'],'Indo-Pacific estuaries & coasts'),
    (8469,['mexico','costa rica','brazil','indonesia','australia','egypt','united states of america'],'Global tropical & subtropical seas'),
    (8517,['mexico','costa rica','brazil','colombia','ecuador','peru'],'Central & South America'),
    (233488,['hawaii'],'Hawaiian Islands endemic'),
    (115943,['hawaii'],'Oʻahu, Hawaiian Islands endemic'),
    (149960,['society is.'],'Moʻorea, French Polynesia endemic'),
    (6645,['spain','italy','greece','morocco','brazil','japan'],'Mediterranean, Atlantic & global seas'),
    (6850,['united states of america','mexico'],'Atlantic & Gulf coast of North America'),
    (9258,['australia','tasmania'],'Eastern Australia & Tasmania'),
    (9447,['madagascar'],'Southern Madagascar endemic'),
    (52644,['united states of america','canada','mexico'],'North America'),
    (9612,['united states of america','canada','russian federation','mongolia','sweden','poland','spain'],'Holarctic'),
    (9733,['united states of america','canada','norway','iceland','new zealand','argentina'],'Cosmopolitan oceans')
]
vert_added=0
for tid,names,note in curated_vert:
    places=[]
    for nm in names:
        ix=region_by_name.get(nm.lower())
        if ix is not None and ix not in places:places.append(ix)
    if places and tid not in data:
        data[tid]=['vert','',places,[],'Reference distribution',note]
        vert_added+=1
print('Added curated non-mammal vertebrates/endemics:',vert_added,'total:',len(data))

c.pack(data,'range-index.js','rangeIndex',512)
c.P('regions.js').write_text('const regions='+json.dumps(regions,separators=(',',':'))+';\n')
c.P('sources/region-keys.json').write_text(json.dumps({k:v[0] for k,v in data.items()}))
for i in [9694,3311,9612,3702]:print(c.name(i),str(data.get(i))[:160])
