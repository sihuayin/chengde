"""V13. Fuse mountain detail away from streets, shores and buildings."""
from geography import *
def compact(t):return np.clip(t,0,1)
glo=np.load('geo/glo30.npz')
C=nd.map_coordinates(glo['heights'],[(glo['north']-40.98+Z/111319.49)*3600,(117.94-glo['west']+X/84039.37)*glo['cols']],order=3,mode='nearest')-325
C+=np.maximum(C-28,0)*.13*compact((6350-Z)/350)
mask=Image.new('L',(769,1153));ink=ImageDraw.Draw(mask)
def pix(r):return [tuple(p) for p in (np.array(r)/16+384).round().astype(int)]
for w,b,k,r in roads:ink.line(pix(r),255,width=2)
for f,k,r in buildings:ink.polygon(pix(r[0]),255)
for area in urban['water']+south['water']:ink.polygon(pix(area[0]),255)
for x,z in [(2692,-1907),(2803,-1584),(502,-3910),(-1008,-3630),(-357,-3245),(1578,10785),(1293,-1789)]:ink.ellipse((*pix([[x-59,z-59]])[0],*pix([[x+59,z+59]])[0]),255)
a=compact((nd.distance_transform_edt(np.array(mask)==0)*16-27)/94)*compact((H-16)/60)*compact((6144-np.maximum(abs(X),np.maximum(-Z,Z-6144)))/231)
a=a*a*(3-2*a)
extra=(C-nd.gaussian_filter(C,2.3))*.47+np.clip(C-H,-32,32)*.63
r=H+a*np.clip(extra,-26,26)
rng=np.random.default_rng(4310)
dz,dx=np.gradient(r,16)
rough=nd.gaussian_filter(rng.standard_normal(H.shape),.77)*5
r+=rough*a*compact(np.hypot(dx,dz)*1.56-.25)
print('terrain',int((a>.1).sum()),np.percentile(r-H,[0,1,99,100]),flush=True)
# Gently flatten the forecourt of the original rail station
u,v=(X-694)*.862+(Z-1753)*.507,-(X-694)*.507+(Z-1753)*.862
w=compact((158-abs(u))/49)*compact((80-abs(v))/24)
r=r*(1-w)+height(694,1753)*w
R=np.rint(r*10).astype('<i2')
Path('relief.bin').write_bytes(R.tobytes())
