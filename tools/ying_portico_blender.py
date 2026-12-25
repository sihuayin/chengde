"""Yingxin Hall, south porch. Dimensions in the unrotated north court."""
from math import cos, sin, tau
from jingji_blender import scroll_knee, fieldstone
from yue_walk_blender import rails

NEAR = dict(layer='near')
SIDES = (-1, 1)


def transom(k, x, y, z, width):
    """A pierced four-lobed centre between stepped rectangular rails."""
    points, faces = [], []
    def member(section):
        start = len(points)
        points.extend((x+u, y+v, z+d) for d in (-.024, .024) for u,v in section)
        for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(2,3,7,6),(1,2,6,5),(3,0,4,7)]:
            faces.append(tuple(start+j for j in f))
    def bar(a,b,w,h):
        member([(a+i*w*.5,b+j*h*.5) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]])
    half = width/2
    def petal(i,r):
        a = tau*i/32
        scale = r+.016*cos(4*a)
        return 1.36*scale*cos(a),scale*sin(a)
    for i in range(32):
        member([petal(i,.108),petal(i,.127),petal(i+1,.127),petal(i+1,.108)])
    for s in SIDES:
        bar(0,s*.146,width,.021)
        bar(s*(half-.016),0,.032,.37)
        bar(s*.216,0,.024,.292)
        bar(s*(half+.19)/2,0,half-.19,.022)
        for t in SIDES:
            bar(s*(half+.216)/2,t*.079,half-.216,.019)
            bar(s*(half-.098),t*.112,.019,.068)
    k.mesh('Four-lobed transom',points,faces,'Lacquer grille',solid=True,**NEAR)


def window_seat(k,x,y,z,w):
    w -= .121
    k.box('Lacquered bench top',x,y+.406,z,w,.092,.455,k.green,bevel=.014)
    for s in SIDES:
        v = z+s*.18
        k.box('Bench edge',x,y+.369,v,w,.041,.071,'Ink green',**NEAR)
        k.box('Low bench rail',x,y+.062,v,w,.061,.083,k.wood,**NEAR)
        rails(k,'Bench fret',x,y+.119,v,w-.061,.254,k.green,seat=True)
    for j in range(-2,3):
        u=x+j*(w-.15)/4
        k.box('Bench trestle',u,y+.024,z,.085,.39,.394,k.wood,bevel=.007)
        k.box('Stone foot',u,y+.006,z,.122,.06,.424,k.stone,**NEAR)


def round_rafters(k,half_width,top,depth):
    points,faces,uv=[],[],[]
    count=round(2*half_width/.254)
    for j in range(1,count):
        u=2*j/count-1
        x=u*half_width
        y=top-.387+.60*abs(u)**8
        i=len(points)
        for r,z in [(.059,depth-.48),(.059,depth),(.049,depth+.013)]:
            for a in range(10):
                c,s=cos(a*tau/10),sin(a*tau/10)
                points.append((x+r*c,y+r*s,z))
                uv.append(k.atlas('lampBand',.5+.24*c,.5+.49*s))
        for a in range(10):
            b=(a+1)%10
            for h in (i,i+10):
                faces.append((h+a,h+b,h+b+10,h+a+10))
        faces.append(tuple(range(i+20,i+30)))
    k.mesh('Round rafter ends',points,faces,'lampBand',uv=uv,**NEAR)


