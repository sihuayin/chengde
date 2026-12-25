"""Rectify CC0 Puning Temple photographs into the Mahayana Hall atlas."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
for name in ('front','rear','portico','side','wall'):
    parser.add_argument(name,type=Path)
args=parser.parse_args()
files={
    'front':('Dacheng_Pavilion_2.jpg',args.front),
    'rear':('Puning_Temple_14.jpg',args.rear),
    'portico':('Puning_Temple_18.jpg',args.portico),
    'side':('Puning_Temple_20.jpg',args.side),
    'wall':('Puning_Temple_22.jpg',args.wall),
}
sources={key:ImageOps.exif_transpose(Image.open(path)).convert('RGB') for key,(_,path) in files.items()}
# Top left, bottom left, bottom right and top right on the upright reference.
regions={
    'glaze':('rear',[(617,662),(612,719),(824,721),(834,666)],(0,0,1024,512)),
    'beam':('portico',[(91,169),(80,196),(158,250),(175,219)],(1024,0,1024,512)),
    'plaque':('front',[(672,591),(672,622),(756,622),(756,591)],(0,512,512,512)),
    'lattice':('portico',[(88,485),(77,678),(112,685),(127,495)],(512,512,512,512)),
    'window':('front',[(766,312),(768,348),(833,346),(833,311)],(1024,512,1024,512)),
    'ashlar':('wall',[(562,623),(593,759),(963,748),(981,607)],(0,1024,1024,512)),
    'paving':('portico',[(758,912),(715,991),(875,999),(883,919)],(1024,1024,512,512)),
    'whitewash':('side',[(738,497),(740,585),(773,589),(773,510)],(1536,1024,512,512)),
}
atlas = Image.new('RGB',(2048,1536),'#77624d')
pad = 12
bounds={}
for key,(name,points,(x,y,w,h)) in regions.items():
    source=sources[name]
    tw,th=w-pad*2,h-pad*2
    quad=[point[i]*source.size[i]/(1400,1050)[i] for point in points for i in (0,1)]
    tile=source.transform((tw,th),Image.Transform.QUAD,quad,Image.Resampling.BICUBIC)
    if key in ('glaze','paving','ashlar','whitewash'):
        neutral,strength={'glaze':((187,135,66),.26),'paving':((166,157,142),.66),
                          'whitewash':((216,209,194),.66),
                          'ashlar':((154,139,124),.93)}[key]
        diffuse=tile.filter(ImageFilter.GaussianBlur(23 if key=='glaze' else 57))
        if key=='glaze':
            tile=tile.filter(ImageFilter.GaussianBlur(2.1))
        tile.putdata([tuple(max(0,min(255,base+round(strength*(value-trend))))
                            for base,value,trend in zip(neutral,pixel,mean))
                      for pixel,mean in zip(tile.get_flattened_data(),diffuse.get_flattened_data())])
    else:
        tile=ImageEnhance.Color(tile).enhance(.88 if key=='plaque' else .78)
        tile=ImageEnhance.Brightness(tile).enhance(1.16 if key in ('plaque','lattice') else 1.04)
    patch=Image.new('RGB',(w,h))
    patch.paste(tile,(pad,pad))
    patch.paste(tile.crop((0,0,1,th)).resize((pad,th)),(0,pad))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((pad,th)),(w-pad,pad))
    patch.paste(patch.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    patch.paste(patch.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(patch,(x,y))
    bounds[key]=[(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]
atlas.save(ROOT/'src/buildings/puningPhoto.webp',quality=90,method=6)
(ROOT/'src/buildings/puningPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance={
    'sources':{name:{'url':'https://commons.wikimedia.org/wiki/File:'+file,'author':'H2v5o68z',
                     'license':'CC0 1.0','uprightSize':sources[name].size,'referenceSize':[1400,1050],
                     'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
               for name,(file,path) in files.items()},
    'regions':{key:{'source':name,'quad':points,'atlasPixels':rect}
               for key,(name,points,rect) in regions.items()},
}
(ROOT/'docs/v448/puning-photo-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n')
