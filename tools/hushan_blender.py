"""Hushan Yanhua. Interpretive timber details within the existing footprint."""
from math import pi, cos, sin, tau
from jingji_blender import fieldstone, scroll_knee
from ying_portico_blender import round_rafters

NEAR = dict(layer='near')
SIDES = (-1,1)


def cartouche(k,x,y,z,r,pattern):
    # A raised gilt rim with a recessed enamel-like centre. The fan UVs
    # discard the corners of the original carpet and carved rail samples.
    pts,faces=[],[]
    for radius,offset in ((1.,0),(.941,.019),(.849,.019),(.82,.011)):
        for j in range(24):
            t=tau*j/24
            a=r*radius*(1+.067*cos(8*t))
            pts.append((x+a*cos(t),y+a*.92*sin(t),z+offset))
    for i in range(3):
        for j in range(24):
            a,b=i*24+j,i*24+(j+1)%24
            faces.append((a,b,b+24,a+24))
    k.mesh('Scalloped inlay rim',pts,faces,k.gold,**NEAR)
    uv=[k.atlas(pattern,.5+.416*cos(tau*j/24),.5+.404*sin(tau*j/24)) for j in range(24)]
    k.mesh('Flower inlay',pts[-24:], [tuple(range(24))],pattern,uv=uv,**NEAR)


def landscape_panel(k,x,y,z,w,h,index):
    """Two recessed panels in each leaf. Keep both clear of the brass straps."""
    width=w-.134
    for v,height in [(.211,.357),(.627,h-.84)]:
        k.box('Rebated panel surround',x,y+v-.023,z+.059,width+.045,height+.046,.016,
              k.red,bevel=.009,**NEAR)
        for s in SIDES:
            k.box('Fine gilded stile',x+s*(width/2+.004),y+v,z+.083,.011,height,.011,k.gold,**NEAR)
            k.box('Fine gilded rail',x,y+v+height*(1+s)/2-.004,z+.083,width,.009,.011,k.gold,**NEAR)
        if v<.6:
            k.face('giltPanel',x,y+v,z+.084,width,height,**NEAR)
            cartouche(k,x,y+v+height/2,z+.091,.083,'indigo')
        elif index not in (2,3):
            if index in (0,5):
                k.face('roundel',x,y+v,z+.084,width,height,**NEAR)
            else:
                k.face('giltPanel',x,y+v,z+.084,width,height,**NEAR)
                cartouche(k,x,y+v+height/2,z+.091,.162,'bouquet')
        else:
            # Unrotate the crop. Facing panels share a mirrored shoreline.
            uv=[(0,1),(0,0),(1,0),(1,1)]
            if index%2:uv=[(u,1-t) for u,t in uv]
            k.picture('Gilt mountain inlay',0,x-width/2,x+width/2,y+v,y+v+height,
                      z+.084,'landscape','landscape',uv=uv,**NEAR)
    k.box('Central lock bead',x,y+.57,z+.065,width,.05,.031,k.wood,**NEAR)
    k.face('wave',x,y+.577,z+.105,width,.039,**NEAR)
    k.face('apron',x,y+.197,z+.062,w-.119,h-.411,layer='far')


def hanging_screen(k,x,y,z,width):
    """Stepped rails around a continuous chain of linked octagons."""
    n=max(1,round(width/.42))
    pitch=width/n
    pts,faces=[],[]
    for j in range(n):
        c=x+(j-(n-1)*.5)*pitch
        start=len(pts)
        for depth in (-.018,.018):
            for r in (1.,.844):
                for a in range(8):
                    t=pi*(a+.5)/4
                    pts.append((c+.54*pitch*r*cos(t),y+.133*r*sin(t),z+depth))
        for a in range(8):
            b=(a+1)%8
            for f in ((a,b,b+16,a+16),(a+8,a+24,b+24,b+8),
                      (a,a+8,b+8,b),(a+16,b+16,b+24,a+24)):
                faces.append(tuple(start+i for i in f))
    k.mesh('Linked octagonal frieze',pts,faces,'Lacquer grille',**NEAR)
    for s in SIDES:
        k.box('Frieze rail',x,y+s*.141-.019,z,width,.038,.089,k.red,**NEAR)
        k.box('Frieze fillet',x,y+s*.135-.005,z+.046,width,.01,.009,'Ochre',**NEAR)


