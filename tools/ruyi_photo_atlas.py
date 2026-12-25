"""Rectify same-garden photographs for Ruyi Isle's surfaces."""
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
    'museum':'Chengde_Mountain_Resort_23.jpg',
}
# Paths are the same publicly licensed 4000×3000 originals used to material-match Dehui.
paths={key:args.reference/filename for key,filename in {
    'wenjin':'wenjin-gate-cc0.jpg','shuixin6':'shuixin6-cc0.jpg','shuixin7':'shuixin7-cc0.jpg','museum':'r23t3840.jpg'
}.items()}
sources={key:ImageOps.exif_transpose(Image.open(src)).convert('RGB') for key,src in paths.items()}
# Corners are in original pixels, clockwise from upper left through lower left.
regions={
    'tile': ('wenjin',((2320,612),(2345,819),(2594,821),(2575,610)),(0,0,512,512)),
    'brick': ('wenjin',((3260,1290),(3250,1820),(3370,1840),(3380,1270)),(512,0,512,512)),
    'beam': ('museum',((430,876),(429,1044),(1219,1049),(1221,883)),(1024,0,1024,256)),
    'beamEnds': ('shuixin7',((1619,1247),(1622,1300),(2331,1306),(2333,1250)),(1024,256,1024,256)),
    'bracket': ('museum',((2290,1039),(2287,1101),(2490,1172),(2497,1030)),(0,512,512,512)),
    'limestone': ('wenjin',((1250,2175),(1240,2420),(2390,2432),(2430,2181)),(512,512,512,512)),
    'gateSign': ('wenjin',((1600,2195),(1590,2270),(2140,2276),(2170,2200)),(1024,512,1024,242)),
    'hallSign': ('wenjin',((1600,2195),(1590,2270),(2140,2276),(2170,2200)),(1024,754,1024,270)),
    'redGrain': ('wenjin',((1756,1350),(1756,1826),(1850,1830),(1850,1350)),(1024,1024,512,512)),
    'timber': ('wenjin',((1756,1350),(1756,1826),(1850,1830),(1850,1350)),(1536,1024,512,512)),
    'paving': ('shuixin6',((1919,2825),(1917,2989),(2181,2989),(2175,2822)),(0,1024,512,512)),
    'red': ('wenjin',((1447,1550),(1449,1850),(1500,1849),(1496,1550)),(512,1024,512,512)),
}
atlas = Image.new('RGB',(2048,1536),'#635b4b')
bounds = {}
padding = 12
neutral={
    'tile': ((106,110,107),.48),
    'brick': ((137,139,131),.69),
    'limestone': ((166,155,135),.78),
    'paving': ((135,133,121),.82),
    'red': ((110,52,43),.77),
    'redGrain': ((126,54,41),.92),
    'timber': ((77,53,43),.95),
    'gateSign': ((35,68,139),.29),
    'hallSign': ((34,48,112),.27),
}
for key,(name,points,(x,y,w,h)) in regions.items():
    tw,th=w-2*padding,h-2*padding
    tile = sources[name].transform((tw,th),Image.Transform.QUAD,tuple(k for p in points for k in p),Image.Resampling.BICUBIC)
    if key in neutral:
        tint,strength=neutral[key]
        blurred=tile.filter(ImageFilter.GaussianBlur(min(tw,th)/11))
        tile.putdata([tuple(max(0,min(255,base+round(strength*(value-trend)))) for base,value,trend in zip(tint,px,mean))
                      for px,mean in zip(tile.get_flattened_data(),blurred.get_flattened_data())])
    if key in ('gateSign','hallSign'):
        from PIL import ImageDraw, ImageFont
        draw=ImageDraw.Draw(tile)
        font=ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',round(th*.74))
        draw.rounded_rectangle((2,5,tw-3,th-6),radius=21,outline=(178,137,65),width=7)
        draw.rounded_rectangle((12,15,tw-13,th-16),radius=14,outline=(129,95,53),width=2)
        text='涼清暑無' if key=='gateSign' else '館山薰延'
        for i,char in enumerate(text):
            pos=tw*(.18+.213*i),th*.51
            draw.text((pos[0]+2,pos[1]+3),char,font=font,fill=(106,74,38),anchor='mm',stroke_width=1)
            draw.text(pos,char,font=font,fill=(210,171,86),anchor='mm')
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

atlas.save(ROOT/'src/buildings/ruyiPhoto.webp',quality=90,method=6)
(ROOT/'src/buildings/ruyiPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance={
    'atlasLicense':'CC0 1.0',
    'atlasLicenseUrl':'https://creativecommons.org/publicdomain/zero/1.0/',
    'inscription':'Both inscriptions are redrawn from visual reference as model textures.',
    'sources':{key:{'url':'https://commons.wikimedia.org/wiki/File:'+file,'author':'H2v5o68z','license':'CC0 1.0',
                    'imageSize':sources[key].size,'originalSize':(4000,3000),'sha256':hashlib.sha256(paths[key].read_bytes()).hexdigest()}
               for key,file in files.items()},
    'regions':{key:{'source':name,'quad':points,'atlasPixels':rect} for key,(name,points,rect) in regions.items()},
}
(ROOT/'docs/v448/ruyi-photo-provenance.json').write_text(json.dumps(provenance,indent=2,ensure_ascii=False)+'\n')
