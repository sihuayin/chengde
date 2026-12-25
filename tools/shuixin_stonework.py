"""Painted lattice rails and dressed stone from registered CC0 scans."""
import numpy as np
from PIL import Image, ImageFilter, ImageOps

STONE_MAPS={
    'grey_nor_gl':'d86a34f97b894e8b48257c98b15a9aed1c8c08031a345ae30f319edc79d4d3fe',
    'grey_Rough':'c013ec63122b77a199a24a51f5278b8dd1c25e9e573f41aefd080c0442c34457',
    'grey_Displacement':'e9ee915137843669921ad835f0fc96e09b6b8721380f5f770dde6c513e616bc4',
}
# Coordinates in a 640 px proof of the 4096 px tile scan.
STONES=[(54,17,272,209),(294,19,436,207),(66,236,244,424),
        (267,237,452,420),(19,449,203,628),(233,454,389,627),(482,245,625,405)]
RAIL=(1240,2395,1367,2400)
PAD=(1460,2477,1522,2491)


def image(values):
    return Image.fromarray(np.rint(values).clip(0,255).astype(np.uint8))


def surface(rgb,rough,sx,sy):
    normal=np.dstack((sx,sy,np.ones_like(sx)))
    normal/=np.linalg.norm(normal,axis=2,keepdims=True)
    return image(rgb),image(np.clip(rough,.35,.93)*255),image(127.5*(normal+1))


def noise(size,seed,shape):
    low=np.random.default_rng(seed).integers(0,256,shape,dtype=np.uint8)
    return np.asarray(Image.fromarray(low).resize(size,Image.Resampling.BICUBIC),float)/255


def rail_finish(tile,photos):
    # Board fibres run across the atlas. The bevels pick up the lighter,
    # chalky edges visible below the red seat in Shuixin 7.
    grey=ImageOps.grayscale(tile)
    fibre=np.asarray(grey,float)-np.asarray(grey.filter(ImageFilter.GaussianBlur(2)),float)
    paint=np.asarray(photos['front'].crop(RAIL).resize(tile.size),float)
    tone=paint.mean(axis=2)
    colour=np.clip(np.median(paint,axis=(0,1)),70,150)*[.78,1.03,.92]
    cloud=noise(tile.size,751,(6,21))
    y=np.linspace(0,1,tile.height)[:,None]
    wear=np.exp(-((abs(y-.5)-.40)/.073)**2)*np.clip(2.8*(cloud-.35)+fibre*.035,0,1)
    patina=fibre*.81+(tone-tone.mean())*.095+(cloud-.5)*20
    rgb=colour+patina[:,:,None]+wear[:,:,None]*[49,31,14]
    dy,dx=np.gradient(fibre*.004-.06*wear)
    return surface(rgb,.61+.17*wear+.12*(cloud-.5),-dx,dy)


def stone_finish(key,tile,photos,coords):
    def sample(channel):
        return np.asarray(photos['grey_'+channel].transform(tile.size,Image.Transform.QUAD,coords,
                          Image.Resampling.BICUBIC),float)
    shoe=key=='shoe'
    seed=37 if shoe else int(key[-1])
    y,x=np.indices((tile.height,tile.width))
    border=np.minimum.reduce([x,y,tile.width-1-x,tile.height-1-y])
    cloud=noise(tile.size,seed+62,(18,23))
    edge=np.exp(-border/(1.2+2.9*cloud))
    depth=sample('Displacement')
    high=depth-np.asarray(image(depth).filter(ImageFilter.GaussianBlur(2.2)),float)
    src=sample('nor_gl')
    nx,ny=(src[:,:,0]-127.5)/127.5,(src[:,:,1]-127.5)/127.5
    # Preserve warm limestone and the local fine aggregate. Project the
    # original dressed surface across the pad without baking in shadows.
    if shoe:
        grain=np.asarray(ImageOps.grayscale(tile),float)
        local=ImageOps.grayscale(photos['front'].crop(PAD)).resize(tile.size)
        fleck=np.asarray(local,float)-np.asarray(local.filter(ImageFilter.GaussianBlur(5)),float)
        rgb=np.array([177.,164.,144.])+((grain-grain.mean())*.86+fleck*.49)[:,:,None]
    else:
        rgb=np.asarray(tile,float)
    pits=np.clip((-high-9)/18,0,1)
    rgb+=((cloud-.5)*8+.48*high-17*pits-22*edge)[:,:,None]
    rough=.75+.48*(sample('Rough')/255-.79)+.09*edge+.07*pits
    dy,dx=np.gradient(.004*high-.12*edge)
    return surface(rgb,rough,nx*.72-dx,ny*.72+dy)
