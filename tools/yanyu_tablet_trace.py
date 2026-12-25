"""Extract the three ink outlines from the registered Yanyu photograph.

Run only after changing the rectified tablet crop. Blender reads the saved
outlines directly. Requires Pillow, NumPy, SciPy and contourpy.
"""
from pathlib import Path
import json

import contourpy
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parents[1]
source = ROOT/'src/buildings'
atlas = Image.open(source/'jinshan.webp').convert('RGB')
u,v,w,h = json.loads((source/'yanyuEavesRegions.json').read_text())['yanyuTablet']
x,y = round(u*atlas.width-.5),round((1-v-h)*atlas.height-.5)
width,height = round(w*atlas.width)+1,round(h*atlas.height)+1
assert (width,height)==(620,170)
photo = np.asarray(atlas.crop((x,y,x+width,y+height)),dtype=float)
# Blue-black lacquer and gold separate in chroma even in the deepest shadows.
score = gaussian_filter(photo[:,:,0]-.95*photo[:,:,2],1.2)


def simplify(line):
    """Keep curvature within half a source pixel, including the counters."""
    d = line[-1]-line[0]
    distances = abs((line-line[0]) @ np.array([-d[1],d[0]]))
    i = distances.argmax()
    if distances[i] <= .48*np.linalg.norm(d):
        return [line[0]]
    return simplify(line[:i+1])+simplify(line[i:])


def outline(ring):
    k = np.linalg.norm(ring-ring[0],axis=1).argmax()
    return np.round(simplify(ring[:k+1])+simplify(ring[k:]),2).tolist()


letters = {}
# Left to right in the photo, read right to left.
for name,a,b,holes in [('樓',48,168,1),('雨',228,347,3),('煙',390,535,5)]:
    field = contourpy.contour_generator(z=score[22:154,a:b],fill_type='OuterOffset')
    patches = zip(*field.filled(-200,12))
    points,offsets = max(patches,key=lambda pair:len(pair[0]))
    rings = [outline(r) for r in np.split(points+[a,22],offsets[1:-1]) if len(r)>12]
    assert len(rings)==1+holes and all(len(r)>=3 for r in rings)
    letters[name] = rings
    print(name,list(map(len,rings)))
(ROOT/'tools/yanyu_tablet_paths.json').write_text(json.dumps(letters,ensure_ascii=False,separators=(',',':'))+'\n')
