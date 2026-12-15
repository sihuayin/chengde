"""Find short, compatible gaps between mapped roads. Never bridge open water or large grade differences."""
from geography import *
from shapely import Point,LineString,Polygon
axis=np.array(json.load(open('boulevard.json'))['p'])[:,:3]
data=json.load(open('paths-test.json'))
ps=[np.array(p['points']) for p in data if p['id']>=0]+[axis]
lines=[LineString(p[:,::2]) for p in ps]
grid=s.STRtree(lines)
obs=[Polygon(r[0]) for f,k,r in buildings]+[Polygon(r[0]) for r in urban['water']+south['water']]
ob=s.STRtree(obs)
result=[]
for i,a in enumerate(ps[:-1]):
 if data[i]['kind'] in ('trunk','motorway'):continue
 for sign in [1,-1]:
  p=a[::sign]
  nose=Point(p[0,::2])
  near=grid.query(nose.buffer(16))
  dst=sorted((float(lines[j].distance(nose)),j) for j in near if j!=i)
  if not dst or dst[0][0]<1.3:continue
  for gap,j in dst:
   if gap>15:break
   if j<len(data) and data[j]['kind'] in ('trunk','motorway'):continue
   u=lines[j].project(nose)
   v=np.array(lines[j].interpolate(u).coords[0])
   c=p[0,::2]-p[1,::2]
   if gap<=1.2 or np.dot(v-p[0,::2],c)<.63*gap*np.linalg.norm(c):continue
   row=ps[j]
   y=np.interp(u,np.hstack([0,np.cumsum(np.linalg.norm(np.diff(row[:,::2],axis=0),axis=1))]),row[:,1])
   if abs(p[0,1]-y)>gap*.115+.12:continue
   link=LineString([p[0,::2],v])
   if len(ob.query(link.buffer(2.24),predicate='intersects')):continue
   if any(link.hausdorff_distance(k)<1.8 for k,b in result):continue
   if max(abs(height(*link.interpolate(t,normalized=True).coords[0])+.51-((1-t)*p[0,1]+t*y)) for t in [.2,.5,.8])>1:continue
   result.append((link,[p[0].tolist(),[float(v[0]),float(y),float(v[1])],min(7,data[i]['w']),data[i].get('name','')]))
   break
print('approved visual joins',len(result))
export('links48',[v for _,v in result])
