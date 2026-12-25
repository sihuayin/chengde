"""Matched sandstone maps and small patches of weathering along the Shuixin sill."""
import numpy as np
from PIL import Image, ImageFilter
from shuixin_stonework import image, noise, surface
from shuixin_lacquer import smooth

# Rectangles inside single blocks on a 590 px proof. Leave the mortar out:
# joints belong to the model and must follow each opening independently.
BLOCKS={
    'course0':(160,63,326,155), 'course1':(352,56,515,160),
    'course2':(135,212,284,307), 'course3':(314,229,481,319),
    'quay':(202,361,372,452), 'tide':(92,356,173,459),
    'chisel':(313,511,465,576), 'nosing':(93,504,275,572),
    'riser':(22,65,135,160), 'arris':(409,356,562,463),
}
MOSS=(135,171,3880,1768)


def waterline_finish(key,tile,photos):
    w,h=tile.size
    rect=tuple(round(c*4096/590) for c in BLOCKS[key])
    def crop(k):
        source=photos[k].crop(rect).resize(tile.size,Image.Resampling.LANCZOS)
        return np.asarray(source,float)
    seed=list(BLOCKS).index(key)
    stone=crop('grain')
    height=crop('sand_Displacement')
    rough=crop('sand_Rough')/255
    sx,sy=np.moveaxis(crop('sand_nor_gl')[:,:,:2]/127.5-1,-1,0)
    relief=height-np.asarray(image(height).filter(ImageFilter.GaussianBlur(3)),float)
    tone=stone.mean(axis=2)
    y,x=np.indices((h,w))
    edge=np.minimum.reduce((x,y,w-1-x,h-1-y))
    patches=noise(tile.size,166+seed,(8,24))
    recessed=np.exp(-edge/(1.7+patches*3))
    pits=np.clip((-relief-11)/32,0,1)
    # Retain colour and chisel marks from site photos, reduce baked stripes
    # from the shaded wall visible at a distance in Shuixin 4.
    rgb=np.asarray(tile,float)
    if key in ('quay','tide'):
        rgb=rgb.mean((0,1))*.64+rgb*.36
    detail=(tone-tone.mean())*.51+.34*relief-20*pits+(patches-.5)*9
    rgb=rgb*[1.,1.014,1.045]+(detail-21*recessed)[:,:,None]
    rough=.772+.44*(rough-rough.mean())+.09*pits+.068*recessed
    bump=relief*.003-.09*recessed-.064*pits
    if key=='tide':
        # y=0 is the upper edge. The first ashlar spans approximately
        # 28 cm above and 38 cm below lake level on either bank.
        moss=np.asarray(photos['moss'].crop(MOSS).resize(tile.size,Image.Resampling.LANCZOS),float)
        flecks=smooth(9,50,moss[:,:,1]-moss[:,:,2])
        variation=noise(tile.size,408,(3,17))
        line=y/(h-1)+.105*(variation-.5)+.055*(patches-.5)+relief*.00085
        damp=smooth(.12,.44,line)
        growth=smooth(.055,.31,line)*(1-smooth(.47,.72,line))
        film=growth*np.clip(flecks*1.06+.30*pits+patches*.35-.12,0,1)*.88
        rgb=(rgb+[24,23,18])*(1-.31*damp[:,:,None])
        pigment=np.array([70.,81.,43.])+(moss-105)*[.59,.55,.36]
        rgb=rgb*(1-film[:,:,None])+pigment*film[:,:,None]
        rough+=.104*film-.27*damp
        bump+=.16*film
    dy,dx=np.gradient(bump)
    return surface(rgb,rough,sx*.78-dx,sy*.78+dy)
