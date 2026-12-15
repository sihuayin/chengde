"""Optional original CC0 textures from Poly Haven. Rebuild from included JPGs without --fetch."""
from pathlib import Path
import numpy as np, json,hashlib,subprocess,sys
from PIL import Image
root=Path('geo/pbr')
root.mkdir(exist_ok=True,parents=True)
ids=['grey_plaster','brick_wall_001','fine_grained_wood','old_sandstone_02']
maps=['Diffuse','nor_gl','Rough']
def get(url,path):
 subprocess.run(['curl','-fsSL','--retry','2','--max-time','55','-A','ChengdeThreeJS/1.0 (offline architectural study)',url,'-o',str(path)],check=True)
def fetch(asset):
 meta=root/(asset+'.json')
 if not meta.exists():get('https://api.polyhaven.com/files/'+asset,meta)
 info=json.load(open(meta))
 for k in maps:
  row=info[k]['1k']['jpg']
  f=root/(asset+'_'+k+'.jpg')
  if not f.exists() or f.stat().st_size!=row['size']:get(row['url'],f)
  assert hashlib.md5(f.read_bytes()).hexdigest()==row['md5'],f
  print(asset,k,f.stat().st_size,flush=True)
if '--fetch' in sys.argv:
 from concurrent.futures import ThreadPoolExecutor
 with ThreadPoolExecutor(3) as pool:list(pool.map(fetch,ids))
def build():
 size=512
 pages=[Image.new('RGB',(2*size,2*size)) for _ in range(2)]
 for j,asset in enumerate(ids):
  c,n,r=[Image.open(root/(asset+'_'+k+'.jpg')).convert('RGB').resize((size,size),Image.Resampling.LANCZOS) for k in maps]
  pk=Image.merge('RGB',(*n.split()[:2],r.convert('L')))
  for page,src in zip(pages,[c,pk]):
   page.paste(src,(j%2*size,j//2*size))
  print(asset,'means',np.mean(c,axis=(0,1)).round(1),np.mean(pk,axis=(0,1)).round(1))
 for im,name in zip(pages,['surface73','normal73']):im.save(name+'.webp',quality=94)
build()
