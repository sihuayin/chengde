"""The two three-bay screens and verandas seen to either side of panorama 73."""
import math


def build_wing(kit,steps,local_frame):
    box,edge,face,mesh,flag=kit.box,kit.edge,kit.face,kit.mesh,kit.flag
    red,wood,jade,gold,ink=kit.red,kit.wood,kit.green,kit.gold,'Ink green'
    y=.493
    axes=(-5.09,-2.21,2.21,5.09)

    def screen(z,front):
        # Separate the door leaves, lattice and apron, with air between the two facades.
        for i,(l,r) in enumerate(zip(axes,axes[1:])):
            center=(l+r)/2
            count=6 if i==1 else 4
            w=r-l-.204
            sill=.0 if i==1 else .83
            if sill:
                box('Brick dado',center,y,z,w,.83,.197,'Brickwork')
                face('brick',center,y+.012,z+.101,w-.018,.74)
                box('Sill rail',center,y+.746,z,w+.02,.085,.247,wood)
            box('Door head',center,y+2.684,z,w,.088,.164,red)
            box('Head infill',center,y+2.77,z,w,.51,.121,wood)
            box('Threshold',center,y,z,w,.059,.179,wood)
            # Only the distance mesh uses a closed, reflective pane.
            box('Distant glass',center,y+1.004,z,w,1.54,.033,'Glazing',layer='far')
            # A single batched set of rails per bay leaves true openings between mullions.
            pts,faces=[],[]
            def rail(cx,cy,width,h):
                q=len(pts)
                for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                    pts.append((cx+width*a*.5,y+cy+h*b*.5,z+.035))
                faces.append((q,q+1,q+2,q+3))
            for k in range(count):
                pitch=w/count
                x=center+(k-(count-1)*.5)*pitch
                box('Apron backing',x,y+sill,z,pitch-.008,1.085-sill,.11,wood)
                box('Upper lock rail',x,y+2.464,z,pitch-.009,.221,.116,wood)
                for side in [-1,1]:
                    box('Screen stile',x+side*(pitch/2-.03),y+.98,z,.058,1.6,.112,wood)
                if not sill:
                    face('roundel',x,y+.205,z+.059,pitch-.111,.673)
                    if front:
                        for side in [-1,1]:
                            box('Raised border',x+side*(pitch/2-.044),y+.123,z+.058,.026,.867,.024,red,layer='near')
                for v in ([.151,.951,2.552] if not sill else [.951,2.552]):
                    box('Moulded rail',x,y+v-.044,z+.061,pitch-.032,.097,.032,wood,layer='near')
                    if front:
                        # Small gilt scrolls in the three horizontal rails.
                        for sign in [-1,1]:
                            chain=[(x+sign*t*pitch,y+v+h,z+.082) for t,h in
                                   [(0,0),(.05,.024),(.122,-.018),(.194,.018),(.299,0),(.238,-.019)]]
                            for p,q in zip(chain,chain[1:]):
                                edge('Gilt curl',p,q,.01,.013,gold,layer='near')
                # Linked rectangles, as seen through the front and rear sets of doors.
                a=(pitch-.118)*.5
                for j in [-1,1]:
                    rail(x+a*.5*j,1.775,.017,1.385)
                    rail(x+a*.89*j,1.775,.022,.993)
                for h in (1.192,1.315,1.634,1.905,2.225,2.358):
                    rail(x,h,a*(1.98 if h in (1.634,1.905) else 1.1),.021)
                rail(x,1.771,.021,.28)
            mesh('Pierced rectangular tracery',pts,faces,ink,layer='near')
            if i==1 and front:
                for sign in [-1,1]:
                    x=sign*.068
                    box('Escutcheon',x,y+1.104,z+.077,.064,.217,.027,gold,layer='near',bevel=.009)
                    for j in range(12):
                        def point(t):
                            a=t*math.pi/6
                            return (x+.046*math.cos(a),y+1.181+.069*math.sin(a),z+.123+.02*math.sin(a))
                        edge('Brass ring pull',point(j),point(j+1),.013,.014,gold,layer='near')
            if front and i!=1:
                box('Porch seat',center,y+.41,2.647,w,.095,.414,jade,bevel=.017)
                box('Bench skirt',center,y+.352,2.645,w,.058,.201,wood)
                kit.grille(center,y+.046,2.736,w,.301,7,ink)
                for j in range(4):
                    box('Seat leg',center+w*(j/3-.49),y,2.65,.068,.371,.17,wood)
        for x in axes:
            box('Recessed jamb',x,y,z,.217,3.37,.192,wood)

    kit.roof(0,6.28,3.86,4.159,1.684,compact=True)
    box('Lime and stone platform',0,-.281,0,11.25,.675,6.43,kit.base)
    box('Projecting coping',0,y-.122,0,11.41,.117,6.54,kit.stone,bevel=.018)
    for j in range(4):
        face('course',(j-1.5)*2.803,-.012,3.22,2.794,.372)
    for j in range(12):
        x=(j-5.5)*.932
        for row in range(8):
            flag('Floor slabs',x,(row-3.5)*.803,y,.922,.797,'paving','paving',variation=(j+row)%4)
    for side in [-1,1]:
        box('Gable wall',side*5.194,y,-.14,.239,3.217,4.31,'Brickwork')
        for j in range(3):
            kit.picture('Gable brickwork',side*math.pi/2,(j-1.5)*1.43+.14*side,
                        (j-.5)*1.43+.14*side,y+.046,y+3.14,5.319,'brick','brick')
    # Back windows are recessed from the rear eave. The room has a floor and soffit.
    screen(1.91,True)
    local_frame(0,0,math.pi,lambda:screen(2.224,False))
    for x in axes:
        kit.shaft(x,2.664,y,3.888,r=.178)
        kit.shaft(x,-2.564,y,3.847,r=.15)
        box('Deep tie',x,3.463,.023,.235,.32,5.79,wood)
        box('Post head',x,3.438,2.665,.393,.449,.404,jade)
        face('neck',x,3.463,2.871,.372,.408)
    for z in [2.666,-2.563]:
        box('Painted cross beam',0,3.436,z,10.54,.449,.29,ink)
        box('Cinnabar purlin',0,3.853,z,10.85,.135,.346,red)
    for i,(l,r) in enumerate(zip(axes,axes[1:])):
        w=r-l-.322
        x=(r+l)/2
        face('cranes' if i==1 else 'scroll',x,3.476,2.817,w,.344)
        for h in (3.174,3.414):
            box('Transom frame',x,h,2.648,w,.038,.082,red,layer='near')
        kit.grille(x,3.194,2.687,w,.234,9 if i==1 else 6,wood)
        for side in [-1,1]:
            u=x+side*(w*.5-.268)
            curve=[(0,0),(1,0),(.95,.25),(.77,.25),(.61,.44),(.37,.46),(.23,.8),(0,1)]
            pts=[(u+side*(.264-.531*a),3.179-b*.245,2.723) for a,b in curve]
            mesh('Gilt pierced corner',pts,[tuple(range(8)) if side==1 else tuple(reversed(range(8)))],
                 'bracket',uv=[kit.atlas('bracket',1-a,1-b) for a,b in curve],layer='near')
    # Small suspended shades sit inside, behind the outer pairs of mullions.
    for x in (-1.42,1.42):
        kit.round_post('Lamp stem',x,.71,[(2.709,.019),(3.72,.019)],wood,sectors=8,layer='near')
        kit.round_post('Silk shade',x,.71,[(2.23,.108),(2.33,.183),(2.69,.183),(2.79,.108)],
                       'Warm paper',sectors=8,layer='near')
        for h in (2.205,2.764):
            kit.round_post('Lamp rim',x,.71,[(h,.123),(h+.059,.123)],wood,sectors=8,layer='near')
        for j in range(8):
            a=j*math.pi/4
            box('Shade rib',x+.18*math.cos(a),2.303,.71+.18*math.sin(a),.016,.411,.016,wood,layer='near')
    steps(3.215,y,0,4.08,2,.114)


