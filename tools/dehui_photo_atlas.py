"""Rectify same-garden photographs for Dehui Gate's surfaces."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('reference',type=Path)
args=parser.parse_args()
files={
    'wenjin':'避暑山庄文津阁_2.jpg',
    'shuixin6':'避暑山庄水心榭_6.jpg',
    'shuixin7':'避暑山庄水心榭_7.jpg',
}
paths={key:args.reference/((key+'-gate' if key=='wenjin' else key)+'-cc0.jpg') for key in files}
sources={key:ImageOps.exif_transpose(Image.open(src)).convert('RGB') for key,src in paths.items()}
# Corners are in original pixels, clockwise from upper left through lower left.
regions={
    'tile': ('wenjin',((2320,612),(2345,819),(2594,821),(2575,610)),(0,0,512,512)),
    'brick': ('wenjin',((3260,1290),(3250,1820),(3370,1840),(3380,1270)),(512,0,512,512)),
    'beam': ('shuixin6',((1499,1442),(1499,1522),(2392,1531),(2389,1442)),(1024,0,1024,256)),
    'beamEnds': ('shuixin7',((1619,1247),(1622,1300),(2331,1306),(2333,1250)),(1024,256,1024,256)),
    'bracket': ('wenjin',((1221,1120),(1286,1231),(1452,1240),(1450,1122)),(0,512,512,512)),
    'limestone': ('wenjin',((1250,2175),(1240,2420),(2390,2432),(2430,2181)),(512,512,512,512)),
    'inscription': ('wenjin',((1600,2195),(1590,2270),(2140,2276),(2170,2200)),(1024,512,1024,274)),
    'paving': ('shuixin6',((1919,2825),(1917,2989),(2181,2989),(2175,2822)),(0,1024,512,512)),
    'red': ('wenjin',((1447,1550),(1449,1850),(1500,1849),(1496,1550)),(512,1024,512,512)),
    'door': ('wenjin',((1756,1350),(1756,1826),(1850,1830),(1850,1350)),(1024,786,1024,750)),
}
atlas = Image.new('RGB',(2048,1536),'#635b4b')
bounds = {}
padding = 12
neutral={
    'tile': ((117,122,119),.51),
    'brick': ((137,139,131),.69),
    'limestone': ((166,155,135),.78),
    'paving': ((135,133,121),.82),
    'red': ((110,52,43),.77),
    'door': ((90,45,36),.74),
    'inscription': ((188,176,145),.32),
}
for key,(name,points,(x,y,w,h)) in regions.items():
    tw,th=w-2*padding,h-2*padding
    tile = sources[name].transform((tw,th),Image.Transform.QUAD,tuple(k for p in points for k in p),Image.Resampling.BICUBIC)
    if key in neutral:
        tint,strength=neutral[key]
        blurred=tile.filter(ImageFilter.GaussianBlur(min(tw,th)/11))
        tile.putdata([tuple(max(0,min(255,base+round(strength*(value-trend)))) for base,value,trend in zip(tint,px,mean))
                      for px,mean in zip(tile.get_flattened_data(),blurred.get_flattened_data())])
    if key=='inscription':
        from PIL import ImageDraw, ImageFont
        draw=ImageDraw.Draw(tile)
        font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',round(th*.74))
        for i,char in enumerate('門匯德'):
            draw.text((tw*(.22+.28*i),th*.53),char,font=font,fill=(123,113,87),anchor='mm',stroke_width=1)
    elif key not in neutral:
        tile=ImageEnhance.Color(tile).enhance(.83)
        tile=ImageEnhance.Brightness(tile).enhance(1.11)
    patch=Image.new('RGB',(w,h))
    patch.paste(tile,(padding,padding))
    patch.paste(tile.crop((0,0,1,th)).resize((padding,th)),(0,padding))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((padding,th)),(w-padding,padding))
    patch.paste(patch.crop((0,padding,w,padding+1)).resize((w,padding)),(0,0))
    patch.paste(patch.crop((0,h-padding-1,w,h-padding)).resize((w,padding)),(0,h-padding))
    atlas.paste(patch,(x,y))
    bounds[key]=[(x+padding+.5)/atlas.width,1-(y+h-padding-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]

atlas.save(ROOT/'src/buildings/dehuiPhoto.webp',quality=90,method=6)
(ROOT/'src/buildings/dehuiPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance={
    'atlasLicense':'CC0 1.0',
    'atlasLicenseUrl':'https://creativecommons.org/publicdomain/zero/1.0/',
    'inscription':'Text reconstructed for the model over a photographic stone crop.',
    'sources':{key:{'url':'https://commons.wikimedia.org/wiki/File:'+file,'author':'H2v5o68z','license':'CC0 1.0',
                    'imageSize':sources[key].size,'sha256':hashlib.sha256(paths[key].read_bytes()).hexdigest()}
               for key,file in files.items()},
    'regions':{key:{'source':name,'quad':points,'atlasPixels':rect} for key,(name,points,rect) in regions.items()},
}
(ROOT/'docs/v448/dehui-photo-provenance.json').write_text(json.dumps(provenance,indent=2,ensure_ascii=False)+'\n')
