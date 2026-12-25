"""Rectify the CC0 Yongyou Temple photographs into a padded material atlas."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('tower',type=Path)
parser.add_argument('court',type=Path)
args = parser.parse_args()
paths = {'tower':args.tower,'court':args.court}
photos = {key:ImageOps.exif_transpose(Image.open(path)).convert('RGB') for key,path in paths.items()}
originals = {'tower':1,'court':2}
reference = {'tower':(1440,1080),'court':(1440,949)}
# TL, BL, BR, TR in the upright reference.
regions = {
    'brickA':('tower',[(737,406),(738,419),(750,420),(749,407)],(0,0,512,512)),
    'brickB':('tower',[(722,369),(721,384),(729,384),(730,369)],(512,0,512,512)),
    'brickC':('tower',[(735,341),(735,351),(745,352),(745,342)],(1024,0,512,512)),
    'glaze':('tower',[(722,389),(723,394),(748,394),(748,390)],(1536,0,512,512)),
    'stele':('court',[(284,487),(278,607),(344,611),(350,488)],(0,512,512,1024)),
    'crown':('court',[(294,438),(285,481),(351,483),(358,439)],(512,512,768,512)),
    'plinth':('tower',[(776,648),(774,667),(852,668),(852,649)],(1280,512,768,512)),
    'stone':('court',[(626,858),(616,912),(679,911),(680,859)],(512,1024,768,512)),
    'stoneB':('court',[(691,851),(693,905),(746,905),(741,850)],(1280,1024,768,512)),
    'steleRight':('court',[(985,497),(979,605),(1045,609),(1046,497)],(0,1536,512,512)),
    'crownRight':('court',[(994,443),(985,493),(1047,494),(1054,447)],(512,1536,768,512)),
}
atlas = Image.new('RGB',(2048,2048),'#776452')
bounds = {}
pad = 12
for key,(source,points,(x,y,w,h)) in regions.items():
    src = photos[source]
    tw,th = w-2*pad,h-2*pad
    coords = [point[axis]*src.size[axis]/reference[source][axis] for point in points for axis in (0,1)]
    tile = src.transform((tw,th),Image.Transform.QUAD,coords,Image.Resampling.BICUBIC)
    neutral = {'brickA':(179,150,120),'brickB':(173,144,116),'brickC':(170,146,122),
               'glaze':(75,88,81),'plinth':(144,128,109),'stone':(163,154,142),'stoneB':(175,159,144)}
    if key in neutral:
        light = tile.filter(ImageFilter.GaussianBlur(44))
        tile.putdata([tuple(max(0,min(255,n+round((a-b)*.78))) for n,a,b in zip(neutral[key],p,q))
                      for p,q in zip(tile.get_flattened_data(),light.get_flattened_data())])
    else:
        tile = ImageEnhance.Color(tile).enhance(.85)
        tile = ImageEnhance.Brightness(tile).enhance(1.08)
    patch = Image.new('RGB',(w,h))
    patch.paste(tile,(pad,pad))
    patch.paste(tile.crop((0,0,1,th)).resize((pad,th)),(0,pad))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((pad,th)),(w-pad,pad))
    patch.paste(patch.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    patch.paste(patch.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(patch,(x,y))
    bounds[key] = [(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]
atlas.save(ROOT/'src/buildings/yongyouPhoto.webp',quality=90,method=6)
(ROOT/'src/buildings/yongyouPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance = {
    'author':'H2v5o68z','license':'CC0 1.0',
    'sources':{k:{'url':f'https://commons.wikimedia.org/wiki/File:避暑山庄永佑寺_{originals[k]}.jpg',
                  'uprightSize':photos[k].size,'referenceSize':reference[k],
                  'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for k,p in paths.items()},
    'regions':{k:{'source':source,'quad':points,'atlasPixels':area} for k,(source,points,area) in regions.items()}
}
(ROOT/'docs/v448/yongyou-photo-provenance.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2)+'\n')
