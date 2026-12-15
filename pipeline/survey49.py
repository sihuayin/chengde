"""Optional source fetch: Sentinel-2 L2A B04/B08 for a relative vegetation cue."""
from pathlib import Path
import numpy as np,concurrent.futures as cf,pyproj,tifffile,subprocess
from scipy.ndimage import map_coordinates
from tempfile import TemporaryDirectory
from sentinel28 import url
def band(code):
 with TemporaryDirectory(dir='.') as root:
  def read(span):
   f=Path(root)/str(span[0])
   subprocess.run(['curl','-fsSL','--max-time','120','--retry','2','-r','%d-%d'%span,url.replace('TCI.tif',code+'.tif'),'-o',str(f)],check=True)
   assert f.stat().st_size==span[1]-span[0]+1
   return f
  with tifffile.TiffFile(read((0,262143))) as tf:
   p=tf.pages[0];m=p.tilewidth;n=(p.shape[0]+m-1)//m
   z,x=np.mgrid[-6138:12288:12,-6138:6144:12]
   tr=pyproj.Transformer.from_crs(4326,32650,always_xy=True)
   u,v=tr.transform(117.94+x/84039.37,40.98-z/111319.49)
   x0,y0=p.tags['ModelTiepointTag'].value[3:5]
   X=(u-x0)/10-.5;Y=(y0-v)/10-.5
   a=int(X.min()-2)//m;b=int(Y.min()-2)//m;c=int(X.max()+2)//m+1;d=int(Y.max()+2)//m+1
   sheet=np.empty(((d-b)*m,(c-a)*m),dtype='uint16')
   spans=[]
   for i in [r*n+j for r in range(b,d) for j in range(a,c)]:
    first=p.dataoffsets[i];end=first+p.databytecounts[i];step=472000
    spans.append((i,[(k,min(k+step,end)-1) for k in range(first,end,step)]))
   with cf.ThreadPoolExecutor(5) as pool:list(pool.map(read,[r for _,q in spans for r in q]))
   for i,q in spans:
    raw=b''.join((Path(root)/str(k)).read_bytes() for k,e in q)
    y=(i//n-b)*m;x=(i%n-a)*m
    sheet[y:y+m,x:x+m]=p.decode(raw,i)[0].squeeze()
   result=map_coordinates(sheet,[Y-b*m,X-a*m],order=1).astype('f')
   print(code,len(spans),np.percentile(result,[5,50,95]),flush=True)
   return result
def vegetation():
 r=band('B04');n=band('B08')
 ndvi=np.clip((n-r)/np.maximum(n+r,1),-1,1)
 print('NDVI',np.percentile(ndvi,[10,50,90]),flush=True)
 np.save('geo/ndvi49.npy',np.rint(ndvi*125).astype('int8'))
if __name__=='__main__':vegetation()
