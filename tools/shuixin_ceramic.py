"""Single-tile crops, worn press impressions and dry kiln grain for Shuixin."""
import numpy as np
from PIL import Image, ImageFilter
from shuixin_stonework import image, surface, noise

ROOF_MAPS={
    'grey_roof_tiles_Displacement':'aa7cca403f321c5d2f5773f6fb4d46724065c65702b3cb087f99d90024a00fc4',
    'grey_roof_tiles_Diffuse':'28b0a8716d492b6d121e62d12f0c23b061a6b41c1f441e7c9e79cc76db161e3f',
    'grey_roof_tiles_nor_gl':'273145a3f65f556310ab993b01812cf46c1502c50ec5ecbf4e35a3887ea447a1',
    'grey_roof_tiles_Rough':'0c353bd476d3592a7d3d4dc481dd16238076e03f93634384c2311835d435d1ba',
}
# Measured in a 680 px proof. Exclude the lap and adjacent joints from
# each sample. The actual profile belongs to the local barrel tiles.
CLAY_CROPS={
    'stampedClay':(57,113,94,178),
    'ashClay':(356,45,386,101),
    'smokedClay':(233,388,261,439),
    'drip':(487,318,517,374),
    'lotusEnd':(142,251,179,303),
    'curledEnd':(403,317,427,372),
}


def fired_surface(key,tile,photos):
    rect=tuple(round(v*4096/680) for v in CLAY_CROPS[key])
    def read(channel):
        scan=photos['grey_roof_tiles_'+channel]
        return np.asarray(scan.crop(rect).resize(tile.size,Image.Resampling.LANCZOS),float)
    def blur(a,r):
        return np.asarray(image(a).filter(ImageFilter.GaussianBlur(r)),float)
    height=read('Displacement')
    rough=read('Rough')/255
    nx,ny=np.moveaxis(read('nor_gl')[:,:,:2]/127.5-1,-1,0)
    src=read('Diffuse')
    pigment=src.mean(axis=2)
    pits=height-blur(height,3)
    grain=pigment-blur(pigment,4)
    var=noise(tile.size,345+list(CLAY_CROPS).index(key),(11,7))-.5
    colour=np.asarray(tile,float)
    tone=colour.mean(axis=2)
    y,x=np.indices(tone.shape)
    u=x/(tile.width-1)-.5
    v=y/(tile.height-1)-.5
    if key.endswith('Clay'):
        # Attenuate repeated dark stripes from the many laps on the
        # photograph. Preserve the colour cast and use single-tile pores.
        stain=np.clip((src[:,:,0]-src[:,:,2]-12)/58,0,1)
        base={'stampedClay':[113,111,106],'ashClay':[130,125,114],
              'smokedClay':[94,95,96]}[key]
        mottling=(pigment-pigment.mean())*.48+grain*.60+var*14+(tone-tone.mean())*.17
        colour=base+mottling[:,:,None]+stain[:,:,None]*[12,9,-10]
        roughness=.784+.083*stain
        relief=pits*.002+grain*.002
    else:
        # Convert the same traced seal into tangent-space relief. Do not
        # cast a fixed shadow into the face: light can reach either side.
        if key=='drip':
            # Nested pointed ridges, following the cupped water throw.
            axis=v+.60*np.sqrt(u*u+.006)
            raised=np.exp(-((axis-.208)/.029)**2)+.68*np.exp(-((axis-.052)/.026)**2)
            tone=blur(tone,1.5)+raised*36
            colour+=raised[:,:,None]*[34,30,24]
        else:
            tone=blur(tone,.96)
        colour=colour*[.92,.937,.966]+(grain*.46+var*12)[:,:,None]
        relief=(tone-blur(tone,6))*.012+grain*.0018
        roughness=.825-(tone-tone.mean())*.0016
    dy,dx=np.gradient(relief)
    return surface(colour,roughness+.54*(rough-rough.mean())-.0018*pits+var*.058,
                   .74*nx-dx,.74*ny+dy)
