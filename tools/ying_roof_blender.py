"""Near geometry for the paired rolled gables of the northern court."""
from math import atan2, cos, sin, pi, tau, sqrt
from random import Random

NEAR = dict(layer='near')


def covers(k, at, count, run, slope, side, *, finish=None):
    # Independent lips let the highlights break at every course. Adjacent
    # courses share the same profile at the joint, but have distinct UVs.
    rng = Random(712 + side + count)
    rows = max(6, round(run * slope / .383))
    pts, faces, uv = [], [], []
    profile=(-1,-.38,.38,1) if side>=2 else (-1,-.43,0,.43,1)
    cols=len(profile)
    for i in range(count):
        ts = [0] + [(j+rng.uniform(-.055,.055))*run/rows for j in range(1,rows)] + [run]
        for j, (lo,hi) in enumerate(zip(ts,ts[1:])):
            base = len(pts)
            start = rng.uniform(.01,.23)
            for end,t in enumerate((lo,hi)):
                for col,r in enumerate(profile):
                    u=(2*i+1+.69*r)/count-1
                    # At the crest the two halves must meet exactly.
                    h=.006+.095*sqrt(max(0,1-r*r))
                    lift=.012 if not end else 0
                    pts.append(at(u,t,h+lift))
                    v=start+(.72*(1-r if (i+j)%2 else 1+r)/2)
                    uv.append(k.atlas('clay',end,v))
                    if end and col:
                        a=base+col-1
                        faces.append((a,a+1,a+cols+1,a+cols))
            if j:
                for col in range(cols-1):
                    a=base+col
                    faces.append((a-cols,a-cols+1,a+1,a))
    # Split by orientation to keep each exported vertex pool within 16 bits.
    material=finish or ('Hip clay' if side>=2 else 'Field clay')
    k.mesh('Lapped barrel courses',pts,faces,material,uv=uv,**NEAR)


def mouths(k, at, count, side):
    # Depth behind the floral discs, rolled bead at the lip and a return
    # behind each V-shaped drip. The cap face itself keeps the museum UV.
    sign=1 if side%2==0 else -1
    def position(x,y,z,a,b,depth):
        dx,dz=(depth,-a) if side>=2 else (a,depth)
        return x+sign*dx,y+b,z+sign*dz
    for drip in (False,True):
        pts,faces,uv=[],[],[]
        if drip:
            shape=[(-1,1),(-.76,-.24),(0,-1),(.76,-.24),(1,1)]
            sections=[(-.026,1),(.116,1)]
        else:
            shape=[(cos(tau*j/12),sin(tau*j/12)) for j in range(12)]
            sections=[(-.025,.985),(.125,1)]
        n=len(shape)
        for i in range(count):
            x,y,z=at((2*i+(not drip))/count-1,0)
            for j,(depth,r) in enumerate(sections):
                base=len(pts)
                for m,(u,v) in enumerate(shape):
                    a,b=(.125*u,-.067+.078*v) if drip else (.091*r*u,.011+.091*r*v)
                    pts.append(position(x,y,z,a,b,depth))
                    uv.append(k.atlas('tile',.21+.32*depth,.19+.022*m))
                    if j:
                        p,q=base+m,base+(m+1)%n
                        faces.append((p-n,q-n,q,p))
        k.mesh('V drip returns' if drip else 'Clay rosette collars',pts,faces,'Kiln shadow',uv=uv,**NEAR)


