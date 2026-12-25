"""Prepare the CC0 courtyard and upland scans. Pass the source pack's raw folder."""
from pathlib import Path
from PIL import Image, ImageOps
import sys, json, hashlib

raw=Path(sys.argv[1])
base=Path(__file__).resolve().parents[1]
dest=base/'src/environment'
sources={}


def source(asset,key):
    ext='hdr' if key=='hdri' else 'jpg'
    info=json.loads((raw/(asset+'-info.json')).read_text())
    item=json.loads((raw/(asset+'.json')).read_text())[key]['1k'][ext]
    name=asset+'-'+key+'.'+ext
    data=(raw/name).read_bytes()
    assert hashlib.md5(data).hexdigest()==item['md5'] and len(data)==item['size']
    asset_info=sources.setdefault(asset,dict(name=info['name'],authors=list(info['authors']),
        url='https://polyhaven.com/a/'+asset,license='CC0 1.0',maps={}))
    asset_info['maps'][name]=dict(url=item['url'],sha256=hashlib.sha256(data).hexdigest())
    if key!='hdri':
        return Image.open(raw/name).convert('RGB')


def save(im,name,quality=89):
    im.save(dest/(name+'.webp'),quality=quality,method=6)


# Resample within uninterrupted boards so a post never acquires plank joints.
wood=[source('weathered_brown_planks',k) for k in ['Diffuse','nor_gl','Rough']]
atlas=Image.new('RGB',(2048,1536))
for j,y in enumerate([77,157,242,321,398,477,559,632,715,792,876,958]):
    col,nor,rough=[im.crop((0,y-23,1024,y+23)).resize((1024,128),Image.Resampling.LANCZOS) for im in wood]
    tone=ImageOps.grayscale(col)
    relief=Image.merge('RGB',(*nor.split()[:2],ImageOps.grayscale(rough)))
    atlas.paste(Image.merge('RGB',(tone,col.split()[0],col.split()[2])),(0,j*128))
    atlas.paste(relief,(1024,j*128))
save(atlas,'agedTimber',94)
for asset,key in [('aerial_rocks_02','highland'),('leafy_grass','lakesideHerbs')]:
    col,nor,rough=[source(asset,k).resize((512,512),Image.Resampling.LANCZOS) for k in ['Diffuse','nor_gl','Rough']]
    save(col,key)
    save(Image.merge('RGB',(*nor.split()[:2],ImageOps.grayscale(rough))),key+'Surface')
for asset in ['kloofendal_48d_partly_cloudy_puresky','evening_road_01_puresky']:
    source(asset,'hdri')
(base/'docs/v448/imperial-scans.json').write_text(json.dumps(sources,indent=2)+'\n')
