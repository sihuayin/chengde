"""Open side pavilions and the centre hall, from Shuixin photographs 4, 6 and 7.
Coordinates are local metres. Deck heights use the original bridge profile.
"""
from math import cos,sin,pi,hypot
from shuixin_supports_blender import leg, dressed
from shuixin_corbel_blender import bracket,spandrel
from shuixin_paving_blender import landing,shoe
from shuixin_window_blender import screen,inlay
from shuixin_joinery_blender import seat,post,collar

NEAR=dict(layer='near')
SIDES=(-1,1)
ART='Photographed decorative paint'
WOOD='Dark red'
INK='Deep green'
GOLD='Carved gilt edge'


def local_axes(k,plan):
    x,y,z=k.point(plan['station'])
    slope=plan['slope']
    c=1/hypot(1,slope)
    s=slope*c
    def move(u,h,v):
        return (x+c*u-s*v,y+h,z+s*u+c*v)
    def level(u,v):
        return k.point(plan['station']+(c*u-s*v)/k.STEP)[1]-y
    return move,level


def platform(k,move,level,ax,az):
    # Follow the longitudinal camber below the original flagged walk.
    # Each pad continues past the outer shoes on the wider square pavilions.
    w,d=ax+.51,az+.51
    count=round(2*w/.71)
    for j in range(count):
        a=w*(2*j/count-1)
        b=w*(2*(j+1)/count-1)
        for side in SIDES:
            def ring(u,inner,outer,lo,hi):
                return [move(u,level(u,side*z)+y,side*z)
                        for z,y in [(inner,lo),(outer,lo),(outer,hi),(inner,hi)]]
            seed=round(move(a,0,side*d)[0]*117)+side
            lip=[[move(u,level(u,side*z)+y,side*z) for z,y in
                  ((1.69,-.216),(d-.012,-.216),(d,-.204),(d,.011),(d-.012,.023),(1.69,.023))]
                 for u in (a+.003,b-.003)]
            dressed(k,'Projecting stone sill',lip,'Hewn sandstone','nosing',seed)
            dressed(k,'Stone apron',[ring(u,1.67,d-.087,-.729,-.206) for u in (a,b)],
                    'Photographed wall stone','course'+str(j%4),seed+5)
            if az>3 and j in (1,count-2):
                leg(k,move,level,(a+b)/2,side*(az-.062),seed)


