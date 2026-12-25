"""Rectify source photos and redraw visible ornament for Shui Fang Yan Xiu."""
import argparse
import hashlib
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('reference',type=Path)
parser.add_argument('--font',default='/System/Library/Fonts/STHeiti Medium.ttc')
args=parser.parse_args()
files={
    'wenjin':('避暑山庄文津阁_2.jpg','wenjin-gate-cc0.jpg'),
    'museum':('Chengde_Mountain_Resort_23.jpg','resort-gateway-cc0.jpg'),
    'pavilion':('避暑山庄水心榭_6.jpg','shuixin6-cc0.jpg'),
    'nanmu':('金丝楠木殿_2.jpg','nanmu-interior-cc0.jpg'),
}
paths={key:args.reference/name for key,(_,name) in files.items()}
sources={key:ImageOps.exif_transpose(Image.open(src)).convert('RGB') for key,src in paths.items()}
regions={
    'tile':('wenjin',((2320,612),(2345,819),(2594,821),(2575,610)),(0,0,512,512)),
    'brick':('wenjin',((3260,1290),(3250,1820),(3370,1840),(3380,1270)),(512,0,512,512)),
    'beam':('museum',((435,880),(428,1047),(1221,1049),(1222,883)),(1024,0,1024,256)),
    'bracket':('museum',((2270,1036),(2272,1097),(2472,1160),(2488,1038)),(1024,256,512,256)),
    'rafters':('museum',((442,794),(442,885),(1150,903),(1150,805)),(1536,256,512,256)),
    'panel':('wenjin',((1756,1350),(1756,1826),(1850,1830),(1850,1350)),(0,512,480,512)),
    'frontSign':(None,None,(480,512,768,256)),
    'innerSign':(None,None,(480,768,768,256)),
    'plinth':('wenjin',((1250,2175),(1240,2420),(2390,2432),(2430,2181)),(1248,512,800,512)),
    'paving':('pavilion',((1919,2825),(1917,2989),(2181,2989),(2175,2822)),(0,1024,512,512)),
    'coffer':(None,None,(512,1024,512,512)),
    'longevity':(None,None,(1024,1024,512,512)),
    'wood':('nanmu',((219,542),(228,611),(983,594),(975,533)),(1536,1024,512,512)),
}
tone={
    'tile':((112,114,108),.58),'brick':((125,125,112),.77),
    'panel':((132,57,40),.87),'plinth':((156,144,127),.73),
    'paving':((136,131,120),.87),'wood':((92,47,37),.78),
}

def lettering(image,text,ink,frame):
    w,h=image.size
    draw=ImageDraw.Draw(image)
    draw.rounded_rectangle((2,2,w-3,h-3),radius=12,outline=frame,width=6)
    draw.rounded_rectangle((12,12,w-13,h-13),radius=8,outline=frame,width=2)
    font=ImageFont.truetype(args.font,int(h*.68))
    for i,char in enumerate(text):
        draw.text((w*(.182+.212*i),h*.519),char,font=font,fill=ink,anchor='mm')

def ornament(image,key):
    w,h=image.size
    draw=ImageDraw.Draw(image)
    cx,cy=w*.5,h*.5
    brass=(205,153,65)
    if key=='panel':
        for i in (0,1):
            x=22+12*i
            draw.rounded_rectangle((x,x,w-x-1,h-x-1),radius=8,outline=(170,114,54),width=5-i*2)
        # A repeated symmetrical flowering sprig echoes the visible gilded panels.
        for cy in (h*.32,h*.68):
            rx,ry=w*.15,h*.097
            points=[]
            for j in range(97):
                a=math.tau*j/96
                r=.78+.22*math.cos(6*a)
                points.append((cx+rx*r*math.sin(a),cy+ry*r*math.cos(a)))
            draw.line(points,fill=brass,width=5)
            draw.ellipse((cx-9,cy-12,cx+9,cy+12),outline=(237,181,86),width=4)
            for a in (-1,1):
                draw.arc((cx+a*w*.1-w*.08,cy+h*.03,cx+a*w*.1+w*.08,cy+h*.16),20,250,fill=brass,width=4)
        draw.line((cx,h*.37,cx,h*.61),fill=(173,115,50),width=4)
    elif key=='coffer':
        for n,c in ((10,(88,45,30)),(22,(150,62,42)),(34,(184,131,54)),(41,(69,87,68))):
            draw.rectangle((n,n,w-n-1,h-n-1),outline=c,width=7)
        for r in (.305,.278,.225):
            d=w*r
            draw.ellipse((cx-d,cy-d,cx+d,cy+d),outline=brass,width=7)
        for i in range(8):
            a=math.tau*i/8
            x=cx+w*.136*math.cos(a)
            y=cy+h*.136*math.sin(a)
            draw.arc((x-37,y-37,x+37,y+37),round(i*45-34),round(i*45+248),fill=(221,154,62),width=8)
        draw.ellipse((cx-21,cy-21,cx+21,cy+21),outline=brass,width=7)

