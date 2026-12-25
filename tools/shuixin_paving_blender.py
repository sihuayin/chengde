"""Cambered stone approach, level landings, stepped entries and post feet."""
from math import cos,sin,pi
from random import Random

STONE='Photographed stone'
NEAR={'layer':'near'}
SIDES=(-1,1)


def flag(k,at,a,b,c,d,top,rng,name):
    # Sawn edges are not parallel to the worn lip. Narrow the mortar
    # bed and carry the same scanned stone over the dressed shoulders.
    key='flag'+str(rng.choice([0,0,1,2,3,4,4,5,5]))
    rotation=rng.randrange(4)
    x,y,w,h=k.REGIONS[key]
    seed=Random(round(4711*a+127*c))
    pts,uv=[],[]
    for level in range(3):
        for j,(u,v,s,t) in enumerate(((a,c,1,1),(a,d,1,-1),(b,d,-1,-1),(b,c,-1,1))):
            inset=.004+(seed.uniform(.004,.009) if level==2 else 0)
            drop=(.031,.007,0)[level]
            pts.append(at(u+s*inset,v+t*inset,top-drop))
            pu,pv=((0,0),(1,0),(1,1),(0,1))[(j+rotation)%4]
            margin=(0,.006,.016)[level]
            uv.append((x+w*(margin+pu*(1-2*margin)),y+h*(margin+pv*(1-2*margin))))
    sides=[(i+j,i+(j+1)%4,i+(j+1)%4+4,i+j+4) for i in (0,4) for j in range(4)]
    k.mesh(name,pts,sides+[(8,9,10,11)],'Grey paving',uv=uv,closed=False,**NEAR)


def walk(k):
    # Real joints run along each flag. Split the 4.7 m path into narrower
    # stones than the original three repeating, square texture swatches.
    rng=Random(1708)
    def at(x,z,y):
        return k.point(x/k.STEP,z,y)
    for row in range(k.BAYS*2):
        a,b=row*k.STEP/2,(row+1)*k.STEP/2
        centre=(a+b)/2/k.STEP
        if any(abs(centre-h['station'])*k.STEP<h['landing']-1.23 for h in k.alignment['halls']):
            continue
        cuts=[-2.36]+[i*.675+rng.uniform(-.059,.059) for i in (-2.5,-1.5,-.5,.5,1.5,2.5)]+[2.36]
        for c,d in zip(cuts,cuts[1:]):
            flag(k,at,a,b,c,d,.04+rng.uniform(-.002,.002),rng,'Walk flag')
        pts=[at(x,z,.02) for x,z in [(a,-2.36),(a,2.36),(b,2.36),(b,-2.36)]]
        k.mesh('Walk mortar',pts,[(0,1,2,3)],'Lower limestone',closed=False)
        k.photo_face('Distant walk',[at(x,z,.038) for x,z in [(a,-2.36),(a,2.36),(b,2.36),(b,-2.36)]],
                     'flag0',STONE,layer='far')


