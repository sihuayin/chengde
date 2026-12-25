"""Prepare redistributable texture crops from the photograph of Shui Liu Yun Zai."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('photograph',type=Path,help='Commons 1280×960 image')
args=parser.parse_args()
source=ImageOps.exif_transpose(Image.open(args.photograph)).convert('RGB')
if source.size!=(1280,960):
    raise ValueError(f'Expected 1280×960 source, found {source.size}')

# Four corners ordered top-left, bottom-left, bottom-right, top-right.
regions={
    'tile':(((480,314),(485,373),(684,377),(676,316)),(0,0,512,512)),
    'tileLip':(((430,372),(436,399),(694,397),(697,370)),(512,0,512,512)),
    'lattice':(((511,446),(510,470),(698,471),(697,445)),(1024,0,1024,350)),
    'plaque':(((549,397),(547,432),(674,434),(676,399)),(1024,350,1024,350)),
    'wood':(((698,504),(698,603),(722,599),(722,505)),(0,512,512,512)),
    'brick':(((742,614),(739,653),(771,653),(771,614)),(512,512,512,512)),
    'beam':(((503,408),(503,442),(542,442),(545,412)),(1024,700,1024,324)),
    'stone':(((478,697),(475,723),(716,722),(713,697)),(0,1024,768,512)),
    'pebble':(((675,805),(678,872),(704,868),(704,806)),(768,1024,640,512)),
    'slab':(((689,895),(709,909),(752,905),(730,889)),(1408,1024,640,512)),
}
palette={
    'tile':((122,124,117),.32),'tileLip':((122,119,109),.55),
    'wood':((93,88,71),.81),'brick':((126,125,116),.53),
    'beam':((92,80,61),.56),'stone':((163,149,129),.79),
    'pebble':((118,106,88),.89),'slab':((154,146,126),.79),
}
atlas=Image.new('RGB',(2048,1536),'#6e6451')
pad=12
bounds={}
for key,(points,(x,y,w,h)) in regions.items():
    tw,th=w-pad*2,h-pad*2
    im=source.transform((tw,th),Image.Transform.QUAD,[c for pair in points for c in pair],Image.Resampling.BICUBIC)
    if key in palette:
        tint,strength=palette[key]
        blurred=im.filter(ImageFilter.GaussianBlur(min(tw,th)/11))
        im.putdata([tuple(max(0,min(255,base+round(strength*(a-b)))) for base,a,b in zip(tint,pixel,mean))
                    for pixel,mean in zip(im.get_flattened_data(),blurred.get_flattened_data())])
    else:
        im=ImageEnhance.Color(im).enhance(1.12)
        im=ImageEnhance.Brightness(im).enhance(1.30)
        im=im.filter(ImageFilter.UnsharpMask(radius=2,percent=135,threshold=2))
    patch=Image.new('RGB',(w,h))
    patch.paste(im,(pad,pad))
    patch.paste(im.crop((0,0,1,th)).resize((pad,th)),(0,pad))
    patch.paste(im.crop((tw-1,0,tw,th)).resize((pad,th)),(w-pad,pad))
    patch.paste(patch.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    patch.paste(patch.crop((0,pad+th-1,w,pad+th)).resize((w,pad)),(0,pad+th))
    atlas.paste(patch,(x,y))
    bounds[key]=[(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]
atlas.save(ROOT/'src/buildings/shuiliuPhoto.webp',quality=91,method=6)
(ROOT/'src/buildings/shuiliuPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
url='https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_11.jpg'
license_url='https://creativecommons.org/licenses/by-sa/2.0/'
info={
    'atlasLicense':'CC BY-SA 2.0',
    'atlasLicenseUrl':license_url,
    'sources':{'pavilion':{'url':url,'author':'takwing.kwong','license':'CC BY-SA 2.0','license_url':license_url,
                           'originalSize':(2592,1944),'workingSize':source.size,
                           'sha256':hashlib.sha256(args.photograph.read_bytes()).hexdigest()}},
    'regions':{key:{'source':'pavilion','quad':points,'atlasPixels':rect} for key,(points,rect) in regions.items()},
}
(ROOT/'docs/v448/shuiliu-photo-provenance.json').write_text(json.dumps(info,indent=2,ensure_ascii=False)+'\n')
