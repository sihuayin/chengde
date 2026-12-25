"""Original floral ceiling studies in the palette visible through Yanyu 3's grilles."""
import math
import numpy as np
from PIL import Image, ImageDraw


def ceiling_paint(style):
    # Draw in a 300-unit square, supersampling the fine gilded outlines.
    scale = 4
    sheet = Image.new('RGB', (300*scale,)*2, '#172f42')
    pen = ImageDraw.Draw(sheet)
    ink, gold, light = '#293743', '#ddb675', '#f5db9e'
    jade, pine = '#75b19c', '#265657'
    indigo, sky = '#294c78', '#83aebd'
    pink, red = '#d98371', '#9b483f'
    dark, lotus = style % 2, style >= 2
    base = indigo if dark else '#a96154'
    reserve = '#2b6069' if dark else '#e3cfaa'

    def line(path, color, width=1, fill=None):
        xy = [(round((150+x)*scale),round((150+y)*scale)) for x,y in path]
        if fill:
            pen.polygon(xy,fill)
            xy.append(xy[0])
        pen.line(xy,color,max(1,round(width*scale)),joint='curve')

    def turn(points, angle, origin=(0,0)):
        c,s = math.cos(angle),math.sin(angle)
        return [(origin[0]+c*x-s*y,origin[1]+c*y+s*x) for x,y in points]

    def ring(r, color, fill=None, width=1, lobes=0, wave=0):
        points = []
        for i in range(361):
            a = i*math.tau/360
            radius = r+wave*math.cos(lobes*a)
            points.append((radius*math.cos(a),radius*math.sin(a)))
        line(points,color,width,fill)

    def leaf(origin, angle, length, width, color, vein, bend=0):
        path = []
        for k in (-1,1):
            for i in range(21):
                t = .5+k*(.5-i/20)
                y = math.sin(t*math.pi)
                path.append((length*t,y*(bend+k*width*(.62+.8*t))))
        line(turn(path,angle,origin),ink,.95,color)
        line(turn([(length*t/24,bend*math.sin(math.pi*t/24)) for t in range(20)],angle,origin),vein,.85)

    for r,border,field in [(149,gold,pine),(142,ink,jade),(138,light,base)]:
        line([(-r,-r),(r,-r),(r,r),(-r,r)],border,1.6,field)
    # Four lobed reserve, paired cloud scrolls and corner leaves.
    for radius,edge,field,w in [(111,ink,pine,3),(108,light,indigo,2),(103,gold,jade,1.5),
                                (98,ink,reserve,2.4),(95,gold if dark else red,reserve,.9)]:
        ring(radius,edge,field,w,4,11)
    for j in range(4):
        a = math.pi*j/2
        def at(x,y):
            return turn([(x,y)],a)[0]
        line(turn([(134,82),(134,134),(82,134)],a),gold,1.8)
        leaf(at(99,99),a+math.pi/4,45,9,sky if dark else jade,light)
        for flip in (False,True):
            pts=[]
            for i in range(65):
                t=i/64
                angle = -math.pi/2-math.tau*1.23*t
                r = 22*(1-.91*t)
                x,y=95+r*math.cos(angle),80+r*math.sin(angle)
                pts.append((y,x) if flip else (x,y))
            path=turn(pts,a)
            line(path,ink,5)
            line(path,gold,2.5)
            leaf(at(104,96) if flip else at(96,104),a+(-.78 if flip else 2.35),36,6,jade,light,3)
            leaf(at(116,62) if flip else at(62,116),a+(-1.49 if flip else 3.06),39,6,sky,light,-3)
        for off in [0,math.pi/2,math.pi,3*math.pi/2]:
            leaf(at(79,79),a+off,16,5,pink,light)
        line([at(79,79),at(79.1,79)],gold,6)

    # Interleaved petals and curling stems. The springing points remain
    # inside the painted reserve, including along its four narrow diagonals.
    for j in range(4):
        a = math.pi*j/2
        for s in (-1,1):
            stem = [(42+44*t, s*(18+15*math.sin(math.pi*t)-21*t)) for t in np.linspace(0,1,30)]
            line(turn(stem,a),ink,3.5)
            line(turn(stem,a),gold,1.6)
            leaf(at(47,17*s),a+s*.76,31,7,jade if dark else pine,light,s*2)
            leaf(at(62,22*s),a+s*.43,24,6,sky if dark else indigo,gold,s*2)
            leaf(at(70,15*s),a-s*.88,19,4,jade,light)
        leaf(at(68,0),a,28,7,pink if dark else red,light)
    for layer,(r,w,n,fill) in enumerate([(67,13,12,sky if dark else indigo),
                                          (54,13,12,jade if lotus else red),
                                          (41,11,10,light if lotus else pink),
                                          (27,9,8,pink if lotus else '#f5baa0')]):
        for j in range(n):
            a = (j+.5*(layer%2))*math.tau/n
            leaf((0,0),a,r,w,fill,gold if layer!=2 else red,0 if lotus else 4)
    ring(13,ink,gold,1.8,8,1.5)
    ring(8,light,red,1.5)
    ring(4,gold,light)
    # Slight variation in the painted ground, with fine wear in the pigment.
    image = sheet.resize((300,300),Image.Resampling.LANCZOS)
    rng = np.random.default_rng(612+style)
    cloud = Image.fromarray(rng.integers(0,255,(16,16),dtype=np.uint8)).resize(image.size,Image.Resampling.BICUBIC)
    variation = (np.asarray(cloud,dtype=float)-128)*.068 + rng.normal(0,4.1,(300,300))
    paint = np.asarray(image,dtype=float)+variation[:,:,None]
    return Image.fromarray(np.clip(paint,0,255).astype('uint8'))
