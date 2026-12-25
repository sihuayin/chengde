"""Render the original bilingual panel and prepare timber and brick scans for Yanyu."""
import hashlib
import json
from pathlib import Path

import numpy as np
from yanyu_ceiling_paint import ceiling_paint
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter

root = Path(__file__).resolve().parents[1]
build = root/'build'
out = root/'src/buildings'
assets = {
    'porch': (build/'blender-beilang/reference/避暑山庄烟雨楼_3.jpg',
              'https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_3.jpg','H2v5o68z'),
    'lake': (build/'blender-lianzhen/reference/避暑山庄烟雨楼_5.jpg',
             'https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_5.jpg','H2v5o68z'),
    'wood': (build/'blender-lacquer2/reference/lacquered_cherry_wood_Diffuse.jpg',
             'https://polyhaven.com/a/lacquered_cherry_wood','Jenelle van Heerden and Rico Cilliers')
}
atlas = Image.new('RGB',(2048,1536))
regions = {}


def tile(name,im,x,y,pad=12):
    a = np.pad(np.asarray(im),((pad,pad),(pad,pad),(0,0)),mode='edge')
    atlas.paste(Image.fromarray(a),(x,y))
    regions[name] = [(x+pad+.5)/2048,1-(y+pad+im.height-.5)/1536,(im.width-1)/2048,(im.height-1)/1536]


def panel():
    # The original lettering cannot be resolved. Use a new caption and an
    # actual view across the water, without copying insignia or QR codes.
    bg = '#efe6cc'
    ink = '#253733'
    accent = '#8b3626'
    plate = Image.new('RGB',(2024,872),bg)
    draw = ImageDraw.Draw(plate)
    fonts = Path('/System/Library/Fonts/Supplemental')
    def face(size,latin=False,weight=1):
        return ImageFont.truetype(str(fonts/('Baskerville.ttc' if latin else 'Songti.ttc')),size,index=0 if latin else weight)
    draw.rectangle((20,20,2003,851),outline='#90714b',width=4)
    draw.rectangle((33,33,1990,838),outline='#b09975',width=2)
    draw.text((94,85),'承 德 避 暑 山 庄   ·   湖 区',font=face(38),fill=accent)
    draw.text((87,142),'烟雨楼',font=face(137,weight=0),fill=ink)
    draw.text((545,223),'YANYU TOWER',font=face(56,True),fill=accent)
    draw.line((94,341,1038,341),fill='#977749',width=3)
    for j,text in enumerate(['烟雨楼临湖而建，取意于浙江嘉兴南湖的烟雨楼。',
                             '楼前朱柱成列，檐下饰青绿彩画。隔水回望，',
                             '楼阁与松柳的倒影随湖面波纹聚散。']):
        draw.text((92,383+j*66),text,font=face(43),fill=ink)
    for j,text in enumerate(['Inspired by its namesake on South Lake in Jiaxing,',
                             'this lakeside tower has vermilion columns and painted',
                             'eaves. From across the water, watch its reflection ripple',
                             'among the shadows of pines and willows.']):
        draw.text((94,605+j*49),text,font=face(40,True),fill=ink)
    photo = Image.open(assets['lake'][0]).convert('RGB').crop((240,650,3050,2540))
    photo = ImageOps.fit(photo,(836,625),method=Image.Resampling.LANCZOS)
    tone = ImageOps.colorize(ImageOps.grayscale(photo),'#1f3833','#f9ecca')
    photo = Image.blend(tone,photo,.38)
    plate.paste(photo,(1094,99))
    draw.rectangle((1086,91,1937,731),outline='#947344',width=2)
    draw.text((1094,752),'湖上望烟雨楼',font=face(34),fill=ink)
    draw.text((1930,753),'View from the lake',anchor='ra',font=face(35,True),fill=ink)
    tile('Veranda tablet',plate,0,0)


panel()
# Cut continuous, knot-bearing strips and balance the light against photo 3.
scan = ImageOps.grayscale(Image.open(assets['wood'][0]))
for j,y in enumerate((80,625,1090,1675,2250,2855,3514,1930)):
    patch = scan.crop((0,y,scan.width,y+232)).resize((2024,64),Image.Resampling.LANCZOS)
    broad = patch.filter(ImageFilter.GaussianBlur(11))
    detail = np.asarray(patch,dtype=float)-np.asarray(broad,dtype=float)
    grain = (np.asarray(patch,dtype=float)-np.mean(patch))*.81+detail*2.1
    rgb = np.array([182,136,91]) if j<7 else np.array([122,66,42])
    image = Image.fromarray(np.clip(rgb+grain[:,:,None],0,255).astype('uint8'))
    tile('Deck '+str(j) if j<7 else 'Lectern wood',image.resize((1136,64),Image.Resampling.LANCZOS),0,896+80*j,8)
# A 2 x 2 group of padded 320 px squares in the existing timber row.
for i in range(4):
    tile(f'Coffer {i}',ceiling_paint(i),1152+320*(i%2),896+320*(i//2),10)
# Rectify the wall under the right-hand window. Sample inside individual
# brick faces so the photographed joints do not compete with modelled ones.
quad = (2978,2262,2978,2471,3824,2635,3824,2363)
wall = Image.open(assets['porch'][0]).convert('RGB').transform(
    (900,240),Image.Transform.QUAD,quad,Image.Resampling.BICUBIC)
samples = [(20,3),(740,3),(468,3),(56,22),(412,22),(20,41),
           (268,41),(752,60),(772,79),(68,79),(192,79),(512,79),
           (272,79),(148,98),(328,98),(508,98),(224,98),(676,117),
           (284,117),(596,117),(100,117),(752,136),(236,155),(744,174)]
bricks = Image.new('RGB',(256,624))
for i,(x,y) in enumerate(samples):
    patch = wall.crop((x,y,x+74,y+13)).resize((116,40),Image.Resampling.BICUBIC)
    # Lift the blue cast under the gallery without flattening firing variation.
    grain = np.asarray(patch,dtype=float)
    grain += (grain-np.asarray(patch.filter(ImageFilter.GaussianBlur(3))))*1.45
    rgb = grain*.79 + np.array([54,56,51])
    bricks.paste(Image.fromarray(np.pad(np.clip(rgb,0,255).astype('uint8'),
                 ((6,6),(6,6),(0,0)),mode='edge')),(128*(i%2),52*(i//2)))
tile('Sill brick',bricks,1792,904,0)
atlas.save(out/'yanyuVeranda.webp',quality=95,method=6)
(out/'yanyuVerandaRegions.json').write_text(json.dumps(regions,indent=2)+'\n')
record = {'license':'CC0 1.0','sources':{key:{'url':url,'author':author,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
                                     for key,(file,url,author) in assets.items()},
          'brick':{'source':'porch','quad':quad,'samples':samples,'note':'Rectified to 900 x 240. Each sample is 74 x 13 px before filtering.'},
          'panel':'New bilingual text and layout, with a toned crop of Yanyu 5. Placement and dimensions estimated from Yanyu 3.',
          'ceiling':'Four original painted studies, after the pink and green ceiling visible behind the grilles in Yanyu 3. Motifs inferred.',
          'deck':'Seven regraded strips and one darker frame strip. Species and finish estimated.'}
(root/'docs/v448/yanyu-veranda-provenance.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
