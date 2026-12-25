"""Pigment and gilded ornament over registered, single-board paint samples."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shuixin_stonework import image, surface
from shuixin_leaf import STEMS, rounded

PAINT_MAPS={
    'blue_painted_planks_Diffuse':'636ee5d68129c5d0d71c8c17a2ec7640d75d802c2e0aed9505d2cfbd6e55aa82',
    'blue_painted_planks_Displacement':'e022a97b50e85357793c850f4c101d2a677f9df67b5d4a0edb5bcbd3c790cd82',
    'blue_painted_planks_nor_gl':'be5250bc218d7e57153c2f49f73c80ceb4002f10ce50905ddde7807c01c75ec6',
    'blue_painted_planks_Rough':'7269c4b156b90d43adee8c2696f481fd8b641d42bdcb761f92ca6547849ca72f',
}
# 4096 px original. Stay clear of the dark gaps between adjacent boards.
PAINT_CROPS={
    'squareBand':(180,592,3940,1008), 'cloudBand':(256,1286,3700,1720),
    'armCloud':(709,2030,1270,2450), 'lotusBlock':(2242,3370,2802,3812),
    'paintedArm':(2090,2016,2830,2418), 'piercedLeaf':(563,3340,1967,3769),
}


def ornament(key,tile):
    # Photo-guided linework. The main veins line up with the raised fillets
    # on the two faces, even on the mirrored half of a bay.
    if key=='piercedLeaf':
        paths=STEMS+[
            [(8,44),(15,42),(23,43),(27,39),(26,34),(23,31)],
            [(33,27),(37,30),(44,31),(47,28),(46,26),(43,28)],
            [(21,21),(26,19),(29,15),(27,14),(24,17)],
            [(57,22),(59,28),(56,34),(53,36),(49,36)],
            [(64,16),(70,11),(78,10),(86,7)],
            [(94,16),(99,19),(106,18),(111,15)],
            [(115,11),(122,10),(128,6),(137,4)]]
    elif key=='paintedArm':
        paths=[[(7,5),(24,5),(57,16),(89,14),(110,10),(123,5)],
               [(31,46),(65,39),(101,31),(120,33),(134,34),(143,29),
                (146,22),(144,15),(138,11),(130,11),(125,14),(124,19),
                (127,23),(133,23),(135,20)]]
    else:
        return np.asarray(tile,float),0.
    scale=4
    mask=Image.new('L',(tile.width*scale,tile.height*scale))
    draw=ImageDraw.Draw(mask)
    for i,path in enumerate(paths):
        if i>=4:
            path=rounded(path)
        pts=[(round(x*mask.width/153),round(y*mask.height/51)) for x,y in path]
        draw.line(pts,255,width=9 if i<4 else 6,joint='curve')
    core=np.asarray(mask.resize(tile.size,Image.Resampling.LANCZOS),float)/255
    rim=np.asarray(mask.filter(ImageFilter.GaussianBlur(7)).resize(tile.size),float)/255
    colour=np.asarray(tile,float)
    if key=='paintedArm':
        # Preserve the subdued green of the roll under the long eave.
        tone=colour.mean(axis=2)
        colour=[45,91,73]+(tone-np.median(tone))[:,:,None]*.32
    if key=='piercedLeaf':
        # Recesses along the branches keep the slender raised veins legible
        # against both pale paving and dark foliage behind the openings.
        colour=(colour-[152,102,55])*.76+[149,93,43]
    colour*=1-.84*rim[:,:,None]
    return colour+(np.array([224,172,94])-colour)*core[:,:,None]*.78,core


def painted_surface(key,tile,photos):
    def sample(channel):
        im=photos['blue_painted_planks_'+channel].crop(PAINT_CROPS[key])
        return np.asarray(im.resize(tile.size,Image.Resampling.LANCZOS),float)
    def grain(a,radius):
        return a-np.asarray(image(a).filter(ImageFilter.GaussianBlur(radius)),float)
    nx,ny=np.moveaxis(sample('nor_gl')[:,:,:2]/127.5-1,-1,0)
    height=grain(sample('Displacement'),3)
    fibre=grain(sample('Diffuse').mean(axis=2),4)
    rough=sample('Rough')/255
    colour,stroke=ornament(key,tile)
    tone=colour.mean(axis=2)
    gold=np.clip((colour[:,:,0]-colour[:,:,2]-25)/65,0,1)*np.clip((tone-72)/95,0,1)
    abrasion=np.clip(-height*.032,0,1)
    colour+=(.44*fibre+height*.19+grain(tone,1.4)*.32)[:,:,None]
    colour+=(np.array([148,101,63])-colour)*(.18*abrasion[:,:,None])
    # Worn recesses scatter light. The painted highlights and fillets are
    # smoother, with tangent slopes independent of the photograph's lighting.
    gloss=.685-.215*gold-.074*stroke+.12*abrasion+.58*(rough-rough.mean())
    dy,dx=np.gradient(.003*height+.002*fibre+.0048*grain(tone,3)+.19*stroke)
    return surface(colour,gloss,.63*nx-dx,.63*ny+dy)
