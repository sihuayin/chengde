"""Lengxiang interior. Dimensions in local metres. The concealed roof is inferred."""
from math import tau, cos, sin, pi
from ying_screens_blender import pendant


def ceiling(k):
    near={'layer':'near'}
    jade,blue,red,gold=k.green,k.blue,k.red,k.gold

    def disc(x,y,z,r,key,n=24,phase=0):
        ring=[(cos(phase+j*tau/n),sin(phase+j*tau/n)) for j in range(n)]
        k.mesh('Painted flower inlay',[(x+r*u,y,z+r*v) for u,v in ring],
               [tuple(range(n))],key,uv=[k.atlas(key,.5+.49*u,.5+.49*v) for u,v in ring],**near)

    # The perimeter sits below a square opening. Leave the middle clear up to
    # the next ring and close the hole separately in the distant representation.
    k.box('Distant ceiling',0,5.29,0,4.96,.14,4.96,blue,layer='far')
    for i in range(4):
        a=i*pi/2
        k.panel('Ceiling margin',a,0,5.291,1.69,4.97 if i%2==0 else 1.79,.15,1.59,k.dark,**near)
        for j in range(-2,2):
            x,_,z=k.frame(a,j*.596,0,1.192)
            key='bouquet' if not j%2 else 'indigo'
            k.box('Inlaid coffer',x,5.218,z,.573,.078,.573,jade,**near)
            k.box('Recessed blue ground',x,5.201,z,.486,.039,.486,blue,**near)
            k.round_post('Octagonal fillet',x,z,[(5.171,.193),(5.19,.215),(5.206,.213)],gold,sectors=8,**near)
            disc(x,5.168,z,.176,key,8,a)
            for side in (-1,1):
                for depth in (-1,1):
                    k.box('Corner leaf',x+side*.195,5.188,z+depth*.195,
                          .054,.019,.054,gold,angle=pi/4,**near)
        for j in range(-2,3):
            k.panel('Ceiling bearer',a,j*.54,4.98,1.85,.074,.155,.69,red,**near)
        for j in range(-2,2):
            u=j*.54+.27
            k.mesh('Vine soffit',[k.frame(a,u+.231*s,5.003,1.775+.081*t)
                   for s,t in [(-1,1),(1,1),(1,-1),(-1,-1)]],[(3,2,1,0)],'vine',
                   uv=[k.atlas('vine',s,t) for s,t in [(0,0),(1,0),(1,1),(0,1)]],**near)

    # Square to octagon. Successive rings share exactly the same rim vertices.
    # Winding faces the floor, including the sloping painted frieze.
    def ring(r,h):
        pts=[]
        for j in range(8):
            t=(j+.5)*pi/4
            d=r/cos(pi/8)
            pts.append((d*cos(t),h,d*sin(t)))
        return pts

    outer=ring(.925,5.26)
    # Four outside corner triangles span the cut corners.
    for j in range(0,8,2):
        sx=1 if outer[j][0]>0 else -1
        sz=1 if outer[j][2]>0 else -1
        k.mesh('Cut corner',[outer[j],(.925*sx,5.26,.925*sz),outer[j+1]],[(0,1,2)],red,**near)
        k.round_post('Corner flower mount',.769*sx,.769*sz,[(5.217,.092),(5.255,.103),(5.264,.108)],
                     gold,sectors=8,**near)
        disc(.769*sx,5.214,.769*sz,.084,'indigo',8)
    for radius,height,finish in [(.886,5.174,red),(.848,5.15,gold),(.808,5.185,blue),
              (.791,5.222,jade),(.778,5.23,gold),(.692,5.406,'wave'),
              (.666,5.411,gold),(.635,5.47,red),(.613,5.485,jade),
              (.593,5.475,gold),(.56,5.538,blue),(.32,5.666,blue)]:
        inner=ring(radius,height)
        for j in range(8):
            n=(j+1)%8
            pts=[outer[j],outer[n],inner[n],inner[j]]
            uv=[k.atlas(finish,u,v) for u,v in [(0,0),(1,0),(1,1),(0,1)]] if finish=='wave' else None
            k.mesh('Octagonal caisson',pts,[(0,1,2,3)],finish,uv=uv,**near)
        outer=inner
    k.mesh('Vault crown',outer,[tuple(range(8))],blue,**near)

    # Two staggered whorls of carved petals with a folded midrib and gilt edges.
    for i in range(16):
        for row,(r0,r1,h,color) in enumerate([(.197,.607,5.463,jade),(.154,.472,5.386,red)]):
            t=(i+row*.5)*pi/8
            def petal(u,v,rise):
                a=t+v*pi/16
                r=r0+(r1-r0)*u
                return (r*cos(a),h+.098*(1-u)+rise,r*sin(a))
            pts=[petal(u,v,.0) for u,v in [(0,0),(.35,-.87),(.7,-.88),(1,0),(.7,.88),(.35,.87)]]
            mid=petal(.54,0,-.076)
            faces=[(j,(j+1)%6,6) for j in range(6)]
            k.mesh('Gilt petal lip',pts+[mid],faces,gold,**near)
            inset=[tuple(.83*a+.17*b-(.005 if d==1 else 0) for d,(a,b) in enumerate(zip(p,mid))) for p in pts]
            k.mesh('Folded lotus',inset+[petal(.54,0,-.081)],faces,color,**near)
    k.round_post('Lotus heart',0,0,[(5.315,.14),(5.358,.198),(5.432,.206),(5.456,.16),
                 (5.68,.16)],gold,sectors=32,**near)
    disc(0,5.311,0,.134,'indigo',32)
    for s in (-1,1):
        pendant(k,s*1.72,1.54,5.72)
        # The shared lamp has a hollow lower rail. Cap it with diffusing silk.
        k.round_post('Silk diffuser',s*1.72,1.54,[(3.352,.206),(3.378,.206)],'Silk',sectors=6,**near)
        k.round_post('Suspension shoe',s*1.72,1.54,[(4.938,.03),(5.006,.072),(5.118,.072)],
                     gold,sectors=8,**near)