def front(k,bays,y,z,top):
    round_rafters(k,bays[-1]+1.67,top,z+1.102)
    # The tablet is immediately below the painted beam, on the outer post
    # line. The screen stops either side of it to keep the lettering legible.
    axis = top-1.305
    length = bays[-1]*2+.24
    k.box('Cinnabar bottom rail',0,axis-.238,z,length,.056,.141,k.red)
    k.box('Top rail',0,axis+.181,z,length,.046,.138,k.red)
    k.box('Dark green lintel',0,top-1.081,z,length,.635,.444,'Ink green')
    for v in (-1.075,-.732,-.474):
        k.box('Lintel fillet',0,top+v,z+.228,length,.018,.022,'Ochre',**NEAR)
    for i,(a,b) in enumerate(zip(bays,bays[1:])):
        c,w = (a+b)/2,b-a
        half = w*.247
        k.face('phoenix',c,top-1.034,z+.23,half*2,.292)
        k.face('rosette',c,top-.7,z+.231,.746,.212,**NEAR)
        for s in SIDES:
            inner,outer=half+.012,w/2-.309
            k.face('vine',c+s*(inner+outer)/2,top-1.034,z+.23,outer-inner,.292,**NEAR)
            u,v = sorted((c+s*.385,c+s*outer))
            uv = [(0,1),(0,0),(1,0),(1,1)]
            if s>0:
                uv = [(j,1-r) for j,r in uv]
            k.picture('Painted sprig',0,u,v,top-.7,top-.488,z+.23,'spray','spray',uv=uv,**NEAR)
            scroll_knee(k,c+s*w/2,axis-.231,z,-s)
        if i==2:
            for side in SIDES:
                end=w*.5-.172
                transom(k,c+side*(end+.94)/2,axis,z,end-.94)
        else:
            width=(w-.347)/3
            for j in (-1,0,1):
                transom(k,c+j*width,axis,z,width)
    for x in bays:
        k.box('Capital',x,top-1.084,z,.633,.65,.494,'Ink green')
        k.face('neck',x,top-1.073,z+.253,.625,.617)
        k.round_post('Post neck',x,z,[(axis+.128,.213),(axis+.171,.232),(axis+.232,.231)],k.wood,sectors=16,**NEAR)
        k.round_post('Neck ring',x,z,[(axis+.175,.235),(axis+.191,.235)],'Ochre',sectors=16,**NEAR)
    k.box('Cobalt tablet',0,axis-.288,z+.135,1.91,.562,.109,'Cobalt',bevel=.014)
    k.face('ying',0,axis-.251,z+.194,1.789,.491)
    k.box('Gilt tablet ledge',0,axis-.328,z+.146,1.933,.101,.152,k.gold,bevel=.009)
    k.face('chasedRim',0,axis-.315,z+.229,1.91,.079,**NEAR)
    for s in SIDES:
        k.box('Gilt tablet return',s*.921,axis-.224,z+.189,.067,.485,.039,k.gold,bevel=.007)
        k.face('keyEnd',s*.92,axis+.159,z+.213,.059,.064,**NEAR)
        k.box('Tablet clasp',s*.684,axis-.314,z+.241,.062,.067,.029,'Chestnut',bevel=.011,**NEAR)
        x=s*bays[3]
        k.box('Couplet back',x,y+.836,z+.238,.415,2.453,.085,'Cobalt',bevel=.014)
        k.face('west' if s<0 else 'east',x,y+.865,z+.285,.403,2.39)
        for t in SIDES:
            k.box('Couplet edge',x+t*.202,y+.842,z+.285,.011,2.437,.016,k.gold,**NEAR)
            k.box('Bronze mount',x,y+2.03+t*1.064,z+.202,.127,.062,.109,'Chestnut',**NEAR)
            k.face('chasedRim',x,y+2.023+t*1.208,z+.297,.389,.028,**NEAR)


def stairs(k,z,y):
    """Three adjoining runs share two cheeks. Offset joints on worn treads."""
    foot=.105
    fieldstone(k,front=z,extent=11.56,stair=6.99,height=y)
    # The short strip along the toe of the three flights meets the new
    # axial walk at 1.6 m either side, with a border of smaller edge stones.
    for s in SIDES:
        k.box('Apron bed',s*4.316,-.031,6.12,5.432,.134,.535,'Mortar grey')
        for i in range(9):
            k.flag('Apron slab',s*(1.6+(i+.5)*5.432/9),6.067,.114,.594,.405,
                   'slate','Slate shadow' if i%3==1 else 'slate',variation=i%4)
            k.flag('Apron edging',s*(1.6+(i+.5)*5.432/9),6.33,.114,.594,.101,
                   'path','path',variation=i%2*2)

    for lane in (-1,0,1):
        x=4.57*lane
        for j in range(3):
            v=z+.245+.369*j
            top=y-(y-foot)*(j+1)/4
            k.box('Stair bed',x,-.23,v,4.3,top+.22,.38,'Mortar grey')
            cuts=[-2.15,-1.28,-.03,1.26,2.15] if j%2 else [-2.15,-.82,.72,2.15]
            if lane<0:
                cuts=[-u for u in reversed(cuts)]
            for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
                u=x+(a+b)/2
                w=b-a-.009
                k.box('Individual step',u,top-.162,v,w,.162,.382,k.stone,bevel=.013,**NEAR)
                k.flag('Worn tread',u,v,top+.004,w-.019,.348,'slate','slate' if (j+i)%3 else 'Slate sun',
                       variation=(i+lane+j)%2*2)
                k.face('riser',u,top-.153,v+.196,w-.017,.133)
    for side in SIDES:
        for offset in (2.285,6.854):
            a=side*offset
            k.edge('Shared cheek',(a,y+.014,z+.04),(a,foot+.027,z+1.254),.267,.184,k.stone,bevel=.013)
            for j in range(2):
                pts,uv=[],[]
                for m,n in [(-1,1),(1,1),(1,0),(-1,0)]:
                    t=(j+.014+.972*n)/2
                    pts.append((a+.116*m,y+.018+(foot+.013-y)*t,z+.04+1.214*t))
                    uv.append(k.atlas('path',.5+.25*m,1-n))
                k.mesh('Weathered cheek',pts,[(0,1,2,3)],'path',uv=uv,**NEAR)
