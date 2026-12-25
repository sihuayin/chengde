"""Bake CC0 tiled garden and cliff scans. Pass the raw directory from the source pack."""
from pathlib import Path
from hashlib import sha256, md5
from PIL import Image
import json
import sys

raw = Path(sys.argv[1])
root = Path(__file__).resolve().parents[1]
dest = root/'src/environment'
sources = {}


def read(asset, key):
    info = json.loads((raw/(asset+'-info.json')).read_text())
    files = json.loads((raw/(asset+'.json')).read_text())
    entry = files[key]['1k']['jpg']
    name = asset+'-'+key+'.jpg'
    data = (raw/name).read_bytes()
    assert len(data) == entry['size'] and md5(data).hexdigest() == entry['md5']
    item = sources.setdefault(asset,dict(name=info['name'],authors=list(info['authors']),
        url='https://polyhaven.com/a/'+asset,license='CC0 1.0',maps={}))
    item['maps'][name] = dict(url=entry['url'],sha256=sha256(data).hexdigest())
    return Image.open(raw/name).convert('RGB')


def save(img, name):
    img.save(dest/(name+'.webp'), quality=88, method=6)


def scan(asset, side):
    def tile(key):
        return read(asset,key).resize((side,side),Image.Resampling.LANCZOS)
    x,y,_ = tile('nor_gl').split()
    return tile('Diffuse'),Image.merge('RGB',(x,y,tile('Rough').getchannel(0)))


# Paired, unlit colour and OpenGL XY / roughness layers. The array is
# assembled in the renderer so no additional ground samplers are required.
for asset, key in [('aerial_grass_rock','meadowAerial'), ('grass_ground','meadowDry'),
                   ('gravelly_sand','shoalSand'), ('cliff_side','redCliff')]:
    color, surface = scan(asset,512)
    save(color,key)
    save(surface,key+'Surface')
(root/'docs/v448/resort-scans.json').write_text(json.dumps(sources,indent=2)+'\n')
