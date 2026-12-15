"""Reuse pre-cropped Overture, GHSL ANBH, OpenFreeMap and Sentinel-2. No live calls."""
from geography import *
import pyproj,gzip
from regional import features as roads_in,parts
from scipy.spatial import cKDTree
data=json.load(open('atlas48.json'));stats={}
raw=json.load(gzip.open('geo/extra109.json.gz'))
source=s.from_wkt(list(raw))
a=np.load('geo/grid109.npz');grid=a['grid'];tr=pyproj.Transformer.from_crs(4326,'ESRI:54009',always_xy=True)
def heights(x,y):
 u,v=tr.transform(x,y)
 return nd.map_coordinates(np.maximum(0,grid),[(a['corner'][1]-v)/100-.5,(u-a['corner'][0])/100-.5],order=1)
for i in (1,13,14,15,16):
 r=data['regions'][str(i)];x,y=r['lon'],r['lat'];K=111319.49*math.cos(math.radians(y))
 b=r['buildings'];n=len(b)
 exist=s.STRtree([s.Polygon(np.array(q[1:]).reshape(-1,2)) for q in b])
 area=s.box(-3920,-3920,3920,3920)
 polys=s.transform(source,lambda pts:(pts-[x,y])*[K,-111319.49])
 seen=set()
 for poly in s.simplify(polys[s.within(polys,area)],.65):
  for p in parts(poly,'Polygon'):
   if p.area<37 or not p.is_valid or exist.query(p,predicate='intersects').size:continue
   ring=np.round(np.array(p.exterior.coords)[:-1],1)
   key=tuple(np.round(p.centroid.coords[0],0))
   if key in seen or not s.Polygon(ring).is_valid:continue
   seen.add(key);b.append([6 if p.area<180 else 11 if p.area<400 or p.area>1900 else 16,*ring.ravel().tolist()])
 shapes=[s.Polygon(np.array(q[1:]).reshape(-1,2)) for q in b]
 u,v=s.get_coordinates(s.centroid(shapes)).T;h=heights(x+u/K,y-v/111319.49)
 for j,t in enumerate(h):
  if t>3:
   cap=10 if shapes[j].area<155 else 25 if shapes[j].area>2300 else 63
   b[j][0]=round(float(np.clip(.32*b[j][0]+.68*t,4,cap)),1)
 widths=dict(motorway=15,trunk=14,primary=12,secondary=10,tertiary=8,rail=4)
 segs={}
 for layer,c,g0 in roads_in(x,y,13,4550):
  if layer!='transportation' or c not in widths:continue
  for l in parts(g0.intersection(area),'LineString'):
   p=np.array(l.simplify(1).coords).round(1)
   if len(p)>1:segs[tuple(p.ravel())]=widths[c]
 r['streets']=[[w,*p] for p,w in sorted(segs.items())]
 stats[str(i)]=[len(b)-n,int((h>3).sum()),len(segs)]
export('atlas112',data)
D=json.load(open('districts92.json'));B=json.load(open('boulevard.json'))
for k in ['built48','blocks53']:
 patch=json.load(open(k+'.json'))
 for j,r in patch['outline'].items():buildings[int(j)][2][0]=r
 for j,n in patch['levels'].items():buildings[int(j)][0]=n
use=json.load(open('districts.json'))['use']+D['classes']
buildings+=D['extra']
for j,f in D['levels'].items():buildings[int(j)][0]=f
base=s.make_valid([s.Polygon(r[0],r[1:]) for f,k,r in buildings])
tree=s.STRtree(base);centers=s.get_coordinates(s.centroid(base));kd=cKDTree(centers)
h=heights(117.94+centers[:,0]/84039.37,40.98-centers[:,1]/111319.49)
calibrated=0
for j,(f,k,r) in enumerate(buildings):
 if use[j] in (0,1,2,5) and k!=2 and h[j]>6 and abs(h[j]-3.25*f)>7 and abs(centers[j,0])>1520 and base[j].area>255 and f>=3:
  lvl=int(round(np.clip(.7*f+.3*h[j]/3.25,max(3,f-2),f+2)))
  if lvl!=f:D['levels'][str(j)]=lvl;calibrated+=1
