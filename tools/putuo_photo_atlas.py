"""Rectify real Putuo terrace and roof photographs into a padded texture atlas."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
for name in ('roof','detail','wall','court'):
    parser.add_argument(name,type=Path)
args = parser.parse_args()
sources = {
    'roof': ('Putuo_Zongcheng_Temple_25.jpg','H2v5o68z','CC0 1.0',(1400,1050)),
    'detail': ('Golden_Roof_of_Putuo_Zongcheng_Temple_2.jpg','H2v5o68z','CC0 1.0',(1400,1050)),
    'wall': ('Putuo_Zongcheng_Temple_22254-Chengde_(44801965315).jpg','xiquinhosilva','CC BY 2.0',(1331,1050)),
    'court': ('Putuo_Zongcheng_Temple_22410-Chengde_(49049493577).jpg','xiquinhosilva','CC BY 2.0',(1400,933)),
}
photos = {key:ImageOps.exif_transpose(Image.open(getattr(args,key))).convert('RGB') for key in sources}
# Top-left, bottom-left, bottom-right, top-right.
regions = {
    'gold':('detail',[(989,609),(832,795),(1136,816),(1235,664)],(0,0,1024,512)),
    'weathered':('roof',[(392,650),(382,699),(626,788),(648,703)],(1024,0,1024,512)),
    'plaster':('wall',[(1131,293),(1145,789),(1299,782),(1288,299)],(0,512,1024,512)),
    'paint':('roof',[(753,516),(754,552),(862,552),(863,522)],(1024,512,512,512)),
    'stone':('roof',[(40,908),(29,934),(90,934),(100,906)],(1536,512,512,512)),
    'niche':('court',[(642,163),(646,210),(685,208),(688,165)],(0,1024,384,512)),
    'lattice':('court',[(95,447),(96,537),(129,526),(129,449)],(384,1024,640,512)),
    'frieze':('court',[(550,580),(550,595),(676,597),(676,582)],(1024,1024,1024,512)),
}
smooth_regions = {'goldLap':'gold','weatheredLap':'weathered'}
for i,(key,original) in enumerate(smooth_regions.items()):
    source,corners,_ = regions[original]
    regions[key] = (source,corners,(1024*i,1536,1024,512))
atlas = Image.new('RGB',(2048,2048),'#654737')
bounds = {}
pad = 14
for key,(source,corners,(x,y,w,h)) in regions.items():
    photo = photos[source]
    ref = sources[source][3]
    coords = [point[axis]*photo.size[axis]/ref[axis] for point in corners for axis in (0,1)]
    tw,th = w-2*pad,h-2*pad
    tile = photo.transform((tw,th),Image.Transform.QUAD,coords,Image.Resampling.BICUBIC)
    if key in ('plaster','stone'):
        mean = tile.filter(ImageFilter.GaussianBlur(59))
        neutral = (162,80,68) if key=='plaster' else (160,151,136)
        tile.putdata([tuple(max(0,min(255,b+round((p-m)*.83))) for b,p,m in zip(neutral,px,mx))
                      for px,mx in zip(tile.get_flattened_data(),mean.get_flattened_data())])
        if key=='plaster':
            # The wall bends across many bays. Neutral edges hide the joins in the repeated crop.
            horizontal,vertical=Image.new('L',(tw,1)),Image.new('L',(1,th))
            horizontal.putdata([round(255*min(1,x/74,(tw-1-x)/74)) for x in range(tw)])
            vertical.putdata([round(255*min(1,y/48,(th-1-y)/48)) for y in range(th)])
            blend=ImageChops.multiply(horizontal.resize((tw,th)),vertical.resize((tw,th)))
            tile=Image.composite(tile,Image.new('RGB',(tw,th),neutral),blend)
    else:
        tile = ImageEnhance.Color(tile).enhance(.86 if key in ('gold','weathered') else .83)
        tile = ImageEnhance.Contrast(tile).enhance(.87 if key in ('gold','weathered') else .96)
    if key in smooth_regions:
        # Preserve the copper colours while letting lap geometry supply the shadows.
        tile = ImageEnhance.Contrast(tile.filter(ImageFilter.GaussianBlur(18))).enhance(.72)
    patch = Image.new('RGB',(w,h))
    patch.paste(tile,(pad,pad))
    patch.paste(tile.crop((0,0,1,th)).resize((pad,th)),(0,pad))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((pad,th)),(w-pad,pad))
    patch.paste(patch.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    patch.paste(patch.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(patch,(x,y))
    bounds[key] = [(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]
atlas.save(ROOT/'src/buildings/putuoPhoto.webp',quality=91,method=6)
(ROOT/'src/buildings/putuoPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance = {
    'sources':{k:{'url':f'https://commons.wikimedia.org/wiki/File:{name}','author':author,'license':license,
                  'uprightSize':photos[k].size,'referenceSize':ref,
                  'sha256':hashlib.sha256(getattr(args,k).read_bytes()).hexdigest()}
               for k,(name,author,license,ref) in sources.items()},
    'regions':{k:{'source':src,'quad':points,'atlasPixels':area,
                  **({'lapColorFrom':smooth_regions[k]} if k in smooth_regions else {})}
               for k,(src,points,area) in regions.items()},
}
(ROOT/'docs/v448/putuo-photo-provenance.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2)+'\n')