def portico(k,bays,y,cz,d,top):
    z=cz+d-.48
    fieldstone(k,front=cz+d,extent=bays[-1]+.71,stair=2.32,height=y)
    round_rafters(k,bays[-1]+1.67,top,z+1.102)
    k.box('Lake hall beam',0,top-1.04,z,bays[-1]*2+.37,.611,.412,'Ink green')
    for h in (-1.035,-.707,-.455):
        k.box('Painted bead',0,top+h,z+.214,bays[-1]*2+.37,.018,.021,'Ochre',**NEAR)
    for x in bays:
        k.box('Lacquered bolster',x,top-1.058,z,.558,.633,.476,k.wood)
        k.face('neck',x,top-1.052,z+.244,.55,.603)
        k.round_post('Jade collar',x,z,[(top-1.157,.202),(top-1.122,.228),(top-1.044,.227)],
                     'Ink green',sectors=16,**NEAR)
        k.round_post('Collar bead',x,z,[(top-1.117,.23),(top-1.1,.23)],k.gold,sectors=16,**NEAR)
    for i,(a,b) in enumerate(zip(bays,bays[1:])):
        x=(a+b)/2
        width=b-a-.556
        k.face('cranes',x,top-1.009,z+.212,width,.287)
        k.face('tendril',x,top-.677,z+.212,width,.207,**NEAR)
        for s in SIDES:
            scroll_knee(k,x+s*(b-a)/2,top-1.347,z,-s)
        if i==2:
            for s in SIDES:
                hanging_screen(k,s*1.534,top-1.196,z,.734)
        else:
            hanging_screen(k,x,top-1.196,z,b-a-.363)
        for j in range(5):
            k.box('Exposed porch joist',a+(j+.5)*(b-a)/5,top-.609,z-.58,
                  .079,.14,1.36,'Ink green',**NEAR)
    # A second, slender frame lets the tablet stand proud of the lattice.
    k.box('Lake tablet backing',0,top-1.558,z+.108,2.38,.56,.15,'Cobalt',bevel=.015)
    k.face('hushan',0,top-1.539,z+.203,2.276,.506)
    for s in SIDES:
        k.box('Tablet gilt return',s*1.161,top-1.559,z+.204,.039,.558,.033,k.gold,bevel=.005,**NEAR)
        h=top-1.286+s*.282
        k.box('Tablet carved edge',0,h-.031,z+.192,2.384,.062,.069,k.wood,bevel=.008,**NEAR)
        k.face('chasedRim',0,h-.022,z+.23,2.36,.046,**NEAR)
        k.box('Bronze tablet support',s*.869,top-1.591,z+.14,.063,.074,.241,'Chestnut',bevel=.01,**NEAR)


def approach(k,cz,d,y):
    z=cz+d
    for j in range(4):
        v=z+.245+.369*j
        h=y-(y-.16)*(j+1)/5
        k.box('Lake stair bed',0,-.28,v,4.04,h+.27,.38,'Mortar grey')
        cuts=(-2.02,-.68,.68,2.02) if j%2==0 else (-2.02,-1.34,0,1.34,2.02)
        for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
            u=(a+b)/2
            w=b-a-.008
            k.box('Lake stair ashlar',u,h-.143,v,w,.143,.384,k.stone,bevel=.012,**NEAR)
            k.flag('Honed tread',u,v,h+.004,w-.013,.352,'slate','Slate sun' if (i+j)%3 else 'slate',variation=i%2*2)
            k.face('riser',u,h-.136,v+.195,w-.013,.123)
    for s in SIDES:
        k.edge('Lake stair cheek',(s*2.17,y+.014,z+.04),(s*2.17,.187,z+1.623),
               .298,.178,k.stone,bevel=.014)
