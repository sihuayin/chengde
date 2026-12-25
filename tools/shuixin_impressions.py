"""Reconstruct worn Shuixin 6 motifs at atlas resolution, using Pillow only."""
from math import cos, sin, tau
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps


def rosette(photo, curled):
    # The six radiating cuts and the four curled leaves are distinct stamps.
    # Trace the surviving ridges in relief, preserving the original mottling.
    size=416
    depth=Image.new('L',(size,size),92)
    draw=ImageDraw.Draw(depth)
    def circle(r,tone,width=0):
        b=(size-1)*.5
        box=(b-r,b-r,b+r,b+r)
        if width:
            draw.ellipse(box,outline=tone,width=width)
        else:
            draw.ellipse(box,fill=tone)
    circle(187,151)
    circle(166,176)
    circle(153,73)
    circle(140,131,5)
    circle(129,79)
    n=4 if curled else 6
    for i in range(n):
        angle=tau*i/n+(.1 if curled else -.15)
        def point(x,y):
            return (207.5+cos(angle)*x-sin(angle)*y,207.5+sin(angle)*x+cos(angle)*y)
        if curled:
            pts=[(13,5),(27,-26),(54,-51),(86,-54),(108,-43),(121,-17),
                 (119,8),(101,30),(76,34),(60,21),(60,5),(73,-7),(85,2),
                 (78,13),(90,13),(99,-5),(92,-20),(73,-27),(56,-18),(44,5),(37,35)]
        else:
            pts=[(22,0),(50,-20),(79,-33),(106,-31),(124,-15),(126,5),
                 (113,24),(89,30),(58,21)]
        draw.polygon([point(x,y) for x,y in pts],fill=173)
        if not curled:
            draw.polygon([point(x,y) for x,y in [(39,0),(95,-10),(110,-4),(99,8)]],fill=88)
            a,b=point(102,59)
            draw.ellipse((a-7,b-7,a+7,b+7),fill=164)
    circle(38,78)
    circle(29,175)
    circle(12,113)
    depth=depth.filter(ImageFilter.GaussianBlur(4.2))
    # Shallow bevel shading with no hard directional shadow on the clay.
    edge=ImageChops.subtract(depth,depth.filter(ImageFilter.GaussianBlur(12)),offset=128)
    tone=ImageChops.add(depth,edge,offset=-128).resize(photo.size,Image.Resampling.LANCZOS)
    relief=Image.blend(tone,ImageOps.autocontrast(ImageOps.grayscale(photo),cutoff=1),.28)
    return ImageOps.colorize(relief,'#352a23','#cbbca4' if curled else '#d9c5a3')


def rafter_face(photo, key, grain):
    # Shuixin 6 shows an ochre flying rafter over a dark, gold-edged
    # lower end. The missing parts of the brushwork are approximated.
    lower=key=='eaveFlower'
    size=400
    art=Image.new('RGB',(size,size),'#291b1c')
    draw=ImageDraw.Draw(art)
    ink='#692d1d' if not lower else '#551e19'
    gold='#edb85e' if not lower else '#efa64b'
    light='#ffe09a'
    base={'rafter':'#a55523','rafterCloud':'#835328','eaveFlower':'#272033'}[key]
    for inset,colour in [(8,gold),(18,ink),(26,light),(31,base)]:
        draw.rectangle((inset,inset,399-inset,399-inset),fill=colour)
    def stroke(pts,width):
        for weight,colour in [(width+10,ink),(width,gold),(max(3,width//4),light)]:
            draw.line(pts,fill=colour,width=weight,joint='curve')
    for hand in (-1,1):
        def mirror(points):
            return [(200+hand*x,y) for x,y in points]
        if lower:
            path=[(0,200),(43,164),(88,164),(124,127),(121,81),(144,108),
                  (142,165),(122,197),(61,225),(21,230)]
            draw.polygon(mirror(path),fill=gold)
            draw.line(mirror([(8,212),(73,191),(117,165),(125,135)]),fill=light,width=9)
            draw.polygon(mirror([(8,245),(68,256),(114,296),(118,326),(74,318),(42,282)]),fill=gold)
            stroke(mirror([(2,277),(16,236),(24,195),(9,163)]),10)
        else:
            # Mirrored hooked leaves, with a central bud and two root curls.
            for top in (True,False):
                p=[(12,156),(26,96),(68,63),(111,65),(140,96),(138,137),
                   (109,158),(79,148),(74,122),(94,109),(107,121)]
                if not top:
                    p=[(x,400-y) for x,y in p]
                if key=='rafterCloud':
                    p=[(x+(y-200)*.13,y) for x,y in p]
                stroke(mirror(p),19)
            stroke(mirror([(38,200),(87,181),(132,197),(143,214),(107,217),(82,205)]),13)
    cy=171 if lower else 200
    draw.polygon([(200,cy-66),(243,cy),(200,cy+66),(157,cy)],fill=gold,outline=ink,width=6)
    draw.ellipse((182,cy-18,218,cy+18),fill=ink,outline=light,width=5)
    art=art.resize(photo.size,Image.Resampling.LANCZOS)
    art=Image.blend(art,photo,.32 if not lower else .29)
    grain=ImageOps.grayscale(grain.resize(photo.size,Image.Resampling.LANCZOS))
    pore=ImageChops.subtract(grain,grain.filter(ImageFilter.GaussianBlur(2)),offset=128)
    return ImageChops.add(art,Image.merge('RGB',(pore,)*3),offset=-128)