atlas=Image.new('RGB',(2048,1536),'#615041')
pad=10
bounds={}
for key,(name,points,(x,y,w,h)) in regions.items():
    tw,th=w-pad*2,h-pad*2
    if name:
        tile=sources[name].transform((tw,th),Image.Transform.QUAD,tuple(c for p in points for c in p),Image.Resampling.BICUBIC)
        if key in tone:
            neutral,strength=tone[key]
            blurred=tile.filter(ImageFilter.GaussianBlur(min(tw,th)/12))
            tile.putdata([tuple(max(0,min(255,base+round(strength*(value-trend))))
                                for base,value,trend in zip(neutral,pixel,mean))
                          for pixel,mean in zip(tile.get_flattened_data(),blurred.get_flattened_data())])
        else:
            tile=ImageEnhance.Color(tile).enhance(.87)
            tile=ImageEnhance.Brightness(tile).enhance(1.13)
    else:
        color={'frontSign':'#235099','innerSign':'#d5c8a4','coffer':'#345747','longevity':'#cbb27b'}[key]
        tile=Image.new('RGB',(tw,th),color)
    if key=='frontSign':
        lettering(tile,'秀巖芳水',(222,178,79),(177,130,57))
    elif key=='innerSign':
        lettering(tile,'私無三奉',(46,37,27),(84,55,38))
    elif key=='longevity':
        draw=ImageDraw.Draw(tile)
        draw.rectangle((12,12,tw-13,th-13),outline='#897040',width=4)
        font=ImageFont.truetype(args.font,int(th*.78))
        draw.text((tw*.505,th*.54),'壽',font=font,fill='#bc6d29',stroke_width=2,anchor='mm')
    elif key in ('panel','coffer'):
        ornament(tile,key)
    patch=Image.new('RGB',(w,h))
    patch.paste(tile,(pad,pad))
    patch.paste(tile.crop((0,0,1,th)).resize((pad,th)),(0,pad))
    patch.paste(tile.crop((tw-1,0,tw,th)).resize((pad,th)),(w-pad,pad))
    patch.paste(patch.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    patch.paste(patch.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(patch,(x,y))
    bounds[key]=[(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,(tw-1)/atlas.width,(th-1)/atlas.height]
atlas.save(ROOT/'src/buildings/shuifangPhoto.webp',quality=91,method=6)
(ROOT/'src/buildings/shuifangPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance={
    'atlasLicense':'CC0 1.0',
    'atlasLicenseUrl':'https://creativecommons.org/publicdomain/zero/1.0/',
    'sources':{key:{'url':'https://commons.wikimedia.org/wiki/File:'+file,'author':'H2v5o68z','license':'CC0 1.0',
                    'originalSize':(4000,3000),'workingSize':sources[key].size,
                    'sha256':hashlib.sha256(paths[key].read_bytes()).hexdigest()} for key,(file,_) in files.items()},
    'regions':{key:{'source':name,'quad':points,'atlasPixels':rect} for key,(name,points,rect) in regions.items()},
    'redrawnRegions':['frontSign','innerSign','coffer','longevity','panel ornament'],
}
(ROOT/'docs/v448/shuifang-photo-provenance.json').write_text(json.dumps(provenance,indent=2,ensure_ascii=False)+'\n')
