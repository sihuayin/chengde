"""Apply gridded building-height priors, summer imagery, urban shadows and bank landscaping."""
from pathlib import Path
import numpy as np, json, math, pyproj, shapely as s
from scipy import ndimage as nd
from PIL import Image,ImageDraw
d=json.load(open('data.json'));g=np.load('geo/anbh.npz')
V=g['grid'];cx,cy=g['corner']
bs=d['buildings'];b=[s.Polygon(r[0],r[1:]) for f,sty,r in bs];areas=s.area(b)
X,Z=s.get_coordinates(s.centroid(b)).T
p=pyproj.Transformer.from_crs(4326,'ESRI:54009',always_xy=True)
x,y=p.transform(117.94+X/84039.37348,40.98-Z/111319.49)
u=(x-cx)/100-.5;v=(cy-y)/100-.5
raw=nd.map_coordinates(V,[v,u],order=0)
print('Height distribution, m',np.percentile(raw,[0,10,25,50,75,90,98,100]))
rng=np.random.default_rng(120)
base=np.array([row[0] for row in bs])
# Fit block-level means to height priors with limited variation between adjoining lots.
counts=0;total=0; levels=[];bb=s.bounds(b);tree=s.STRtree(b)
for i,(f,kind,r) in enumerate(bs):
 area=areas[i];a=raw[i]
 if kind!=2 and a>1.2 and area>88:
  factor=np.clip((area/340)**.34,.5,1.38)
  if area>2850:factor=.84
  model=f*.30+.7*a/3.18*factor
  if f>=11 and area>410 and a>13:model=max(model,.59*f+.51*a/3.22)
  if area<155:model=min(model,4)
  f2=int(np.clip(round(model),1,29));counts+=1;total+=f!=f2;bs[i][0]=f=f2
 levels.append(f)
d['sourceCount']=counts
print('priors',counts,'changed',total,'floors',np.percentile(levels,[10,50,80,95,99,100]))
# Pixel-accurate ground shadow and contact occlusion
n=3072
im=Image.new('L',(n,n));solid=ImageDraw.Draw(im)
top=np.zeros((n,n),'f')
for i in np.argsort(levels):
 solid.polygon([((x+6144)/4,(z+6144)/4) for x,z in bs[i][2][0]],min(254,levels[i]*3+2))
top=np.asarray(im).astype('f')
shad=top.copy()
for m in range(1,22):
 shad=np.maximum(shad,np.roll(top,(round(-m*.82),m),(0,1))-m*3.9)
shade=nd.gaussian_filter((shad>0).astype('f'),.95)
shadowNear=nd.gaussian_filter((top>0).astype('f'),3)
sat=np.asarray(Image.open('geo/summer.png').resize((n,n),Image.Resampling.BICUBIC)).astype('f')
original=np.asarray(Image.open('earth.webp')).astype('f')
S=(np.sqrt(sat/255.)*255+sat)*.5
S=S*np.array([.92,.978,1.02],dtype='f')[None,None,:]
A=(S*.50+original*.5)
rng2=np.random.default_rng(128)
# Add staggered rows of willows and shrubs along bank polygons, excluded from buildings/major roads
banks=[s.Polygon(v[0],v[1:]) for v in d['water']]
river=max(banks,key=lambda p:p.area)
bmask=s.union_all([p for p in banks]);s.prepare(bmask)
roads=[s.LineString(v).buffer(w*.5+1) for w,br,k,v in d['roads'] if k not in ['path','rail']]
road=s.union_all(roads);s.prepare(road)
trees=np.array(d['trees']).reshape(-1,3)
pts=[]
for margin in (5,9,17):
 edge=river.buffer(margin).exterior
 for j in np.arange(0,edge.length,7.8):
  a,bz=edge.interpolate(j).coords[0]
  if not -2760<bz<3470:continue
  a+=rng2.uniform(-1.9,1.9);bz+=rng2.uniform(-1.9,1.9)
  if s.contains_xy(road,a,bz) or s.contains_xy(bmask,a,bz) or len(tree.query(s.Point(a,bz),predicate='dwithin',distance=2)):continue
  if rng2.random()<.12:continue
  pts.append([round(a),round(bz),int(rng2.integers(5,11) if margin==5 else rng2.integers(7,17))])
trees=np.vstack([trees,pts])
trees=trees[~((np.abs(trees[:,0]+772)<24)&(trees[:,1]>473)&(trees[:,1]<731))]
d['trees']=trees.ravel().tolist()
crowns=np.zeros_like(shade)
for a,z,h in trees:
 x=int((a+6144)//4);y=int((z+6144)//4)
 if 1<x<n-3 and 3<y<n-1:crowns[y-1,x+1]=h/12.
ao=(1-.23*shade-.25*shadowNear)*(1-np.clip(nd.gaussian_filter(crowns,1.28)*2.6,0,.33))
A=A*ao[:,:,None]
print('bank trees',len(pts),'total',len(trees))
Image.fromarray(np.clip(A,0,255).astype('uint8')).save('earth.webp',quality=91)
Path('enhanced.json').write_text(json.dumps(d,separators=(',',':')))
