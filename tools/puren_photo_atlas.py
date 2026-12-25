"""Rectify licensed photographs of Puren Temple for its architectural materials atlas."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
for name in ('gate','hall','rear','lattice','masonry'):
    parser.add_argument(name,type=Path)
args=parser.parse_args()
cc0='https://creativecommons.org/publicdomain/zero/1.0/'
share_alike='https://creativecommons.org/licenses/by-sa/3.0/'
files={
    'gate':('溥仁寺新修复的山门_行摄梓地_20130920_103539.jpg',args.gate,'梓地','CC BY-SA 3.0',share_alike,(960,640)),
    'hall':('行摄梓地_www.hiroko.cn_20130920_102222.jpg',args.hall,'梓地','CC BY-SA 3.0',share_alike,(960,638)),
    'rear':('行摄梓地_www.hiroko.cn_20130920_104903.jpg',args.rear,'梓地','CC BY-SA 3.0',share_alike,(960,640)),
    'lattice':('Xumi_Fushou_Temple_10.jpg',args.lattice,'H2v5o68z','CC0 1.0',cc0,(1400,1050)),
    'masonry':('Xumi_Fushou_Temple_5.jpg',args.masonry,'H2v5o68z','CC0 1.0',cc0,(1400,1050)),
}
sources={key:ImageOps.exif_transpose(Image.open(row[1])).convert('RGB') for key,row in files.items()}
# Top left, bottom left, bottom right and top right.
regions={
    'tile':('hall',[(162,444),(163,476),(214,479),(223,447)],(0,0,512,512)),
    'grey':('rear',[(154,196),(159,235),(381,243),(399,205)],(512,0,512,512)),
    'gable':('hall',[(513,258),(470,294),(539,299),(550,258)],(1024,0,1024,512)),
    'beam':('gate',[(157,117),(155,223),(799,224),(800,118)],(0,512,768,512)),
    'plaque':('gate',[(208,263),(209,404),(740,404),(742,265)],(768,512,768,512)),
    'lattice':('lattice',[(168,357),(153,553),(251,554),(264,363)],(1536,512,512,512)),
    'stone':('masonry',[(1141,721),(1180,851),(1335,848),(1291,718)],(0,1024,512,512)),
    'paving':('masonry',[(866,906),(844,993),(1103,993),(1066,906)],(512,1024,512,512)),
    'relief':('gate',[(421,450),(414,515),(536,514),(537,453)],(1024,1024,512,512)),
    'plaster':('gate',[(828,270),(820,403),(941,405),(939,272)],(1536,1024,512,512)),
}
atlas = Image.new('RGB',(2048,1536),'#77624d')
pad = 12
bounds={}
for key,(name,points,(x,y,w,h)) in regions.items():
    source=sources[name]
    tw,th=w-pad*2,h-pad*2
    quad=[point[i]*source.size[i]/files[name][5][i] for point in points for i in (0,1)]
    tile=source.transform((tw,th),Image.Transform.QUAD,quad,Image.Resampling.BICUBIC)
    if key in ('tile','grey','plaster','stone','paving'):
        neutral,strength={
            'tile':((188,138,79),.33),'grey':((103,102,92),.63),'plaster':((156,71,63),.64),
            'stone':((159,149,137),.74),'paving':((153,147,135),.67),
        }[key]
        blur=tile.filter(ImageFilter.GaussianBlur(43))
        if key in ('tile','grey'):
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
atlas.save(ROOT/'src/buildings/purenPhoto.webp',quality=90,method=6)
(ROOT/'src/buildings/purenPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance={
    'atlasLicense':'CC BY-SA 3.0',
    'atlasLicenseUrl':share_alike,
    'sources':{name:{'url':'https://commons.wikimedia.org/wiki/File:'+file,'author':author,
                     'license':license,'license_url':license_url,'imageSize':sources[name].size,
                     'referenceSize':ref,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
               for name,(file,path,author,license,license_url,ref) in files.items()},
    'regions':{key:{'source':name,'quad':points,'atlasPixels':rect}
               for key,(name,points,rect) in regions.items()},
}
(ROOT/'docs/v448/puren-photo-provenance.json').write_text(json.dumps(provenance,indent=2,ensure_ascii=False)+'\n')
