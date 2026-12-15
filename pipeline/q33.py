from geography import *
import pyproj
b=json.load(open('boulevard.json'))
use=json.load(open('districts.json'))['use']
skip=set(b['hide'])|{i for i,k in enumerate(use) if k==8}
# Recover vertices from the source crop where the same outline overlaps by at least 92%.
r=s.from_wkt(json.load(open('geo/footprints.json'))+json.load(open('geo/south.json')))
r=s.make_valid(s.transform(r,lambda p:(p-[117.94,40.98])*[84039.37348,-111319.49]))
polys=[s.Polygon(ring[0],ring[1:]) for _,_,ring in buildings]
X,Z=s.get_coordinates(s.centroid(polys)).T
a=np.load('geo/anbh.npz')
x,y=pyproj.Transformer.from_crs(4326,'ESRI:54009',always_xy=True).transform(117.94+X/84039.37348,40.98-Z/111319.49)
H=nd.map_coordinates(a['grid'],[(a['corner'][1]-y)/100-.5,(x-a['corner'][0])/100-.5],order=1)
refined={};levels={}
ix=s.STRtree(r)
highway=s.LineString(np.array(b['p'])[:,::2]).buffer(13)
s.prepare(highway)
for i,poly in enumerate(polys):
 if i in skip:continue
 f,k,_=buildings[i]
 if i>=len(urban['buildings']) and H[i]>2 and poly.area>115 and k!=2:
  h=int(np.clip(np.round(.36*f+.64*H[i]/3.21*np.clip((poly.area/360)**.28,.6,1.35)),1,22))
  if f!=h:levels[i]=h
 if not poly.is_valid or len(poly.interiors) or highway.intersects(poly):continue
 for j in ix.query(poly.centroid,predicate='within'):
  q=r[j]
  if q.geom_type!='Polygon' or len(q.interiors) or len(q.exterior.coords)<=len(poly.exterior.coords):continue
  if q.intersection(poly).area/max(q.area,poly.area)<.92:continue
  q=q.simplify(.19)
  if len(q.exterior.coords)<=len(poly.exterior.coords):continue
  if q.hausdorff_distance(poly)>1.8:continue
  pts=np.round(np.asarray(q.exterior.coords)[:-1],2)
  if s.Polygon(pts).is_valid:refined[i]=pts.tolist()
  break
print('refined exterior count',len(refined),'GHSL south coverage',int(np.count_nonzero(H[len(urban['buildings']):]>2)),'adjusted',len(levels))
export('built48',dict(outline=refined,levels=levels))