def ridge(k, at, s, hip):
    # Sweep the raised grey-clay bedding and its cap along the corner.
    # A short two-tier end projects past the meeting of the drip edges.
    pts,faces,uv=[],[],[]
    x,y,z=at(s,0)
    dx,_,dz=at(s,.01)
    length=sqrt((x-dx)**2+(z-dz)**2)
    a,b=(x-dx)/length,(z-dz)/length
    section=[(-.16,-.125),(-.16,.067),(-.187,.084),(-.187,.122),(-.121,.144),
             (-.11,.195),(-.064,.233),(0,.245),(.064,.233),(.11,.195),
             (.121,.144),(.187,.122),(.187,.084),(.16,.067),(.16,-.125)]
    n=len(section)
    path=[(-.207,.073,.88),(-.191,.072,1.02),(-.135,.043,1.02), (0,.015,1)]
    path += [(j*hip/18,0,1) for j in range(1,19)]
    for j,(t,h,scale) in enumerate(path):
        x,y,z=at(s,max(t,0))
        if t<0:
            x,z=x-t*a,z-t*b
        for m,(width,lift) in enumerate(section):
            pts.append((x+width*b*scale,y+h+lift*scale,z-width*a*scale))
            uv.append(k.atlas('tile',.12+.77*m/n,.12+.73*j/len(path)))
            if j:
                p,q=j*n+m,j*n+(m+1)%n
                faces.append((p-n,q-n,q,p))
    # Duplicate only the end vertices so the end grain uses a planar UV
    # instead of a single row stretched from the longitudinal strip.
    for offset in (0,len(pts)-n):
        first=len(pts)
        pts.extend(pts[offset:offset+n])
        uv.extend(k.atlas('tile',.5+u*1.46,.30+h*1.95) for u,h in section)
        faces.append(tuple(range(first,first+n)))
    k.mesh('Swept hip coping',pts,faces,'Ridge clay',uv=uv,solid=True,**NEAR)
    # Painted underside of the corner rafter tapers back into the eaves.
    x,y,z=at(s,0)
    tip=(x+.156*a,y-.068,z+.156*b)
    k.edge('Rising corner timber',tip,at(s,.24,-.182),.236,.262,k.wood,bevel=.021,**NEAR)
    angle=atan2(a,b)
    # Transform the diagonal tip centre to the local front plane.
    u,v=x*b-z*a,x*a+z*b
    # Small relief tile at the stop. Use the same floral stamp as the
    # eaves and a stepped plinth beneath it, seated on the timber.
    for height,width,depth in [(-.01,.292,.226),(.026,.271,.217)]:
        k.panel('Hip end moulding',angle,u,y+height,v+depth-.023,width,.032,.046,k.ash,bevel=.007,**NEAR)
    points,faces,uv=[],[],[]
    for j,(radius,depth) in enumerate([(.106,.202),(.106,.231),(.089,.238)]):
        for i in range(16):
            t=tau*i/16
            points.append(k.frame(angle,u+radius*cos(t),y+.159+radius*sin(t),v+depth))
            uv.append(k.atlas('disc',.5+radius*4.54*cos(t),.5+radius*4.54*sin(t)))
            if j:
                p,q=j*16+i,j*16+(i+1)%16
                faces.append((p-16,q-16,q,p))
    faces.append(tuple(range(32,48)))
    k.mesh('Floral hip stop',points,faces,'disc',uv=uv,**NEAR)
    k.picture('Corner beam painting',angle,u-.108,u+.108,y-.319,y-.085,v+.161,'keyEnd','keyEnd',**NEAR)


def gable(k,sign,origin,cz,d,hip,level):
    # Local u runs across the recessed gable, facing out towards the lake.
    angle=sign*pi/2
    center=-sign*cz
    base=level(hip)
    span=d*(1-hip)
    def top(u):
        r=abs(u)/d
        return level(1-r)+.60*r**3
    def point(u,y,v):
        return k.frame(angle,center+u,y,origin+v)
    def strip(name,l,r,y0,y1,v,texture):
        k.picture(name,angle,center+l,center+r,y0,y1,origin+v,texture,texture,**NEAR)
    # Slightly varying tongue-and-groove boards terminate below the barge.
    for j in range(-11,11):
        l,r=span*j/11+.005,span*(j+1)/11-.005
        ceiling=min(top(l),top(r))-.116
        if ceiling<base+.096:continue
        strip('Gable lacquer boards',l,r,base+.066,ceiling,.014,'barge')
        k.panel('Gable rib',angle,center+r,base+.068,origin+.018,.019,ceiling-base-.068,.027,k.wood,**NEAR)
    for s in (-1,1):
        for j in range(12):
            u,v=s*span*j/12,s*span*(j+1)/12
            for label,offset,w,h,mat in [('Barge moulding',-.103,.277,.155,k.wood),
                                         ('Gable shadow line',-.222,.288,.031,'Ochre'),
                                         ('Coped verge',.144,.299,.146,k.ash)]:
                k.edge(label,point(u,top(u)+offset,.026),point(v,top(v)+offset,.026),
                       w,h,mat,**NEAR)
        end=span*.745
        k.edge('Sloped gable brace',point(.46*s,top(0)-.34,.087),
               point(s*end,base+.205,.087),.073,.081,k.red,**NEAR)
    k.panel('Gable sill',angle,center,base+.07,origin+.066,span*2,.189,.21,k.wood,**NEAR)
    strip('Gable sill painting',-span+.13,span-.13,base+.083,base+.238,.177,'tendril')
    k.panel('Central gable stile',angle,center,base+.195,origin+.117,.235,
            top(0)-base-.319,.155,k.red,bevel=.012,**NEAR)
    mid=(top(0)+base)/2
    k.panel('Gable boss',angle,center,mid-.16,origin+.204,.32,.32,.084,k.wood,bevel=.023,**NEAR)
    strip('Painted gable boss',-.145,.145,mid-.145,mid+.145,.251,'rosette')


def soffit(k, at):
    """Keep both edges of the eave lining below the swept clay bed."""
    pts,faces=[],[]
    for i in range(33):
        u=i/16-1
        for t in (.008,.108,.214):
            pts.extend((at(u,t,-.141),at(u,t,-.31)))
        if i:
            a=len(pts)-12
            for j,l in ((0,2),(2,4),(4,5),(5,3),(3,1),(1,0)):
                faces.append((a+j,a+l,a+l+6,a+j+6))
    for a in (0,len(pts)-6):
        faces.extend([(a,a+1,a+3,a+2),(a+2,a+3,a+5,a+4)])
    k.mesh('Curved soffit lining',pts,faces,k.dark,solid=True)
