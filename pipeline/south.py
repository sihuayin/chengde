from southscan import collect
import numpy as np, shapely as s, json, math
from pathlib import Path
from PIL import Image,ImageDraw
from scipy import ndimage as nd
def pieces(g,name):
 if g.is_empty:return
 if g.geom_type==name:yield g
 elif hasattr(g,'geoms'):
  for c in g.geoms:yield from pieces(c,name)
D=json.load(open('urban.json'));B=6144
Z,X=np.mgrid[6144:12289:16,-6144:6145:16]
a=np.load('geo/dem.npy');cover=np.load('geo/cover.npy')
dx=111319.49*np.cos(np.deg2rad(40.98));dz=111319.49
tx=(117.94+180)/360*4096;ty=(1-np.arcsinh(np.tan(np.deg2rad(40.98)))/np.pi)/2*4096
p=360*dx/4096/256
H=nd.map_coordinates(a,[((ty-1533)*256-.5)+Z/p,((tx-3387)*256-.5)+X/p],order=1,mode='nearest')-325
land=nd.map_coordinates(cover,[(42-40.98+Z/dz)*12000-11*1024-.5,(117.94+X/dx-117)*12000-9*1024-.5],order=0,mode='nearest')
print(H.min(),H.max(),np.percentile(land,[1,50,99]))
H=nd.gaussian_filter(H,.68)
G=collect();bounds=s.box(-B,B,B,2*B)
rivers=s.union_all([q for q,p in G['water'] if q.area>500]).intersection(bounds).simplify(.9)
def xy(q):return np.round(q,1).tolist()
water=[[xy(np.asarray(r.coords)[:-1]) for r in [q.exterior,*q.interiors]] for q in pieces(rivers,'Polygon') if q.area>100]
def pix(r,step=16):return [tuple(v) for v in ((np.array(r)+[B,-B])/step)]
w=Image.new('L',(769,385));draw=ImageDraw.Draw(w)
for poly in water:
 for j,r in enumerate(poly):draw.polygon(pix(r),255 if not j else 0)
dist=nd.distance_transform_edt(np.asarray(w)==0)*16
waterY=3.12-.00265*Z
H=np.maximum(H,waterY+1.9)
# Use the same submerged bed as the core. The river plane is drawn by world.js.
bank=np.clip((dist-25)/76,0,1)
H=waterY-.57+bank*(H-waterY+.57)
H=H*(1-np.clip((420-np.hypot((X-1540)*.68,Z-10814))/140,0,1))+(np.clip((420-np.hypot((X-1540)*.68,Z-10814))/140,0,1)*-19.05)
far=nd.map_coordinates(np.array(D['far']).reshape(385,385).astype('f')*.1,[Z/96+192,X/96+192],order=1)
H=H+(far-H)*np.clip((np.maximum(abs(X),Z-B)-B+310)/310,0,1)
H+=(np.array(D['h'][-769:])*.1-H)*np.clip(1-(Z-B)/116,0,1)
houses=[];rng=np.random.default_rng(323)
raw=s.from_wkt(json.load(open('geo/south.json')))
b=s.make_valid(s.transform(raw,lambda pts:(pts-[117.94,40.98])*[dx,-dz]))
for shape in s.simplify(b[s.within(b,bounds)],.83):
 for v in pieces(shape,'Polygon'):
  if v.area<32 or v.intersects(rivers):continue
  x,z=v.centroid.coords[0]
  if abs(x-1600)<211 and abs(z-10770)<163:continue
  f=int(rng.integers(1,3) if v.area<180 else rng.integers(3,7) if v.area<420 else rng.integers(5,17) if v.area<1900 and z<9650 else rng.integers(2,6))
  houses.append([f,int(f>=12 or v.area>1600),[xy(np.asarray(v.exterior.coords)[:-1])]])
roads=[]
for q,pr in G['transportation']:
 c=pr.get('class');wid={'rail':4,'tertiary':10,'motorway':13,'trunk':15,'primary':14,'secondary':12,'minor':6,'service':4}.get(c)
 if not wid or pr.get('brunnel')=='tunnel':continue
 for ln in pieces(q.intersection(bounds),'LineString'):
  if ln.length<3:continue
  roads.append([wid,int(pr.get('brunnel')=='bridge' or ln.intersects(rivers) or c=='rail' and pr.get('layer')==1),c,xy(np.asarray(ln.simplify(.65).coords))])
color=np.zeros((*land.shape,3),'f')
color[:]=[117,132,79];color[land==10]=[65,98,61];color[land==50]=[153,151,137];color[land==40]=[152,146,89];color[land==80]=[85,128,106]
color+=rng.normal(0,10,land.shape)[:,:,None]
a=Image.fromarray(color.clip(0,255).astype('uint8')).resize((2048,1024),Image.Resampling.BICUBIC)
draw=ImageDraw.Draw(a)
for f,k,r in houses:draw.polygon(pix(r[0],6),(100,101,94))
for wid,b,k,r in roads:draw.line(pix(r,6),(145,139,127),max(2,round(wid/6)+2))
a.save('south.webp',quality=89)
st=[]
for _ in range(39000):
 i,j=map(int,[rng.integers(0,385),rng.integers(0,769)])
 if land[i,j] not in (10,30) or dist[i,j]<17 or abs(X[i,j]-1540)<440 and abs(Z[i,j]-10814)<260:continue
 st.extend([int(X[i,j]+rng.integers(-6,7)),int(Z[i,j]+rng.integers(-6,7)),int(rng.integers(6,15))])
print(len(roads),len(houses),len(water),len(st)//3)
Path('south.json').write_text(json.dumps(dict(h=np.rint(H*10).astype(int).ravel().tolist(),buildings=houses,water=water,roads=roads,trees=st),separators=(',',':')))
