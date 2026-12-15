"""Clip Copernicus DEM GLO-30 to the Chengde grid. Source https://registry.opendata.aws/copernicus-dem/"""
import math,subprocess,concurrent.futures as cf
import tifffile as tf
import numpy as np
from scipy.ndimage import map_coordinates
from pathlib import Path
from tempfile import TemporaryDirectory
def patch(cell):
 lat,lon=cell
 base='Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM'%cell
 url=f'https://copernicus-dem-30m.s3.amazonaws.com/{base}/{base}.tif'
 with TemporaryDirectory(dir='.') as tmp:
  def read(i):
   start,stop=i
   f=Path(tmp)/f'{start}.bin'
   subprocess.run(['curl','-fsSL','--max-time','70','--retry','2','-r',f'{start}-{stop}',url,'-o',str(f)],check=True)
   assert f.stat().st_size==stop-start+1,(f.stat().st_size,i)
   return f.read_bytes()
  read((0,16383))
  with tf.TiffFile(Path(tmp)/'0.bin') as tif:
   p=tif.pages[0];print(cell,p.shape,p.tilewidth,flush=True)
   y0=round((lat+1-min(lat+1,41.151))*3600);y1=round((lat+1-max(lat,40.809))*3600)
   x0=round((max(lon,117.714)-lon)*p.shape[1]);x1=round((min(lon+1,118.166)-lon)*p.shape[1])
   m=p.tilewidth;nx=math.ceil(p.shape[1]/m)
   ids=[r*nx+c for r in range(y0//m,(y1-1)//m+1) for c in range(x0//m,(x1-1)//m+1)]
   a=np.zeros((p.shape[0]+m,p.shape[1]+m),'f')
   for j in ids:
    b=p.dataoffsets[j];n=p.databytecounts[j];block=b''.join(read((b+k,b+min(k+480000,n)-1)) for k in range(0,n,480000))
    data=p.decode(block,j)[0].squeeze()
    u=(j//nx)*m;v=(j%nx)*m
    a[u:u+m,v:v+m]=data
   print(cell,len(ids),a[y0:y1,x0:x1].min(),a[y0:y1,x0:x1].max(),flush=True)
   return a[y0:y1,x0:x1].copy(),p.shape[1]
if __name__=='__main__':
 with cf.ThreadPoolExecutor(4) as pool:out=list(pool.map(patch,[(41,117),(41,118),(40,117),(40,118)]))
 h=np.block([[out[0][0],out[1][0]],[out[2][0],out[3][0]]])
 assert h.min()>180 and h.max()<1800
 np.savez_compressed('geo/range49.npz',heights=h,west=117.714,north=41+round(.151*3600)/3600,cols=out[0][1])
