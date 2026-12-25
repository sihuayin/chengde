"""Quatrefoil damask with a designed gilt border for the three scenic lamps."""
import numpy as np
from PIL import Image
from shuixin_lacquer import smooth
from shuixin_stonework import surface

ASSET='quatrefoil_jacquard_fabric'
MAPS={
    ASSET+'_nor_gl':'394e043a06f0307ebbe2c4c6eb2d2f78318971564561dd50dcb09e6959ca9be6',
    ASSET+'_Displacement':'b399d627284860c07123b3dcd8ed56294709d056910e6452cb33ff5609a261a2',
    ASSET+'_Diffuse':'76519f8997d8f4f801ad662eb9047778bba99b14cc14c72ddcabb1e431dcd80c',
    ASSET+'_Rough':'86167774487eac3314deb399e3d496ca929ee1b08e53ebc6f23ec151918d4a1a'
}
CROP=(680,1496,3380,2096)


def brocade(size,photos):
    def read(channel):
        scan=photos[ASSET+'_'+channel].crop(CROP)
        return np.asarray(scan.resize(size,Image.Resampling.LANCZOS),float)
    dye=read('Diffuse')
    weave=read('Displacement')/255
    nx,ny=np.moveaxis(read('nor_gl')[:,:,:2]/127.5-1,-1,0)
    scatter=read('Rough')/255
    y,x=np.indices(weave.shape)
    # A panel runs up the shade in U, across in V. The narrow ends turn
    # under the copper rims. A double scalloped border follows each rim.
    end=0.5-abs(x/(size[0]-1)-.5)
    side=abs(y/(size[1]-1)-.5)*2
    arch=.125+.066*np.cos(side*2.44)**2*(1-side)
    stripe=np.minimum(abs(end-arch),abs(end-arch+.029))
    stud=np.hypot((end-arch-.031)*8,side)
    gilt=np.maximum(1-smooth(.004,.011,stripe),1-smooth(.053,.096,stud))
    light=smooth(.015,.36,end)*(1-.57*smooth(.60,1.,side))
    motif=smooth(.37,.64,weave)
    rgb=dye*[.90,.8,.48]+[6,21,0]+light[:,:,None]*[74,35,6]+motif[:,:,None]*[31,35,14]
    rgb+=gilt[:,:,None]*([246,177,79]-rgb)
    rough=.61+.65*(scatter-.70)-.21*gilt
    dy,dx=np.gradient(.32*weave+.18*gilt)
    return surface(rgb,rough,.8*nx-dx,.8*ny+dy)
