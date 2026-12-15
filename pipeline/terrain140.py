from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
a=np.asarray(Image.open('habitat49.webp').convert('RGB')).astype(float)
if Path('geo/leaf129.png').exists():
 b=np.asarray(Image.open('geo/leaf129.png').resize((a.shape[1],a.shape[0]),Image.Resampling.BOX),float)
 green=np.clip((b/240-.13)*2.5,0,1)
 print('Autumn vegetation index',np.percentile(b,[5,50,90]))
 a[:,:,0]=a[:,:,0]*.77+green*(.13+.1*a[:,:,0]/255)*255
# Local occlusion at ravines, complementary to the large-scale sky view factor.
h=np.fromfile('graded.bin','<i2').reshape(1153,769)/10.
curv=np.clip((nd.gaussian_filter(h,1.4)-h)/7,0,1)
a[:,:,1]=np.clip(a[:,:,1]+np.asarray(Image.fromarray(curv.astype('f')).resize((a.shape[1],a.shape[0])))*60,0,255)
Image.fromarray(np.rint(a).astype('uint8')).save('habitat140.webp',quality=97)