def landing(k,move,level,plan):
    w,d=plan['landing'],plan['cross'][-1]+.45
    top=plan['platform']
    run=plan['run']
    half=plan['halfStair']
    rng=Random(round(plan['station']*10))
    def at(x,z,y):
        return move(x,y,z)
    # The floor stays level even where the centre line rises. Foundation
    # skirts terminate in the existing sill without projecting into the water.
    sections=[]
    for i in range(13):
        x=(w-.034)*(i/6-1)
        sections.append([at(x,z,h) for z,h in [(-d+.04,level(x,-d)-.022),(d-.04,level(x,d)-.022),
                                               (d-.04,top-.019),(-d+.04,top-.019)]])
    k.loft('Raised gallery plinth',sections,'Lower limestone')
    rows=round(2*w/.88)
    for row in range(rows):
        a,b=w*(row*2/rows-1),w*((row+1)*2/rows-1)
        n=round(2*d/.84)
        cuts=[-d]+[-d+2*d*(i+(.18 if row%2 else -.18))/n for i in range(1,n)]+[d]
        for c,e in zip(cuts,cuts[1:]):
            flag(k,at,a,b,c,e,top,rng,'Gallery paver')
        k.photo_face('Distant gallery floor',[at(x,z,top) for x,z in [(a,-d),(a,d),(b,d),(b,-d)]],
                     'flag2',STONE,layer='far')
    # Long top stones and recessed bedding appear on all four sides.
    for end in plan['ends']:
        s=end['side']
        rise=end['rise']
        for along in (True,False):
            outer,span=(w,d) if along else (d,w)
            def edge(t,h,inset=0):
                a=s*(outer-inset)
                return at(a,t,h) if along else at(t,a,h)
            count=round(2*span/1.52)
            for j in range(count):
                a,b=span*(2*j/count-1)+.006,span*(2*(j+1)/count-1)-.006
                lip=top-rise if along else top-.128
                rings=[[edge(t,y,r) for r,y in [(.17,lip),(.014,lip),(0,lip+.013),
                                                 (0,top-.024),(.012,top-.01),(.17,top-.01)]] for t in (a,b)]
                k.loft('Edge header',rings,'Warm capstone')
                def facing(name,key,corners):
                    pts=[edge(t,h,r) for t,h,r in corners]
                    k.photo_face(name,pts if (s>0)!=along else pts[::-1],key,STONE,**NEAR)
                facing('Hand dressed plinth','arris' if j%2 else 'riser',
                       [(a,lip+.013,-.003),(b,lip+.013,-.003),(b,top-.024,-.003),(a,top-.024,-.003)])
                def low(t):
                    return (level(s*outer,t) if along else level(t,s*outer))+.033
                if max(low(a),low(b))<lip-.035:
                    facing('Recessed foundation joints','bed',
                           [(a,low(a),.028),(b,low(b),.028),(b,lip,.028),(a,lip,.028)])
        # The third rise ends at the landing. Two lower treads are split at
        # staggered joints. Outside each stair is a single sloping cheek.
        for i in (1,2):
            x=w+(i-1)*run
            h=top-i*rise
            cuts=[-half,-.064,half] if i==1 else [-half-.27,-.72,.72,half+.27]
            # Dark recessed bedding closes the staggered vertical joints.
            support=[ [at(s*u,v,y) for u,y in [(x,h-rise-.01),(x+run-.023,h-rise-.01),
                       (x+run-.023,h-.021),(x,h-.021)]] for v in (cuts[0]+.018,cuts[-1]-.018)]
            k.loft('Entry stair bedding',support,'Lower limestone')
            for l,r in zip(cuts,cuts[1:]):
                a,b=l+.006,r-.006
                # Stop the chip inside the stone. Neither the walking
                # plane nor the joint with the next tread is displaced.
                wear=Random(round(3187*a+233*b+991*h+331*s))
                depth=wear.uniform(.014,.038)
                drop=min(.021,rise*.22)
                left=wear.random()<.5
                notch=[(0,1),(.039,.73),(.076,.18),(.127,0),(b-a,0)]
                if not left:
                    notch=[(b-a-t,ch) for t,ch in reversed(notch)]
                samples=[(a+t,ch) for t,ch in notch]
                def cross(v,ch):
                    foot=min(level(s*(x+run),v)-.026,h-rise-.018)
                    return [at(s*u,v,y) for u,y in [(x,foot),(x+run-.014,foot),
                         (x+run-.014,h-rise+.012),(x+run,h-rise+.026),
                         (x+run,h-.018-drop*ch),(x+run-.016-depth*ch,h-.004),(x,h-.004)]]
                k.loft('Entry stair stone',[cross(v,ch) for v,ch in samples],'Warm capstone')
                def skin(name,key,material,points,flip):
                    u0,v0,du,dv=k.REGIONS[key]
                    pts,uv,fs=[],[],[]
                    for j,(v,ch) in enumerate(samples):
                        for z,(u,y) in enumerate(points(ch)):
                            pts.append(at(s*u,v,y))
                            if name=='Broken stair arris':
                                uv.append((u0+du*(v-a)/(b-a),v0+dv*(.82-.42*z)))
                            elif name=='Tooled riser':
                                uv.append((u0+du*(v-a)/(b-a),v0+dv*(y-h+rise-.026)/(rise-.044)))
                            else:
                                uv.append((u0+du*(v-a)/(b-a),v0+dv*(u-x)/run))
                        if j:
                            f=(2*j-2,2*j,2*j+1,2*j-1)
                            fs.append(f[::-1] if flip else f)
                    k.mesh(name,pts,fs,material,uv=uv,closed=False)
                skin('Worn entry tread','flag'+str(rng.choice([0,1,2,4])),'Grey paving',
                     lambda ch:((x,h),(x+run-.016-depth*ch,h)),s<0)
                skin('Tooled riser','riser' if i==2 else 'arris','Hewn sandstone',
                     lambda ch:((x+run+.004,h-rise+.026),(x+run+.004,h-.018-drop*ch)),s>0)
                skin('Broken stair arris','nosing','Hewn sandstone',
                     lambda ch:((x+run-.016-depth*ch,h),(x+run+.004,h-.018-drop*ch)),s<0)
        for t in SIDES:
            def shoulder(v):
                return [at(s*x,t*v,h) for x,h in [(w,top-2*rise-.008),(w+run,top-2*rise-.008),
                         (w+run,top-2*rise+.024),(w+.015,top+.002),(w,top+.002)]]
            k.loft('Entry stair cheek',[shoulder(v) for v in (half,half+.26)],'Pale capstone',bevel=.004)
            pts=[at(s*x,t*v,h) for x,h,v in [(w+.015,top+.011,half+.008),(w+.015,top+.011,half+.252),
                   (w+run,top-2*rise+.033,half+.252),(w+run,top-2*rise+.033,half+.008)]]
            k.photo_face('Sloped stone cheek',pts if s==t else pts[::-1],'cheek',STONE,**NEAR)


