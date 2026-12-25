"""Blend directional paint wear into Shuixin wood, preserving the photographed pigment."""
from random import Random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

# Rectangles in the 4096 px Poly Haven scan. Its timber grain runs along x.
CROPS = {
    'seat0': (48, 420, 4000, 880), 'seat1': (74, 2230, 4042, 2690),
    'vermilion0': (184, 100, 2984, 800), 'vermilion1': (730, 890, 3530, 1590),
    'vermilion2': (384, 1630, 3184, 2330), 'vermilion3': (1080, 2970, 3880, 3670),
    'lacquerFoot': (330, 1220, 864, 2440), 'lacquerWorn': (2782, 1692, 3316, 2912),
    'squareTie': (276, 3230, 3850, 3740), 'lowerBeam': (124, 1082, 4044, 1628),
    'paleTie': (335, 1694, 3555, 2174), 'hallTie': (360, 2510, 3390, 3030),
}


def smooth(a,b,v):
    x=np.clip((v-a)/(b-a),0,1)
    return x*x*(3-2*x)


def scratches(size,seed,seat,foot,tie):
    # Long thin checks follow wood fibres. Shorter scuffs cross the grain
    # at hand height and around the lower post as seen in Shuixin 7.
    w,h=size
    rng=Random(seed)
    mask=Image.new('L',(4*w,4*h))
    draw=ImageDraw.Draw(mask)
    for i in range(max(8,w//(17 if seat else 22))):
        x=rng.uniform(0,1)*w
        y=rng.uniform(.03,.97)*h
        if seat or tie:
            y=(rng.choice((.18,.82)) if seat else rng.choice((.04,.96)))*h+rng.uniform(-4,4)
        cross=not (seat or tie) and i%3==0
        if cross:
            x=rng.uniform(.61,.97)*w
        length=rng.uniform(5,19) if cross or foot else rng.uniform(9,62)
        width=rng.choice((1,2,2,3))
        tilt=rng.uniform(-.056,.056)
        pts=[]
        for j in range(10):
            t=(j/9-.5)*length
            side=tilt*t+rng.uniform(-.44,.44)
            u,v=(side,t) if cross else (t,side)
            pts.append((round(4*(x+u)),round(4*(y+v))))
        draw.line(pts,fill=rng.randint(110,241),width=width)
    return np.asarray(mask.resize(size,Image.Resampling.LANCZOS),dtype=float)/255


def finish(key,base,scans):
    seat=key.startswith('seat')
    foot=key.startswith('lacquer')
    tie=key.endswith(('Tie','Beam'))
    crop=CROPS[key]
    def sample(kind):
        src=scans[kind].crop(crop)
        if foot:
            src=src.transpose(Image.Transpose.ROTATE_90)
        return np.asarray(src.resize(base.size,Image.Resampling.LANCZOS),dtype=float)
    w,h=base.size
    y,x=np.mgrid[0:h,0:w]
    x=x/(w-1)
    y=y/(h-1)
    seed=4097+list(CROPS).index(key)
    cloud=np.asarray(Image.fromarray(np.random.default_rng(seed).integers(0,256,(7,19),dtype=np.uint8))
                      .resize(base.size,Image.Resampling.BICUBIC),dtype=float)/255
    raw=sample('Diffuse')
    # Use the contrast of timber against paint to mask the chip edges.
    # Do not introduce the scan's black paint or any large bare patches.
    loss=smooth(19,49,raw[:,:,0]-raw[:,:,2])
    rough=sample('Rough')[:,:,0]
    depth=sample('Displacement')
    dry=np.clip((rough-213)/12,-1,1)
    relief=np.clip((depth-159)/11,-1,1)
    scratch=scratches(base.size,seed,seat,foot,tie)
    grain=np.asarray(ImageOps.grayscale(base),dtype=float)
    fibre=grain-np.asarray(ImageOps.grayscale(base).filter(ImageFilter.GaussianBlur(1.3)),dtype=float)
    if seat:
        # y follows the unfolded bullnose. The crown is hand polished,
        # both shoulders take knocks, and the underside stays dark.
        dist=np.abs(y-.5)
        lip=np.exp(-((dist-.32)/.061)**2)
        wear=(.035+.69*lip)*loss*smooth(.22,.69,cloud)
        polish=(1-smooth(.295,.397,dist))*(.45+.55*cloud)
        shade=.10*smooth(.38,.48,dist)
        gloss=.515-.178*polish
        tint=(1.105,1.014,.955)
    elif foot:
        wet=smooth(.30,1.,y)
        wear=loss*(.085+.47*wet)*smooth(.35,.79,cloud)
        shade=.255*wet+.10*smooth(.87,.98,y)
        gloss=.54+.15*wet
        tint=(1.035,.97,.965)
    elif tie:
        lip=smooth(.36,.49,np.abs(y-.5))
        wear=loss*(.026+lip*.35)*smooth(.18,.82,cloud)
        shade=.07*lip+.094*(1-smooth(0,.19,y))
        gloss=.60+.087*lip
        tint=(1.027,1.012,.994)
    else:
        touch=np.exp(-((x-.76)/.172)**2)
        wear=loss*(.018+.16*touch)*smooth(.37,.8,cloud)
        shade=.13*(1-smooth(.11,.28,x))+.026*x
        gloss=.505-.086*touch
        tint=(1.064,.953,.911)
    abrasion=np.clip(wear+scratch*.78,0,.82)
    dust=np.clip((cloud-.47)*.13+wear*.09,0,.095)
    rgb=np.asarray(base,dtype=float)*tint
    rgb=rgb*(1-shade[:,:,None])+((cloud-.5)*7+relief*6+fibre*.36)[:,:,None]
    rgb=rgb*(1-dust[:,:,None])+np.array([166,143,109])*dust[:,:,None]
    rgb=rgb*(1-abrasion[:,:,None])+np.array([220,157,92])*abrasion[:,:,None]
    rgb-=np.clip(np.roll(scratch,1,axis=0)-scratch,0,1)[:,:,None]*55
    roughness=np.clip(gloss+.079*dry+.40*abrasion+.12*loss+.18*dust,.27,.88)
    # 4K OpenGL normals are tangent-space. Rotate both vectors and pixels
    # at the foot, where the atlas places the grain vertically.
    sx,sy=np.moveaxis(sample('nor_gl')[:,:,:2]/127.5-1,-1,0)
    if foot:
        sx,sy=-sy,sx
    dy,dx=np.gradient(.22*relief-.41*abrasion+.002*fibre)
    sx=sx*.59-dx
    sy=sy*.59+dy
    norm=np.dstack((sx,sy,np.ones_like(sx)))
    norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    if foot or key.startswith('vermilion'):
        fade=smooth(0,.095,y) if foot else 1-smooth(.971,1,x)
        roughness=.52+(roughness-.52)*fade
        norm=np.array([0,0,1])+(norm-np.array([0,0,1]))*fade[:,:,None]
        norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    def image(v):
        return Image.fromarray(np.rint(v).clip(0,255).astype(np.uint8))
    return image(rgb),image(roughness*255),image((norm+1)*127.5)


def padded(im,margin):
    channels=((margin,margin),)*2
    if im.mode=='RGB':
        channels+=((0,0),)
    return Image.fromarray(np.pad(np.asarray(im),channels,mode='edge'))
