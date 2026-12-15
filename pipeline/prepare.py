import json,pickle,shapely as s, numpy as np, math,scipy.ndimage as nd
from pathlib import Path
from PIL import Image,ImageDraw
from shapely import geometry as sg
rng=np.random.default_rng(9312)
g=pickle.load(open('geo/osm.pkl','rb'))
lat=40.98; lon=117.94; dx=111319.49*math.cos(math.radians(lat)); dz=111319.49
tx=(lon+180)/360*2**12; ty=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**12
mpp=360*dx/4096/256
dem=np.load('geo/dem.npy');cover=np.load('geo/cover.npy')
B=6144
def xy(v):return np.round(v,1).tolist()
def parts(geo,kind):
 if geo.is_empty: return
 if geo.geom_type==kind:yield geo
 elif hasattr(geo,'geoms'):
  for p in geo.geoms:yield from parts(p,kind)
def rings(poly):
 return [xy(np.asarray(r.coords)[:-1]) for r in [poly.exterior,*poly.interiors]]
def h_orig(x,z):
 return nd.map_coordinates(dem,[((ty-1533)*256-.5)+z/mpp,((tx-3387)*256-.5)+x/mpp],order=1,mode='nearest')-325
def land(x,z):
 return nd.map_coordinates(cover,[(42-lat+z/dz)*12000-11*1024-.5,(lon+x/dx-117)*12000-9*1024-.5],order=0,mode='nearest')
def waterZ(x,z):return 1.15-z*.00265
d={}
clip=s.box(-B,-B,B,B)
water=s.union_all([v for v,p in g['water']]).intersection(clip)
water=water.buffer(.45).buffer(-.45).simplify(.58)
d['water']=[rings(p) for p in parts(water,'Polygon') if p.area>50]
roads=[]
for v,p in g['transportation']:
 c=p['class']; bridge=p.get('brunnel')=='bridge'
 if p.get('brunnel')=='tunnel' or c not in ('motorway','trunk','primary','secondary','tertiary','rail','minor','service','path'):continue
 w={'motorway':12,'trunk':12,'primary':11,'secondary':9,'tertiary':7,'rail':5,'minor':6,'path':3,'service':4}[c]
 if not p.get('oneway') and c in ['primary','secondary','trunk','tertiary']:w*=1.65
 for l in parts(v.intersection(clip),'LineString'):
  if l.length<1: continue
  coords=xy(np.asarray(l.simplify(.8).coords))
  roads.append([w,int(bridge),c,coords])
d['roads']=roads
# Estimate local ground by removing spikes in built-up areas. Smooth water margins.
Z,X=np.mgrid[-B:B+1:16,-B:B+1:16].astype('f')
H=h_orig(X,Z);a=land(X,Z)
urban=nd.gaussian_filter((a==50).astype('f'),2)
bottom=nd.grey_opening(H,size=5)
H=H-(H-bottom)*np.minimum(1,urban*1.7)
H=nd.gaussian_filter(H,.64);H+=np.maximum(H-28,0)*.13
def raster(polys,step):
 n=2*B//step+1
 im=Image.new('L',(n,n),0);d=ImageDraw.Draw(im)
 for v in polys:
  d.polygon([tuple(p) for p in (np.array(v.exterior.coords)+B)/step],255)
  for r in v.interiors:d.polygon([tuple(p) for p in (np.array(r.coords)+B)/step],0)
 return np.asarray(im)
wm=raster(parts(water,'Polygon'),16)
dist=nd.distance_transform_edt(wm<100)*16
hh=waterZ(X,Z)
H=np.maximum(H,hh+1.4)
H=(H-hh-1.4)*np.clip((dist-12)/60,0,1)+hh+1.4
for x,z,w,r in [(-1008,-3630,95,64),(6,-1929,16,18),(-358,-185,72,104),(-200,-750,125,157),(-76,-577,45,53),(-342,-53,61,34)]:
 weight=np.clip((1.45-np.sqrt(((X-x)/w)**2+((Z-z)/r)**2))*2,0,1)
 h0=H[round((z+B)/16),round((x+B)/16)]
 H=H*(1-weight)+h0*weight
