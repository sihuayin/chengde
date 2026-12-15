"""Site-specific height, use and hydrography constraints in metres. Offline inputs."""
import numpy as np, shapely as s,pyproj,json,gzip,math
from pathlib import Path
from scipy import ndimage as nd
from regional import features,parts
from collections import Counter
def save(file,v):Path(file+'.json').write_text(json.dumps(v,separators=(',',':'),ensure_ascii=False))
data=json.load(open('atlas112.json'));stats={}
src=s.from_wkt(json.load(gzip.open('geo/sheets129.json.gz')));idx=s.STRtree(src)
a=np.load('geo/grid109.npz');grid=np.maximum(0,a['grid']);tr=pyproj.Transformer.from_crs(4326,'ESRI:54009',always_xy=True)
dem=np.load('geo/range49.npz');elev=dem['heights'].astype(float)
def heights(x,y):
 u,v=tr.transform(x,y)
 return nd.map_coordinates(grid,[(a['corner'][1]-v)/100-.5,(u-a['corner'][0])/100-.5],order=1)
widths=dict(motorway=15,trunk=14,primary=12,secondary=10,tertiary=8,rail=4)
codes=dict(residential=1,school=2,college=2,university=2,hospital=3,industrial=4,commercial=5,retail=5)
area=s.box(-4410,-4410,4410,4410)
for i in range(1,17):
 r=data['regions'][str(i)];x,y=r['lon'],r['lat'];K=111319.49*math.cos(math.radians(y));b=r['buildings'];n=len(b)
 if i in [1,13,14,15,16]:
  Z,X=np.mgrid[-4800:4801:25,-4800:4801:25];old=nd.map_coordinates(np.reshape(r['h'],(193,193)).astype(float),[96+Z/50,96+X/50],order=1)
  U=(x-dem['west']+X/K)*dem['cols'];V=(dem['north']-y+Z/111319.49)*3600
  mix=np.clip(np.minimum.reduce([U,V,elev.shape[1]-1-U,elev.shape[0]-1-V])/8,0,1)
  raw=nd.map_coordinates(elev,[V,U],order=1,mode='nearest')
  H=old*(1-mix)+raw*mix;r['n']=384;r['h']=np.rint(H).astype(int).ravel().tolist()
 segs={};ex=[];uses=[];classes=[]
 for l,c,q in features(x,y,13,4580):
  if not q.intersects(area):continue
  if l=='transportation' and c in widths:
   for g in parts(q.intersection(area),'LineString'):
    p=np.array(g.simplify(.85).coords).round(1)
    if len(p)>1:segs[tuple(p.ravel())]=widths[c];ex.append(s.LineString(p).buffer(widths[c]*.48))
  elif l=='water':ex.extend(parts(s.make_valid(q),'Polygon'))
  elif l=='landuse' and c in codes:
   for p in parts(q,'Polygon'):uses.append(p);classes.append(codes[c])
 r['streets']=[[w,*p] for p,w in sorted(segs.items())]
 obstacles=s.STRtree(ex);zoning=s.STRtree(uses)
 base=[s.Polygon(np.reshape(q[1:],(-1,2))) for q in b];exist=s.STRtree(base)
 local=s.transform(src[np.sort(idx.query(s.box(x-.054,y-.041,x+.054,y+.041)))],lambda pts:(pts-[x,y])*[K,-111319.49])
 seen=set()
 for poly in s.simplify(local[s.within(local,area)],.45):
  for p in parts(poly,'Polygon'):
   if p.area<27 or not p.is_valid or exist.query(p,predicate='intersects').size:continue
   ring=np.round(np.array(p.exterior.coords)[:-1],1)
   key=tuple(np.round(p.centroid.coords[0],0))
   if key in seen or not s.Polygon(ring).is_valid:continue
   seen.add(key);base.append(s.Polygon(ring));b.append([5 if p.area<170 else 9 if p.area<420 or p.area>2000 else 15,*ring.ravel().tolist()])
 if not len(base):continue
 u,v=s.get_coordinates(s.centroid(base)).T;hg=heights(x+u/K,y-v/111319.49)
 out=[];types=[];rej=0;cal=0;H=np.reshape(r['h'],(r['n']+1,)*2)
 for j,p in enumerate(base):
  if not p.is_valid or not p.area:continue
  if obstacles.query(p,predicate='intersects').size:rej+=1;continue
  pts=np.array(p.exterior.coords)
  if np.ptp(nd.map_coordinates(H,(pts.T[::-1]+4800)*(r['n']/9600),order=1,mode='nearest'))>max(10,.35*math.sqrt(p.area)):continue
  c=max((classes[t] for t in zoning.query(p.centroid,predicate='within')),default=0)
  h=b[j][0]
  if hg[j]>3 and i not in [5,6] and (j>=n or i not in [1,13,14,15,16]):
   h=.34*h+.66*float(hg[j]);cal+=1
  h=min(h,8 if i in (5,6) else 11 if p.area<170 else 22 if c==4 or p.area>2800 else 66)
  out.append([round(h,1),*b[j][1:]]);types.append(c)
 r['buildings']=out;r['zoning']=types
 stats[str(i)]=dict(original=n,candidates=len(base)-n,conflicts=rej,kept=len(out),ghsl=cal,classes=dict(Counter(types)),grid=r['n'])
 print(i,n,len(base)-n,rej,len(out),cal,flush=True)
save('atlas132',data);save('survey132',stats)
print('net',sum(r['kept']-r['original'] for r in stats.values()))
