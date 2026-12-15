"""Check the centerline and sidewalk heights against Three.js's triangular surface."""
import numpy as np,json
from pathlib import Path
from shapely import Polygon,LineString,make_valid,intersects
def read(name):return json.loads(Path(name+'.json').read_text())
axis=read('boulevard')
p=np.array(axis['p'])
h=np.fromfile('graded.bin','<i2').reshape(1153,769)*.1
X,Y,Z,A=p.T
def sample(x,z):
 u=x/16+384;v=z/16+384
 i=u.astype(int);j=v.astype(int)
 a=u-i;b=v-j
 return np.where(a+b<=1,h[j,i]*(1-a-b)+a*h[j,i+1]+b*h[j+1,i],h[j+1,i+1]*(a+b-1)+(1-a)*h[j+1,i]+(1-b)*h[j,i+1])
l=np.hypot(np.diff(X),np.diff(Z))
assert np.all(np.isfinite(p)) and np.all(l>3.9) and l.max()<4.1
assert np.max(abs(np.diff(Y))/l)<.086
print('Road length %.2f m across %d segments. Max sampled grade %.2f%%.'%(sum(l),len(l),np.max(abs(np.diff(Y))/l)*100))
b=read('urban')['buildings']+read('south')['buildings'];d=read('districts')
omitted=set(axis['hide'])|{i for i,t in enumerate(d['use']) if t==8}
shapes=[make_valid(Polygon(r[0],r[1:])) for i,(f,k,r) in enumerate(b) if i not in omitted]
street=LineString(p[:,::2])
print('Rendered core footprints',len(shapes),'omitted',len(omitted))
assert not intersects(shapes,street.buffer(9.9)).any()
dx=np.gradient(X);dz=np.gradient(Z);s=np.hypot(dx,dz)
station=np.r_[0,np.cumsum(l)]
for side in [-9.47,-8.94,-5.66,-3.12,0,3.12,5.66,8.94,9.47]:
 x=X-side*dz/s;z=Z+side*dx/s
 spread=Y+(.16 if abs(side)>7 else 0)-sample(x,z)
 print('Side %+.2f • minimum clearance %+.3f • blocked rows %d'%(side,min(spread),sum(spread<0)),np.round(station[spread<0][:8]))
 assert spread.min()>0
