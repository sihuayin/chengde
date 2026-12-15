"""V14. Classify footprints with mapped land use as a prior and infer unlabeled examples."""
from geography import *
from collections import Counter
from shapely import STRtree
zones={'school':3,'university':3,'college':3,'hospital':4,'industrial':5,'retail':2,'commercial':2}
district=[(q,zones[p['class']]) for q,p in g['landuse'] if p.get('class') in zones]
idx=STRtree([q for q,k in district])
use=[];yards=[];school=[]
for i,(f,style,poly) in enumerate(buildings):
 shape=s.Polygon(poly[0]);x,z=shape.centroid.coords[0]
 a=shape.area
 kind=7 if style==2 else 2 if style==1 else 6 if f<=2 and a<=360 else 1 if f>=8 else 0
 hits=idx.query(shape.centroid,predicate='within')
 if len(hits) and style!=2:kind=district[hits[0]][1]
 if abs(x-700)<140 and abs(z-1750)<150:
  dx=x-696;dz=z-1750
  if abs(dx*.86+dz*.51)<90 and abs(-dx*.51+dz*.86)<49:kind=8
 if abs(x+713)<27 and abs(z-635)<27:kind=8
 # Avoid duplicate buildings under the hand-modeled island pavilion.
 if abs(x-53)<18 and abs(z+856)<19:kind=8
 if kind==6 or kind==5:
  with np.errstate(invalid='ignore',divide='ignore'):hull=s.oriented_envelope(shape)
  if hull.area and a/hull.area>.78 and len(poly)==1 and a>54:
   coords=np.array(hull.exterior.coords)[:4]
   if np.linalg.norm(coords[0]-coords[1])<np.linalg.norm(coords[1]-coords[2]):coords=np.roll(coords,1,axis=0)
   yards.append([i,*np.round(coords,1).ravel().tolist()])
 use.append(kind)
for v,p in g['landuse']:
 if p.get('class')!='pitch' or v.area<500:continue
 with np.errstate(invalid='ignore',divide='ignore'):q=s.oriented_envelope(v)
 pts=np.array(q.exterior.coords)[:4]
 if np.linalg.norm(pts[0]-pts[1])<np.linalg.norm(pts[1]-pts[2]):pts=np.roll(pts,1,axis=0)
 school.append(np.round(pts,1).tolist())
print('typology',Counter(use),'rectilinear roofs',len(yards),'pitches',len(school))
export('districts',dict(use=use,slopes=yards,pitches=school))
