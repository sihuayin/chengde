from broad import *
import shapely as s
from shapely.geometry import shape
def extract():
 tasks=index(117.79,40.936,14,4100)+index(117.943,40.943,14,4100)
 def names(t):
  x,y,z=t;f=Path(f'geo/extra{z}_{x}_{y}')
  if not f.exists():subprocess.run(['curl','-fsSL','--compressed','--max-time','30','--retry','2',url.format(x=x,y=y,z=z),'-o',str(f)],check=True)
  for k,v in mvt.decode(f.read_bytes(),default_options={'y_coord_down':True}).items():
   if k not in ['poi','mountain_peak','place','landcover','park']:continue
   for a in v['features']:
    p=a['properties'];n=p.get('name','')
    if k=='mountain_peak' or '双塔' in n or '僧' in n:
     u,w=shape(a['geometry']).centroid.coords[0]
     lon=(x+u/v['extent'])/2**z*360-180
     lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+w/v['extent'])/2**z))))
     print(f.name,n,lon,lat,(lon-117.94)*84039,(40.98-lat)*111319,flush=True)
 with concurrent.futures.ThreadPoolExecutor(6) as p:list(p.map(names,tasks))
if __name__=='__main__':extract()
