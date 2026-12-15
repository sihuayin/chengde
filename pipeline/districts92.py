"""Recover only unmatched source geometry, refine floor estimates, and fit residential court strips."""
from geography import *
import pyproj
from scipy.spatial import cKDTree
use=json.load(open('districts.json'))['use']
boulevard=json.load(open('boulevard.json'))
for key in ['built48','blocks53']:
 patch=json.load(open(key+'.json'))
 for j,r in patch['outline'].items():buildings[int(j)][2][0]=r
 for j,n in patch['levels'].items():buildings[int(j)][0]=n
raw=s.from_wkt(sum([json.load(open('geo/'+k+'.json')) for k in ['footprints','south','new48']],[]))
raw=s.make_valid(s.transform(raw,lambda xy:(xy-[117.94,40.98])*[84039.37348,-111319.49]))
raw=raw[(s.get_type_id(raw)==3)&(s.area(raw)>58)&(s.area(raw)<2100)]
base=s.make_valid([s.Polygon(r[0],r[1:]) for f,k,r in buildings])
tree=s.STRtree(base);centers=s.get_coordinates(s.centroid(base));kd=cKDTree(centers)
c=np.load('geo/anbh.npz')
def heights(pts):
 x,y=pyproj.Transformer.from_crs(4326,'ESRI:54009',always_xy=True).transform(117.94+pts[:,0]/84039.37,40.98-pts[:,1]/111319.49)
 return nd.map_coordinates(c['grid'],[(c['corner'][1]-y)/100-.5,(x-c['corner'][0])/100-.5],order=1)
h=heights(centers)
obstacles=s.STRtree([s.LineString(np.array(boulevard['p'])[:,::2]).buffer(21),s.box(-1700,-4140,600,68),s.box(-860,396,-676,707),s.box(1230,10420,1940,11100),s.box(403,1420,920,1930),s.box(-1880,-3930,-1620,-3460),s.box(820,-2710,1410,-880)]
 +[s.Polygon(w[0],w[1:]) for w in urban['water']+south['water']]
 +[s.LineString(q).buffer(w*.6+2.3) for w,k,n,q in roads if len(q)>1]
 +[s.LineString([(x,z) for x,y,z in p['points']]).buffer(p['w']*.6+2.8) for p in json.load(open('paths-test.json')) if len(p['points'])>1])
extra=[];add=[];land=np.load('geo/cover.npy')
seen={};source=[]
for j,poly in enumerate(raw):
 if poly.interiors or poly.area/poly.envelope.area<.34 or poly.area/poly.length<1.91:continue
 x,z=poly.centroid.coords[0]
 if not (-6090<x<6090 and -6090<z<12190):continue
 if tree.query(poly,predicate='dwithin',distance=1.35).size or obstacles.query(poly,predicate='dwithin',distance=1.5).size:continue
 distance,i=kd.query([x,z])
 if distance>100 or use[i] not in (0,1,2,5,6):continue
 r=poly.simplify(.16)
 pts=np.array(r.exterior.coords)[:-1].round(2)
 if not 4<=len(pts)<42 or not s.Polygon(pts).is_valid:continue
 if np.ptp(sample(*pts.T))>5.4:continue
 key=(int(x//90),int(z//90))
 if any(poly.distance(q)<1.3 for u in range(-1,2) for v in range(-1,2) for q in seen.get((key[0]+u,key[1]+v),[])):continue
 seen.setdefault(key,[]).append(poly)
 f=int(np.clip(np.rint((.45*buildings[i][0]+.55*max(1,h[i]/3.25))*min(1,(poly.area/320)**.4)),1,9))
 extra.append([f,0,[pts.tolist()]]);add.append(use[i]);source.append(j)
levels={};courts=[];boxes=[];area=s.area(base)
for i,(f,t,r) in enumerate(buildings):
 if t==2 or use[i] not in (0,1,2) or area[i]<200 or f<3:continue
 x,z=centers[i]
 if h[i]>=7.4 and not i in patch['levels'] and not (-1050<x<-490 and 140<z<720):
  ids=[j for j in kd.query_ball_point([x,z],193) if i!=j and use[i]==use[j] and .5<area[j]/area[i]<2 and buildings[j][0]>=3]
  if len(ids)>=4:
   mid=np.median([buildings[j][0] for j in ids])
   hint=np.clip(h[i]/3.25,2,24)
   if (hint-f)*(mid-f)>0:
    level=int(np.clip(round(.46*f+.34*mid+.2*hint),f-3,f+3))
    if level!=f:levels[i]=level
 if use[i]>1 or f<4 or x< -3400 or x>3000 or z< -3100 or z>11000:continue
 for (u,v),(a,b) in sorted(zip(r[0],r[0][1:]+r[0][:1]),key=lambda e:-math.dist(*e)):
  L=math.hypot(u-a,v-b)
  if L<24:break
  tx,tz=(a-u)/L,(b-v)/L
  nx,nz=-tz,tx
  if nx*(x-u)+nz*(z-v)>0:nx,nz=-nx,-nz
  def pt(s,d):return [round((u+a)*.5+tx*s+nx*d,2),round((v+b)*.5+tz*s+nz*d,2)]
  k=min(L/2-1.5,24)
  test=s.Polygon([pt(s*k,d) for s,d in [(-1,1.5),(1,1.5),(1,14),(-1,14)]])
  if tree.query(test,predicate='intersects').size or obstacles.query(test,predicate='intersects').size:continue
  if np.ptp(sample(*np.array(test.exterior.coords).T))>2.8 or any(test.intersects(q) for q in boxes):continue
  courts.append([*pt(-k,0),*pt(k,0),round(nx,5),round(nz,5)]);boxes.append(test);break
if extra:
 avoid=s.STRtree([s.Polygon(p[2][0]) for p in extra])
 courts=[r for r,box in zip(courts,boxes) if not len(avoid.query(box,predicate='intersects'))]
print('Original',len(base),'added',len(extra),'level revisions',len(levels),'courts',len(courts),'south',sum(1 for p in extra if p[2][0][0][1]>6144))
export('districts92',dict(extra=extra,classes=add,levels=levels,courts=courts,sources=source))