H=np.where(dist<=32,hh+1.4,H)
def height(x,z):return nd.map_coordinates(H,[(z+B)/16,(x+B)/16],order=1,mode='nearest')
def storeH(h):return np.rint(h*10).astype(int).ravel().tolist()
d['h']=storeH(H)
Zf,Xf=np.mgrid[-18432:18433:96,-18432:18433:96].astype('f')
hf=h_orig(Xf,Zf);hf+=np.maximum(hf-28,0)*.13
m=np.clip((np.maximum(abs(Zf),abs(Xf))-B+288)/288,0,1)
d['far']=storeH(hf*m+height(Xf,Zf)*(1-m))
print('terrain',H.min(),H.max(), 'water',len(d['water']),'roads',len(roads),flush=True)
# Overture building exteriors and a deterministic approximation of heights and typologies
build=s.from_wkt(json.load(open('geo/footprints.json')))
build=s.transform(build,lambda v:(v-[lon,lat])*[dx,-dz])
build=s.make_valid(build[s.within(build,clip)])
build=s.simplify(build,.85); poly=[part for v in build for part in parts(v,'Polygon') if part.area>20]
special=s.union_all([s.box(-1102,-3704,-922,-3565),s.box(-405,-320,-306,-6),s.box(-22,-1955,33,-1906),s.box(-123,-605,-29,-482),s.box(-237,-860,-135,-689),s.box(1255,-1829,1330,-1750),s.box(-414,-3330,-289,-3135),s.box(465,-3955,541,-3855)])
rect=s.oriented_envelope(poly); centers=s.get_coordinates(s.centroid(poly));mask=~s.intersects(s.centroid(poly),s.union_all([special,water]))
buildings=[];kept=[]
for i,(v,(x,z)) in enumerate(zip(poly,centers)):
 if not mask[i] or rect[i].geom_type!='Polygon':continue
 a=v.area
 length,width=sorted(np.linalg.norm(np.diff(np.array(rect[i].exterior.coords)[:3],axis=0),axis=1),reverse=True)
 if width<2:continue
 old=(-720<x<240 and -2420<z<-10) or (-1860<x<850 and -4080<z<-3120) or (832<x<1420 and -1920<z<-1120)
 urban=(-2620<x<240 and 20<z<2330) or (-620<x<3730 and 1680<z<6100) or (-4200<x<-2450 and -1080<z<1300) or (415<x<1000 and -1690<z<2470)
 n=rng.random()
 if old: floors=1 if a<300 else 2
 elif a<80:floors=1 if n>.1 else 2
 elif a<190:floors=1+(n>.33)+(n>.84)
 elif urban:
  floors=rng.choice([3,5,6,7,8,11],p=[.17,.16,.31,.16,.07,.13])
  if a>400 and width>12 and n<(.34 if z>1600 else .19):floors=rng.choice([12,14,16,18,21,24])
  if width>38 or a>3800:floors=rng.choice([3,4,5,6,8])
  if a<300:floors=min(floors,5)
 else:floors=rng.choice([1,2,3,5,6] if a<550 else [2,4,5,6,7,9])
 style=2 if old else (1 if (floors>=9 and rng.random()<.33 or width>33 and urban and n<.18) else 0)
 buildings.append([int(floors),style,rings(v)]);kept.append(v)
