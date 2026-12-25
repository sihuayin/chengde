"""Shuixin lower gallery: rubbed lacquer, board edges and openwork seat rails."""
from math import cos, sin, tau, dist

NEAR={'layer':'near'}


def post(k,x,z,foot,top,index):
    # Match the last ring on the weathered foot exactly. Mirror once
    # per revolution, staggering the grain between adjacent posts.
    a,b,w,d=k.REGIONS['vermilion'+str(index%4)]
    pts,faces,uv=[],[],[]
    for j in range(24):
        theta=tau*j/24
        v=abs((j+5*index)%24-12)/12
        for height,r,t in ((foot+.53,.18,1),(top,.155,0)):
            pts.append((x+r*cos(theta),height,z+r*sin(theta)))
            uv.append((a+w*t,b+d*v))
        i=j*2
        faces.append((i,i+1,(i+3)%48,(i+2)%48))
    obj=k.mesh('Tapered lacquered pavilion column',pts,faces,'Aged vermilion',uv=uv,closed=False)
    for f in obj.data.polygons:
        f.use_smooth=True


def collar(k,x,z,eave):
    # The gold lines stand slightly proud of the painted band. Leave the
    # band under the beam so its pattern remains legible from the aisle.
    a,b,w,d=k.REGIONS['collar']
    pts,faces,uv=[],[],[]
    for j in range(24):
        theta=tau*j/24
        for dy,v in ((-.784,0),(-.619,1)):
            pts.append((x+.174*cos(theta),eave+dy,z+.174*sin(theta)))
            uv.append((a+w*abs(j-12)/12,b+d*v))
        i=j*2
        faces.append((i,i+1,(i+3)%48,(i+2)%48))
    obj=k.mesh('Polychrome post band',pts,faces,'Jade and gilt collar',uv=uv,closed=False,**NEAR)
    for f in obj.data.polygons:
        f.use_smooth=True
    # Slender fillets at the two transitions from red ground to green.
    # Only the exposed rounded shoulder needs geometry.
    for dy in (-.745,-.658):
        profile=[(-.004,.173),(.0,.178),(.004,.173)]
        rings=[(x+r*cos(tau*j/24),eave+dy+dh,z+r*sin(tau*j/24))
               for j in range(24) for dh,r in profile]
        strips=[(i,i+1,(i+4)%72,(i+3)%72) for j in range(24) for i in (3*j,3*j+1)]
        k.mesh('Collar raised line',rings,strips,'Carved gilt edge',closed=False,**NEAR)
    for dy in (-.784,-.619):
        k.cylinder('Gilt band edging',x,z,[(eave+dy-.008,.173),(eave+dy,.178),(eave+dy+.008,.173)],
                   'Carved gilt edge',24,smooth=True,**NEAR)


