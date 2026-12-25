"""Rectify CC0 Xumi Fushou Temple photographs into the Miaogao Hall atlas atlas."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
for name in ('terrace','facade','gallery'):
    parser.add_argument(name,type=Path)
args=parser.parse_args()
files={
    'terrace':('Xumi_Fushou_Temple_5.jpg',args.terrace),
    'facade':('Xumi_Fushou_Temple_7.jpg',args.facade),
    'gallery':('Xumi_Fushou_Temple_10.jpg',args.gallery),
}
sources={key:ImageOps.exif_transpose(Image.open(path)).convert('RGB') for key,(_,path) in files.items()}
# Top left, bottom left, bottom right and top right on the upright reference.
regions={
    'gold':('gallery',[(677,384),(680,395),(727,398),(726,385)],(0,0,512,512)),
    'copper':('gallery',[(677,384),(680,395),(727,398),(726,385)],(512,0,512,512)),
    'beam':('facade',[(582,240),(582,255),(710,260),(713,241)],(1024,0,1024,512)),
    'red':('terrace',[(1040,565),(1039,591),(1132,589),(1134,565)],(0,512,512,512)),
    'recess':('terrace',[(1095,641),(1105,673),(1125,672),(1116,640)],(512,512,256,512)),
    'lattice':('gallery',[(168,357),(153,553),(251,554),(264,363)],(768,512,512,512)),
    'coffer':('facade',[(578,388),(588,434),(733,435),(744,387)],(1280,512,768,512)),
    'ashlar':('terrace',[(1141,721),(1180,851),(1335,848),(1291,718)],(0,1024,768,512)),
    'paving':('terrace',[(866,906),(844,993),(1103,993),(1066,906)],(768,1024,512,512)),
    'frieze':('facade',[(603,558),(603,579),(794,576),(795,556)],(1280,1024,768,512)),
}
atlas = Image.new('RGB',(2048,1536),'#77624d')
pad = 12
bounds={}
for key,(name,points,(x,y,w,h)) in regions.items():
    source=sources[name]
    tw,th=w-pad*2,h-pad*2
    quad=[point[i]*source.size[i]/(1400,1050)[i] for point in points for i in (0,1)]
    tile=source.transform((tw,th),Image.Transform.QUAD,quad,Image.Resampling.BICUBIC)
    if key in ('gold','copper','red','ashlar','paving'):
        neutral,strength={
            'gold':((188,154,94),.28),'copper':((170,133,79),.24),'red':((159,73,67),.74),
            'ashlar':((169,148,128),.77),'paving':((158,148,131),.72),
        }[key]
        blur=tile.filter(ImageFilter.GaussianBlur(44))
        if key in ('gold','copper'):
            tile=tile.filter(ImageFilter.GaussianBlur(9))
        tile.putdata([tuple(max(0,min(255,base+round(strength*(value-trend))))
                            for base,value,trend in zip(neutral,pixel,mean))
                      for pixel,mean in zip(tile.get_flattened_data(),blur.get_flattened_data())])
        if key=='red':
            horizontal,vertical=Image.new('L',(tw,1)),Image.new('L',(1,th))
            horizontal.putdata([round(255*min(1,x/53,(tw-1-x)/53)) for x in range(tw)])
            vertical.putdata([round(255*min(1,y/53,(th-1-y)/53)) for y in range(th)])
            mask=ImageChops.multiply(horizontal.resize((tw,th)),vertical.resize((tw,th)))
            tile=Image.composite(tile,Image.new('RGB',(tw,th),neutral),mask)
    else:
        tile=ImageEnhance.Color(tile).enhance(.86)
        tile=ImageEnhance.Brightness(tile).enhance(1.12 if key=='lattice' else .94)
    patch=Image.new('RGB',(w,h))
    patch.paste(tile,(pad,pad))
    patch.paste(tile.crop((0,0,1,th)).resize((pad,th)),(0,pad))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((pad,th)),(w-pad,pad))
    patch.paste(patch.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    patch.paste(patch.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(patch,(x,y))
    bounds[key]=[(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]
atlas.save(ROOT/'src/buildings/xumiPhoto.webp',quality=90,method=6)
(ROOT/'src/buildings/xumiPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance={
    'sources':{name:{'url':'https://commons.wikimedia.org/wiki/File:'+file,'author':'H2v5o68z',
                     'license':'CC0 1.0','license_url':'https://creativecommons.org/publicdomain/zero/1.0/','uprightSize':sources[name].size,'referenceSize':[1400,1050],
                     'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
               for name,(file,path) in files.items()},
    'regions':{key:{'source':name,'quad':points,'atlasPixels':rect}
               for key,(name,points,rect) in regions.items()},
}
(ROOT/'docs/v448/xumi-photo-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n')
