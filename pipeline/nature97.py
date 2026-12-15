"""D8 catchments, potential exposed earth and snow retention. Visual interpretation only."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
h=np.fromfile('graded.bin','<i2').reshape(1153,769).astype(float)/10
height=blur(h,.57)
a=np.full_like(h,0)
to=np.arange(h.size).reshape(h.shape)
for i in [-1,0,1]:
 for j in [-1,0,1]:
  if not i and not j:continue
  slope=(height-np.roll(height,(-i,-j),(0,1)))/np.hypot(i,j)
  f=slope>a
  f[[0,-1]]=False;f[:,[0,-1]]=False
  a[f]=slope[f];to[f]=np.flatnonzero(f)+i*h.shape[1]+j
flow=np.ones(h.size)
dest=to.ravel()
for i in np.argsort(height.ravel())[::-1]:
 if i!=dest[i]:flow[dest[i]]+=flow[i]
z,x=np.gradient(height,16)
incline=np.hypot(z,x)
def norm(t):return np.clip(t,0,1)
gully=norm(blur(np.log1p(flow.reshape(h.shape)),.57)/4.7-.2)*norm(incline*6)
dry=norm(.22+incline*.72+(height-blur(height,4.2))*.028-z*.25-gully*.69)
retention=norm(.81+z*.7-incline*.56+gully*.68-(height-blur(height,7))*.012)
out=np.stack([gully,dry,retention],axis=-1)
Image.fromarray(np.rint(out*255).astype('uint8')).save('runoff97.webp',lossless=True,method=5)
print('relief channels',out.shape,'max catchment cells',int(flow.max()))
import json,shapely as s
rng=np.random.default_rng(9801)
patches=[]
for file in ['urban','south']:
 for ring in json.load(open(file+'.json'))['water']:
  poly=s.make_valid(s.Polygon(ring[0],ring[1:]))
  if poly.area<45000:continue
  for p in s.get_parts(poly.buffer(-3.8)):
   if p.geom_type!='Polygon':continue
   points=s.line_interpolate_point(p.exterior,np.arange(1,p.exterior.length,10.5))
   for x,z in s.get_coordinates(points):
    if -900<x<2200 and -2020<z<9780 and (z>200 or x>365) and np.cos(x*.021+z*.03)+np.sin(z*.16)>.16:
     patches.append([round(float(x),2),round(float(z),2)])
print('shoal patches',len(patches))
json.dump(patches,open('shoals98.json','w'),separators=(',',':'))
