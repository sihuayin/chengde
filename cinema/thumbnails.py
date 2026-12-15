"""Produce gallery WebP images from 120 independent stills and five regional views."""
from PIL import Image
from pathlib import Path
for k in range(120):
 image=Image.open(Path('frames')/('test%05d.jpg'%(k*100+40)))
 assert image.size==(1920,1080)
 image.resize((320,180),Image.Resampling.LANCZOS).save('t%d.webp'%k,quality=86)

for i in (1,13,14,15,16):
 image=Image.open(Path('frames')/f'region{i}.jpg')
 assert image.size==(1920,1080)
 image.resize((480,270),Image.Resampling.LANCZOS).save('z%d.webp'%i,quality=87)
