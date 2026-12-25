"""Rectify licensed photos of Shuxiang Temple and regional craftsmanship for the Huicheng Hall atlas."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
for name in ('temple','paint','lattice','masonry'):
    parser.add_argument(name,type=Path)
args=parser.parse_args()
cc0='https://creativecommons.org/publicdomain/zero/1.0/'
share_alike='https://creativecommons.org/licenses/by-sa/4.0/'
files={
    'temple':('Shuxiang_Temple,_seen_from_the_Mountain_Resort,_2016-09-05.jpg',args.temple,
              'Siyuwj','CC BY-SA 4.0',share_alike,(6016,4016)),
    'paint':('Xumi_Fushou_Temple_7.jpg',args.paint,'H2v5o68z','CC0 1.0',cc0,(1400,1050)),
    'lattice':('Xumi_Fushou_Temple_10.jpg',args.lattice,'H2v5o68z','CC0 1.0',cc0,(1400,1050)),
    'masonry':('Xumi_Fushou_Temple_5.jpg',args.masonry,'H2v5o68z','CC0 1.0',cc0,(1400,1050)),
}
sources={key:ImageOps.exif_transpose(Image.open(row[1])).convert('RGB') for key,row in files.items()}
# Top left, bottom left, bottom right and top right on each upright reference.
regions={
    'tile':('temple',[(1812,2370),(1795,2408),(1840,2424),(1856,2380)],(0,0,512,512)),
    'edge':('temple',[(1812,2370),(1795,2408),(1840,2424),(1856,2380)],(512,0,512,512)),
    'green':('temple',[(3604,2062),(3552,2097),(3727,2097),(3725,2063)],(1024,0,512,512)),
    'grey':('temple',[(3604,2062),(3552,2097),(3727,2097),(3725,2063)],(1536,0,512,512)),
    'beam':('paint',[(582,240),(582,255),(710,260),(713,241)],(0,512,512,512)),
    'lattice':('lattice',[(168,357),(153,553),(251,554),(264,363)],(1024,512,512,512)),
    'baoBeam':('temple',[(3553,2155),(3554,2190),(3782,2192),(3780,2153)],(512,512,512,512)),
    'baoPanel':('temple',[(3576,2253),(3572,2348),(3697,2349),(3699,2254)],(1536,512,512,512)),
    'stone':('masonry',[(1141,721),(1180,851),(1335,848),(1291,718)],(0,1024,768,512)),
    'paving':('masonry',[(866,906),(844,993),(1103,993),(1066,906)],(768,1024,768,512)),
    'plaster':('masonry',[(1040,565),(1039,591),(1132,589),(1134,565)],(1536,1024,512,512)),
}
atlas = Image.new('RGB',(2048,1536),'#77624d')
pad = 12
bounds={}
for key,(name,points,(x,y,w,h)) in regions.items():
    source=sources[name]
    tw,th=w-pad*2,h-pad*2
    quad=[point[i]*source.size[i]/files[name][5][i] for point in points for i in (0,1)]
    tile=source.transform((tw,th),Image.Transform.QUAD,quad,Image.Resampling.BICUBIC)
    if key in ('tile','edge','green','grey','plaster','stone','paving'):
        neutral,strength={
            'tile':((184,132,76),.36),'edge':((194,140,67),.31),'green':((72,96,85),.54),
            'grey':((95,98,88),.48),'plaster':((154,79,66),.72),
            'stone':((163,151,133),.78),'paving':((150,143,125),.61),
        }[key]
        blur=tile.filter(ImageFilter.GaussianBlur(43))
        if key in ('tile','edge','green','grey'):
            tile=tile.filter(ImageFilter.GaussianBlur(3.2))
        tile.putdata([tuple(max(0,min(255,base+round(strength*(value-trend))))
                            for base,value,trend in zip(neutral,pixel,mean))
                      for pixel,mean in zip(tile.get_flattened_data(),blur.get_flattened_data())])
        if key=='plaster':
            horizontal,vertical=Image.new('L',(tw,1)),Image.new('L',(1,th))
            horizontal.putdata([round(255*min(1,x/55,(tw-1-x)/55)) for x in range(tw)])
            vertical.putdata([round(255*min(1,y/55,(th-1-y)/55)) for y in range(th)])
            mask=ImageChops.multiply(horizontal.resize((tw,th)),vertical.resize((tw,th)))
            tile=Image.composite(tile,Image.new('RGB',(tw,th),neutral),mask)
    else:
        tile=ImageEnhance.Color(tile).enhance(.83)
        tile=ImageEnhance.Brightness(tile).enhance(.94)
    patch=Image.new('RGB',(w,h))
    patch.paste(tile,(pad,pad))
    patch.paste(tile.crop((0,0,1,th)).resize((pad,th)),(0,pad))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((pad,th)),(w-pad,pad))
    patch.paste(patch.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    patch.paste(patch.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(patch,(x,y))
    bounds[key]=[(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]
atlas.save(ROOT/'src/buildings/shuxiangPhoto.webp',quality=90,method=6)
(ROOT/'src/buildings/shuxiangPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance={
    'atlasLicense':'CC BY-SA 4.0',
    'atlasLicenseUrl':share_alike,
    'sources':{name:{'url':'https://commons.wikimedia.org/wiki/File:'+file,'author':author,
                     'license':license,'license_url':license_url,'imageSize':sources[name].size,
                     'referenceSize':ref,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
               for name,(file,path,author,license,license_url,ref) in files.items()},
    'regions':{key:{'source':name,'quad':points,'atlasPixels':rect}
               for key,(name,points,rect) in regions.items()},
}
(ROOT/'docs/v448/shuxiang-photo-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n')
