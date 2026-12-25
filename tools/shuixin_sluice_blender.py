"""Stone lintels, low parapets and gated channels of the Shuixin crossing.

The long gallery stands on the central group. The exact pier spacing and
timber shutter details are estimates fitted to the existing curved walk.
"""
from shuixin_supports_blender import dressed, shutter
from math import ceil
from random import Random

NEAR = dict(layer='near')
SIDES = (-1,1)
FACE = 'Photographed wall stone'
SILL = 'Hewn sandstone'


def build(k):
    rng=Random(1708)
    step=k.STEP
    half=k.BAYS*step/2
    bed=2.15-k.OY
    def point(x,z=0,up=0):
        return k.point((x+half)/step,z,up)
    def lake(x):
        return 3.12-.00265*(point(x)[2]+k.OZ)-k.OY
    def deck(x):
        return point(x)[1]
    def at(x,z,y):
        return x,y,point(x,z)[2]
    def run(a,b):
        # Subdivide the structural core along the curve, including the ends.
        n=ceil((b-a)/.64)
        return [a+(b-a)*i/n for i in range(n+1)]
    def solid(name,a,b,z0,z1,lo,hi,material,**opts):
        rings=[[at(x,z,y(x)) for z,y in ((z0,lo),(z1,lo),(z1,hi),(z0,hi))] for x in run(a,b)]
        k.loft(name,rings,material,**opts)

    def ashlar(name,a,b,place,lo,hi,key,finish,**opts):
        # Wrap the scanned face over the bevels. The water mark stays up
        # on both banks, even where the wall turns into the channel.
        wear=Random(round(127*a+441*b+1751*hi(a)))
        inset=min(.022,(b-a)*.05)
        u,v,w,h=k.REGIONS[key]
        start=wear.uniform(.015,.19) if key=='tide' else 0
        span=1-start-wear.uniform(.0,.11) if key=='tide' else 1
        flip=wear.choice((True,False))
        rings,uv=[],[]
        for x,recess in ((a,.018),(a+inset,0),(b-inset,0),(b,.018)):
            bot,cap=lo(x),hi(x)
            bevel=wear.uniform(.009,.023)
            lip=wear.uniform(.009,.021)
            # A hidden return overlaps the core; the exposed corners are
            # independently worn without a separate floating photo plane.
            profile=((.21,bot,.0),(recess+lip,bot,.024),(recess,bot+lip,.05),
                     (recess,cap-bevel,.95),(recess+bevel,cap,.976),(.21,cap,1.))
            rings.append([place(x,t,y) for t,y,_ in profile])
            q=(x-a)/(b-a)
            sample=start+span*(1-q if flip else q)
            for t,y,z in profile:
                uv.append((u+w*(sample*(1-.66*t)+.33*t),v+h*z))
        k.loft(name,rings,finish,uv=uv,**opts)

    def stone(name,a,b,side,reach,lo,hi,key,finish=FACE,**opts):
        ashlar(name,a,b,lambda x,t,y:at(x,side*(reach-t),y),lo,hi,key,finish,**opts)

    openings=[(x-.5*w,x+.5*w) for x,w in k.alignment['sluices']]
    ends=[-half]+[b for a,b in openings]
    starts=[a for a,b in openings]+[half]
    def lintel(x):
        return deck(x)-.89
    for j,(a,b) in enumerate(zip(ends,starts)):
        # Broader abutments support both projecting square pavilions.
        pier=b-a<2
        breadth=2.47 if pier else 2.39
        solid('Granite sluice pier' if pier else 'Abutment core',a,b,-breadth,breadth,
              lambda x:bed,lambda x:deck(x)-.61,'Lower limestone')
        for side in SIDES:
            front=breadth+.117
            courses=max(3,round((lintel((a+b)/2)-lake((a+b)/2))/.46))
            def bedline(x,row):
                if row==0:return lake(x)-.38
                if row==1:return lake(x)+.28
                return lake(x)+.28+(lintel(x)-lake(x)-.28)*(row-1)/(courses-1)
            for row in range(courses):
                # Stagger joints without slivers at either end of an abutment.
                count=max(1,round((b-a)/1.54))
                cuts=[a]+[a+(b-a)*(i+(.22 if row%2 else -.22)+rng.uniform(-.08,.08))/count
                          for i in range(1,count)]+[b]
                for p,q in zip(cuts,cuts[1:]):
                    key='tide' if not row else ('quay' if rng.random()<.25 else 'course'+str(rng.randrange(4)))
                    stone('Sluice ashlar',p+.007,q-.007,side,front+rng.uniform(-.014,.014)+(.058 if row==0 else 0),
                          lambda x:bedline(x,row)+.008,lambda x:bedline(x,row+1)-.006,key,**NEAR)
                # Return two staggered blocks into each half of the reveal.
                # Leave room at the centre for the planks and their guides.
                for edge,direction in ((a,-1),(b,1)):
                    if abs(edge)>=half-.001:continue
                    joint=1.30+(.19 if row%2 else -.19)
                    for n,(z0,z1) in enumerate(((.325,joint-.006),(joint+.006,front-.008))):
                        def place(z,t,y):
                            return at(edge+direction*(.026-t),side*z,y)
                        key='tide' if not row else 'course'+str((row+j+n)%4)
                        ashlar('Channel return',z0,z1,place,
                               lambda z:bedline(edge,row)+.008,
                               lambda z:bedline(edge,row+1)-.006,key,FACE,**NEAR)
            # Horizontal shoulders spread the load and cast a narrow shadow.
            for p,q in zip(run(a,b)[::3],run(a,b)[3::3]+[b]):
                if q-p<.09:continue
                stone('Pier bearing',p+.004,q-.004,side,front+.068,lintel,
                      lambda x:deck(x)-.622,'chisel',SILL,**NEAR)
    for j,(a,b) in enumerate(openings):
        # A continuous sill below water and one long cover slab per opening.
        solid('Sluice sill',a,b,-2.32,2.32,lambda x:bed,lambda x:lake(x)-.11,'Lower limestone')
        solid('Stone sluice lintel',a,b,-2.48,2.48,lintel,lambda x:deck(x)-.58,'Pier coping')
        for side in SIDES:
            stone('Monolith lintel edge',a+.008,b-.008,side,2.594,lintel,lambda x:deck(x)-.62,'nosing',SILL,**NEAR)
            for x in (a+.067,b-.067):
                # Shutter tracks are recessed behind the lip of the opening.
                y=lake(x)-.18
                cheeks=[[at(x+i,side*z,h) for i,z in
                         ((-.056,.15),(.056,.15),(.071,.165),(.071,.295),
                          (.056,.31),(-.056,.31),(-.071,.295),(-.071,.165))]
                        for h in (y,lintel(x))]
                dressed(k,'Sluice guide',cheeks,FACE,'course'+str(j%4),round(x*911)+side,
                        vertical=True,strip=True)
                rings=[[at(x+i,side*z,h) for i,z in
                        ((-.058,.105),(.058,.105),(.058,.152),(-.058,.152))]
                       for h in (y,lintel(x))]
                dressed(k,'Guide rebate',rings,'Wet oak','stopBoard',round(x*823)+side,
                        layer='near',vertical=True,strip=True)
                for i in (0,1):
                    stone('Return quoin',x-.17,x+.17,side,2.54,
                          lambda u:lintel(u)-.51+.249*i,lambda u:lintel(u)-.271+.249*i,
                          'course'+str((i+j)%4),SILL,**NEAR)
        # Keep the upper opening clear. Vary how many stop planks show above
        # water. Each plank sits between both sets of guide stones.
        for row in range((4,2,3,2,1,3,2,4)[j]):
            def top(x):
                return lake(x)+.125+.19*row
            shutter(k,at,run(a+.018,b-.018),top,130*j+row)
    # Match the low, open stone edges in the site photos. A projecting
    # double lip runs along both parapets without masking the water view.
    for side in SIDES:
        count=round(half*2/1.72)
        cuts=[-half]+[-half+half*2*i/count+rng.uniform(-.17,.17) for i in range(1,count)]+[half]
        for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
            stone('Long edge course',a+.006,b-.006,side,2.606,lambda x:deck(x)-.628,
                  lambda x:deck(x)-.204,'quay' if i%3 else 'course'+str(i%4),**NEAR)
            stone('Flagstone coping',a+.005,b-.005,side,2.691,lambda x:deck(x)-.199,
                  lambda x:deck(x)+.029,'nosing' if i%3 else 'chisel',SILL)
            k.beam('Coping drip bead',[point(x,side*2.673,-.158) for x in (a+.008,(a+b)/2,b-.008)],
                   .087,.063,'Pale capstone',**NEAR)
            # Short, separate top flags show the direction of the stone grain.
            top=[point(x,side*z,.037) for x,z in ((a+.009,2.35),(a+.009,2.658),(b-.009,2.658),(b-.009,2.35))]
            k.photo_face('Worn coping top',top if side>0 else top[::-1],'chisel',SILL,rotation=1,**NEAR)
