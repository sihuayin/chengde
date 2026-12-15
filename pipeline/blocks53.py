"""V53. Refine external outlines, keep entrances to the driving corridor clear and
regularise inconsistent levels only for aligned residential rows of similar size."""
from geography import *
from scipy.spatial import cKDTree
import pyproj
b=json.load(open('boulevard.json'));d=json.load(open('districts.json'))
last=json.load(open('built48.json'))
for i,r in last['outline'].items():buildings[int(i)][2][0]=r
for i,v in last['levels'].items():buildings[int(i)][0]=v
use=d['use'];skip=set(b['hide'])|{i for i,k in enumerate(use) if k==8}
axis=s.LineString(np.asarray(b['p'])[:,::2]).buffer(14)
s.prepare(axis)
raw=s.from_wkt(sum((json.load(open('geo/'+k+'.json')) for k in ['footprints','south','new48']),[]))
raw=s.make_valid(s.transform(raw,lambda p:(p-[117.94,40.98])*[84039.37348,-111319.49]))
raw=raw[s.get_type_id(raw)==3]
base=[s.Polygon(ring[0],ring[1:]) for _,_,ring in buildings]
p=s.make_valid(base);centers=s.get_coordinates(s.centroid(p));area=s.area(p)
with np.errstate(invalid='ignore',divide='ignore'):
 envelope=s.oriented_envelope(p)
assert np.all(s.is_valid(envelope)&~s.is_empty(envelope)) and np.isfinite(s.get_coordinates(envelope)).all()
angles=[]
for rect in envelope:
 c=np.diff(np.asarray(rect.exterior.coords),axis=0);v=c[np.argmax(np.linalg.norm(c,axis=1))]
 angles.append(np.arctan2(*v))
angles=np.array(angles)
cell=np.load('geo/anbh.npz')
x,y=pyproj.Transformer.from_crs(4326,'ESRI:54009',always_xy=True).transform(117.94+centers[:,0]/84039.37,40.98-centers[:,1]/111319.49)
heightgrid=nd.map_coordinates(cell['grid'],[(cell['corner'][1]-y)/100-.5,(x-cell['corner'][0])/100-.5],order=1)
ix=s.STRtree(raw);kdt=cKDTree(centers)
changes={};levels={};units={};orig=np.array([a[0] for a in buildings])
for i,poly in enumerate(base):
 if i in skip or buildings[i][1]==2:continue
 if poly.is_valid and not axis.intersects(poly) and not poly.interiors:
  for j in ix.query(poly.centroid,predicate='within'):
   c=raw[j]
   if len(c.interiors) or abs(c.area-area[i])>.065*area[i]:continue
   if c.hausdorff_distance(poly)>1.37 or poly.intersection(c).area/max(c.area,area[i])<.943:continue
   c=c.simplify(.075);coords=np.array(c.exterior.coords)[:-1].round(2)
   if 4<=len(coords)<75 and s.Polygon(coords).is_valid and (len(coords)>len(poly.exterior.coords)-1 or c.hausdorff_distance(poly)>.29):
    changes[i]=coords.tolist()
   break
 if use[i] not in [0,1] or not 180<area[i]<2450 or orig[i]<3:continue
 neighbors=[j for j in kdt.query_ball_point(centers[i],157) if i!=j and use[j]==use[i] and orig[j]>=3 and abs(np.sin(angles[i]-angles[j]))<.139 and .76<area[j]/area[i]<1.32]
 if len(neighbors)<2:continue
 units[i]=min([i]+neighbors)
 f=orig[i];target=np.median(orig[neighbors])
 if heightgrid[i]>5:target=.68*target+.32*np.clip(heightgrid[i]/3.25,2,22)
 revised=int(np.clip(np.rint(.36*f+.64*target),f-4,f+4))
 if revised!=f:levels[i]=revised
print('reliable outline refinements',len(changes),'neighborhood floors',len(levels),'matching units',len(units))
export('blocks53',dict(outline=changes,levels=levels,units=units))
