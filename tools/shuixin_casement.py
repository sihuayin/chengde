"""Registered paper and fine wood detail for the upper windows of Shuixin."""
import numpy as np
from PIL import Image,ImageFilter
from shuixin_stonework import surface
from shuixin_lacquer import smooth

PAPER='Paper001_2K-JPG_'
WOOD='dark_wood_'
MAPS={
    PAPER+'Color':'1ec1da7815c3e53e02f7f6f4c68b091dddd5d089ba9aa40ccebb7685e3032804',
    PAPER+'NormalGL':'16484650ca33080626a378f4a716099d4b24426eee4440df1339b03ec1295538',
    PAPER+'Roughness':'e797c76f257b4f9ff7c50f7a7298c349e73806fb55a251f9a01436be047caf16',
    PAPER+'Displacement':'579cf1f3984db5e7e210e2684179fca7d362d3e272388e283fc0ffd7166ab7b2',
    WOOD+'Diffuse':'23b0d56932232c77b453f3db2b135f1a6375744be4b667c4b0f9f0ccb68a1481',
    WOOD+'nor_gl':'64c16692046e350fd1647ae1cd4c587f762e57e6f2eceb4b0a4620ba0f2966a4',
    WOOD+'Rough':'45c781b364500b0343d81e86698cbc5e0f0a43f871d8d97acd5d00f04b0e64e0',
    WOOD+'Displacement':'354c8499e90514ab5918af19ca92d6262806a05af044f97ccc19f8e7edc5cc2a'
}
CROPS={'screenPaper':(340,720,1640,1180),'sashWood':(80,1190,4000,1760)}
PANELS=('upperBeam','hallInlay')


def finish(key,tile,photos):
    paper=key=='screenPaper'
    def sample(a,b):
        scan=photos[(PAPER+a) if paper else (WOOD+b)]
        crop=CROPS['screenPaper' if paper else 'sashWood']
        return np.asarray(scan.crop(crop).resize(tile.size,Image.Resampling.LANCZOS),float)
    nx,ny=np.moveaxis(sample('NormalGL','nor_gl')[:,:,:2]/127.5-1,-1,0)
    rough=sample('Roughness','Rough')/255
    grain=sample('Color','Diffuse').mean(axis=2)
    relief=sample('Displacement','Displacement')
    relief-=relief.mean()
    grain-=grain.mean()
    y,x=np.indices(grain.shape)
    u,v=x/(tile.width-1),y/(tile.height-1)
    if paper:
        # Soft contact under the three rows of rails, central pair of
        # muntins and the alternating short uprights in the original view.
        height=abs(v-.5)*.359
        side=abs(u-.5)
        rail=np.minimum(abs(height-.057),abs(height-.17))
        upright=np.minimum(abs(side-.047),abs(side-.477))
        short=abs(side-np.where(height<.057,.389,.257))
        distance=np.minimum(rail,np.minimum(upright,short))
        shadow=.70+.30*smooth(.004,.050,distance)
        shadow*=1-.18*smooth(.37,.50,side)
        fibre=2.6*grain+.25*relief
        rgb=(np.array([249,224,180])+fibre[:,:,None])*shadow[:,:,None]
        rough+=.124
        depth=.0017*relief
    elif key=='sashWood':
        # The long grain runs along U, including the vertical members.
        shoulder=smooth(.31,.5,abs(v-.5))
        rgb=[114,65,36]+(.88*grain+.29*relief+23*shoulder)[:,:,None]*[1.,.84,.63]
        rough-=.104+.087*shoulder
        depth=.003*relief
    else:
        # Keep the two different paintings. Local contrast follows the
        # photographed scrolls, with only subtle grain under the paint.
        colour=np.asarray(tile,float)
        detail=colour-np.asarray(tile.filter(ImageFilter.GaussianBlur(2.1)),float)
        rgb=colour+detail*.64+(.21*grain)[:,:,None]
        gilding=smooth(34,83,colour[:,:,0]-colour[:,:,2])
        rough-=.137*gilding
        depth=.0026*detail.mean(axis=2)+.065*gilding
    dy,dx=np.gradient(depth)
    return surface(rgb,rough,.84*nx-dx,.84*ny+dy)
