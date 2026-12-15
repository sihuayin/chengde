"""Clip red and near infrared imagery, compute a co-registered index."""
from fetch89 import *
def clip(band):
 with TemporaryDirectory(dir='.') as root:
  def get(r):
   a,b=r;f=Path(root)/str(a)
   subprocess.run(['curl','-fsSL','--retry','2','--max-time','30','-r',f'{a}-{b}',url.replace('TCI.tif',band+'.tif'),'-o',str(f)],check=True)
   assert f.stat().st_size==b-a+1,(a,b,f.stat().st_size)
   return f
  with tifffile.TiffFile(get((0,262143))) as tf:
   page=tf.pages[0];m=page.tilewidth;n=(page.shape[0]+m-1)//m
   z,x=np.mgrid[-6140:12288:8,-6140:6144:8]
   proj=pyproj.Transformer.from_crs(4326,32650,always_xy=True)
   u,v=proj.transform(117.94+x/84039.37,40.98-z/111319.49)
   x0,y0=page.tags['ModelTiepointTag'].value[3:5]
   a=(u-x0)/10-.5;b=(y0-v)/10-.5
   X0=int(a.min()-3)//m;Y0=int(b.min()-3)//m;X1=int(a.max()+3)//m+1;Y1=int(b.max()+3)//m+1
   sheet=np.zeros(((Y1-Y0)*m,(X1-X0)*m),dtype='uint16')
   ids=[i*n+j for i in range(Y0,Y1) for j in range(X0,X1)]
   print(a.min(),a.max(),b.min(),b.max(),ids,flush=True)
   assert min(ids)>=0 and max(ids)<n*n
   with concurrent.futures.ThreadPoolExecutor(6) as pool:
    for i in ids:
     first=page.dataoffsets[i];end=first+page.databytecounts[i];step=470000
     data=b''.join(f.read_bytes() for f in pool.map(get,[(j,min(j+step,end)-1) for j in range(first,end,step)]))
     tile=page.decode(data,i)[0].squeeze()
     y=(i//n-Y0)*m;x=(i%n-X0)*m;sheet[y:y+m,x:x+m]=tile
     print('TCI block',i,len(data),flush=True)
   return map_coordinates(sheet.astype('f'),[b-Y0*m,a-X0*m],order=1)
if __name__=='__main__':
 nir=clip('B08');red=clip('B04')
 ratio=(nir-red)/np.maximum(nir+red,1)
 print(np.percentile(ratio,[1,50,90]))
 Image.fromarray(np.clip(ratio*240,0,255).astype('uint8')).save('geo/leaf129.png')
