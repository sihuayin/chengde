"""Derive accessible road labels, parking lots, junction ramps and tunnel profile from local OSM data."""
from geography import *
from scipy.spatial import cKDTree
from shapely import Point,LineString
b=json.load(open('boulevard.json'))
axis=np.asarray(b['p']);A=LineString(axis[:,::2])
# Surveyed street names where geometric correspondence is close.
names=[(v,p.get('name')) for v,p in g['transportation_name'] if p.get('name') and v.length>0]
tree=s.STRtree([v for v,k in names])
tags={}
access=[]
for i,(w,br,k,p) in enumerate(roads):
 if k in ('rail','path') or i in b['old']:continue
 ln=LineString(p)
 if ln.length<4:continue
 mid=ln.interpolate(.5,normalized=True)
 ids=tree.query(mid.buffer(18))
 if len(ids):
  pts=[ln.interpolate(t,normalized=True) for t in [.1,.35,.65,.9]]
  d,j=min((np.mean([names[j][0].distance(pt) for pt in pts]),j) for j in ids)
  if d<8:tags[i]=names[j][1]
 if br or k=='motorway' or k=='trunk':continue
 for j,e in enumerate([p[0],p[-1]]):
  pt=Point(e);q=A.project(pt);d=A.distance(pt)
  if d>13 or q<20 or q>A.length-20 or abs(q-13254)<210 and i!=973:continue
  near=A.interpolate(q);test=ln.interpolate(min(21,ln.length)*(-1 if j else 1))
  if A.distance(test)<d+5 or A.distance(test)<13:continue
  off=np.abs(axis[int(q/4),1]-height(*e))
  if off>4:continue
  access.append([i,j,round(q,2)])
print('labeled',len(tags),'approaches',len(access),[a for a in access if 12900<a[-1]<13470])
tunnel=next(a for a,p in g['transportation'] if p.get('brunnel')=='tunnel' and a.distance(Point(-1935,747))<9)
pts=s.get_coordinates(s.line_interpolate_point(tunnel,np.linspace(0,tunnel.length,81)))
h=np.fromfile('graded.bin','<i2').reshape(H.shape)*.1
y=sample(*pts.T,h)+.51
t=np.linspace(0,1,len(pts))
profile=y[0]*(1-t)+y[-1]*t-7.9*np.sin(t*np.pi)
bore=np.column_stack([pts[:,0],np.minimum(nd.gaussian_filter1d(y,2),profile),pts[:,1]])
bore[[0,-1],1]=y[[0,-1]]
parking=[]
obs=s.STRtree([s.make_valid(s.Polygon(r[0])) for f,k,r in buildings]+[s.make_valid(s.Polygon(p[0])) for p in urban['water']]+[A.buffer(12)])
public=[LineString(r) for w,br,c,r in roads if c not in ('path','rail','service')]
streets=s.STRtree(public)
for a,p in g['poi']:
 if p.get('class')!='parking':continue
 x,z=a.centroid.coords[0]
 if not -6000<z<6000:continue
 for w in [28,20,14]:
  test=s.box(x-w/2,z-7,x+w/2,z+7)
  if len(obs.query(test,predicate='intersects')) or len(streets.query(test.buffer(3),predicate='intersects')):continue
  Hs=sample(*s.get_coordinates(test).T,h)
  if Hs.max()-Hs.min()>3:continue
  parking.append([round(x,2),round(z,2),w,round(Hs.max()+.31,2)]);break
print('parking',parking,'bore',round(tunnel.length),bore[[0,-1]].tolist())
print('streetnames',[(i,tags.get(i)) for i in [344,345,973,926,927,977,956,989]])
export('streets28',dict(tags=tags,access=access,parking=parking,tunnel=bore.round(3).tolist()))
