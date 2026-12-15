"""Generate the small-document texture set. The local package uses originals."""
from pathlib import Path
from PIL import Image
base=Path(__file__).resolve().parents[1]/'assets'
out=base/'compact'
out.mkdir(exist_ok=True)
for name in ['earth28','south28','autumn89','runoff97','r-1',*[f'r{i}' for i in range(1,17)]]:
 src=base/(name+'.webp')
 image=Image.open(src)
 if name.startswith('r') and not name.startswith('run'):
  image.thumbnail((1536,1536) if name=='r-1' else (1024,1024),Image.Resampling.LANCZOS)
 if name=='autumn89':image.thumbnail((1280,1920),Image.Resampling.LANCZOS)
 dest=out/src.name
 image.save(dest,'WEBP',method=5,quality=88 if name=='runoff97' else 78)
 print(name,src.stat().st_size,dest.stat().st_size)

# Pages offers a lower-resolution alternative for the three satellite images.
lite=base/'lite'
lite.mkdir(exist_ok=True)
for name in ['earth28.webp','south28.webp','autumn89.webp']:
 with Image.open(out/name) as standard, Image.open(base/name) as original:
  size=tuple(d//2 for d in standard.size)
  original.resize(size,Image.Resampling.LANCZOS).save(lite/name,'WEBP',method=5,quality=78)