def gallery_roof(kit,run,tile='tile'):
    box,mesh,ink,wood=kit.box,kit.mesh,'Ink green',kit.wood
    box('Vermilion soffit',0,2.955,0,2*run,.146,2.7,wood)
    box('Rolled ridge',0,3.647,0,2*run,.161,.195,kit.ash)
    for s in [-1,1]:
        def at(u,t,h=0):
            return (s*run*u,3.063+.663*(.55*t+.45*t*t)+h,1.519*s*(1-t))
        # Round ridges above a continuous grey tile bed.
        count=round(2*run/.267)
        for bed in (True,False):
            pts,faces,uv=[],[],[]
            cols=2 if bed else 5
            for j in range(1 if bed else count):
                for k in range(5):
                    t=k/4
                    for i in range(cols):
                        f=2*i/(cols-1)-1
                        u=f if bed else (j*2+1+.67*f)/count-1
                        pts.append(at(u,t,0 if bed else .009+.078*math.sqrt(1-f*f)))
                        uv.append(kit.atlas('tile',.5+f*.46 if bed else .175+.067*(j%9)+.02*f,.13+t*.74))
                        if k and i:
                            m=len(pts)-cols-2
                            faces.append((m,m+1,m+1+cols,m+cols))
            mesh('Arcade tile bed' if bed else 'Arcade cover tile',pts,faces,tile,
                 uv=uv,layer='shared' if bed else 'near')
        for key in ['disc','drip']:
            pts,uv,faces=[],[],[]
            ring=([(math.cos(i*math.tau/10),math.sin(i*math.tau/10)) for i in range(10)]
                  if key=='disc' else [(-1,1),(-.77,-.28),(0,-1),(.77,-.28),(1,1)])
            for j in range(count):
                start=len(pts)
                for u,v in ring:
                    X=(2*j+1)/count-1 if key=='disc' else 2*j/count-1
                    pts.append((s*(run*X+u*(.084 if key=='disc' else .134)),
                                3.063+.082*v-(0 if key=='disc' else .078),s*1.545))
                    uv.append(kit.atlas(key,.5+.47*u,.5+.47*v))
                faces.append(tuple(range(start,len(pts))))
            mesh('Arcade '+key,pts,faces,key,uv=uv,layer='near')
        box('Edge plank',0,2.909,1.454*s,2*run,.164,.141,kit.red)
        box('Green purlin',0,2.668,s,2*run,.301,.215,ink)


