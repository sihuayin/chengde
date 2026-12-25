"""Rectify and pack CC0 hall details from the original Commons photographs."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('interior',type=Path)
parser.add_argument('exterior',type=Path)
args = parser.parse_args()
files = {
    'interior': (args.interior,'https://commons.wikimedia.org/wiki/File:金丝楠木殿_2.jpg'),
    'exterior': (args.exterior,'https://commons.wikimedia.org/wiki/File:金丝楠木殿_1.jpg'),
}
images = {name:ImageOps.exif_transpose(Image.open(path)).convert('RGB') for name,(path,url) in files.items()}
# TL, BL, BR, TR in the upright 1440 x 1080 reference. Avoid the
# surrounding boards, structural shadows, floor visitors and foliage.
regions = {
    'inscription': ('interior',[(662,200),(666,299),(899,299),(901,199)],(0,0,1024,512)),
    'cofferA': ('interior',[(735,108),(739,123),(785,122),(786,107)],(1024,0,512,512)),
    'cofferB': ('interior',[(826,108),(825,122),(868,122),(872,107)],(1536,0,512,512)),
    'cofferC': ('interior',[(669,31),(678,50),(724,51),(722,30)],(0,512,512,512)),
    'beam': ('interior',[(79,195),(82,220),(354,214),(351,192)],(512,512,1024,256)),
    'column': ('exterior',[(637,564),(638,586),(644,585),(645,563)],(1536,512,512,512)),
}
atlas = Image.new('RGB',(2048,1024),'#473429')
bounds = {}
pad = 12
for label,(source,points,(x,y,w,h)) in regions.items():
    photo = images[source]
    coords = [point[axis]*photo.size[axis]/(1440,1080)[axis] for point in points for axis in (0,1)]
    sw,sh = w-2*pad,h-2*pad
    tile = photo.transform((sw,sh),Image.Transform.QUAD,coords,Image.Resampling.BICUBIC)
    if label=='inscription':
        tile = ImageEnhance.Color(tile).enhance(.91)
        tile = ImageEnhance.Brightness(tile).enhance(1.07)
    elif label.startswith('coffer'):
        tile = ImageEnhance.Color(tile).enhance(.75)
        tile = ImageEnhance.Brightness(tile).enhance(1.54)
    else:
        # Suppress broad exposure gradients, preserving the actual grain.
        blur = tile.filter(ImageFilter.GaussianBlur(36))
        base = (111,78,59) if label=='beam' else (100,71,51)
        corrected = Image.new('RGB',tile.size)
        corrected.putdata([tuple(max(0,min(255,base[i]+round((p[i]-b[i])*.85))) for i in range(3))
                           for p,b in zip(tile.get_flattened_data(),blur.get_flattened_data())])
        tile = corrected
    padded = Image.new('RGB',(w,h))
    padded.paste(tile,(pad,pad))
    padded.paste(tile.crop((0,0,1,sh)).resize((pad,sh)),(0,pad))
    padded.paste(tile.crop((sw-1,0,sw,sh)).resize((pad,sh)),(w-pad,pad))
    padded.paste(padded.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    padded.paste(padded.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(padded,(x,y))
    bounds[label] = [(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,
                     (sw-1)/atlas.width,(sh-1)/atlas.height]
output = ROOT/'src/buildings/nanmuPhoto.webp'
atlas.save(output,quality=91,method=6)
(ROOT/'src/buildings/nanmuPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance = {
    'author':'H2v5o68z','license':'CC0 1.0','referenceSize':[1440,1080],
    'sources':{name:{'url':url,'uprightSize':images[name].size,
                    'sha256':hashlib.sha256(path.read_bytes()).hexdigest()} for name,(path,url) in files.items()},
    'regions':{name:{'source':source,'quad':points,'atlasPixels':area} for name,(source,points,area) in regions.items()},
}
(ROOT/'docs/v448/nanmu-photo-provenance.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2)+'\n')
print(output,output.stat().st_size)
