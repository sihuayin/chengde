"""Check the optional Blender maps and their opaque web counterpart after baking."""
from pathlib import Path
import json
import numpy as np
from PIL import Image

root=Path(__file__).resolve().parents[1]
maps=root/'build/blender-finial'
source=json.loads((root/'docs/v448/shuixin-photo-provenance.json').read_text())
wood=source['lacquerPBR']['sourceCrops']
assert len(wood)==12 and set(wood)<=source['regions'].keys()
stone=set(source['stonePBR']['regions'])
assert len(stone)==7 and stone<=source['regions'].keys()
wall=set(source['wallPBR']['blocks'])
assert len(wall)==10 and wall<=source['regions'].keys()
gates=set(source['gatePBR']['patches'])
assert gates=={'stopBoard','ironBand'} and gates<=source['regions'].keys()
fired=set(source['roofPBR']['crops'])
assert fired=={'lotusEnd','curledEnd','drip','stampedClay','ashClay','smokedClay'}
paint=set(source['paintPBR']['crops'])
assert paint=={'squareBand','cloudBand','piercedLeaf','armCloud','lotusBlock','paintedArm'}
assert paint<=source['regions'].keys()
assert source['regions']['squareBand']['source']=='front'
assert source['regions']['cloudBand']['source']=='walk'
timber=set(source['timberPBR']['crops'])
assert timber=={'soffitWood','flyingWood','collar'}|{'vermilion'+str(i) for i in range(4)}
assert timber<=source['regions'].keys()
finial=set(source['finialPBR']['crops'])
assert finial=={'ridgedStone','parapet','finialNeck'} and len(source['finialPBR']['maps'])==4
assert all(source['regions'][key]['source']=='front' for key in finial)
windows=set(source['windowPBR']['crops'])|set(source['windowPBR']['paintings'])
assert windows=={'screenPaper','sashWood','hallInlay','upperBeam'}
assert source['regions']['hallInlay']['source']=='walk' and source['regions']['upperBeam']['source']=='front'
web=np.asarray(Image.open(root/'src/buildings/shuixinPhoto.webp'))
colour=np.asarray(Image.open(maps/'shuixinColour.webp'))
normal=np.asarray(Image.open(maps/'shuixinNormal.png'))
rough=np.asarray(Image.open(maps/'shuixinRoughness.png'))
assert web.shape==(2048,2048,4) and colour.shape==normal.shape==(2048,2048,3)
# WebP encodes the RGB and RGBA colour planes independently.
delta=np.abs(web[:,:,:3].astype(np.int16)-colour)
assert delta.mean()<1 and np.percentile(delta,99.9)<10
assert np.array_equal(web[:,:,3],rough)
for key,record in source['regions'].items():
    x,y,w,h=record['atlasPixels']
    area=np.s_[y:y+h,x:x+w]
    if key in finial or key in windows or key=='lanternSilk' or key in timber or key in paint or key in fired or key in gates or key in wood or key in wall or key in stone or key=='lattice':
        assert 0<rough[area].min()<rough[area].max()<240 and rough[area].std()>3,key
        lengths=np.linalg.norm(normal[area]/127.5-1,axis=2)
        assert abs(lengths-1).max()<.007 and normal[area][:,:,0].std()>.5,key
    else:
        assert rough[area].min()==255 and np.all(normal[area]==[128,128,255]),key
x,y,w,h=source['regions']['tide']['atlasPixels']
shore=rough[y+12:y+h-12,x+12:x+w-12]
assert shore[:28].mean()>shore[-28:].mean()+35,'Wet sill must be smoother than dry top'
def patch(key):
    x,y,w,h=source['regions'][key]['atlasPixels']
    return np.s_[y+12:y+h-12,x+12:x+w-12]
assert colour[patch('finialNeck')].std()>12
assert colour[patch('parapet')].mean()>colour[patch('ridgedStone')].mean()+12
screen=colour[patch('screenPaper')].astype(float)
assert screen[48:55,125:140].mean()>screen[48:55,106:111].mean()+28
assert rough[patch('screenPaper')].mean()>rough[patch('sashWood')].mean()+35
silk=colour[patch('lanternSilk')].astype(float)
assert len(source['silkPBR']['maps'])==4
assert silk[:,95:135,0].mean()>silk[:,:15,0].mean()+40
assert silk[43:61,95:135,1].mean()>silk[:6,95:135,1].mean()+8
band=patch('collar')
pigment=colour[band].astype(float)
gold=(pigment[:,:,0]>175)&(pigment[:,:,1]>125)
jade=pigment[:,:,1]>pigment[:,:,0]+12
assert gold.mean()>.06 and jade.mean()>.22
assert rough[band][gold].mean()+22<rough[band][jade].mean()
assert colour[patch('flyingWood')].mean()>colour[patch('soffitWood')].mean()+15
iron=patch('ironBand')
red=colour[iron][:,:,0].astype(float)-colour[iron][:,:,2]
assert rough[iron][red>52].mean()>rough[iron][red<23].mean()+24
board=colour[patch('stopBoard')].mean(axis=2)
assert np.abs(np.diff(board,axis=0)).mean()>np.abs(np.diff(board,axis=1)).mean()
for key in ('lotusEnd','curledEnd'):
    field=normal[patch(key)].astype(float)
    assert field[:,:,0].std()>5 and field[:,:,1].std()>5,key
print('Verified finial, paper screens, wood and both inlays, lantern brocade, six painted and six ceramic regions, stop boards and iron oxide, 16 timber and 17 stone regions, tangent normals, wet sill and web roughness.')