avoid=[s.LineString(np.array(B['p'])[:,::2]).buffer(23),s.box(-1700,-4140,600,68),s.box(-860,396,-676,707),s.box(1230,10420,1940,11100),s.box(403,1420,920,1930),s.box(-1880,-3930,-1620,-3460),s.box(820,-2710,1410,-880)]
avoid+=[s.Polygon(w[0],w[1:]) for w in urban['water']+south['water']]+[s.LineString(q).buffer(w*.6+2.3) for w,k,n,q in roads if len(q)>1]+[s.LineString([(x,z) for x,y,z in p['points']]).buffer(p['w']*.6+2.8) for p in json.load(open('paths-test.json')) if len(p['points'])>1]
avoid+=[s.box(x-w/2-2,z-l/2-2,x+w/2+2,z+l/2+2) for x,z,w,l in json.load(open('streets28.json'))['parking']]
avoid+=[s.LineString(np.array(q[:4]).reshape(2,2)).buffer(14) for q in D['courts']]
ob=s.STRtree(avoid)
local=s.transform(source,lambda xy:(xy-[117.94,40.98])*[84039.37348,-111319.49])
added=[]
for p in local[s.within(local,s.box(-6090,-6090,6090,12200))]:
 if p.geom_type!='Polygon' or not p.is_valid or p.interiors or not 48<p.area<1900 or p.area/p.length<1.56:continue
 if tree.query(p,predicate='dwithin',distance=1).size or ob.query(p,predicate='dwithin',distance=1.5).size:continue
 x,z=p.centroid.coords[0];dist,i=kd.query([x,z])
 if dist>157 or use[i] not in (0,1,2,5,6):continue
 pts=np.array(p.simplify(.14).exterior.coords)[:-1].round(2)
 if np.ptp(sample(*pts.T))>5 or not s.Polygon(pts).is_valid or any(p.distance(q)<1.8 for q in added):continue
 added.append(p);D['classes'].append(use[i]);D['extra'].append([int(np.clip(round(h[i]/3.25),1,2 if p.area<175 else 9)),0,[pts.tolist()]])
 D['sources'].append('109/'+str(len(added)))
H=np.fromfile('graded.bin','<i2').reshape(1153,769)/10
rgb=np.asarray(Image.open('geo/oct89.png'),float)
block=s.STRtree([*base,*avoid,*added]);sites=[];occupied=[]
def plan(x,z,kind,W,L):
 p=s.box(x-W/2,z-L/2,x+W/2,z+L/2)
 if not (-5910<x<5910 and -5900<z<12000) or block.query(p,predicate='intersects').size or any(p.distance(q)<25 for q in occupied):return
 X,Z=np.array(p.exterior.coords).T
 if np.ptp(sample(X,Z,H))>1.25:return
 u,v=int(768+x/8),int(768+z/8);pixels=rgb[v-1:v+2,u-1:u+2];r,g,b=pixels.mean((0,1))
 if kind!='pitch' and (g>r*1.11 or g<54 or pixels.std()>40):return
 occupied.append(p);sites.append([round(x,1),round(z,1),W,L,kind])
for poly,prop in g['landuse']:
 if prop['class'] not in ('industrial','pitch','track') or poly.area<700:continue
 x,z=poly.representative_point().coords[0];plan(x,z,'factory' if prop['class']=='industrial' else 'pitch',22,13)
for j,(x,z) in enumerate(centers):
 if len(sites)>=112:break
 if j%3 or use[j] not in (0,1,2,5,6) or buildings[j][0]<3:continue
 for a,b in [(0,32),(0,-32),(38,0),(-38,0)]:
  plan(x+a,z+b,'factory' if use[j]==5 else 'square' if use[j] in (2,6) else 'parking' if j%2 else 'court',19,11)
from collections import Counter
stats['urban']=[len(added),calibrated,Counter(q[-1] for q in sites)]
D['yards']=sites;export('districts112',D);export('survey112',stats);print(stats)
