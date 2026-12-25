"""Crop and rectify Wenjin Ge photographs for Blender and the web scene."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('reference', type=Path)
args = parser.parse_args()
cc_by = 'https://creativecommons.org/licenses/by/3.0/'
cc0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
photos = {
    'inscriptions': ('00', 'Wenjin_Library.jpg', 'Gisling', 'CC BY 3.0', cc_by),
    'library': ('02', 'Wenjin_Imperial_Library.JPG', 'Gisling', 'CC BY 3.0', cc_by),
    'wall': ('03', '避暑山庄文津阁_1.jpg', 'H2v5o68z', 'CC0 1.0', cc0),
    'gate': ('04', '避暑山庄文津阁_2.jpg', 'H2v5o68z', 'CC0 1.0', cc0),
}
paths = {name: args.reference/f'{record[0]}-original.jpg' for name, record in photos.items()}
sources = {name: ImageOps.exif_transpose(Image.open(path)).convert('RGB') for name, path in paths.items()}

# Original-image pixels in top-left, bottom-left, bottom-right, top-right order.
# Each destination rect has a border copied from the adjacent real texture.
regions = {
    'tile': ('gate', ((2320,612),(2345,819),(2594,821),(2575,610)), (0,0,256,512)),
    'blackTile': ('gate', ((2320,612),(2345,819),(2594,821),(2575,610)), (256,0,256,512)),
    'eaves': ('gate', ((810,887),(810,995),(1410,1009),(1410,891)), (512,0,512,512)),
    'bracket': ('gate', ((1221,1120),(1286,1231),(1452,1240),(1450,1122)), (1024,0,512,512)),
    'lattice': ('library', ((911,312),(911,373),(994,352),(993,296)), (1536,0,512,512)),
    'plaque': ('inscriptions', ((48,133),(62,209),(440,204),(440,123)), (0,512,768,360)),
    'libraryPlaque': ('inscriptions', ((48,133),(62,209),(440,204),(440,123)), (768,1280,320,114)),
    'left': ('inscriptions', ((15,250),(12,649),(70,650),(74,248)), (768,512,160,768)),
    'right': ('inscriptions', ((432,246),(437,654),(503,656),(499,243)), (928,512,160,768)),
    'plaster': ('wall', ((1450,1853),(1450,1959),(2030,1975),(2030,1864)), (1088,512,480,512)),
    'brick': ('gate', ((3260,1290),(3250,1820),(3370,1840),(3380,1270)), (1568,512,480,512)),
    'door': ('gate', ((1756,1350),(1756,1826),(1850,1830),(1850,1350)), (0,872,384,664)),
    'stone': ('gate', ((1250,2175),(1240,2420),(2390,2432),(2430,2181)), (384,872,384,664)),
    'darkBrick': ('gate', ((907,1740),(895,1920),(1038,1922),(1044,1750)), (1088,1024,480,512)),
    'paving': ('gate', ((1590,1941),(1576,2065),(2165,2066),(2206,1941)), (1568,1024,480,512)),
}

atlas = Image.new('RGB',(2048,1536),'#635b4b')
bounds = {}
padding = 12
neutral = {
    'tile': ((82,82,75),.60),
    'blackTile': ((58,62,61),.43),
    'plaster': ((181,174,149),.86),
    'brick': ((125,124,114),.88),
    'door': ((107,50,40),.86),
    'stone': ((137,125,110),.97),
    'darkBrick': ((103,101,91),.79),
    'paving': ((133,122,105),.82),
}
for key,(name,points,(x,y,w,h)) in regions.items():
    tw,th=w-2*padding,h-2*padding
    tile = sources[name].transform((tw,th),Image.Transform.QUAD,tuple(k for p in points for k in p),Image.Resampling.BICUBIC)
    if key in neutral:
        tint,strength=neutral[key]
        blurred=tile.filter(ImageFilter.GaussianBlur(min(tw,th)/11))
        tile.putdata([tuple(max(0,min(255,base+round(strength*(value-trend)))) for base,value,trend in zip(tint,px,mean))
                      for px,mean in zip(tile.get_flattened_data(),blurred.get_flattened_data())])
    elif key=='libraryPlaque':
        tile.putdata([(round(r*.88+g*.07),round(g*.93+(max(0,b-g)*.18)),round(b*.29+g*.26))
                      for r,g,b in tile.get_flattened_data()])
    else:
        tile=ImageEnhance.Color(tile).enhance(.80 if key in ('plaque','left','right') else .92)
        tile=ImageEnhance.Brightness(tile).enhance(1.14 if key in ('bracket','eaves') else 1.0)
    patch=Image.new('RGB',(w,h))
    patch.paste(tile,(padding,padding))
    patch.paste(tile.crop((0,0,1,th)).resize((padding,th)),(0,padding))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((padding,th)),(w-padding,padding))
    patch.paste(patch.crop((0,padding,w,padding+1)).resize((w,padding)),(0,0))
    patch.paste(patch.crop((0,h-padding-1,w,h-padding)).resize((w,padding)),(0,h-padding))
    atlas.paste(patch,(x,y))
    bounds[key]=[(x+padding+.5)/atlas.width,1-(y+h-padding-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]

atlas.save(ROOT/'src/buildings/wenjinPhoto.webp',quality=91,method=6)
(ROOT/'src/buildings/wenjinPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance={
    'atlasLicense':'CC BY 3.0',
    'atlasLicenseUrl':cc_by,
    'sources':{name:{
        'url':'https://commons.wikimedia.org/wiki/File:'+file,'author':author,'license':license,
        'license_url':license_url,'imageSize':sources[name].size,
        'sha256':hashlib.sha256(paths[name].read_bytes()).hexdigest(),
    } for name,(_,file,author,license,license_url) in photos.items()},
    'regions':{key:{'source':name,'quad':points,'atlasPixels':rect} for key,(name,points,rect) in regions.items()},
}
(ROOT/'docs/v448/wenjin-photo-provenance.json').write_text(json.dumps(provenance,indent=2,ensure_ascii=False)+'\n')
