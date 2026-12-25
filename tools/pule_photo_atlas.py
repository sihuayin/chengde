"""Rectify CC0 Pule Temple photographs into the packed Xuguang Pavilion atlas."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('facade', type=Path)
parser.add_argument('paving', type=Path)
parser.add_argument('painting', type=Path)
parser.add_argument('screen', type=Path)
args = parser.parse_args()
files = {
    'facade':('Pule_Temple_11.jpg',args.facade),
    'paving':('Pule_Temple_7.jpg',args.paving),
    'painting':('Pule_Temple_8.jpg',args.painting),
    'screen':('Pule_Temple_12.jpg',args.screen),
}
sources = {name:ImageOps.exif_transpose(Image.open(path)).convert('RGB') for name,(_,path) in files.items()}
# Quad points on the 1280 x 960 reference, clockwise from the top left via the bottom left.
regions = {
    'glaze':('facade',[(821,188),(800,214),(848,214),(833,188)],(0,0,1024,512)),
    'beam':('painting',[(576,13),(571,45),(694,48),(701,13)],(1024,0,1024,512)),
    'frieze':('painting',[(625,63),(623,126),(654,129),(660,62)],(0,512,512,512)),
    'lattice':('screen',[(522,517),(522,535),(550,535),(550,516)],(512,512,512,512)),
    'stone':('paving',[(657,825),(642,875),(789,876),(783,834)],(1024,512,1024,512)),
    'ashlar':('facade',[(769,683),(769,724),(879,719),(879,676)],(0,1024,1024,512)),
}
atlas = Image.new('RGB',(2048,1536),'#77624d')
pad = 12
bounds={}
for key,(name,points,(x,y,w,h)) in regions.items():
    source=sources[name]
    tw,th=w-pad*2,h-pad*2
    quad=[point[i]*source.size[i]/(1280,960)[i] for point in points for i in (0,1)]
    tile=source.transform((tw,th),Image.Transform.QUAD,quad,Image.Resampling.BICUBIC)
    if key in ('glaze','stone','ashlar'):
        neutral,strength={'glaze':((196,151,76),.27),'stone':((166,161,150),.58),
                          'ashlar':((158,143,130),.69)}[key]
        diffuse=tile.filter(ImageFilter.GaussianBlur(23 if key=='glaze' else 57))
        if key=='glaze':
            tile=tile.filter(ImageFilter.GaussianBlur(2.1))
        tile.putdata([tuple(max(0,min(255,base+round(strength*(value-trend))))
                            for base,value,trend in zip(neutral,pixel,mean))
                      for pixel,mean in zip(tile.get_flattened_data(),diffuse.get_flattened_data())])
    else:
        tile=ImageEnhance.Color(tile).enhance(.77)
        tile=ImageEnhance.Brightness(tile).enhance(.86 if key!='lattice' else 1.35)
    patch=Image.new('RGB',(w,h))
    patch.paste(tile,(pad,pad))
    patch.paste(tile.crop((0,0,1,th)).resize((pad,th)),(0,pad))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((pad,th)),(w-pad,pad))
    patch.paste(patch.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    patch.paste(patch.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(patch,(x,y))
    bounds[key]=[(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]
atlas.save(ROOT/'src/buildings/pulePhoto.webp',quality=90,method=6)
(ROOT/'src/buildings/pulePhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance={
    'sources':{name:{'url':'https://commons.wikimedia.org/wiki/File:'+file,'author':'H2v5o68z',
                     'license':'CC0 1.0','uprightSize':sources[name].size,'referenceSize':[1280,960],
                     'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
               for name,(file,path) in files.items()},
    'regions':{key:{'source':name,'quad':points,'atlasPixels':rect}
               for key,(name,points,rect) in regions.items()},
}
(ROOT/'docs/v448/pule-photo-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n')
