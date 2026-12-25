"""Eave timber, vermilion and reconstructed post collars on Shuixin 6/7."""
import numpy as np
from PIL import Image, ImageFilter
from shuixin_stonework import image, surface
from shuixin_lacquer import smooth

CHERRY={
    'lacquered_cherry_wood_nor_gl':'855f2165c51f48d7eb5bf3d747c05e05d4a70192af2297917b7624a60e27d304',
    'lacquered_cherry_wood_Diffuse':'584b5b868b77829a3f3dff8c573d9bb086f5f35c7438350a66592186d787f169',
    'lacquered_cherry_wood_Displacement':'402d7b9a967bdd4ef56e3a8159bb8caf2d20314500fbfb36a58a7973756d4a55',
    'lacquered_cherry_wood_Rough':'1d7be06e497baf03e879048e48823d007d42502065c8c4a3bd52c37f2f7e102b'
}
GRAIN={
    'soffitWood':(110,720,3990,1160),'flyingWood':(112,2830,4024,3260),
    'collar':(1230,1250,2380,1480),
    'vermilion0':(112,560,3660,1260),'vermilion1':(240,1300,3830,2010),
    'vermilion2':(242,2280,3900,2990),'vermilion3':(134,3050,3770,3770),
}


def collar(rgb,u,v):
    # Unwrap one half turn. Four paired scrolls fit between two narrow
    # rows of beads. The linework is inferred from the lit band in no. 7.
    x=np.mod(u*4,1)-.5
    y=(v-.5)*1.15
    field=1-smooth(.245,.264,abs(v-.5))
    border=np.abs(abs(v-.5)-.265)
    bead=np.hypot((np.mod(u*20,1)-.5)*.238,abs(v-.5)-.381)
    gilding=np.maximum(1-smooth(.013,.026,border),1-smooth(.052,.075,bead))
    # Double volute and central floret. Stop at the two enamel borders.
    angle=np.arctan2(y,np.abs(x)-.245)
    spiral=np.abs(np.hypot(np.abs(x)-.245,y)-(.110+.026*angle))
    petal=np.abs(np.hypot(x*1.45,y)-(.145+.037*np.cos(4*np.arctan2(y,x))))
    leaf=1-smooth(.009,.03,np.minimum(spiral,petal))
    gold=np.maximum(gilding,field*leaf)
    ground=np.array([120,49,30])+field[:,:,None]*[-51,56,61]
    ink=1-smooth(.07,.093,bead)
    colour=ground*(1-.33*ink[:,:,None])
    colour+=(np.array([222,171,89])-colour)*gold[:,:,None]
    # Retain mottling, avoiding the large highlight crossing the photograph.
    colour+=.30*(rgb-np.mean(rgb,axis=1,keepdims=True))
    return colour,.59-.215*gold,.21*gold+.14*field


def timber(key,tile,photos,base=None):
    def read(channel):
        patch=photos['lacquered_cherry_wood_'+channel].crop(GRAIN[key])
        return np.asarray(patch.resize(tile.size,Image.Resampling.LANCZOS),float)
    def fine(a):
        return a-np.asarray(image(a).filter(ImageFilter.GaussianBlur(3)),float)
    luminance=read('Diffuse').mean(axis=2)
    fibre=fine(luminance)
    pores=fine(read('Displacement'))
    nx,ny=np.moveaxis(read('nor_gl')[:,:,:2]/127.5-1,-1,0)
    scatter=read('Rough')/255
    y,x=np.indices(fibre.shape)
    u,v=x/(tile.width-1),y/(tile.height-1)
    if key=='collar':
        rgb,rough,depth=collar(np.asarray(tile,float),u,v)
    elif key.startswith('vermilion'):
        # The x axis runs down the post. Keep the original foot transition,
        # retain only faint scan grain beneath the hand-polished lacquer.
        colour,wear,normals=base
        rgb=np.asarray(colour,float)
        intensity=rgb.mean(axis=2)
        stripes=np.mean(intensity,axis=0,keepdims=True)
        rgb-=(intensity-stripes)[:,:,None]*.46
        rgb=rgb*[.966,.81,.82]+[1,3,3]
        rough=np.asarray(wear,float)/255-.061
        ax,ay,az=np.moveaxis(np.asarray(normals,float)/127.5-1,-1,0)
        nx,ny=.28*nx+.74*ax/az,.28*ny+.74*ay/az
        depth=0.
    else:
        # Sample pigments independently of the cast shadow below the tile.
        base_tint=[87,54,40] if key=='soffitWood' else [151,99,55]
        tint=np.median(np.asarray(tile,float),axis=(0,1))
        lip=smooth(.37,.5,np.abs(v-.5))
        rgb=.76*np.array(base_tint)+.24*tint+(lip*13+1.37*(luminance-luminance.mean()))[:,:,None]
        rough=.655-.12*lip
        depth=.006*fibre
    shaft=key.startswith('vermilion')
    rgb+=(fibre*(.54 if shaft else .94)+.17*pores)[:,:,None]
    rough+=.57*(scatter-scatter.mean())-.004*fibre-.002*pores
    dy,dx=np.gradient(depth+.0025*pores+.003*fibre)
    fade=1-smooth(.94,1,u) if shaft else 1.
    if shaft:
        rough=.52+(rough-.52)*fade
    return surface(rgb,rough,fade*(.76*nx-dx),fade*(.76*ny+dy))