def gallery(kit,length,first):
    """A covered veranda segment in its own transverse frame."""
    box,mesh,flag,edge=kit.box,kit.mesh,kit.flag,kit.edge
    dark,ink,jade,wood=kit.dark,'Ink green',kit.green,kit.wood
    r=length/2
    n=math.ceil(length/2.94)
    # At an elbow only the through segment extends over the shared corner.
    run=r+(1.176 if first else 0)
    box('Gallery foundation',0,-.27,0,2*run,.58,2.361,kit.base)
    box('Gallery coping',0,.266,0,2*run,.102,2.419,kit.stone)
    for j in range(4*n):
        for k in range(-1,2):
            flag('Strip flagstone',run*((j+.5)/(2*n)-1),k*.77,.374 if first else .38,
                 run/(2*n)-.009,.764,'path','path',variation=(j+k)%4)
    gallery_roof(kit,run)
    for s in [-1,1]:
        # Leave the end bay clear where the two gallery walks meet.
        for i in range(n+1):
            if not first and i==0:
                continue
            x=run-.176 if first and i==n else r*(i*2/n-1)
            kit.round_post('Green gallery post',x,s,[(.382,.108),(2.943,.092)],ink,sectors=10)
            kit.round_post('Arcade pad',x,s,[(.38,.16),(.476,.146)],kit.stone,sectors=10,layer='near')
        for i in range(n):
            x=r*((i+.5)*2/n-1)
            w=length/n-.192
            a=0 if s==1 else math.pi
            for name,y,h,z in [('cranes',2.689,.239,1.113),('course',-.028,.292,1.185)]:
                kit.picture('Gallery '+name,a,x-w/2,x+w/2,y,y+h,z,name,name)
            if i==(n-1 if first else 0):continue
            for level,d,col in [(.426,.087,wood),(.771,.237,jade)]:
                box('Side bench',x,level,s,w+.102,.087,d,col)
            kit.grille(x,.498,s,w,.281,round(w/.42),ink)


def curved_path(kit,layout):
    # Smoothly return to the stair axis at both ends with zero lateral slope.
    half=1.6
    start,end=half,17.39
    n=22
    def at(i,j,h):
        t=i/n
        x=start+t*(end-start)
        z=layout['cross']+layout['pathBend']*math.sin(math.pi*t)**2
        return (-x,h,z+j*.64)
    for i in range(n):
        pts=[at(u,v,.104) for u,v in [(i,-2.5),(i+1,-2.5),(i+1,2.5),(i,2.5)]]
        kit.mesh('Curved path bed',pts,[(0,1,2,3)],kit.ash)
        for j in range(-2,3):
            pts=[at(u,v,.114) for u,v in [(i+.006,j-.493),(i+.994,j-.493),(i+.994,j+.493),(i+.006,j+.493)]]
            key='path' if abs(j)==2 else 'paving'
            uv=[kit.atlas(key,u,v) for u,v in [(0,0),(1,0),(1,1),(0,1)]]
            k=(j+i)%4
            kit.mesh('Curved walk paving',pts,[(0,1,2,3)],key,uv=uv[k:]+uv[:k])
