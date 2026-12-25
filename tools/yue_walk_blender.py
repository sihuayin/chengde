"""Moon Island garden walk. Build in local metres before the island rotation."""
from math import pi, sin, cos
from random import Random

near={'layer':'near'}
sides=(-1,1)


def paving(k,a,b,*,height=.24,slope=-.0073,half_width=1.622):
    """Three staggered lanes and a basket-weave border, following panorama 72."""
    rng=Random(7142)
    groups={}
    scale=half_width/1.622
    def level(z):
        return height+slope*(z-a)
    # The normal of the visible surface points up. Lower the bevel into the
    # continuous mortar bed so the pitch of the ramp never opens up a gap.
    k.edge('Stone dust bed',(0,level(a)-.009,a),(0,level(b)-.009,b),2*half_width+.002,.21,'Mortar grey')
    def slab(x,z,w,d,finish,layer='near'):
        x,w=x*scale,w*scale
        pts,faces,uv=groups.setdefault((layer,finish),([],[],[]))
        key='slate' if finish.startswith('Slate') else finish
        base=len(pts)
        f=rng.uniform(.63,.96)
        cx,cz=rng.uniform(f/2,1-f/2),rng.uniform(f/2,1-f/2)
        sx,sz=rng.choice(sides),rng.choice(sides)
        turn=rng.random()<.5 and .85<w/d<1.15
        for inset,dy in ([(.006,0),(.003,-.01)] if layer=='near' else [(0,0)]):
            for i,j in [(-1,1),(1,1),(1,-1),(-1,-1)]:
                u,v=i*(w*.5-inset),j*(d*.5-inset)
                pts.append((x+u,level(z+v)+dy,z+v))
                du,dv=(v/d,u/w) if turn else (u/w,v/d)
                uv.append(k.atlas(key,cx+sx*f*du,cz+sz*f*dv))
        faces.append(tuple(base+i for i in range(4)))
        if layer=='near':
            for i in range(4):
                j=(i+1)%4
                faces.append((base+j,base+i,base+i+4,base+j+4))
    length=b-a
    count=round(length/.56)
    step=length/count
    for lane in (-1,0,1):
        cuts=[a]+[a+(j+(.5 if not lane else 0))*step for j in range(0 if not lane else 1,count)]+[b]
        for j,(lo,hi) in enumerate(zip(cuts,cuts[1:])):
            slab(lane*.56,(lo+hi)/2,.56,hi-lo,rng.choice(['slate','Slate sun','slate','Slate shadow','path']))
    for s in sides:
        for j in range(count):
            for x,w in [(.914,.148),(1.548,.148)]:
                slab(s*x,a+(j+.5)*step,w,step,'path')
        # Two laid flat beside a turned brick, alternating across the width.
        n=round(length/.324)
        h=length/n
        for j in range(n):
            z=a+(j+.5)*h
            sign=1 if j%2 else -1
            slab(s*(1.231+sign*.162),z,.162,h,'path')
            for side in sides:
                slab(s*(1.231-sign*.081),z+side*h/4,.324,h/2,'Slate sun')
    for j in range(12):
        z=a+(j+.5)*length/12
        slab(0,z,1.68,length/12,'slate','far')
        for s in sides:slab(s*1.231,z,.782,length/12,'path','far')
    for (layer,finish),(pts,faces,uv) in groups.items():
        k.mesh('Dressed garden stones',pts,faces,finish,layer=layer,uv=uv)


def rails(k,name,x,y,z,width,height,finish,seat=False):
    """Batch the open rails per bay. Tongued ends meet the framing timbers."""
    pts,faces=[],[]
    def strip(u,v,w,h):
        i=len(pts)
        pts.extend((x+u+a*w/2,y+v+b*h/2,z+offset) for offset in [-.025,.025]
                   for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)])
        # The two end faces are buried in the rail joints.
        walls=[(0,1,5,4),(2,3,7,6)] if w>h else [(1,2,6,5),(3,0,4,7)]
        for face in [(3,2,1,0),(4,5,6,7),*walls]:
            faces.append(tuple(i+j for j in face))
    H=height
    n=max(2,round(width/(.55 if seat else .72)))
    pitch=width/n
    for v in ((H*.48,) if seat else (.21*H,.79*H)):
        strip(0,v,width,.024)
    for j in range(n):
        u=pitch*(j+.5-n/2)
        strip(u-pitch*.5,H*.5,.028,H)
        if seat:
            for side in sides:
                strip(u+side*pitch*.22,H*.5,.023,H)
                strip(u+side*pitch*.36,H*.25,.28*pitch,.025)
            strip(u,.744*H,.44*pitch,.025)
        else:
            for side in sides:
                strip(u+side*pitch*.385,H*.5,.026,H*.59)
                strip(u+side*pitch*.266,H*.5,.238*pitch,.019)
    strip(width*.5,H*.5,.028,H)
    k.mesh(name,pts,faces,finish,**near)


