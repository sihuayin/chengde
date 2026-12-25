"""Pierced screens and timber bays of Yingxin Hall and Hushan Yanhua.
Run through yue_halls_blender.py -- --north. Coordinates are local metres.
"""
import math


def tracery(k,x,y,z,width,height,back=False):
    """A separate mesh per light. Give the front pattern depth at oblique views."""
    points,faces=[],[]
    def strip(u,v,a,b,size=.020):
        l=math.hypot(a-u,b-v)
        du,dv=(b-v)*size/(2*l),(u-a)*size/(2*l)
        i=len(points)
        # At the rear, retain the silhouette of each fine rail. Only the
        # foreground light needs an extruded profile for parallax.
        for offset in ((0,) if back else (-.021,.021)):
            points.extend([(x+U,y+V,z+offset) for U,V in
                          [(u+du,v+dv),(a+du,b+dv),(a-du,b-dv),(u-du,v-dv)]])
        if back:
            faces.append((i,i+1,i+2,i+3))
            return
        faces.extend(tuple(i+j for j in f) for f in
                     [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    w,h=width,height
    # A central lobed cartouche and linked rectangular keys above and below.
    for side in (-1,1):
        strip(side*w*.482,0,side*w*.482,h,.025)
        for flip in (-1,1):
            def point(u,v):
                return (side*w*u,(.5+flip*v)*h)
            for t in (.111,.307):
                strip(*point(t,.105),*point(t,.5))
            for t in (.106,.337,.426):
                strip(*point(0,t),*point(.48,t))
            strip(*point(0,.337),*point(0,.426))
            if not back:
                strip(*point(.215,.401),*point(.215,.5))
                strip(*point(.111,.399),*point(.308,.399))
                strip(*point(.305,.067),*point(.305,.106))
            outline=[(0,.084),(.16,.084),(.211,.065),(.353,.065),(.438,.027),(.48,0)]
            for p,q in zip(outline,outline[1:]):
                strip(*point(*p),*point(*q),.022)
    strip(-w*.48,h*.5,w*.48,h*.5)
    strip(0,h*.416,0,h*.584)
    k.mesh('Pierced lobed lattice',points,faces,'Inner grille' if back else 'Lacquer grille',layer='near')


def gilding(k,x,y,z,w,levels):
    # A continuous stepped line inside the narrow raised rails, as seen in scene 73.
    pts,faces=[],[]
    for v in levels:
        line=[(0,.033),(.21,.033),(.23,.019),(.278,.019),(.29,0)]
        for s in (-1,1):
            for t in (-1,1):
                start=len(pts)
                for u,h in line:
                    for f in (1,.78):
                        pts.append((x+s*w*u*(.96+.04*f),y+v+t*h*f,z))
                for i in range(start,start+8,2):
                    f=(i,i+1,i+3,i+2)
                    faces.append(f if s*t>0 else f[::-1])
    k.mesh('Gilded lock rails',pts,faces,k.gold,layer='near')


def door_pair(k,x,y,z,h):
    for side in (-1,1):
        u=x+side*.053
        for v in (.043,h-.238):
            k.box('Hinge strap',u+side*.12,y+v,z+.085,.28,.041,.024,k.gold,layer='near')
            k.box('Brass corner',u,y+v,z+.083,.058,.188,.026,k.gold,layer='near',bevel=.006)
        k.box('Backplate',u,y+h*.485,z+.082,.063,.302,.023,k.gold,layer='near',bevel=.009)
        for level in (.0,.222):
            k.box('Mount',u,y+h*.485+.024+level,z+.103,.031,.026,.069,k.gold,layer='near')
        a=y+h*.485
        k.round_post('Brass drop handle',u,z+.138,[(a+.009,.012),(a+.034,.023),(a+.06,.014),
                     (a+.222,.014),(a+.26,.023),(a+.279,.012)],k.gold,sectors=8,layer='near')


def spandrel(k,x,y,z,side):
    # The openwork in each transom corner curls back under the cross rail.
    pts,faces=[],[]
    def thread(points,thickness):
        for (u,v),(a,b) in zip(points,points[1:]):
            l=math.hypot(u-a,v-b)
            dx,dy=(b-v)*thickness/(2*l),(u-a)*thickness/(2*l)
            start=len(pts)
            for p,q in [(u+dx,v+dy),(a+dx,b+dy),(a-dx,b-dy),(u-dx,v-dy)]:
                pts.append((x+side*p,y-q,z))
            f=tuple(range(start,start+4))
            faces.append(f if side<0 else f[::-1])
    thread([(0,.218),(.062,.174),(.154,.158),(.22,.112),(.311,.105),(.464,0)],.021)
    for u,v,r in [(.073,.084,.061),(.181,.062,.047),(.286,.042,.038)]:
        thread([(u+r*(1-i/32)*math.cos(i*.286),v+r*(1-i/32)*math.sin(i*.286))
                for i in range(27)],.014)
        thread([(u+r,v),(u+r*.9,0)],.014)
    k.mesh('Corner scrollwork',pts,faces,k.gold,layer='near')


def elevation(k,bays,y,z,h,sign=None):
    front=sign is not None
    for i,(a,b) in enumerate(zip(bays,bays[1:])):
        c=(a+b)/2
        w=b-a-.224
        full=front and 0<i<4
        sill=0 if full else .84
        pitch=w/6
        low=h*.455 if full else max(sill+.18,h*.379)
        high=h*.916
        if not full:
            k.box('Dado',c,y,z,w,sill,.265,'Brickwork')
            for j in (-1,1):
                k.face('brick',c+j*w*.25,y+.01,z+.139,w*.5-.004,sill-.062)
            k.box('Sill course',c,y+sill-.085,z,w,.091,.31,k.wood)
            if sign in ('ying','hushan'):
                from ying_portico_blender import window_seat
                window_seat(k,c,y,z+1.118,w)
        k.box('Distant reflection',c,y+low,z,w,high-low,.049,'Glazing',layer='far')
        # Meeting strips shadow the joints between paired leaves.
        for j in range(1,6):
            k.box('Rebated joint',c+(j-3)*pitch,y+sill,z-.039,.037,h-sill,.033,k.dark,layer='near')
        for j in range(6):
            x=c+(j-2.5)*pitch
            k.box('Recessed apron',x,y+sill,z,pitch-.012,low-sill,.115,k.wood)
            k.box('Upper rail',x,y+high,z,pitch-.012,h-high,.121,k.wood)
            for s in (-1,1):
                k.box('Vertical stile',x+s*(pitch/2-.038),y+low,z,.072,high-low,.128,k.wood)
            tracery(k,x,y+low,z,pitch-.137,high-low,not front)
            if not front:continue
            levels=[low-.109,high+.109]
            if full:
                if sign=='hushan' and i==2:
                    from hushan_blender import landscape_panel
                    landscape_panel(k,x,y,z,pitch,low,j)
                else:
                    k.face('apron',x,y+.197,z+.062,pitch-.119,low-.411)
                levels.append(.105)
                for s in (-1,1):
                    k.box('Apron moulding',x+s*(pitch/2-.043),y+.019,z+.064,.044,low-.04,.032,k.red,layer='near')
            for v in levels:
                k.box('Raised lock rail',x,y+v-.073,z+.063,pitch-.103,.146,.03,k.wood,bevel=.01,layer='near')
            gilding(k,x,y,z+.082,pitch,levels)
        if full:
            door_pair(k,c,y,z,h)
        k.box('Window head',c,y+h,z,w,.087,.226,k.red)
        k.grille(c,y+h+.079,z+.084,w,.306,8,k.green)
        if front:
            for side in (-1,1):
                spandrel(k,c-side*(w/2-.01),y+h+.003,z+.117,side)
        k.box('Head infill',c,y+h+.38,z,w,.61,.24,k.wood)
    for x in bays:
        k.box('Door jamb',x,y,z,.224,h+.99,.255,k.wood)


def pendant(k,x,cz,top):
    """Hexagonal silk lamp. Timber and trim follow the Ruyi interior photograph."""
    y=top-2.32
    r=.223
    k.round_post('Silk lantern',x,cz,[(y+.04,r),(y+.54,r)],'Silk',sectors=6,layer='near')
    k.round_post('Shade cap',x,cz,[(y+.535,r+.024),(y+.576,r+.024),(y+.674,.081)],k.wood,sectors=6,layer='near')
    k.round_post('Suspension',x,cz,[(y+.67,.014),(top-.435,.014)],k.gold,sectors=8,layer='near')
    k.round_post('Bottom rail',x,cz,[(y-.055,r+.012),(y+.058,r+.012)],k.wood,sectors=6,layer='near')
    for j in range(6):
        a=j*math.pi/3
        u,v=x+r*math.cos(a),cz+r*math.sin(a)
        k.box('Lamp stile',u,y-.066,v,.024,.67,.024,k.wood,layer='near')
        # The right-hand side of each quad follows the hexagon clockwise.
        b=a-math.pi/3
        p,q=x+(r+.017)*math.cos(b),cz+(r+.017)*math.sin(b)
        u,v=x+(r+.017)*math.cos(a),cz+(r+.017)*math.sin(a)
        k.mesh('Pierced lamp border',[(u,y-.046,v),(p,y-.046,q),(p,y+.05,q),(u,y+.05,v)],
               [(0,1,2,3)],'lampBand',uv=[k.atlas('lampBand',s,t) for s,t in [(0,0),(1,0),(1,1),(0,1)]],layer='near')
        if j%2==0:
            k.round_post('Knot',u,v,[(y-.138,.015),(y-.094,.029),(y-.054,.012)],k.gold,sectors=6,layer='near')
            k.round_post('Tassel',u,v,[(y-.364,.022),(y-.129,.011)],k.red,sectors=6,layer='near')


def open_hall(k,bays,y,cz,d,top,sign,local_frame):
    front=cz+d-1.598
    rear=cz-d+1.246
    height=top-y-1.48
    span=front-rear
    center=(front+rear)/2
    elevation(k,bays,y,front,height,sign)
    local_frame(0,rear,math.pi,lambda:elevation(k,bays,y,0,height))
    # The terrace already supplies the floor. Side windows are set into a
    # jamb-and-sill assembly rather than floating in front of solid masonry.
    for s in (-1,1):
        u=bays[-1]*s
        k.box('Return sill',u,y,center,.212,1.01,span,'Brickwork')
        k.box('Return lintel',u,y+height,center,.206,.99,span,k.wood)
        for i in range(5):
            z=center+(i-2)*span/5
            pitch=span/5
            k.picture('Gable brick',s*math.pi/2,-s*z-pitch/2,-s*z+pitch/2,y+.012,y+.991,
                      abs(u)+.111,'brick','brick')
            k.box('Return glazing',u,y+1.01,z,.059,height-1.01,pitch-.06,'Glazing')
            k.box('Window jamb',u,y+1.01,z+pitch/2,.115,height-1.01,.077,k.wood)
            for j in range(5):
                k.box('Window mullion',u+s*.049,y+1.01,z+pitch*(j-2)/5,.038,height-1.01,.026,k.green,layer='near')
            for j in range(6):
                k.box('Return key',u+s*.061,y+1.01+(height-1.05)*j/5,z,.035,.03,pitch,k.green,layer='near')
        for x in bays[3:5]:
            k.round_post('Inner post',x*s,center,[(y,.141),(top-.498,.122)],k.wood,sectors=12,layer='near')
        for x in ([1.12,4.24] if sign=='ying' else [1.06,3.83]):
            pendant(k,s*x,center+.29,top)
    # A rounded stone plinth and foot collar anchor the inner posts.
    for x in bays[1:-1]:
        k.round_post('Inner column base',x,center,[(y,.223),(y+.078,.219),(y+.13,.16)],k.stone,
                     sectors=12,layer='near')
    for i in range(-5,6):
        k.box('Dark ceiling timber',bays[-1]*i/5,top-.708,center,.132,.222,span,k.wood,layer='near')
    for i in range(-2,3):
        k.box('Ceiling grid',0,top-.665,center+i*span/5,bays[-1]*2,.181,.087,'Ink green',layer='near')
    # Follow the swept eave of the compact roof. Gold end grain sits under
    # each drip, in front of the vermilion fascia.
    w=bays[-1]+1.67
    n=round(2*w/.254)
    for s in (-1,1):
        pts,faces,uv=[],[],[]
        for j in range(1,n):
            u=2*j/n-1
            Y=top+.60*abs(u)**8
            start=len(pts)
            for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                pts.append((s*(u*w+a*.052),Y-.244+b*.056,cz+s*(d+1.051)))
                uv.append(k.atlas('keyEnd',.5+.49*a,.5+.49*b))
            faces.append(tuple(range(start,start+4)))
        k.mesh('Gilt rafter ends',pts,faces,'keyEnd',uv=uv,layer='near')
    for a,b in zip(bays,bays[1:]):
        x=(a+b)/2
        width=b-a-.73
        k.picture('Rear painted tie',math.pi,-x-width/2,-x+width/2,top-.933,top-.453,
                  d-cz-.262,'cranes','cranes')
