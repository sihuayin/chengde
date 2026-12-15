from pathlib import Path
import mapbox_vector_tile as m,shapely as s,glob,numpy as np,math,collections,pickle
lat=40.98; lon=117.94; dx=111319.49*math.cos(math.radians(lat)); dz=111319.49
tx=(lon+180)/360*2**14; ty=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**14
tile=360/2**14*dx
g=collections.defaultdict(list)
for f in sorted(glob.glob('geo/14*.pbf')):
 x,y=map(int,Path(f).stem.split('-')[1:])
 for k,v in m.decode(open(f,'rb').read(),default_options={'y_coord_down':True}).items():
  for feat in v['features']:
   p=feat['properties']; geo=s.geometry.shape(feat['geometry'])
   geo=s.transform(geo,lambda pts:(pts/v['extent']+np.array([x-tx,y-ty]))*tile)
   geo=s.make_valid(geo)
   clip=s.box((x-tx)*tile,(y-ty)*tile,(x-tx+1)*tile,(y-ty+1)*tile)
   geo=s.intersection(geo,clip)
   if geo.is_empty:continue
   g[k].append((geo,p))
   if (p.get('name') and k in ['poi','waterway','mountain_peak','transportation_name']):print(k,p['name'],np.round(geo.centroid.coords[0]).astype(int),p.get('class'))
   if k=='water': print('water',p,np.round(geo.bounds).astype(int))
pickle.dump(g,open('geo/osm.pkl','wb'))
