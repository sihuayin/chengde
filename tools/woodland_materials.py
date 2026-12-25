"""Bake CC0 foliage cutouts and tiled garden scans. Pass the raw directory from the source pack."""
from pathlib import Path
from hashlib import sha256, md5
from PIL import Image, ImageOps, ImageDraw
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


for img, key in zip(scan('mossy_brick_floor',512),('brickWalk','brickWalkSurface')):
    save(img,key)

for key,asset in [('willow','bark_willow_02'),('pine','knotted_pine_bark')]:
    albedo,fields = scan(asset,768)
    save(albedo,key+'Bark')
    save(fields,key+'BarkSurface')

# A gutter on all four sides keeps bilinear samples inside each tile.
for channel,tiles in enumerate(zip(scan('forest_ground_04',512),scan('forest_leaves_03',512))):
    atlas = Image.new('RGB',(1056,528))
    for i,tile in enumerate(tiles):
        for dx in (-512,0,512):
            for dy in (-512,0,512):
                x,y = max(0,-8-dx),max(0,-8-dy)
                crop = tile.crop((x,y,min(512,520-dx),min(512,520-dy)))
                atlas.paste(crop,(i*528+8+dx+x,8+dy+y))
    save(atlas,'humusSurface' if channel else 'humus')


def cutout(asset,box,prefix=''):
    leaf = read(asset,prefix+'diff' if prefix else 'Diffuse').crop(box)
    mask = read(asset,prefix+'alpha' if prefix else 'Alpha').convert('L').crop(box)
    mask = mask.point(lambda x: min(255,max(0,(x-24)*1.25)))
    # Colour comes from the seasonal shader. Preserve the photographed veins.
    gray = ImageOps.autocontrast(leaf.getchannel('G'),cutoff=1,mask=mask).point(lambda x:91+.62*x)
    return Image.merge('RGBA',(gray,gray,gray,mask))


# Paired branchlets, cut birch-like leaf and narrow willow blade.
twigs = cutout('tree_small_02',(4,0,434,1015),'leaves_')
leaf = cutout('island_tree_02',(8,8,154,416),'leaves_')
conifer = cutout('pine_tree_01',(10,36,229,445),'twig_')
clip = Image.new('L',conifer.size)
ImageDraw.Draw(clip).polygon([(2,95),(44,20),(172,0),(216,38),(207,140),(151,315),(153,404),(98,402),(69,314)],255)
conifer.putalpha(Image.composite(conifer.getchannel('A'),Image.new('L',clip.size),clip))
sprays = Image.new('RGBA',(1536,512))
def lay(slot,img,x,y,w,h,angle):
    blade = img.resize((w,h),Image.Resampling.LANCZOS).rotate(angle,expand=True,resample=Image.Resampling.BICUBIC)
    sprays.alpha_composite(blade,(slot*512+int(x-blade.width/2),int(y-blade.height/2)))
lay(0,twigs,256,249,266,430,0)
for s in [-1,1]:
    lay(0,twigs,256+s*71,293,154,242,-s*35)
    lay(1,conifer,256+s*73,285,149,343,-s*27)
lay(1,conifer,254,224,194,386,0)
for i in range(7):
    for j in range(16):
        for sign in [-1,1]:
            a = i*37+j*79+sign*17
            lay(2,leaf,256+(i-3)*(24+2.7*j)+sign*(6+a%12),451-j*(21+(i%3)*1.9)+a%19,
                10+a%8,39+a%32,-sign*(9+a%28))
save(sprays,'branchlets')
(root/'docs/v448/woodland-materials.json').write_text(json.dumps(sources,indent=2)+'\n')