def seat(k,move,floor,axis,side,depth,a,b):
    # The end-bay lattice in Shuixin 7 has four horizontal spaces.
    # Coordinates here are along the bay, across its centre and above grade.
    def at(u,v,h):
        x,z=(side*(depth+v),u) if axis else (u,side*(depth+v))
        return move(x,floor+h,z)
    # Both faces of each bar have a narrow arris. Unfold the profile
    # across the timber so vertical keys also follow the grain.
    gx,gy,gw,gh=k.REGIONS['lattice']
    def member(points,faces,coords,l,r,lo,hi,depth,vertical):
        length,half=(hi-lo,(r-l)/2) if vertical else (r-l,(hi-lo)/2)
        c=min(.0035,.3*half)
        outline=[(-half,-depth+c),(-half+c,-depth),(half-c,-depth),(half,-depth+c),
                 (half,depth-c),(half-c,depth),(-half+c,depth),(-half,depth-c)]
        base=len(points)
        span=min(1,.12+length/.98)
        offset=(1-span)*((l*17+lo*41+side*.27)%1)
        for end in range(2):
            for (t,v),q in zip(outline,(0,.10,.90,1,.97,.87,.13,.03)):
                u,z=((l+r)/2+t,hi if end else lo) if vertical else (r if end else l,(hi+lo)/2+t)
                points.append(at(u,v,z))
                coords.append((gx+gw*(offset+end*span),gy+gh*q))
        for j in range(8):
            a=base+j
            b=base+(j+1)%8
            faces.append((a,b,b+8,a+8))
        for first in (base,base+8):
            faces.append(tuple(range(first,first+8)))
    def bar(name,l,r,lo,hi,depth,vertical=False,**opts):
        pts,fs,uv=[],[],[]
        member(pts,fs,uv,l,r,lo,hi,depth,vertical)
        k.mesh(name,pts,fs,'Sage lattice',uv=uv,**opts)
    a+=.128
    b-=.128
    # A shallow bullnose catches the light. Break the top around each post
    # to meet the round shaft instead of pushing the board through its centre.
    key='seat'+str((int(a>0)+int(side>0)+int(axis))%2)
    x,y,w,h=k.REGIONS[key]
    profile=[(-.158,.45),(-.173,.457),(-.178,.468),(-.178,.525),
             (-.174,.536),(-.164,.542),(-.124,.544),(0,.545),(.124,.544),
             (.164,.542),(.174,.536),(.178,.525),(.178,.468),(.173,.457),(.158,.45)]
    pts,fs,uv=[],[],[]
    m=len(profile)
    arc=[0.]
    for start,stop in zip(profile,profile[1:]):
        arc.append(arc[-1]+dist(start,stop))
    for end in (0,1):
        for j,(v,z) in enumerate(profile):
            inset=max(0,(.178**2-v*v)**.5-.128)
            u=b-inset if end else a+inset
            pts.append(at(u,v,z))
            t=(u-a)/(b-a)
            if (a+b>0) != (side>0):
                t=1-t
            uv.append((x+w*(.5+(t-.5)*min(1,(b-a)/2.3)),y+h*arc[j]/arc[-1]))
            if j and end:
                fs.append((j-1,j,j+m,j+m-1))
    fs.extend([(m-1,0,m,2*m-1),tuple(range(m)),tuple(range(m,2*m))])
    k.mesh('Pavilion bench',pts,fs,'Burnished bench',uv=uv)
    bar('Bench rebate',a,b,.405,.45,.0765)
    bar('Bench toe',a,b,.05,.096,.037)
    bar('Recessed bench bead',a,b,.389,.407,.046,**NEAR)
    # One broad panel across each short return, repeated at approximately
    # one-metre intervals on longer benches. Leave clear air under the toe.
    n=max(1,round((b-a)/1.07))
    for i in range(n+1):
        u=a+(b-a)*i/n
        bottom=.074 if i==0 or i==n else .006
        bar('Bench stile',u-.026,u+.026,bottom,.418,.043,True)
        if i==n:continue
        left,right=u+.026,u+(b-a)/n-.026
        # Lay out the actual voids rather than drawing the pattern on glass.
        # Members are cut to the edges of their neighbours.
        span=right-left
        pts,fs,uv=[],[],[]
        def strip(l,r,lo,hi):
            member(pts,fs,uv,l,r,lo,hi,.019,hi-lo>r-l)
        def upright(f,lo,hi):
            u=left+span*f
            strip(u-.010,u+.010,lo,hi)
        for frac in (.13,.87):
            upright(frac,.096,.389)
        l,r=left+.13*span+.010,right-.13*span-.010
        for z in (.168,.242,.316):
            strip(l,r,z-.009,z+.009)
        for f in (.29,.71):
            upright(f,.177,.233)
            upright(f,.251,.307)
        upright(.49,.096,.159)
        upright(.49,.325,.389)
        for l,r in ((left,left+.13*span-.010),(right-.13*span+.010,right)):
            strip(l,r,.233,.251)
        k.mesh('Openwork seat lattice',pts,fs,'Sage lattice',uv=uv,**NEAR)