print('buildings',len(kept),flush=True)
d['buildings']=buildings
# Ground cover and relief colour
n=3072;step=4
Z,X=np.mgrid[-B:B:step,-B:B:step].astype('f')+step*.5
a=land(X,Z); h=height(X,Z)
w=nd.gaussian_filter((a==10).astype('f'),2.4)
u=nd.gaussian_filter((a==50).astype('f'),3.6)
building=raster(kept,step)[:n,:n]>0
u=np.maximum(u,nd.gaussian_filter(building.astype('f'),4)*2.55).clip(0,1)
def noise(size):return nd.zoom(rng.normal(0,1,(n//size,n//size)).astype('f'),size,order=1)
v=noise(48)*.42+noise(12)*.36+noise(3)*.32+noise(1)*.36
forest=np.clip(.08+w*.85+v*.17+np.clip((h-35)/160,0,.42),0,1)
gz,gx=np.gradient(h,step); slopes=np.sqrt(gx*gx+gz*gz)
stone=np.clip((slopes-.38)*1.65+v*.22,0,.88)
shade=1+.16*v+.055*noise(2)+.14*np.clip((h-nd.gaussian_filter(h,8))/6,-1,1)
rgb=np.empty((n,n,3),'uint8')
for k in range(3):
 t=([153,157,99][k]*(1-forest)+[56,94,60][k]*forest)
 t=t*(1-stone)+[166,143,113][k]*stone
 t=t*(1-u)+[156,150,136][k]*u
 rgb[:,:,k]=np.clip(t*shade,0,255)
im=Image.fromarray(rgb); draw=ImageDraw.Draw(im)
rd=Image.new('L',(n,n),0); rdD=ImageDraw.Draw(rd)
for outer in [True,False]:
 for width,bridge,kind,pts in roads:
  if bridge:continue
  path=[tuple(p) for p in (np.array(pts)+B)/step]
  ww=max(1,round(width/step))
  draw.line(path,fill=(179,171,151) if outer or kind=='path' else (99,99,93),width=ww+int(outer)*2,joint='curve')
  rdD.line(path,fill=255,width=ww+2,joint='curve')
# shadows around blocks, vegetation near paths
rgb=np.asarray(im).astype('f')
near=nd.gaussian_filter(building.astype('f'),2.2)
shade=1-np.clip(near*.66,0,.42)
road=np.asarray(rd)>10
wat=raster(parts(water,'Polygon'),step)[:n,:n]>0
# Trees, concentrated within the central valley
density=(.014+.09*forest+.058*nd.gaussian_filter(road.astype('f'),2))*(1-u*.6)
density+=.09*((Z<-30)&(Z>-2600)&(X<300)&(X>-950))
density+=.2*nd.gaussian_filter(wat.astype('f'),3)
density+=.24*nd.gaussian_filter(road.astype('f'),4)+.054*u
density*=np.clip(1.65-np.sqrt(X**2+(Z+550)**2)/2800,.009,1)
ok=(~nd.maximum_filter(building|wat|road,size=3))&(slopes<.77)
ii,jj=np.nonzero(ok & (rng.random(density.shape,dtype='f')<density))
x=X[ii,jj]+rng.uniform(-2,2,len(ii));z=Z[ii,jj]+rng.uniform(-2,2,len(ii))
idx=~s.contains_xy(s.union_all([s.box(-1076,-3685,-944,-3571),s.box(-396,-310,-329,-19),s.box(-13,-1944,22,-1910),s.box(-107,-595,-73,-508),s.box(1270,-1806,1310,-1766),s.box(-401,-3280,-313,-3213),s.box(482,-3930,523,-3892)]),x,z)
idx &= ((x-2692)**2+(z+1907)**2>23**2)
x=x[idx];z=z[idx];ii=ii[idx];jj=jj[idx]
treeh=np.clip(rng.normal(10.4,3.5,len(ii)),4,20)
d['trees']=np.column_stack([np.rint(x),np.rint(z),np.rint(treeh)]).astype(int).ravel().tolist()
print('trees',len(ii),flush=True)
ao=np.zeros((n,n),'f');ao[ii,jj]=1
shade-=np.minimum(.4,nd.gaussian_filter(ao,1.15)*2.8)
rgb=np.clip(rgb*shade[:,:,None],0,255).astype('uint8')
Image.fromarray(rgb).save('earth.webp',quality=89,method=4)
Path('data.json').write_text(json.dumps(d,separators=(',',':')))
for x,z in [(-1010,-3630),(6,-1929),(2692,-1907),(-200,-500),(0,0),(400,0),(-150,1400),(900,2600),(1500,-4000),(-360,-200),(-1043,-3340),(-360,-3240),(500,-3900),(1293,-1789)]:
 print(x,z,round(float(height(np.array([x]),np.array([z]))[0]),1))