def pendant(k,x,z):
    """Compact octagonal lantern at the tie, kept above the pedestrian route."""
    def collar(name,profile,material):
        k.round_post(name,x,z,profile,material,sectors=8,**near)
    collar('Shade',[(2.488,.113),(2.715,.113)],'Warm paper')
    collar('Foot',[(2.437,.043),(2.462,.13),(2.496,.13)],k.wood)
    collar('Lamp boss',[(2.408,.016),(2.424,.032),(2.449,.023)],k.gold)
    collar('Lamp fringe',[(2.338,.022),(2.402,.01),(2.417,.015)],'Ochre')
    collar('Crown',[(2.707,.137),(2.745,.137),(2.796,.066),(2.841,.042)],k.wood)
    for h in [2.471,2.72]:
        collar('Brass bead',[(h,.134),(h+.009,.134)],k.gold)
    for j in range(8):
        a=j*pi/4
        k.box('Lamp rib',x+.114*cos(a),2.491,z+.114*sin(a),.014,.22,.014,k.wood,angle=-a,**near)


def beam_and_seat(k,u,s,width,floor,opening):
    a=0 if s>0 else pi
    for face in sides:
        # Paint both sides of the beam. Leave a thin green rebate around
        # each central tendril, with a short return panel either side.
        angle=a if face>0 else a+pi
        x=s*face*u
        v=face+.111
        half=width*.345
        k.picture('Gilded tendril',angle,x-half,x+half,2.726,2.901,v,'tendril','tendril')
        for end in sides:
            mid=x+end*width*.4225
            k.picture('Flanking blossom',angle,mid-width*.069,mid+width*.069,2.72,2.907,
                      v,'floral','floral',**near)
    k.box('Lintel edge',u,2.677,s,width,.029,.231,k.green,**near)
    for sign in sides:
        # Pierced corner braces at the ends of the transom. An inner opening
        # follows the scalloped edge so both faces read from the courtyard.
        outer=[(0,0),(.39,0),(.352,.06),(.246,.078),(.212,.119),(.143,.118),
               (.089,.195),(.041,.221),(0,.225)]
        inner=[(.048+.61*r,.028+.57*t) for r,t in outer]
        points=[(u+sign*(width*.5-r),2.414-t,s+z)
                for z in [-.029,.029] for shape in [outer,inner] for r,t in shape]
        faces=[]
        n=len(outer)
        for j in range(n):
            i=(j+1)%n
            faces.extend([(j,i,n+i,n+j),(j+2*n,j+3*n,i+3*n,i+2*n),
                          (j,j+2*n,i+2*n,i),(j+n,i+n,i+3*n,j+3*n)])
        k.mesh('Open cloud knee',points,faces,k.wood,solid=True,**near)
    k.box('Transom sill',u,2.404,s,width,.044,.083,k.wood,**near)
    rails(k,'Linked transom',u,2.447,s,width,.228,k.wood)
    k.picture('Arcade masonry',a,s*u-width/2,s*u+width/2,-.034,floor-.054,1.239,'course','course')
    if opening:return
    k.box('Bench seat',u,floor+.428,s,width+.17,.102,.366,k.green,bevel=.014)
    k.box('Bench apron',u,floor+.373,s,width+.089,.064,.18,k.wood,**near)
    k.box('Seat rail',u,floor+.051,s,width+.087,.066,.116,k.wood)
    rails(k,'Pierced seat panel',u,floor+.11,s,width,.273,'Lacquer grille',True)
    for side in sides:
        k.box('Plank seam',u,floor+.529,s+side*.066,width+.132,.002,.006,'Ink green',**near)
        foot=u+side*width*.294
        k.box('Bench foot',foot,floor,s,.071,.43,.173,k.wood,**near)
        k.box('Foot shadow',foot,floor+.001,s,.123,.006,.232,'Mortar grey',**near)
        k.box('Foot block',foot,floor+.013,s,.111,.047,.21,k.red,**near)
        k.box('Beaded apron',u,floor+.403,s+.097*side,width,.016,.021,k.green,**near)


def ceiling(k,positions,floor):
    for side in sides:
        k.box('Soffit stringer',(positions[0]+positions[-1])/2,2.893,side*.65,
              positions[-1]-positions[0],.067,.07,k.green,**near)
    for p,q in zip(positions,positions[1:]):
        width=q-p
        count=max(3,round(width/.41))
        for j in range(1,count):
            k.box('Exposed joist',p+j*width/count,2.911,0,.065,.064,1.809,k.red,**near)
        for s in sides:
            k.box('Rafter fascia',(p+q)/2,2.898,s*1.314,width,.059,.085,k.green,**near)
    for u in positions:
        for s in sides:
            k.picture('Inner collar',pi if s>0 else 0,-s*u-.121,-s*u+.121,2.634,2.925,
                      -.866,'neck','neck',**near)
            k.round_post('Column foot bead',u,s,[(floor+.11,.124),(floor+.15,.129),(floor+.169,.121)],k.wood,sectors=12,**near)
        k.box('Crossbeam arris',u,2.816,0,.151,.026,1.85,k.green,**near)
        for sign in sides:
            k.picture('Crossbeam scroll',sign*pi/2,-.841,.841,2.849,2.966,sign*u+.075,'floral','floral',**near)
