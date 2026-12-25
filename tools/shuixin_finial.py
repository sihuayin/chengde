"""Shuixin 7 finial: retain local flaking and use scanned grain inside each bed."""
import numpy as np
from PIL import Image,ImageFilter
from shuixin_stonework import surface
from shuixin_lacquer import smooth

ASSET='old_sandstone_02'
SCANS={
    ASSET+'_Diffuse':'abfa525640582007b5b68f750b8da62bbcab414f2ac7288ee01501ffb372dd5b',
    ASSET+'_Displacement':'11cd45ffe63023545809cf0e1a869534d002e1aca84f7adfdb59843e63f34e14',
    ASSET+'_nor_gl':'111ec8bb85fd34402ad77ebb58cf287b88bd6cd979d5418598ede293abfe70ad',
    ASSET+'_Rough':'25f21b85422df5db0a8a2e00c3f9a58d900ad2e0222f93e31126d46bd46f1280'
}
# Stay within individual blocks to avoid baking mortar across the mouldings.
CROPS={'ridgedStone':(1190,232,3140,736),'parapet':(566,2630,2440,3110),
       'finialNeck':(1860,995,2640,1550)}


def finish(key,tile,photos):
    def scan(name):
        cut=photos[ASSET+'_'+name].crop(CROPS[key])
        return np.asarray(cut.resize(tile.size,Image.Resampling.LANCZOS),float)
    def centred(a):
        return a-a.mean()
    grain=centred(scan('Diffuse').mean(axis=2))
    relief=centred(scan('Displacement'))
    nx,ny=np.moveaxis(scan('nor_gl')[:,:,:2]/127.5-1,-1,0)
    # Lift the backlit capital, preserving the pale mineral streaks on
    # the photographed neck. Avoid an unchanging sun direction on all sides.
    lum=tile.convert('L')
    broad=np.asarray(lum.filter(ImageFilter.GaussianBlur(10)),float)
    worn=np.asarray(lum,float)-broad
    flakes=smooth(14,55,worn)
    tone=grain*1.26+.19*relief+.46*worn+.19*centred(broad)
    base={'parapet':[155,133,110],'ridgedStone':[126,107,92],'finialNeck':[141,118,96]}[key]
    rgb=base+tone[:,:,None]*[1.,.98,.94]+flakes[:,:,None]*[26,29,32]
    rough=.757+.81*centred(scan('Rough'))/255+.061*flakes-.0016*relief
    dy,dx=np.gradient(.005*relief+.0025*worn+.19*flakes)
    return surface(rgb,rough,.55*nx-dx,.55*ny+dy)
