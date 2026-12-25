from streetgraph import *
# Eight linked legs, plus two short approach transitions where divided carriageways do not connect.
find,streets,points=network()
raw=[];ids=set()
def leg(a,b):
 p,u=find(a,b)
 raw.extend(p)
 ids.update(u)
raw.extend([[1740,10742],[1550,10599],[1478,10546],[1430,10524],[1384,10523],[1318,10531]])
leg((1318,10535),(1055,6666))
leg((1055,6666),(1489,4892))
leg((1489,4892),(1026,3436))
leg((1026,3436),(-38,1395))
leg((-38,1395),(-772,584))
leg((-772,584),(-682,230))
raw.extend([(-672,201),(-657,171),(-638,150)])
leg((-641,148),(-359,33))
leg((-359,33),(419,-3681))
# the branch of the north temple ring is disconnected in the supplied extract
raw.extend([(435,-3750),(438,-3791)])
R=LineString(raw).simplify(.47)
print('raw',np.round(R.simplify(34).coords).astype(int).tolist())
# smooth split carriageways and coordinate jumps, preserve the mapped street alignment
def samplePath(r,step):
 return s.get_coordinates(s.line_interpolate_point(r,np.linspace(0,r.length,int(r.length/step+1))))
p=samplePath(R,1.5)
for axis in [0,1]:p[:,axis]=nd.gaussian_filter1d(p[:,axis],12,mode='nearest')
R=LineString(p);p=samplePath(R,4)
x,z=p.T
x0=x.copy();weight=np.clip((163-abs(z-590))/54,0,1)*np.clip((54-abs(x+772))/32,0,1)
p[:,0]=x*(1-weight)+(-772.08+(z-590)*.0123)*weight
R=LineString(p);p=samplePath(R,4);x,z=p.T
length=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
dz,dx=np.gradient(z),np.gradient(x)
n=np.column_stack((-dz,dx))/np.hypot(dx,dz)[:,None]
xy=sample(x,z)
waterY=3.12-.00265*z
wet=s.union_all([s.make_valid(s.Polygon(poly[0],poly[1:])) for poly in urban['water']+south['water']])
wet=s.contains_xy(wet,x,z)
bridge=nd.maximum_filter1d(wet.astype(int),size=6)
a=nd.gaussian_filter1d(bridge.astype(float),4.1)
H0=np.fromfile('relief.bin','<i2').reshape(H.shape).astype(float)/10
high=np.max(np.array([sample(x+n[:,0]*w,z+n[:,1]*w,H0) for w in [-7,-4,0,4,7]]),axis=0)
y=np.maximum.reduce([xy+.8,high+.24,waterY+(6.52*a)])
y=nd.gaussian_filter1d(y,2.2)
y=np.maximum(y,xy+.71)
y[:94]=np.maximum(y[:94],-17.22)
# Keep ramp grades under 8.5 percent, plus a small crest curve.
for v in (y,y[::-1]):
 for j in range(1,len(y)):v[j]=max(v[j],v[j-1]-.34)
y=nd.gaussian_filter1d(y,1.3)
weight=np.clip((147-abs(z-590))/30,0,1)*np.clip((54-abs(x+772))/32,0,1)
y=y*(1-weight)+14.92*weight
for v in (y,y[::-1]):
 for j in range(1,len(y)):v[j]=max(v[j],v[j-1]-.34)
# grade terrain in the road reserve and keep the visible banks intact
dist,nearest=cKDTree(p).query(np.column_stack((X.ravel(),Z.ravel())))
dist=dist.reshape(X.shape);nearest=nearest.reshape(X.shape)
q=np.clip((31-dist)/17,0,1)
hh=H0-q*np.maximum(0,H0-y[nearest]+.54)
# Remove four isolated 6.5 m canopy samples inside the two flat Moon Island courts.
for gx,gz,level in [(-80,-560,4.0),(-64,-560,4.0),(-64,-576,4.1),(-64,-592,4.1)]:
 hh[384+gz//16,384+gx//16]=level
Path('graded.bin').write_bytes(np.rint(hh*10).astype('<i2').tobytes())
stops=[]
for name,j,u,v in [('承德南站',8,1740,10742),('东南山大桥',9,2190,9070),('迎宾路',9,1430,5510),('武烈路',0,984,3150),('承德大桥',7,40,1460),('南营子大街',6,-772,688),('丽正门',5,-494,23),('避暑山庄',1,309,-260),('山庄路',2,78,-2018),('普宁寺',10,409,-3478)]:
 at=R.project(Point(u,v))
 stops.append([name,round(at),j])
print(stops,'total length',R.length,'max grade',abs(np.diff(y)).max()/4)
assert all(a[1]<b[1] for a,b in zip(stops,stops[1:]))
# Remove conflicting footprints from render list only.
shapes=[s.make_valid(s.Polygon(poly[0])) for f,k,poly in buildings]
hide=np.flatnonzero(s.intersects(shapes,R.buffer(9.95))).tolist()
print('excluded',len(hide))
dst=cKDTree(p)
t=np.reshape(urban['trees']+south['trees'],(-1,3));d=dst.query(t[:,:2])[0]
trim=np.flatnonzero(d<12).tolist()
print('roadside clearance',len(trim))
# Flag road pieces where the upgraded road replaces V12 guardrails and traffic.
old=[]
for i,(w,b,k,pts) in enumerate(roads):
 if k in ('rail','path'):continue
 line=LineString(pts)
 if line.length<1:continue
 test=samplePath(line,9)
 distance=dst.query(test)[0]
 if (distance<7.33).mean()>.42 or (b and k not in ('motorway','trunk') and (distance<10.55+w*.5).mean()>.43):old.append(i)
print('roads replaced',len(old))
print('bridges',[(int(length[i]),int(x[i]),int(z[i])) for i in np.where(np.diff(bridge)>0)[0]])
signs=[]
for w,b,k,row in roads:
 if k not in ['secondary','primary','trunk','tertiary','minor']:continue
 for v in [row[0],row[-1]]:
  d,i=dst.query(v)
  if d<10 and not bridge[i] and 42<length[i]<R.length-45 and all(abs(s-i)>32 for s in signs):signs.append(int(i))
print('crossings',len(signs))
export('boulevard',dict(p=np.round(np.column_stack((x,y,z,a)),3).tolist(),stops=stops,hide=hide,trim=trim,old=old,intersections=sorted(signs)))
