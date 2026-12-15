"""Prepare a second seasonal base layer on the same 8 m grid as the land masks."""
from PIL import Image,ImageFilter
import numpy as np
im=Image.open('geo/oct89.png').convert('RGB')
assert im.size==(1536,2304)
rgb=np.asarray(im,dtype=np.float32)
p=np.percentile(rgb,[1,50,99],axis=(0,1))
assert np.all((p[1]>10)&(p[1]<218)) and np.all(p[2]-p[0]>45),p
print('TCI percentiles',p)
ref=np.concatenate([np.asarray(Image.open('earth28.webp').convert('RGB').resize((1536,1536))),np.asarray(Image.open('south28.webp').convert('RGB').resize((1536,768)))])
target=np.percentile(ref,[1,50,99],axis=(0,1))
# Preserve autumn chroma. Limit local contrast so road and cliff edges stay natural.
gamma=1.05
rgb=255*(rgb/255)**gamma
rgb+=(target[1]-np.percentile(rgb,50,axis=(0,1))).clip(-34,34)*.55
low=np.asarray(Image.fromarray(np.clip(rgb,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(7)))
rgb+=.21*(rgb-low)
Image.fromarray(np.clip(rgb,0,255).astype('uint8')).filter(ImageFilter.UnsharpMask(1.2,52,4)).save('autumn89.webp',quality=90,method=5)
