"""Bake present-day spherical coast meshes and Müller plate rotations for WebGL."""
import base64
import glob
import json
import math
import numpy as np
import pygplates as pg
import shapely

rotation = pg.RotationModel(glob.glob('sources/Rotations/*/*.rot'))
features = pg.FeatureCollection(glob.glob('sources/Coastlines/*/*.gpmlz')[0])
ids = sorted({f.get_reconstruction_plate_id() for f in features})
ages = [*range(0,601,2), *range(605,1801,5)]
quats = np.zeros((len(ages),len(ids),4))
for j,pid in enumerate(ids):
    last = np.array([0.,0.,0.,1.])
    for i,time in enumerate(ages):
        rot = rotation.get_rotation(time,pid,use_identity_for_missing_plate_ids=False)
        if rot is not None:
            point,angle = rot.get_euler_pole_and_angle()
            q = np.r_[np.array(point.to_xyz())*math.sin(angle/2),math.cos(angle/2)]
            last = -q if np.dot(last,q)<0 else q
        quats[i,j] = last
print('Rotations',quats.shape,flush=True)

def triangles(geom):
    # Triangulate in a local tangent plane so polar and dateline crossings work.
    xyz = np.array([p.to_xyz() for p in geom.get_exterior_ring_points()])
    if len(xyz)<3:return
    center = xyz.mean(axis=0)
    center /= np.linalg.norm(center)
    u = np.cross(center, [0,0,1] if abs(center[2])<.9 else [1,0,0])
    u /= np.linalg.norm(u)
    basis = np.stack((u, np.cross(center,u)),axis=0)
    depth = xyz @ center
    if depth.min()<.001: raise ValueError('Polygon reaches beyond local hemisphere')
    poly = shapely.Polygon((xyz @ basis.T) / depth[:,None]).simplify(.00036)
    if not poly.is_valid:poly = poly.buffer(0)
    coords = shapely.get_coordinates(shapely.constrained_delaunay_triangles(poly))
    vertices = coords.reshape((-1,4,2))[:,:3,:] @ basis + center
    if len(vertices):
        vertices /= np.linalg.norm(vertices,axis=-1,keepdims=True)
        yield vertices

def subdivide(triangles):
    # Keep long interior edges on the sphere even when viewed at the limb.
    batch = triangles
    while len(batch):
        edge = np.linalg.norm(batch-np.roll(batch,-1,axis=1),axis=-1)
        split = edge.max(axis=-1)>.05
        yield batch[~split]
        t = batch[split]
        idx = edge[split].argmax(axis=-1)
        a,b,c = (t[np.arange(len(t)),(idx+j)%3] for j in range(3))
        m = (a+b)
        m /= np.linalg.norm(m,axis=-1,keepdims=True)
        batch = np.concatenate([np.stack([a,m,c],axis=1),np.stack([m,b,c],axis=1)])

# Store each unique vertex with its plate index and geologic validity interval.
vertices,faces = [],[]
for f in features:
    start,end=f.get_valid_time()
    if end>1800 or start<=0:continue
    parts=[v for geom in f.get_geometries() for v in triangles(geom)]
    if not parts:continue
    arr = np.concatenate(parts)
    if np.any(np.linalg.norm(arr-np.roll(arr,-1,axis=1),axis=-1)>.05):
        arr = np.concatenate(list(subdivide(arr)))
    points = np.rint(arr.reshape(-1,3)*32767).astype('<i2')
    unique,rev = np.unique(points,axis=0,return_inverse=True)
    faces.extend((rev.flatten()+len(vertices)).tolist())
    pid=ids.index(f.get_reconstruction_plate_id())
    for v in unique:
        vertices.append([*v,pid,min(start,4000),max(-100,end) if end>0 else -100])
print('vertices',len(vertices),'faces',len(faces)//3,flush=True)
def pack(x):
    return base64.b64encode(x.tobytes()).decode()
with open('motion.js','w') as fp:
    fp.write('const plateData='+json.dumps(dict(
        ids=ids,ages=ages,
        points=pack(np.array(vertices,dtype='<i2')),
        indices=pack(np.array(faces,dtype='<u4')),
        poles=pack(np.rint(quats*32767).astype('<i2'))
    ))+';\n')
