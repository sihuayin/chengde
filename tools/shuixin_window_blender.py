"""Stepped grille screens and moulded inlay panels from Shuixin 6 and 7."""
from math import cos,sin,tau

SIDES=(-1,1)


def screen(k,frame,sign,depth,y,x,width,seed):
    def at(u,v,d):
        return frame(x+sign*u,y+v,depth+d)

    corners=[at(a*width/2,b*.1795,.101) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    k.photo_face('Recessed warm paper',corners,'screenPaper','Window paper',
                 rotation=2*(seed%2),layer='near')

    # Each member has a short bevel towards the front, and a smaller
    # raised face. The long UV axis follows the timber even on uprights.
    u0,v0,du,dv=k.REGIONS['sashWood']
    pts,faces,uv=[],[],[]
    def stick(horizontal,lo,hi,centre,breadth,front):
        r=breadth/2
        section=[(-r,.100),(r,.100),(r,front-.006),(r-.004,front-.002),
                 (r-.007,front),(.007-r,front),(.004-r,front-.002),(-r,front-.006)]
        offset=len(pts)
        length=(hi-lo)*.73
        start=(1-length)*((offset*7+seed*31)%101)/101
        for end,t in enumerate((lo,hi)):
            for q,d in section:
                a,b=(t,centre+q) if horizontal else (centre+q,t)
                pts.append(at(a,b,d))
                uv.append((u0+du*(start+end*length),v0+dv*(.5+q/breadth)))
        for i in range(8):
            j=(i+1)%8
            faces.append(tuple(offset+m for m in (i,j,j+8,i+8)))
        for base in (offset,offset+8):
            faces.append(tuple(range(base,base+8)))

    # The centre is a narrow light divided in two, visible in both
    # photographs. Rails terminate at its paired stiles.
    for v in (-.17,.17):
        stick(True,-width/2,width/2,v,.022,.157)
    stick(True,-.047*width,.047*width,0,.019,.159)
    for s in SIDES:
        for v in (-.057,.057):
            lo,hi=sorted((s*.047*width,s*.477*width))
            stick(True,lo,hi,v,.022,.151)
        stick(False,-.16,.16,s*.047*width,.025,.158)
        stick(False,-.16,.16,s*.477*width,.026,.156)
        stick(False,-.046,.046,s*.389*width,.024,.151)
        for b in SIDES:
            lo,hi=sorted((b*.068,b*.159))
            stick(False,lo,hi,s*.257*width,.022,.150)
    k.mesh('Stepped lattice light',pts,faces,'Bronze lattice',uv=uv,layer='near')

    # Thin brass bosses on the four corner joints, clear of the paper.
    for a in SIDES:
        for b in SIDES:
            rings=[[at(a*.477*width+r*cos(i*tau/8),b*.17+r*sin(i*tau/8),d)
                    for i in range(8)] for r,d in ((.009,.155),(.009,.159),(.005,.164))]
            k.loft('Window joint pin',rings,'Burnished brass',layer='near')


def inlay(k,frame,sign,depth,y,span,square,offset=0):
    # The painted border turns around a tapered central reserve. Split the
    # surface along that border so the paint climbs the raised moulding.
    u0,v0,w,h=k.REGIONS['upperBeam' if square else 'hallInlay']
    mid=.5
    half=.197 if square else .166
    def ring(half,top,flare):
        return [(mid+a*half,.5+b*top) if b else (mid+a*(half+flare),.5)
                for a,b in [(-1,-1),(1,-1),(1,0),(1,1),(-1,1),(-1,0)]]
    pts,uv,fs=[],[],[]
    for section,d in [(ring(.5,.5,0),.106),(ring(half+.009,.478,.018),.106),
                      (ring(half,.438,.018),.119),(ring(half-.011,.399,.018),.119),
                      (ring(half-.015,.361,.018),.111)]:
        for u,v in section:
            pts.append(frame(offset+sign*(u-.5)*span,y+(v-.5)*.195,depth+d))
            uv.append((u0+u*w,v0+v*h))
    for base in range(0,24,6):
        for i in range(6):
            j=(i+1)%6
            fs.append((base+i,base+j,base+j+6,base+i+6))
    fs.extend([(24,25,26,29),(29,26,27,28)])
    k.mesh('Raised painted reserve',pts,fs,'Painted inlay',uv=uv,closed=False,layer='near')
