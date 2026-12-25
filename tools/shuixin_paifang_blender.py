"""Three eaves and suspended side posts based on H2v5o68z's Shuixin 5.
The photographed inscription faces the west approach of the curved deck.
"""
from math import cos, sin, tau, pi, hypot

SCROLL=[(0,.059),(.948,.059),(.875,.433),(.799,.397),(.725,.388),(.636,.417),
        (.551,.504),(.487,.613),(.40,.632),(.354,.726),(.28,.76),(.205,.821),
        (.183,.942),(0,.942)]
NEAR = dict(layer='near')
SIGNS = (-1,1)
WOOD, RED, GREEN = 'Dark red','Red lacquer','Deep green'
GOLD, CLAY = 'Carved gilt edge','Grey clay'
ART = 'Photographed decorative paint'


def build(k):
    for index,frame in enumerate(k.alignment['gates']):
        gate(k,frame,index==0)


def gate(k,frame,inscribed):
    station=frame['station']
    x0,y0,z0 = k.point(station)
    c,s = cos(frame['angle']),sin(frame['angle'])
    # Looking along the bridge, u runs right, d back towards the viewer.
    def at(u,h,d=0):
        return (x0-s*u-c*d,y0+h,z0+c*u-s*d)

    def rail(name,u,h,d,w,b,t,mat,**opts):
        k.beam(name,[at(u-w/2,h,d),at(u+w/2,h,d)],t,b,mat,**opts)

    def turned(name,u,profile,mat,n=16,**opts):
        x,_,z=at(u,0)
        k.cylinder(name,x,z,[(y0+h,r) for h,r in profile],mat,n,smooth=True,**opts)

    def face(name,key,u,h,d,w,b,sign=1,**opts):
        corners=[at(u+sign*i*w/2,h+j*b/2,sign*d) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        k.photo_face(name,corners,key,ART,**opts)

    def fret(u,h,size):
        # Extrude the paired S scrolls and the two central leaves. Keep open
        # sky between them, including at the small side lights.
        pts,faces=[],[]
        def branch(path,t):
            base=len(pts)
            for i,(x,y) in enumerate(path):
                l,r=path[max(0,i-1)],path[min(i+1,len(path)-1)]
                dx,dy=r[0]-l[0],r[1]-l[1]
                m=t/hypot(dx,dy)
                for b,v in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                    pts.append(at(u+size*(x-dy*m*b),h+size*(y+dx*m*b),v*.035))
                if i:
                    for j in range(4):
                        a=base+4*(i-1)+j
                        b=base+4*(i-1)+(j+1)%4
                        faces.append((a,b,b+4,a+4))
            n=len(pts)
            faces.extend([(base,base+3,base+2,base+1),(n-4,n-3,n-2,n-1)])
        for sign in SIGNS:
            for v in SIGNS:
                branch([(sign*x,v*y) for x,y in [(0,.095),(.18,.061),(.296,.114),(.327,.238),
                         (.266,.304),(.176,.286),(.163,.221),(.198,.18)]],.043)
                branch([(sign*x,v*y) for x,y in [(.24,.315),(.358,.37),(.4,.4)]],.036)
            branch([(0,sign*.095),(.074,sign*.24),(0,sign*.385),(-.074,sign*.24),(0,sign*.095)],.037)
        k.mesh('Openwork lotus scroll',pts,faces,'Pierced chestnut',**NEAR)
        for v in SIGNS:
            rail('Pierced light edging',u,h+v*.42*size,0,size,.16*size,.148,GREEN)
            rail('Pierced light stile',u+v*.455*size,h,0,.105*size,.84*size,.148,GREEN)
        rail('Gilt flower knot',u,h,0,size*.18,size*.14,.094,GOLD,bevel=.009,**NEAR)

    def knee(root,h,width,height,sign):
        # Follow the contour inside the carved edge to exclude the sky from
        # the photographic sample. The same carved return faces the lake.
        shape=SCROLL
        ends=[[at(root+sign*x*width,h-v*height,d) for x,v in shape] for d in (-.082,.082)]
        k.loft('Cloud knee',ends,WOOD,**NEAR)
        x,y,w,b=k.REGIONS['scroll']
        for f in SIGNS:
            p=[at(root+sign*u*width,h-v*height,f*.087) for u,v in shape]
            order=list(range(len(p)))
            if sign==f:order.reverse()
            k.mesh('Carved cloud return',p,[tuple(order)],ART,uv=[(x+u*w,y+(1-v)*b) for u,v in shape],
                   closed=False,**NEAR)

    def tie(u,h,w,b,key):
        rail('Painted saddle beam',u,h,0,w,b,.309,'Ochre wood',bevel=.012)
        for f in SIGNS:
            face('Painted reserve',key,u,h,.159,w-.012,b-.01,f)
            for v in SIGNS:
                rail('Amber bead',u,h+v*(b/2-.005),f*.159,w,.018,.021,WOOD,**NEAR)
                for j in (-1,0,1):
                    x=u+v*(w*.5-.091)
                    pt=at(x,h+j*b*.26,.17*f)
                    k.block('Stud',pt[0],pt[1]-.016,pt[2],.026,.032,.028,GOLD,bevel=.006,**NEAR)

    for side in SIGNS:
        u=side*frame['halfSpan']
        # Match the sloping flags individually; column tops stay level.
        foot=k.point(station-s*u/k.STEP)[1]-y0
        for height,b,w,t,material in ((.091,.26,frame['footWidth'],frame['footDepth'],'Pier coping'),(.474,.52,.765,.78,'Pale capstone'),
                                      (.554,.077,.78,.794,WOOD),(.751,.089,.796,.81,'Warm capstone'),
                                      (.895,.221,.747,.756,'Pale capstone'),(1.047,.119,.778,.787,'Warm capstone')):
            rail('Lotus plinth',u,foot+height,0,w,b,t,material,bevel=.016)
        for f in SIGNS:
            face('Stone lotus band','stoneBand',u,foot+.806,.409,.723,.212,f,**NEAR)
            for j in range(9):
                rail('Fluted bolster',u+(j-4)*.078,foot+.96,f*.384,.066,.131,.034,'Pale capstone',
                     bevel=.011,**NEAR)
        turned('Paifang lacquer column',u,[(foot+1.079,.179),(1.32,.175),(5.99,.145),(6.695,.144)],RED,24)
        turned('Suspended post',side*3.53,[(2.94,.114),(3.22,.121),(5.96,.104)],RED)
        turned('Lotus drop',side*3.53,[(2.75,.021),(2.794,.094),(2.885,.14),(2.97,.133),
                (3.004,.154),(3.053,.153),(3.078,.116)],'Ochre wood')
        for j in range(10):
            a=j*tau/10
            p=[at(side*3.53+r*cos(a),y,r*sin(a)) for y,r in ((2.764,.027),(2.84,.128),(2.932,.138),(3,.141))]
            k.beam('Gadrooned petal',p,.039,.029,GOLD,**NEAR)
        for x,h,r in ((u,6.296,.143),(side*3.53,5.533,.109)):
            # The tips of all four posts stand proud of the curved ridges.
            h+=.354
            turned('Dressed cloud post cap',x,[(h,r),(h+.448,r),(h+.491,r*1.04),
                    (h+.531,r),(h+.55,.87*r)],'Warm capstone')
            for f in SIGNS:
                face('Incised post detail','capBand',x,h+.31,r+.002,r*1.23,.134,f,**NEAR)
            for v in (.183,.433,.475):
                turned('Stone carved ring',x,[(h+v,r*1.035),(h+v+.016,r*1.035)],'Pier coping',**NEAR)
        tie(side*2.73,4.045,1.59,.272,'shortTie')
        tie(side*2.73,3.49,1.59,.221,'shortTie')
        for j in (-1,0,1):
            fret(side*(2.73+.466*j),3.751,.359)
        for v in SIGNS:
            rail('Side light divider',side*2.73+.233*v,3.754,0,.104,.368,.161,'Ochre wood')
        knee(side*3.45,3.408,.748,.368,-side)
        knee(side*2.01,3.408,.748,.368,side)
        knee(side*1.785,3.939,.964,.423,-side)
        fret(side*1.287,4.413,.447)
        rail('Tablet shoulder',side*1.639,4.414,0,.269,.454,.172,'Ochre wood')
        rail('Tablet cheek',side*1.004,4.414,0,.116,.454,.172,'Ochre wood')
    tie(0,4.069,3.61,.29,'greenTie')
    tie(0,4.756,3.61,.281,'goldTie')
    rail('Inscribed tablet',0,4.412,0,1.909,.441,.19,'Ochre wood',bevel=.012)
    if inscribed:
        face('Original calligraphy','tablet',0,4.412,.099,1.841,.413)
    else:
        face('Plain timber panel','timber',0,4.412,.099,1.841,.413)
    # No verified reverse inscription. Fill with plain timber, never mirror text.
    face('Reverse timber panel','timber',0,4.412,.099,1.841,.413,-1)
    for f in SIGNS:
        for v in SIGNS:
            rail('Tablet gilt rim',0,4.412+v*.209,f*.103,1.874,.016,.018,GOLD,**NEAR)
            rail('Tablet gilt corner',v*.927,4.412,f*.103,.018,.423,.018,GOLD,**NEAR)

    def roof(u,h,w,depth,rise,n):
        span=w*2/n
        def slope(x,t,f,lift=0):
            return at(u+x*w,h+rise*(.52*t+.48*t*t+.06*t**3*(1-t**16))+.107*x**8+lift,depth*f*(1-t))
        for f in SIGNS:
            # Profiled bargeboards close each gable between the suspended
            # column and the roof edge. Step the bottom up towards the eave.
            for side in SIGNS:
                outline=[(0,-.115),(.25,-.114),(.5,-.114),(.75,-.114),(1,-.114),
                         (1,-rise-.93),(.63,-.908),(.58,-.813),(.42,-.739),
                         (.39,-.633),(.23,-.551),(.22,-.489),(.095,-.414),(0,-.326)]
                rings=[[slope(side*(1-off/w),t,f,b) for t,b in outline] for off in (.018,.116)]
                k.loft('Stepped vermilion gable',rings,RED)
            edge=[slope(j/12,0,f,-.091) for j in range(-12,13)]
            k.beam('Cinnabar fascia',edge,.114,.169,RED)
            for t0,t1 in ((0,.5),(.5,1)):
                for j in range(8):
                    x=j*.25-1
                    k.loft('Swept roof board',[[slope(v,t,f,b) for t,b in
                        [(t0,-.116),(t1,-.116),(t1,0),(t0,0)]] for v in (x,x+.25)],'Sooted soffit')
            for detailed in (True,False):
                pts,fs,uv=[],[],[]
                cols,rows=(6*n,10) if detailed else (n,4)
                for j in range(rows+1):
                    t=j/rows
                    for i in range(cols+1):
                        wave=max(0,cos(tau*(i*n/cols-.5)))**.56 if detailed else .28
                        y=.018+.079*wave+(.009 if j%2==0 else 0)
                        pts.append(slope(i*2/cols-1,t,f,y))
                        uv.append((i*n/cols,t*3))
                        if i and j:
                            q=len(pts)-cols-3
                            quad=(q,q+1,q+cols+2,q+cols+1)
                            fs.append(quad if f==1 else quad[::-1])
                k.mesh('Grey pan and cover tiles',pts,fs,'Pavilion barrel tile',closed=False,uv=uv,
                       layer='near' if detailed else 'far')
            for j in range(n):
                x=(j+.5)*2/n-1
                _,y,_=slope(x,0,f)
                y-=y0
                mid=u+x*w
                # Round tile ends, hanging V drip and squared painted rafters.
                shape=[(cos(tau*m/12),sin(tau*m/12)) for m in range(12)]
                rings=[[at(mid+r*a,y+.025+r*b,f*(depth+d)) for a,b in shape]
                       for r,d in ((.079,-.053),(.087,.083),(.076,.095))]
                k.loft('Paifang tile collar',rings,CLAY,**NEAR)
                a,b,r,t=k.REGIONS['roundTile']
                order=tuple(range(12))
                k.mesh('Stamped circular tile', [at(mid+.074*i,y+.025+.074*v,f*(depth+.098)) for i,v in shape],
                       [order if f>0 else order[::-1]],ART,closed=False,
                       uv=[(a+r*(.5+.409*i),b+t*(.5+.41*v)) for i,v in shape],**NEAR)
                if j:
                    k.loft('V shaped drip',[[at(mid-span*.5+span*i,y+v,f*(depth+d)) for i,v in
                           [(-.46,.015),(-.34,-.04),(0,-.087),(.34,-.04),(.46,.015)]] for d in (-.078,.069)],
                           'Fired clay variation',**NEAR)
                k.beam('Square gilt rafter',[at(mid,y-.18,f*(depth+.049)),slope(x,.68,f,-.25)],.083,.089,WOOD,**NEAR)
                face('Floral square end','capBand',mid,y-.18,depth+.053,.084,.087,f,**NEAR)
            for side in SIGNS:
                for dy,width in ((.064,.135),(.152,.104),(.22,.08)):
                    k.beam('Layered gable coping',[slope(side,j/8,f,dy+.125*(1-j/8)**4) for j in range(9)],
                           width,.087,'Ridge terracotta',**NEAR)
        k.beam('Rolled ridge cap',[slope(i/8,1,1,.117) for i in range(-8,9)],.181,.136,CLAY,bevel=.021)
        for j in range(4 if n>10 else 2):
            offset=(j/(3 if n>10 else 1)-.5)*w*1.55
            for step in range(3):
                b=h-.604+step*.144
                rail('Bracket bearing',u+offset,b,0,.171,.151,depth*(.88+.39*step),GREEN if step!=1 else 'Teal framing')
                for f in SIGNS:
                    face('Bracket end paint','paintedBracket',u+offset,b,depth*(.44+.195*step)+.004,.147,.113,f,**NEAR)
        rail('Upper frame',u,h-.68,0,w*1.98,.212,.276,WOOD)
        for f in SIGNS:
            face('Upper cloud painting','shortTie',u,h-.68,.143,w*1.955,.18,f,**NEAR)
        rail('Inner architrave',u,h-.863,0,w*1.92,.156,.196,GREEN)
        for side in SIGNS:
            rail('Arch support',u+side*(w*.82-.055),h-.998,0,.103,.331,.172,WOOD)
            for f in SIGNS:
                face('Embellished shoulder','paintedBracket',u+side*(w*.82-.055),h-.99,.09,.094,.306,f,**NEAR)
        # Hide the straight cut below the top row of arms.
        for f in SIGNS:
            rail('Underside shadow',u,h-.785,.126*f,w*1.73,.028,.044,WOOD,**NEAR)
        for j in range(3 if n>10 else 1):
            half=w*.82/(3 if n>10 else 1)
            center=u-w*.82+half*(2*j+1)
            path=[at(center+half*i/10,h-1.126+.15*cos(pi*i/20)**4) for i in range(-10,11)]
            k.beam('Curved cloud arch',path,.14,.109,GREEN,**NEAR)
            for f in SIGNS:
                k.beam('Cloud arch trim',[(x-f*.074*c,y-.024,z-f*.074*s) for x,y,z in path],.017,.019,GOLD,**NEAR)
    roof(0,6.063,1.886,.936,.424,17)
    for v in SIGNS:
        roof(2.73*v,5.322,.801,.707,.31,8)
