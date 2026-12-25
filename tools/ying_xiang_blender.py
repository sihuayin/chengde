"""Near joinery for the two companion wings around Hushan Yanhua.

The central screens follow the stepped fret and inset panels visible at
the edges of Chengde Mountain Resort 30. The carved pine is an adaptation
from the furnishing in photo 28. Dimensions are visual estimates in metres.
"""
from math import pi

NEAR = dict(layer='near')
SIDES = (-1, 1)


def lattice(k,x,y,z,w,h,door):
    """Build the front light in relief, with the small knuckles set forward."""
    pts,faces=[],[]
    def bar(u,v,a,b,size=.018):
        left,right=sorted((u*w,a*w))
        low,high=sorted((v*h,b*h))
        if u==a:
            left-=size/2
            right+=size/2
        else:
            low-=size/2
            high+=size/2
        i=len(pts)
        for t in (-.016,.016):
            pts.extend((x+X,y+Y,z+t) for X,Y in [(left,low),(right,low),(right,high),(left,high)])
        # The two cut ends disappear into the next rail.
        for f in [(0,3,2,1),(4,5,6,7)]+([(1,2,6,5),(3,0,4,7)] if u==a else [(0,1,5,4),(2,3,7,6)]):
            faces.append(tuple(i+j for j in f))
    for s in SIDES:
        for u in (.477,.286,.095):
            bar(s*u,.088,s*u,.912)
        for v in (.091,.908):
            bar(s*.286,v,s*.286,0 if v<.5 else 1)
        for v in (.091,.909,.461,.539):
            bar(0,v,s*.506,v,.022)
        for v,d in ((.091,1),(.461,-1),(.539,1),(.909,-1)):
            # Interlocking key pattern, mirrored about the centre rail.
            for u,a in ((0,.19),(.19,.382),(.382,.488)):
                bar(s*u,v+.061*d,s*a,v+.061*d)
                if u:bar(s*u,v,s*u,v+.061*d)
    if not door:
        for u in (-.382,0,.382):
            bar(u,.461,u,.539)
    k.mesh('Stepped wing lattice',pts,faces,'Rear lattice',**NEAR)
    if door:
        for u in (-.286,0,.286):
            k.box('Pierced panel key',x+u*w,y+.461*h,z,.019,h*.078,.038,k.green,**NEAR)
        for s in SIDES:
            for v in (.152,.848):
                k.box('Brass lattice pin',x+s*.286*w,y+v*h-.014,z+.02,.026,.028,.009,k.gold,**NEAR)


