"""Use Blender's linear Radiance reader to build two northern-hemisphere sky textures."""
import bpy
from pathlib import Path
import numpy as np
import sys
raw=Path(sys.argv[-1]).resolve()
dest=Path(__file__).resolve().parents[1]/'src/environment'
for asset,key in [('kloofendal_48d_partly_cloudy_puresky','summerSky'),('evening_road_01_puresky','amberSky')]:
    hdr=bpy.data.images.load(str(raw/(asset+'-hdri.hdr')))
    w,h=hdr.size
    a=np.empty((h,w,4),'f')
    hdr.pixels.foreach_get(a.ravel())
    sky=a[h//2:,:,:3]
    y,x=np.unravel_index(sky.mean(axis=2).argmax(),sky.shape[:2])
    print(key,x,y,sky.shape,sky.max())
    # Centre the bright sector and compress highlights. The moving sun disk
    # is rendered in the shader, so suppress high radiance outliers here.
    sky=np.roll(sky,w//2-x,axis=1)
    luma=sky.mean(axis=2)
    sky*=.74/np.percentile(luma,70)
    sky=np.maximum(0,sky)
    img=bpy.data.images.new(key,width=w,height=h//2,alpha=False)
    pixels=np.ones((h//2,w,4),'f')
    pixels[:,:,:3]=sky/(.78+sky)
    img.pixels.foreach_set(pixels.ravel())
    img.file_format='PNG'
    img.filepath_raw=str(dest/(key+'.png'))
    img.save()
