"""Rectified paint from the garden and lakeside elevations of Yanyu, in the free half of jinshan.webp."""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageOps, ImageEnhance, ImageFilter

# Pixel bounds include an 8px extrusion. Quad order TL, BL, BR, TR.
CROPS = {
    'yanyuTablet': ((176, 838, 636, 186), [(1736,458),(1852,608),(2335,451),(2228,263)]),
    'yanyuBeam': ((0, 528, 704, 138), [(1099,806),(1088,882),(1597,726),(1598,631)]),
    'yanyuFlower': ((704, 528, 320, 138), [(2909,171),(2908,299),(3154,226),(3146,84)]),
    'yanyuEnd': ((0, 666, 192, 172), [(2753,223),(2749,353),(2906,300),(2905,172)]),
    'yanyuScroll': ((192, 666, 280, 172), [(3151,87),(3164,221),(3373,148),(3360,13)]),
    'yanyuFret': ((744, 666, 104, 172), [(2975,304),(2976,386),(3018,372),(3018,291)]),
    'yanyuRound': ((848, 666, 88, 88), [(2654,9),(2654,53),(2693,53),(2693,9)]),
    'yanyuSquare': ((936, 666, 88, 88), [(1718,345),(1721,372),(1741,366),(1738,339)]),
    # The relief silhouette is cut in Blender, using these rectified local
    # coordinates for the baluster, winged head and gilt post cap.
    'yanyuVase': ((472, 666, 112, 172), [(3575,795),(3578,876),(3618,869),(3617,788)]),
    'yanyuLotus': ((584, 666, 160, 72), [(3535,775),(3535,808),(3655,785),(3655,752)]),
    'yanyuPeach': ((584, 738, 98, 100), [(2744,856),(2744,881),(2768,876),(2768,851)]),
    'yanyuCollar': ((0, 838, 176, 178), [(2662,265),(2656,355),(2732,348),(2738,256)]),
}


# The warm brick and rolling scroll courses are sampled on the lake side.
GABLE_CROPS = {
    'yanyuRidge': ((812, 838, 212, 58), [(2331,1334),(2331,1348),(2447,1349),(2447,1335)]),
    'yanyuGable': ((812, 896, 212, 128), [(2442,1279),(2442,1329),(2528,1330),(2528,1280)]),
}


# Eighth cell, above the eaves. The lower third of the unwrap is reserved
# for the vulnerable foot. Remove side light before wrapping it around a post.
LACQUER = [(2609,1850),(2607,2516),(2735,2528),(2733,1850)]