def panel(k,x,y,z,pitch,index):
    """Rebated pine diptych, low-relief angular scrolls and two plain leaves."""
    w=pitch-.096
    y+=.143
    k.face('giltPanel',x,y,z+.067,w,.749,layer='far')
    if index in (0,5):
        k.face('giltPanel',x,y,z+.067,w,.749,**NEAR)
    elif index in (2,3):
        # Let each tree lean toward its partner. UV cut remains inside the
        # inset, with a narrow dark reveal between image and raised trim.
        k.box('Pine backing',x,y+.022,z+.067,w-.052,.705,.018,k.wood,**NEAR)
        l,r=(0,1) if index==3 else (1,0)
        k.picture('Pine and rock relief',0,x-.177,x+.177,y+.057,y+.692,z+.085,
                  'pine','pine',uv=[(l,0),(r,0),(r,1),(l,1)],**NEAR)
        for s in SIDES:
            k.box('Recess stile',x+s*.199,y+.038,z+.087,.04,.674,.037,'Chestnut',bevel=.005,**NEAR)
            k.box('Inner gold edge',x+s*.18,y+.05,z+.106,.007,.649,.008,k.gold,**NEAR)
            v=y+.375+s*.326
            k.box('Recess rail',x,v-.01,z+.087,.366,.02,.038,'Chestnut',**NEAR)
            k.box('Inner gold rail',x,v-.004,z+.109,.363,.008,.008,k.gold,**NEAR)
    else:
        # The outline steps back into itself at the lower corners.
        outline=[(0,.66),(.045,.66),(.045,.598),(.144,.598),(.144,.49),
                 (.089,.49),(.089,.542),(.044,.542),(.044,.40),(.175,.4),
                 (.175,.269),(.109,.269),(.109,.353),(.064,.353),(.064,.229),
                 (.19,.229),(.19,.102),(.049,.102),(.049,.172),(0,.172)]
        pts,faces=[],[]
        for s in SIDES:
            for (a,b),(c,d) in zip(outline,outline[1:]):
                left,right=sorted((s*a,s*c))
                low,high=sorted((b,d))
                n=len(pts)
                for t in (.059,.078):
                    for u,v in [(left-.008,low-.008),(right+.008,low-.008),
                                (right+.008,high+.008),(left-.008,high+.008)]:
                        pts.append((x+u,y+v,z+t))
                for f in [(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
                    faces.append(tuple(n+i for i in f))
        k.mesh('Stepped door scroll',pts,faces,'Chestnut',**NEAR)
        k.box('Central gilt stud',x,y+.383,z+.079,.034,.034,.018,k.gold,bevel=.005,**NEAR)
    for s in SIDES:
        k.box('Outer moulding',x+s*(w/2-.014),y,z+.074,.026,.749,.029,k.red,bevel=.006,**NEAR)
        k.box('Brass stile',x+s*(w/2-.031),y+.026,z+.082,.007,.697,.009,'Ochre',**NEAR)
        k.box('Brass rail',x,y+.374+s*.344,z+.082,w-.058,.008,.009,'Ochre',**NEAR)


def jamb(k,x,y,z,w):
    # Pick individual courses from the straight middle of the Wenjin brick
    # photograph. Leave the underlying wall visible in the recessed joints.
    pts,faces,uv=[],[],[]
    for row in range(6):
        offset=.5*(row%2)
        for col in range(8+row%2):
            a,b=max(0,col-offset),min(8,col+1-offset)
            left=x+w*(a/8-.5)+.003
            right=x+w*(b/8-.5)-.003
            bottom=y+.004+.115*row
            depth=z+.126+.001*((3*col+row)%4)
            i=len(pts)
            pts.extend([(left,bottom,depth),(right,bottom,depth),
                        (right,bottom+.109,depth),(left,bottom+.109,depth)])
            faces.append((i,i+1,i+2,i+3))
            u=.06+.04*((row*3+col*7)%6)
            v=.31+.036*((row*5+col*3)%10)
            if (col+row)%2:
                u=1-u
            for du,dv in ((0,0),(1,0),(1,1),(0,1)):
                uv.append(k.atlas('brick',u+du*(b-a)*(.70 if u<.5 else -.70),v+.029*dv))
    k.mesh('Staggered blue brick',pts,faces,'brick',uv=uv,**NEAR)
    # Sill returns with a narrow shadow gap above the brickwork.
    k.box('Sill drip',x,y+.694,z+.132,w,.052,.102,k.wood,bevel=.009,**NEAR)
    k.box('Sill bead',x,y+.754,z+.142,w,.022,.053,'Chestnut',**NEAR)
    for j in range(4):
        u=x+w*((j+.5)/4-.5)
        k.face('wave',u,y+.858,z+.071,w/4-.113,.116,**NEAR)
        for v in (.844,.983):
            k.box('Window waist moulding',u,y+v,z+.065,w/4-.081,.017,.034,k.red,**NEAR)


def architrave(k,x,w,central):
    """Set a painted centre between the ends of the original blue architrave."""
    angle=pi
    k.picture('Rear face of wing tie',angle,-x-w/2,-x+w/2,3.369,3.776,
              -3.011,'cranes','cranes',**NEAR)
    for dy in (3.536,3.807):
        k.box('Wing beam rim',x,dy,3.364,w,.018,.023,'Ochre',**NEAR)
    mid=.431 if central else .329
    k.box('Painted reserve',x,3.556,3.364,2*mid+.052,.245,.029,'Lapis',**NEAR)
    if central:
        k.face('rosette',x,3.565,3.387,mid*2,.224,**NEAR)
    else:
        k.picture('Blossom reserve',0,x-mid,x+mid,3.565,3.789,3.387,'spray','spray',
                  uv=[(0,1),(0,0),(1,0),(1,1)],**NEAR)
    for s in SIDES:
        k.box('Wing beam clasp',x+s*(mid+.014),3.551,3.386,.024,.25,.017,k.gold,**NEAR)
        inner,outer=mid+.031,w*.5-.053
        k.face('tendril',x+s*(inner+outer)/2,3.562,3.371,outer-inner,.227,**NEAR)


def rafter_row(k,at,count):
    """Give each painted square end a shaft reaching into the roof bed."""
    pts,faces=[],[]
    for i in range(count):
        u=(2*i+1)/count-1
        start=len(pts)
        for t,offset in ((0,-.182),(.236,-.36)):
            x,y,z=at(u,t,offset)
            if not t:z+=.104
            for dx,dy in ((-.061,-.054),(.061,-.054),(.061,.054),(-.061,.054)):
                pts.append((x+dx,y+dy,z))
        for j in range(4):
            a,b=start+j,start+(j+1)%4
            faces.append((a,b,b+4,a+4))
    k.mesh('Square flying rafters',pts,faces,'Ink green',**NEAR)
