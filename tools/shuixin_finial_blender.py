"""Square pavilion crowns. Local dimensions follow Shuixin 7, including the rod."""
from math import cos, sin, tau, hypot
from random import Random

# Each independent course has a dressed lip, inset bed and chamfered corners.
COURSES=[
    ('Finial footing','parapet',[(-.159,.278),(-.089,.325),(-.04,.329),(.008,.325),(.018,.334),
        (.054,.334),(.065,.324),(.073,.306),(.084,.285),(.093,.267)]),
    ('Finial lower roll','parapet',[(.090,.257),(.097,.276),(.108,.278),(.121,.266),
        (.145,.251),(.151,.240),(.158,.208),(.166,.199)]),
    ('Finial lower collar','ridgedStone',[(.163,.194),(.170,.209),(.192,.209),
        (.201,.195),(.212,.171),(.219,.152)]),
    ('Weathered finial neck','finialNeck',[(.215,.148),(.23,.145),(.424,.142),(.445,.15)]),
    ('Finial crown collar','ridgedStone',[(.44,.15),(.445,.174),(.461,.181),
        (.472,.185),(.480,.203),(.498,.207),(.504,.199)]),
    ('Finial corbel','ridgedStone',[(.50,.194),(.508,.218),(.531,.226),(.56,.251),
        (.57,.256),(.591,.256),(.607,.268),(.659,.272),(.67,.289),(.683,.288)]),
    ('Finial coping','parapet',[(.679,.277),(.694,.308),(.700,.318),(.731,.318),
        (.743,.303),(.755,.252)])
]


def course(k,move,h,spec,seed):
    name,key,profile=spec
    pts,fs,uv=[],[],[]
    # Walk counterclockwise in plan. Vertical strips share exactly the same
    # edge positions, with separate UV seams at the four stone arrises.
    loop=[(-1,-1),(1,-1),(1,1),(-1,1)]
    rng=Random(seed)
    chips=[rng.uniform(.009,.023) for i in range(4)]
    joins=[0.]
    for (lo,r),(hi,s) in zip(profile,profile[1:]):
        joins.append(joins[-1]+hypot(hi-lo,s-r))
    for side,(x,z) in enumerate(loop):
        dx,dz=loop[(side+1)%4]
        # The photograph documents one face. Quieter crops on the two
        # returns keep the same flake from repeating at every corner.
        region='parapet' if key=='finialNeck' and side%2 else key
        a,b,w,t=k.REGIONS[region]
        start=len(pts)
        length=(1.,.48,.84,.64)[side]
        for j,(y,r) in enumerate(profile):
            p=chips[(side+1)%4]
            # A shared chamfer spans the end of the wall and start of the next.
            # Use deterministic setbacks at both ends of adjacent faces.
            cut=chips[side]
            for u,v,s in ((x*(r-cut) if x!=dx else x*r,z*(r-cut) if z!=dz else z*r,0.),
                          (dx*(r-p) if x!=dx else dx*r,dz*(r-p) if z!=dz else dz*r,.956),
                          (dx*(r-p) if x==dx else dx*r,dz*(r-p) if z==dz else dz*r,1.)):
                pts.append(move(u,h+y,v))
                f=joins[j]/joins[-1]
                # Mirror and offset adjacent stone faces to break repetition.
                uv.append((a+w*((.0,.41,.08,.03)[side]+(1-s if side in (0,3) else s)*length),b+t*f))
            if j:
                for i in [start+3*(j-1),start+3*(j-1)+1]:
                    fs.append((i,i+3,i+4,i+1))
    # Radial top/bottom mapping avoids dragging stripes over the coping.
    a,b,w,t=k.REGIONS[key]
    stride=3*len(profile)
    for j in (0,len(profile)-1):
        y,r=profile[j]
        centre=len(pts)
        pts.append(move(0,h+y,0))
        uv.append((a+.5*w,b+.5*t))
        for side in range(4):
            for q in range(2):
                pt=pts[side*stride+j*3+q]
                pts.append(pt)
                x,z=loop[side]
                dx,dz=loop[(side+1)%4]
                cut=chips[(side+q)%4]/r
                u,v=(dx,dz) if q else (x,z)
                uv.append((a+w*(.5+.49*u*(1-cut if x!=dx else 1)),
                           b+t*(.5+.49*v*(1-cut if z!=dz else 1))))
        for i in range(8):
            tri=(centre,centre+i+1,centre+(i+1)%8+1)
            fs.append(tri if j==0 else tri[::-1])
    k.mesh(name,pts,fs,'Finial stone',layer='near',uv=uv,closed=False)


def crown(k,move,h):
    for i,spec in enumerate(COURSES):
        course(k,move,h,spec,i+145)

    # The vertical rod and two bent returns appear against the sky on no. 7.
    # A closed perimeter run meets all four raised hip conductors.
    metal='Graphite iron'
    x,y,z=move(0,h,0)
    k.cylinder('Finial rod socket',x,z,[(y+b,r) for b,r in
              ((.751,.047),(.764,.047),(.774,.028),(.792,.024),(.802,.015))],
              metal,12,layer='near')
    k.cylinder('Finial air terminal',x,z,[(y+.786,.009),(y+1.145,.006)],
               metal,8,smooth=True,layer='near')
    for side in (-1,1):
        for axis in (0,1):
            path=[move(.35*side,h+.223,t) if axis else move(t,h+.223,.35*side)
                  for t in (-.354,.354)]
            k.beam('Finial perimeter wire',path,.009,.009,metal,layer='near')
        # Sweep a round cross-section along the elbow in its vertical plane.
        path=[(.35,.22),(.35,.677),(.346,.708),(.336,.732),(.316,.751),
              (.288,.764),(.248,.769),(.013,.769)]
        rings=[]
        for j,(u,v) in enumerate(path):
            s,t=path[max(0,j-1)]
            q,r=path[min(j+1,len(path)-1)]
            scale=.005/hypot(q-s,r-t)
            rings.append([move(side*(u+(r-t)*scale*cos(i*tau/8)),
                          h+v-(q-s)*scale*cos(i*tau/8),.005*sin(i*tau/8)) for i in range(8)])
        k.loft('Bent finial return',rings,metal,layer='near')
