"""Reconstruct the outer mountains and calculate terrain material channels."""
import numpy as np, json
from scipy import ndimage as nd
from pathlib import Path
from PIL import Image
h=np.fromfile('graded.bin',dtype='<i2').reshape(1153,769).astype(float)/10.
z,x=np.mgrid[-18432:18433:48,-18432:18433:48]
dem=np.load('geo/range49.npz')
sample=nd.map_coordinates(dem['heights'],[(dem['north']-40.98+z/111319.49)*3600,(117.94-dem['west']+x/84039.37)*dem['cols']],order=3,mode='nearest')-325
sample+=np.maximum(sample-28,0)*.13
edge=np.maximum(abs(x)-6144,np.maximum(-6144-z,z-12288))
t=np.clip(edge/432,0,1);t=t*t*(3-2*t)
sample=t*sample+(1-t)*h[np.clip(z//16+384,0,1152),np.clip(x//16+384,0,768)]
far=np.rint(sample*10).astype('<i2')
assert np.array_equal(far[256:641:3,256],np.rint(h[::9,0]*10))
far.tofile('summits49.bin')
print('terrain span',far.min()/10,far.max()/10)
vi=np.load('geo/ndvi49.npy').astype('f')/125.
wood=np.clip((vi-.12)/.56,0,1)
# Baked curvature and sky occlusion for shadowed hollows. North is top.
Z,X=np.mgrid[-6138:12288:12,-6138:6144:12]
height=nd.map_coordinates(h,[Z/16+384,X/16+384],order=3)
occ=np.zeros_like(wood)
for j in range(8):
 angle=j*np.pi/4
 slope=np.maximum.reduce([(nd.shift(height,[round(s*np.sin(angle)),round(s*np.cos(angle))],order=0,mode='nearest')-height)/(12*s) for s in [3,8,19,36]])
 occ+=np.arctan(np.maximum(slope,0))/8
dz,dx=np.gradient(height,12)
grade=np.clip(np.hypot(dx,dz)*1.65,0,1)
channels=np.stack([nd.gaussian_filter(wood,.52),np.minimum(occ*2.1,1),grade],axis=-1)
Image.fromarray(np.rint(channels*255).astype('uint8')).save('habitat49.webp',quality=95)
print('biome',np.percentile(vi,[1,50,90]),channels.shape)
# Cluster in green, hilly cells away from every modelled footprint, water and transport axis.
from PIL import ImageDraw
mask=Image.new('L',(1024,1536));pen=ImageDraw.Draw(mask)
def pixels(points):return [tuple(p) for p in np.round((np.array(points)+6144)/12).astype(int)]
for name in ('urban','south'):
 d=json.load(open(name+'.json'))
 for w,b,k,r in d['roads']:pen.line(pixels(r),255,width=3)
 for f,k,r in d['buildings']:pen.polygon(pixels(r[0]),255)
 for area in d['water']:pen.polygon(pixels(area[0]),255)
valid=(nd.maximum_filter(np.asarray(mask),3)==0)&(height>64)&(wood>.66)&(grade<.86)
rng=np.random.default_rng(734)
ij=np.array(np.where(valid)).T
centers=ij[rng.choice(len(ij),size=min(8200,len(ij)),replace=False)]
cl=np.repeat(centers,7,axis=0)+rng.normal(0,1.31,(len(centers)*7,2))
cl=cl[np.all((cl>0)&(cl<[1535,1023]),axis=1)]
cl=cl[valid[cl[:,0].astype(int),cl[:,1].astype(int)]]
hh=rng.choice([2,3,4,6,8,10,11],len(cl))
extra=np.column_stack((cl[:,1]*12-6144,cl[:,0]*12-6144,hh)).round().astype('<i2')
extra.tofile('forest51.bin')
print('additional trees and shrubs',len(extra))
