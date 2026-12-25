"""Pack registered Mossy Rock scans into one web texture array layer."""
from pathlib import Path
from hashlib import sha256
import json
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
src = root/'build/yanyu-crags'
out = root/'src/buildings'
# Raw scans can be restored from the reference archive or the recorded URLs.
record = json.loads((root/'docs/v448/yanyu-rock-provenance.json').read_text())
src.mkdir(parents=True,exist_ok=True)

def channel(key, mode='L'):
    path = root/'build/blender-waterline/reference/moss.jpg' if key=='Diffuse' else src/(key+'.jpg')
    if sha256(path.read_bytes()).hexdigest()!=record['maps'][key]['sha256']:
        raise ValueError('Unexpected scan for '+key)
    im = Image.open(path).convert(mode)
    # Crop the same field on every scan, retaining square texels.
    n = im.width//6
    return np.asarray(im.crop((n,0,im.width-n,im.height)).resize((1024,1536),Image.Resampling.LANCZOS),dtype=np.float32)/255

colour = channel('Diffuse','RGB')
ao = channel('AO')
relief = channel('Displacement')
normal = channel('nor_gl','RGB')
rough = channel('Rough')
colour = (colour*.86+colour.mean(axis=2,keepdims=True)*.14)*[1.07,1.,.96]
colour *= ((.52+.48*ao)*(.94+.12*relief))[:,:,None]
packed = np.concatenate((colour,np.dstack((normal[:,:,:2],rough))),axis=1)
atlas = Image.fromarray(np.clip(packed*255+.5,0,255).astype('uint8'))
# Keep paired fields at equal resolution in a single offline asset.
atlas.save(out/'yanyuRock.webp',quality=92,method=6)
for name,data in [('colour',colour),('normal',normal),('roughness',rough)]:
    Image.fromarray(np.clip(255*data+.5,0,255).astype('uint8')).save(src/(name+'.png'))
