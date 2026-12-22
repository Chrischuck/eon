import pygplates as pg,glob
model=pg.RotationModel(glob.glob('sources/Rotations/*/*.rot'))
point=pg.PointOnSphere(21.3,-89.5)
plate=pg.PlatePartitioner('sources/StaticPolygons/static_polygons.gpmlz',model).partition_point(point).get_feature().get_reconstruction_plate_id()
print(plate,(model.get_rotation(66,plate)*point).to_lat_lon())