def face(k,frame,sign,name,key,x,h,d,w,b,**opts):
    corners=[frame(x+sign*u*w/2,h+v*b/2,d) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    finish='Lacquered tie' if key in ('lowerBeam','squareTie','paleTie','hallTie') else ART
    if key in ('squareBand','cloudBand'):
        finish='Polychrome bracket'
    k.photo_face(name,corners,key,finish,**opts)


def lights(k,frame,sign,depth,half,n,h,square):
    """Model each bar in front of the recessed warm screen. The frame
    photograph is kept only in the distant range."""
    y=h+1.278
    span=2*(half-.121)
    def bar(name,x,v,w,b,d,t,mat,**opts):
        k.beam(name,[frame(x+i*w/2,y+v,depth+d) for i in SIDES],t,b,mat,**opts)
    bar('Recessed clerestory',0,0,span,.967,0,.173,WOOD)
    face(k,frame,sign,'Distant lattice','frame',0,y,depth+.102,span,.371,layer='far')
    face(k,frame,sign,'Lower inlay','upperBeam' if square else 'hallInlay',
         0,y-.314,depth+.106,span,.195,layer='far')
    # The photographed short-side painting is about eleven times as wide
    # as it is tall. Divide the long front to avoid stretching the scrolls.
    panels=3 if not square and n==5 else 1
    panel_width=span/panels
    for j in range(panels):
        centre=(j+.5-panels/2)*panel_width
        inlay(k,frame,sign,depth,y-.314,panel_width,square,centre)
        if j:
            bar('Inlay joint cover',centre-panel_width/2,-.314,.034,.19,.113,.026,WOOD,bevel=.004,**NEAR)
            bar('Inlay joint bead',centre-panel_width/2,-.314,.009,.186,.127,.007,'Ochre wood',**NEAR)
    # The clerestory has a narrow moulding between the lights and tie beam.
    bar('Pane header',0,.282,span,.117,.111,.046,WOOD,**NEAR)
    bar('Header bead',0,.27,span,.024,.139,.019,'Ochre wood',**NEAR)
    for v in (-.434,-.203,.203,.432):
        bar('Chestnut rail',0,v,span,.048,.127,.058,WOOD,**NEAR)
        bar('Inner bead',0,v,span,.012,.159,.011,'Ochre wood',**NEAR)
    pitch=span/n
    for j in range(n):
        x=(j+.5-n/2)*pitch
        w=pitch-.08
        screen(k,frame,sign,depth,y,x,w,j)
        for side in SIDES:
            bar('Side stile',x+side*(pitch/2-.02),0,.04,.391,.12,.07,WOOD,bevel=.004,**NEAR)
            bar('Window reveal',x+side*(w/2-.006),0,.014,.36,.131,.060,'Ochre wood',bevel=.003,**NEAR)


def fret(k,frame,sign,lo,hi,depth,y):
    span=hi-lo
    for v in (-.081,.081):
        k.beam('Fret lintel',[frame(u,y+v,depth) for u in (lo,hi)],.087,.03,INK,**NEAR)
    for v in SIDES:
        k.beam('Lintel gold lip',[frame(u,y+.081,depth+v*.048) for u in (lo,hi)],.011,.014,GOLD,**NEAR)
    # Each rectangular key is suspended between paired stiles. Keep the
    # open joints visible from inside as well as along the bridge approach.
    count=max(1,round(span/1.11))
    pitch=span/count
    def rail(l,r,h,b):
        k.beam('Key fret rail',[frame(t,y+h,depth) for t in (l,r)],.042,b,'Teal framing',**NEAR)
    def upright(u,b,t):
        k.loft('Fret upright',[[frame(u+x,y+h,depth+d) for x,d in
               ((-.009,-.023),(.009,-.023),(.009,.023),(-.009,.023))] for h in (b,t)],
               'Teal framing',**NEAR)
    for j in range(count):
        x=lo+(j+.5)*pitch
        w=pitch*.433
        for v in (-.041,.041):
            rail(x-w,x+w,v,.014)
        for s in SIDES:
            upright(x+s*w,-.068,.068)
            upright(x+s*(w-.074),-.034,.034)
            upright(x+s*.043,-.034,.034)
            upright(x+s*.28*pitch,.048,.068)
            upright(x+s*.28*pitch,-.068,-.048)
        if j:
            rail(x-pitch+w,x-w,0,.015)
    for s in SIDES:
        spandrel(k,frame,sign,lo if s==1 else hi,s,depth,y,span)


def framing(k,move,axes,cross,h,upper,square):
    for axis in (0,1):
        posts=cross if axis else axes
        half=posts[-1]
        depth=axes[-1] if axis else cross[-1]
        for side in SIDES:
            sign=side*(-1 if axis else 1)
            def frame(u,y,d):
                return move(side*d,y,u) if axis else move(u,y,side*d)
            if upper:
                n=3 if square else (2 if axis else 5)
                lights(k,frame,sign,depth,half,n,h-2.23,square)
            level=h-.461
            k.beam('Painted gallery tie beam',[frame(s*half,level,depth) for s in SIDES],
                   .334,.36,'Teal framing',bevel=.016)
            band='squareBand' if square else 'cloudBand'
            for left,right in zip(posts,posts[1:]):
                x=(left+right)*.5
                w=right-left-.204
                tie=('paleTie' if square else 'hallTie') if upper else ('squareTie' if square else 'lowerBeam')
                face(k,frame,sign,'Lower beam scroll',tie,x,level-.039,depth+.172,w,.234)
                if not upper:
                    face(k,frame,-sign,'Gallery inner tie',tie,x,level-.039,depth-.172,w,.234,**NEAR)
                    face(k,frame,-sign,'Inner painted clouds',band,x,level+.221,depth-.176,w,.216,**NEAR)
                    for v in (-.16,.093):
                        k.beam('Inner beam fillet',[frame(u,level+v,depth-.18) for u in (left,right)],
                               .018,.016,'Ochre wood',**NEAR)
                face(k,frame,sign,'Polychrome clouds',band,x,level+.223,depth+.178,w,.222,**NEAR)
                k.beam('Painted lintel bed',[frame(u,level+.234,depth) for u in (left,right)],.342,.293,INK)
                for v in (-.16,.093,.347):
                    k.beam('Fine ochre line',[frame(u,level+v,depth+.18) for u in (left,right)],
                           .015,.014,'Ochre wood',**NEAR)
                if not upper:
                    fret(k,frame,sign,left+.17,right-.17,depth,level-.297)
            # Paired arms sit directly over each post. Additional intermediate
            # supports on the longest bays keep the fascia from floating.
            slots=list(posts)
            for a,b in zip(posts,posts[1:]):
                count=max(1,round((b-a)/1.73))
                slots.extend(a+(b-a)*i/count for i in range(1,count))
            for u in slots:
                bracket(k,frame,sign,u,depth,level,u not in posts)


def build(k,plan):
    from shuixin_roofs_blender import roof
    square=plan['square']
    axes,cross=plan['axes'],plan['cross']
    move,level=local_axes(k,plan)
    h=plan['eave']
    ax,az=axes[-1],cross[-1]
    platform(k,move,level,ax,az)
    landing(k,move,level,plan)
    floor=plan['platform']
    for side in SIDES:
        for j,u in enumerate(axes):
            for v in ([side*az] if j not in (0,3) or not square else [side*az,side*cross[2]]):
                x,base,z=move(u,0,v)
                foot=base+floor
                shoe(k,move,u,v,floor)
                post(k,x,z,foot,base+h-.228,j+int(side>0)+int(abs(v)<az))
                collar(k,x,z,base+h)
        for a,b in zip(axes,axes[1:]):
            seat(k,move,floor,False,side,az,a,b)
        if square:
            for left,right in ((cross[0],cross[1]),(cross[2],cross[3])):
                seat(k,move,floor,True,side,ax,left,right)
    ux,uz=(1.72,1.72) if square else (3.42,1.437)
    for sx in SIDES:
        for sz in SIDES:
            x,y,z=move(sx*ux,0,sz*uz)
            k.cylinder('Upper vermilion post',x,z,[(y+h+.65,.152),(y+h+2.03,.132)],'Red lacquer',16)
            pts,uv,fs=[],[],[]
            a,b,w,t=k.REGIONS['postFinish']
            for j in range(17):
                for v in (0,1):
                    r=.153-.008*v
                    pts.append(move(sx*ux+r*cos(j*pi/8),h+.939+.635*v,sz*uz+r*sin(j*pi/8)))
                    uv.append((a+w*(1-abs(j%8-4)/4),b+t*v))
                if j:
                    i=j*2
                    fs.append((i-2,i-1,i+1,i))
            k.mesh('Weathered lacquer',pts,fs,ART,uv=uv,closed=False,**NEAR)
    for upper,w,d,top in ((False,ax,az,h),(True,ux,uz,h+2.23)):
        k.loft('Closed timber ceiling',[[move(x,y,z) for z,y in
               [(-d-.5,top-.085),(d+.5,top-.085),(d+.5,top+.058),(-d-.5,top+.058)]]
               for x in (-w-.5,w+.5)],'Sooted soffit')
        for j in range(-3,4):
            k.beam('Lacquered ceiling grid',[move(s*(w+.46),top-.105,j*d/3) for s in SIDES],.075,.082,'soffitWood',seed=j,**NEAR)
            k.beam('Carved ceiling grid',[move(j*w/3,top-.106,s*(d+.46)) for s in SIDES],.078,.081,'flyingWood',seed=j+3,**NEAR)
        framing(k,move,[-ux,ux] if upper else axes,[-uz,uz] if upper else cross,top,upper,square)
        inner=(.135,.135) if square else (2.47,.027)
        roof(k,move,top,w+1.126,d+1.126,1.29 if upper else .876,inner if upper else (ux,uz),upper,square)
