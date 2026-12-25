"""Rectify licensed Anyuan Temple photos for the Pudu Hall atlas."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
for name in ('entry','detail','oblique','roof','paving'):
    parser.add_argument(name,type=Path)
args=parser.parse_args()
cc0='https://creativecommons.org/publicdomain/zero/1.0/'
share_alike='https://creativecommons.org/licenses/by-sa/4.0/'
files={
    'entry':('Anyuan_Temple_20160905_(4).jpg',args.entry,'Siyuwj','CC BY-SA 4.0',share_alike,(1920,1282)),
    'detail':('Anyuan_Temple_20160905_(5).jpg',args.detail,'Siyuwj','CC BY-SA 4.0',share_alike,(1920,1282)),
    'oblique':('Anyuan_Temple_20160905_(6).jpg',args.oblique,'Siyuwj','CC BY-SA 4.0',share_alike,(1920,1282)),
    'roof':('Anyuan_Temple_20160905_(1).jpg',args.roof,'Siyuwj','CC BY-SA 4.0',share_alike,(1920,1282)),
    'paving':('安远庙山门.jpg',args.paving,'H2v5o68z','CC0 1.0',cc0,(1920,1440)),
}
sources={key:ImageOps.exif_transpose(Image.open(row[1])).convert('RGB') for key,row in files.items()}
# Top left, bottom left, bottom right and top right on the upright reference.
regions={
    'black':('roof',[(1087,507),(984,578),(1028,578),(1127,493)],(0,0,512,512)),
    'green':('detail',[(638,1066),(638,1108),(684,1107),(684,1062)],(512,0,512,512)),
    'beam':('detail',[(767,1054),(767,1117),(1201,1117),(1201,1049)],(1024,0,1024,512)),
    'red':('entry',[(539,376),(561,548),(1336,538),(1354,381)],(0,512,512,512)),
    'plaque':('detail',[(895,543),(897,679),(1025,679),(1035,551)],(512,512,512,512)),
    'lattice':('entry',[(368,7),(366,104),(435,108),(443,7)],(1024,512,512,512)),
    'gable':('oblique',[(1015,318),(1043,386),(1098,416),(1068,338)],(1536,512,512,512)),
    'ashlar':('entry',[(1050,150),(1048,253),(1609,255),(1609,145)],(0,1024,768,512)),
    'paving':('paving',[(1303,1016),(1287,1308),(1708,1308),(1586,1014)],(768,1024,512,512)),
    'relief':('entry',[(867,578),(867,623),(1065,654),(1080,601)],(1280,1024,768,512)),
}
atlas = Image.new('RGB',(2048,1536),'#77624d')
pad = 12
bounds={}
for key,(name,points,(x,y,w,h)) in regions.items():
    source=sources[name]
    tw,th=w-pad*2,h-pad*2
    quad=[point[i]*source.size[i]/files[name][5][i] for point in points for i in (0,1)]
    tile=source.transform((tw,th),Image.Transform.QUAD,quad,Image.Resampling.BICUBIC)
    if key in ('black','green','red','ashlar','paving'):
        neutral,strength={
            'black':((61,60,54),.52),'green':((92,100,62),.45),'red':((135,62,59),.72),
            'ashlar':((170,162,145),.87),'paving':((158,148,131),.72),
        }[key]
        blur=tile.filter(ImageFilter.GaussianBlur(44))
        if key in ('black','green'):
            tile=tile.filter(ImageFilter.GaussianBlur(2.4))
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
        tile=ImageEnhance.Brightness(tile).enhance(1.13 if key in ('lattice','beam') else .97)
    patch=Image.new('RGB',(w,h))
    patch.paste(tile,(pad,pad))
    patch.paste(tile.crop((0,0,1,th)).resize((pad,th)),(0,pad))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((pad,th)),(w-pad,pad))
    patch.paste(patch.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    patch.paste(patch.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(patch,(x,y))
    bounds[key]=[(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]
atlas.save(ROOT/'src/buildings/anyuanPhoto.webp',quality=90,method=6)
(ROOT/'src/buildings/anyuanPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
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
(ROOT/'docs/v448/anyuan-photo-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n')
