"""Bake the three CC0 scan sets for the grove and terrain. Input is a directory of Poly Haven 1k JPG maps."""
from pathlib import Path
from hashlib import sha256
import sys
import json
from PIL import Image

root = Path(__file__).resolve().parents[1]
raw = Path(sys.argv[1])
out = root/'src/environment'
sources = {}
for key, asset, size in [('bark','bark_brown_02',768),('sward','leafy_grass',1024),('gravel','grass_path_2',512)]:
    meta = json.loads((raw/(asset+'-info.json')).read_text())
    files = json.loads((raw/(asset+'.json')).read_text())
    sources[key] = {'name':meta['name'], 'source':'https://polyhaven.com/a/'+asset,
                    'authors':list(meta['authors']), 'license':'CC0 1.0', 'maps':{}}
    def read(kind):
        path = raw/(asset+'-'+kind+'.jpg')
        entry = files[kind]['1k']['jpg']
        assert path.stat().st_size == entry['size']
        sources[key]['maps'][kind] = {'url':entry['url'],'sha256':sha256(path.read_bytes()).hexdigest()}
        return Image.open(path).convert('RGB').resize((size,size),Image.Resampling.LANCZOS)
    read('Diffuse').save(out/(key+'.webp'),quality=85,method=6)
    x,y,_ = read('nor_gl').split()
    Image.merge('RGB',(x,y,read('Rough').getchannel(0))).save(out/(key+'Surface.webp'),quality=89,method=6)
(root/'docs/v448/lake-materials.json').write_text(json.dumps(sources,indent=2)+'\n')
