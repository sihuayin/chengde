"""Paired diffuse, OpenGL normal and roughness crops for the stop gates."""
import numpy as np
from PIL import Image, ImageFilter
from shuixin_stonework import image, surface

SCANS={
    'rough_wood_Diffuse':'2a7714192151b892e1fc3850e0d83beac385b933e7615b356d5537aa42ad3410',
    'rough_wood_Rough':'0a03b6b9fe51fc66c36a3f133075a4675af034042aef6077383f64f354046855',
    'rough_wood_nor_gl':'6d01bfa129d42d90a6b58bdc1dcf358a37bbbeca9422ac6e974ed2457ff01c05',
    'rusty_metal_04_Diffuse':'e6ae313a5ba2b7348c0156a3470ac2816b495af6b595a3c696c4d4e20294cbe5',
    'rusty_metal_04_Rough':'4d19126fd8f291a176153b15269836602a5b125c7926eb39615d22806e7ad431',
    'rusty_metal_04_nor_gl':'e2822e560933bfba9584fd80de64155796f0de5bbe2eff4c05c92fd97144f551',
}

# Four quarters of the wood patch supply independent strips of horizontal
# grain. The iron patch leaves room to vary the position of the oxide.
PATCHES={
    'stopBoard':('rough_wood',(680,36,1980,4050),(1408,1728,512,176)),
    'ironBand':('rusty_metal_04',(2160,1150,2950,2370),(1920,1728,128,176)),
}


def gate_finish(key,size,photos):
    asset,crop,_=PATCHES[key]
    timber=key=='stopBoard'
    def sample(channel):
        part=photos[asset+'_'+channel].crop(crop)
        if timber:
            part=part.transpose(Image.Transpose.ROTATE_90)
        return np.asarray(part.resize(size,Image.Resampling.LANCZOS),float)
    rgb=sample('Diffuse')
    scan=sample('Rough')/255
    nx,ny=np.moveaxis(sample('nor_gl')[:,:,:2]/127.5-1,-1,0)
    lum=rgb.mean(axis=2)
    fibre=lum-np.asarray(image(lum).filter(ImageFilter.GaussianBlur(3)),float)
    if timber:
        # Rotate the tangent vector with the original vertical fibres.
        nx,ny=-ny,nx
        tone=(lum-np.median(lum))*.85+.74*fibre
        colour=[112,79,52]+tone[:,:,None]*[1.06,.95,.82]
        rough=.64+.65*(scan-scan.mean())-.002*fibre
    else:
        # Only the remaining exposed iron catches sharp highlights.
        rust=np.clip((rgb[:,:,0]-rgb[:,:,2]-3)/46,0,1)
        colour=[67,64,60]+rust[:,:,None]*[51,1,-24]+fibre[:,:,None]*.68
        rough=.44+.33*rust+.34*(scan-scan.mean())
    dy,dx=np.gradient(fibre*.0025)
    return surface(colour,rough,nx*.75-dx,ny*.75+dy)