def post_lacquer(atlas,photo,uv):
    from statistics import median
    strip = photo.transform((128,672),Image.Transform.QUAD,
                            [v for pair in LACQUER for v in pair],Image.Resampling.BICUBIC)
    pixels = strip.load()
    # Per-channel illumination estimate from intact paint above the split.
    baseline = [[median(pixels[x,y][c] for y in range(403,536)) for c in range(3)] for x in range(128)]
    normalised = Image.new('RGB',strip.size)
    for x in range(128):
        for y in range(672):
            normalised.putpixel((x,y),tuple(round(max(0,min(255,base+1.16*(value-light))))
                for value,light,base in zip(pixels[x,y],baseline[x],(144,61,53))))
    # The sunlit band moves left up the shaft. Subtract its broad drift,
    # extrapolating the last intact row over the loss at the stone shoe.
    light = normalised.crop((0,0,128,544)).filter(ImageFilter.GaussianBlur(12))
    for x in range(128):
        for y in range(672):
            normalised.putpixel((x,y),tuple(round(max(0,min(255,a+.88*(c-b))))
                for a,b,c in zip(normalised.getpixel((x,y)),light.getpixel((x,min(y,543))),(144,61,53))))
    # Stagger the intact portions. Only the centre strip includes missing paint.
    patch = Image.new('RGB',(240,240))
    # Allocate half the width to the photographed front and 100 rows to
    # the lowest 100 pixels of the source, matching the rings in lacquer_post.
    x0 = -4
    for i,bottom in enumerate((520,590,672,554,481)):
        width = 128 if i==2 else 38
        sample = Image.new('RGB',(width,240))
        for y,top,low,height in [(0,bottom-448,bottom-100,140),(140,bottom-100,bottom,100)]:
            strip = normalised.crop((3,top,125,low)).resize((width,height),Image.Resampling.LANCZOS)
            sample.paste(strip,(0,y))
        if i==2:
            sample = sample.filter(ImageFilter.UnsharpMask(radius=1.35,percent=86,threshold=5))
        if i%2:
            sample = ImageOps.mirror(sample)
        mask = Image.new('L',sample.size)
        mask.putdata([min(255,32*x) if i else 255 for x in range(width)]*240)
        patch.paste(sample,(x0,0),mask)
        x0 += width-8
    # Blend both sides of the UV seam into the same colour.
    for y in range(240):
        avg = tuple((a+b)//2 for a,b in zip(patch.getpixel((6,y)),patch.getpixel((233,y))))
        for i in range(7):
            for x in (i,239-i):
                patch.putpixel((x,y),tuple(round(a+(b-a)*i/7) for a,b in zip(avg,patch.getpixel((x,y)))))
    pad = Image.new('RGB',(256,256))
    pad.paste(patch,(8,8))
    for x in (0,239):
        pad.paste(patch.crop((x,0,x+1,240)).resize((8,240)),(0 if not x else 248,8))
    for y in (8,247):
        pad.paste(pad.crop((0,y,256,y+1)).resize((256,8)),(0,0 if y==8 else 248))
    atlas.paste(pad,(768,256))
    uv['yanyuLacquer']=[776.5/1024,520.5/1024,239/1024,239/1024]


def add_eaves(atlas, path, lake_path):
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    if digest!='13ade304ae00f823fd3d4d02e87b3efbb3cba521020c18ee7db5a3669e9e4fb7':
        raise ValueError('Expected the 3840px Yanyu Tower 3 reference')
    photo=ImageOps.exif_transpose(Image.open(path)).convert('RGB')
    lake_digest=hashlib.sha256(lake_path.read_bytes()).hexdigest()
    if lake_digest!='f788ec2ab056aa67cfa727d848b41f19ffcd80241ec08ee5ebebbe8fc6356cb9':
        raise ValueError('Expected the 3840px Yanyu Tower 6 reference')
    lake=ImageOps.exif_transpose(Image.open(lake_path)).convert('RGB')
    uv={}
    occupied=[]
    for key,((x,y,w,h),points) in (CROPS | GABLE_CROPS).items():
        source=lake if key in GABLE_CROPS else photo
        if not (0<=x<x+w<=atlas.width and atlas.height//2<=y<y+h<=atlas.height):
            raise ValueError('Outside Yanyu atlas: '+key)
        if any(x<r and x+w>l and y<b and y+h>t for l,t,r,b in occupied):
            raise ValueError('Overlapping atlas samples: '+key)
        occupied.append((x,y,x+w,y+h))
        assert all(0<=u<source.width and 0<=v<source.height for u,v in points)
        inner=(w-16,h-16)
        patch=source.transform(inner,Image.Transform.QUAD,[p for pair in points for p in pair],Image.Resampling.BICUBIC)
        gain={'yanyuGable':.75,'yanyuRidge':.84,'yanyuPeach':.82,'yanyuVase':.97,'yanyuLotus':1.01}.get(key,1.21)
        patch=ImageEnhance.Brightness(patch).enhance(gain)
        if key=='yanyuVase':
            patch=ImageEnhance.Color(patch).enhance(.84)
        patch=patch.filter(ImageFilter.UnsharpMask(radius=1.35,percent=58,threshold=4))
        pad=Image.new('RGB',(w,h))
        pad.paste(patch,(8,8))
        for i,j in ((0,0),(inner[0]-1,w-8)):
            pad.paste(patch.crop((i,0,i+1,inner[1])).resize((8,h-16)),(j,8))
        for i,j in ((8,0),(h-9,h-8)):
            pad.paste(pad.crop((0,i,w,i+1)).resize((w,8)),(0,j))
        atlas.paste(pad,(x,y))
        uv[key]=[(x+8.5)/1024,1-(y+h-8.5)/1024,(w-17)/1024,(h-17)/1024]
    post_lacquer(atlas,photo,uv)
    Path('src/buildings/yanyuEavesRegions.json').write_text(json.dumps(uv,indent=2)+'\n')
    return {'source':'https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_3.jpg',
            'author':'H2v5o68z','license':'CC0 1.0','sha256':digest,
            'uprightSourceSize':photo.size,'regions':CROPS,
            'column':{'quad':LACQUER,'atlasPixels':[768,256,256,256],
                      'process':'Side light removed using intact red paint. Five strips blended for a cylindrical unwrap.'},
            'lakeSide':{'source':'https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_6.jpg',
                        'author':'H2v5o68z','license':'CC0 1.0','sha256':lake_digest,
                        'uprightSourceSize':lake.size,'regions':GABLE_CROPS}}
