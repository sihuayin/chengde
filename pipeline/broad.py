import numpy as np, json, math, subprocess,itertools,concurrent.futures,os
from PIL import Image
from pathlib import Path
from places import sites
from scipy import ndimage as nd
import mapbox_vector_tile as mvt
def tile(x,y,z):return ((x+180)/360*2**z,(1-np.arcsinh(np.tan(np.deg2rad(y)))/np.pi)/2*2**z)
def index(lon,lat,z,b):
 x,y=tile(lon,lat,z);t=360*111319.49*math.cos(math.radians(lat))/2**z
 return list(itertools.product(range(int(x-b/t),int(x+b/t)+1),range(int(y-b/t),int(y+b/t)+1),[z]))
url=json.load(open('geo/tilejson'))['tiles'][0]
Path('geo/r').mkdir(exist_ok=True)
def get(v):
 x,y,z=v;f=Path(f'geo/r/{z}_{x}_{y}')
 if not f.exists():
  u=(url if z in [10,13] else 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png').format(x=x,y=y,z=z)
  subprocess.run(['curl','-fsSL','--compressed','--retry','2','--max-time','45',u,'-o',str(f)],check=True)
 return f
def fetch():
 tasks=set()
 for n,x,y in sites[1:]:
  tasks.update(index(x,y,11,5400));tasks.update(index(x,y,13,5100))
 tasks.update(index(117.63,41.48,9,185000));tasks.update(index(117.63,41.48,10,171000))
 print(len(tasks),flush=True)
 with concurrent.futures.ThreadPoolExecutor(6) as p:
  for i,f in enumerate(p.map(get,sorted(tasks,key=lambda a:a[2]))):
   if i%30==0:print(i,f,flush=True)
if __name__=='__main__':fetch()