def shoe(k,move,u,v,h):
    # Square setting stone with clipped corners and a shallow circular neck.
    x,y,z=move(u,h,v)
    def ring(r,clip,dh):
        return [move(u+a,h+dh,v+b) for a,b in [(-r,-r+clip),(-r+clip,-r),(r-clip,-r),(r,-r+clip),
                                               (r,r-clip),(r-clip,r),(-r+clip,r),(-r,r-clip)]]
    # The stone below the timber is nearly flush in Shuixin 7. A shallow
    # square bed supports the circular fillet; the walk stays at h.
    a,b,w,d=k.REGIONS['shoe']
    def bedding(name,rings,radius):
        uv=[]
        for i,section in enumerate(rings):
            for px,_,pz in section:
                f=(.48-.014*i)/radius
                uv.append((a+w*(.5+(px-x)*f),b+d*(.5+(pz-z)*f)))
        k.loft(name,rings,'Dressed limestone',uv=uv)
    bedding('Bevelled post pad',[ring(.305,.034,-.012),ring(.305,.034,.018),
            ring(.288,.028,.032)],.42)
    neck=[[(x+r*cos(j*pi/12),y+dh,z+r*sin(j*pi/12)) for j in range(24)]
          for dh,r in ((.031,.235),(.04,.233),(.052,.211),(.064,.201),(.071,.197))]
    bedding('Shaped stone column shoe',neck,.236)
    k.cylinder('Post bedding shadow',x,z,[(y+.069,.19),(y+.081,.186)],'Dark red',24,**NEAR)
    # A small variation in photo orientation keeps adjacent posts distinct.
    key='lacquerFoot' if u*v>0 else 'lacquerWorn'
    a,b,w,d=k.REGIONS[key]
    pts,uv,faces=[],[],[]
    for j in range(24):
        angle=j*pi/12
        for dh,r,t in [(.074,.181,0),(.127,.182,.125),(.53,.18,1)]:
            pts.append((x+r*cos(angle),y+dh,z+r*sin(angle)))
            uv.append((a+w*abs((j+round(u*3+v*5))%24-12)/12,b+d*t))
        for i in (3*j,3*j+1):
            faces.append((i,i+1,(i+4)%72,(i+3)%72))
    obj=k.mesh('Weathered post foot',pts,faces,'Aged vermilion',uv=uv,closed=False)
    for f in obj.data.polygons:
        f.use_smooth=True
