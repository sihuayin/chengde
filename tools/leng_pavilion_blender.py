"""Four-post lakeside pavilion. Use yue_halls_blender.py -- --pavilion."""
import math


def build_pavilion(plan, kit):
    mesh,box,edge,flag=kit.mesh,kit.box,kit.edge,kit.flag
    panel,picture,frame,atlas=kit.panel,kit.picture,kit.frame,kit.atlas
    red,wood,jade,blue,gold,dark=kit.red,kit.wood,kit.green,kit.blue,kit.gold,kit.dark
    ash,stone,base=kit.ash,kit.stone,kit.base
    deck,post,floor=plan['deck'],plan['post'],plan['floor']
    sides=(-1,1)
    radius=4.12
    eave=4.98

    def roof(a):
        # Hold the pan spacing constant. Each course stops at its own hip intersection.
        def at(u,t,dy=0,extension=0):
            x=u*radius
            z=(1-t)*radius
            y=eave+2.47*(.375*t+.625*t*t)+.78*abs(u)**5*(1-t)**2
            return frame(a,x,y+dy,z+extension)

        def surface(layer,n,rows):
            pts,faces,uv=[],[],[]
            bed=layer=='shared'
            cols=41 if bed else 7 if layer=='near' else 3
            for i in range(n):
                for j in range(rows+1):
                    for k in range(cols):
                        r=2*k/(cols-1)-1
                        u=r if bed else (2*i+1+.67*r)/n-1
                        t=(1-abs(u))*j/rows
                        h=0 if bed else .012+.083*math.sqrt(max(0,1-r*r))+.011*(j%2)
                        pts.append(at(u,t,h))
                        uv.append(atlas('tile',.5+.48*u if bed else .19+.047*(i%13)+r*.019,.04+.93*t))
                        if j and k:
                            q=len(pts)-cols-2
                            faces.append((q,q+1,q+cols+1,q+cols))
            mesh('Hip sheathing' if bed else 'Parallel barrel tiles',pts,faces,'tile',uv=uv,layer=layer)
        n=32
        surface('shared',1,14)
        surface('near',n,18)
        surface('far',n,4)
        # A curved soffit closes each gap between the flying rafters and the painted purlin.
        pts,faces=[],[]
        for j,t in enumerate([0,.12,.25,.36,.5]):
            for i in range(n+1):
                pts.append(at((2*i/n-1)*(1-t),t,-.24-.68*t))
                if i and j:
                    q=len(pts)-n-3
                    faces.append((q,q+n+1,q+n+2,q+1))
        mesh('Deep eave lining',pts,faces,wood)
        for i in range(n):
            u0,u1=2*i/n-1,2*(i+1)/n-1
            u=(u0+u1)/2
            edge('Lacquer fascia',at(u0,0),at(u1,0),.15,.247,red)
            edge('Green fillet',at(u0,0,-.19),at(u1,0,-.19),.172,.047,jade,layer='near')
            edge('Flying rafter',at(u,0,-.226),at(u*.75,.25,-.394),.119,.113,jade,layer='near')
            edge('Lower rafter',at(u*.88,.12,-.42),at(u*.5,.5,-.6),.137,.13,blue,layer='near')
            for key,center,y,r1,r2 in [('disc',u,.006,.095,.095),('drip',u0,-.084,.126,.082)]:
                ring=([(math.cos(j*math.tau/16),math.sin(j*math.tau/16)) for j in range(16)]
                      if key=='disc' else [(-1,1),(-.74,-.22),(0,-1),(.74,-.22),(1,1)])
                pts=[at(center+U*r1/radius,0,y+V*r2,.089) for U,V in ring]
                mesh('Enclosed rosette' if key=='disc' else 'Lotus drip',pts,[tuple(range(len(pts)))],
                     key,uv=[atlas(key,.5+.48*U,.5+.48*V) for U,V in ring],layer='near')
            if i%2==0:
                y=at(u,0)[1]
                panel('Painted end block',a,u*radius,y-.341,radius,.112,.112,.079,blue,layer='near')
                panel('End grain blossom',a,u*radius,y-.315,radius+.043,.057,.057,.009,gold,layer='near')
        # Each diagonal is built once. The last few centimetres tip up beyond the corner.
        def hip(t,h):
            return at(1-t,t,h+.14*math.exp(-max(0,t)*22))
        for j in range(-1,20):
            p,q=j/20 if j>=0 else -.026,(j+1)/20
            edge('Hip saddle',hip(p,.19),hip(q,.19),.31,.254,ash)
            edge('Raised roll',hip(p,.25),hip(q,.25),.168,.087,stone,layer='near')
            edge('Diagonal rafter',hip(p,-.19),hip(q,-.19),.264,.259,wood)
        x,y,z=hip(-.026,.2)
        kit.round_post('Ridge end',x,z,[(y-.12,.106),(y+.05,.139),(y+.22,.077),(y+.27,.023)],ash,layer='near')

    def joinery(a,i):
        # Both faces of the lintel remain visible from the lake and from the seat.
        panel('Main tie',a,0,3.95,post,4.81,.675,.39,blue)
        for angle,v in [(a,post),(a+math.pi,-post)]:
            picture('Lotus and diaper painting',angle,-1.95,1.95,4.01,4.49,v+.201,'honeycomb','honeycomb')
            for h,col in [(3.939,jade),(3.99,gold),(4.505,gold),(4.563,jade)]:
                panel('Painted bead',angle,0,h,v+.201,4.44,.033,.049,col,layer='near')
        # Provide a solid bearing above the flying rafter, then face the outer
        # bracket arm where the roof hides the smaller blocks below it.
        panel('Inner purlin',a,0,4.626,post,5.22,.26,.42,red)
        picture('Transverse flowers',a,-2.56,2.56,4.65,4.855,post+.216,'beam','beam')
        for s in sides:
            x=s*post
            panel('Block over post',a,x,3.88,post,.553,.731,.445,jade)
            picture('Painted collar',a,x-.27,x+.27,3.89,4.59,post+.281,'neck','neck')
            for k,(w,h,col) in enumerate([(.49,.15,blue),(.78,.123,jade),(1.05,.16,wood)]):
                panel('Bracket arm',a,x,4.79+k*.15,post+.16,w,h,.44,col,layer='near')
            for j in range(2):
                panel('Bearing block',a,x,4.89+j*.156,post+.395,.23,.099,.05,gold,layer='near')
            # Scalloped pierced spandrels and the small ruyi pendant below each corner.
            curve=[(0,0),(1,0),(.95,.19),(.86,.27),(.71,.25),(.64,.46),(.51,.52),
                   (.41,.49),(.36,.72),(.26,.76),(.2,.94),(0,1)]
            pts=[frame(a,x-s*(.05+u*.95),3.953-v*.595,post+d) for d in [-.066,.066] for u,v in curve]
            n=len(curve)
            faces=[tuple(range(n)),tuple(range(n,2*n))]
            faces.extend((k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n))
            mesh('Carved knee brace',pts,faces,wood,solid=True)
            for side in sides:
                order=range(n) if side==s else reversed(range(n))
                mesh('Cloud scroll painting',[frame(a,x-s*(.05+u*.95),3.953-v*.595,post+side*.069) for u,v in curve],
                     [tuple(order)],'bracket',uv=[atlas('bracket',1-u,1-v) for u,v in curve],layer='near')
            picture('Arm scroll',a,x-.502,x+.502,5.096,5.234,post+.384,'vine','vine',layer='near')
            picture('Key pattern',a,x-.084,x+.084,4.966,5.046,post+.425,'keyEnd','keyEnd',layer='near')
        panel('Lintel under fretwork',a,0,3.625,post,3.84,.056,.101,wood)
        panel('Lower gilt arris',a,0,3.677,post,3.84,.012,.105,gold,layer='near')
        fret(a,-1.598,1.598,post,3.688,3.949,7,red)
        if i==0:
            kit.plaque('leng',post+.283,3.88,1.82,.621)
            for j in range(4):
                u=(j-1.5)*.453
                kit.panel('Plaque foot',0,u,3.766,post+.313,.126,.093,.096,wood,layer='near')
                ring=[(math.cos(t*math.pi/3),math.sin(t*math.pi/3)) for t in range(6)]
                mesh('Blue plaque rosette',[(u+.077*r,3.806+.071*v,post+.364) for r,v in ring],
                     [tuple(range(6))],'indigo',uv=[atlas('indigo',.5+.49*r,.5+.49*v) for r,v in ring],layer='near')

    def fret(a,left,right,v,low,high,count,finish):
        # A double return in each open bay. Build the rails as one mesh per run.
        pts,faces=[],[]
        pitch=(right-left)/count
        h=high-low
        width=min(.025,h*.114)
        def rail(x,y,w,d):
            n=len(pts)
            pts.extend(frame(a,x+w*i/2,y+d*j/2,v+.026*r)
                       for j in sides for r in sides for i in sides)
            faces.extend(tuple(n+i for i in f) for f in
                         [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
        for j in range(count):
            cx=left+pitch*(j+.5)
            rail(cx-pitch/2,low+h*.5,width,h)
            for sign in sides:
                y=low+h*(.5+sign*.245)
                rail(cx+pitch*.156*sign,y,pitch*.68,width)
                rail(cx-.18*pitch*sign,y-sign*.122*h,width,.25*h)
                rail(cx-.114*pitch*sign,low+h*.5,.17*pitch,width)
        rail(right,low+h*.5,width,h)
        mesh('Linked fretwork',pts,faces,finish,layer='near',solid=True)

    def seat(a,lo,hi):
        w=hi-lo
        center=(lo+hi)/2
        for y,h,depth,col in [(.041,.059,.108,wood),
                              (.36,.076,.212,red),(.435,.084,.391,jade)]:
            panel('Lacquered bench',a,center,floor+y,post,w,h,depth,col,bevel=.012 if h>.07 else 0)
        count=math.ceil(w/1.08)
        fret(a,lo,hi,post,floor+.074,floor+.359,count*2,jade)
        for u in [lo+j*w/count for j in range(count+1)]:
            panel('Seat foot',a,u,floor,post,.074,.39,.117,wood)
            panel('Seat shoe',a,u,floor+.014,post,.115,.061,.141,red,layer='near')
        for side in sides:
            panel('Bench edge',a,center,floor+.45,post+.195*side,w,.019,.011,'Ink green',layer='near')
            panel('Seat seam',a,center,floor+.518,post+.073*side,w,.004,.008,'Ink green',layer='near')

    from leng_ceiling_blender import ceiling
    ceiling(kit)
    for i in range(4):
        a=i*math.pi/2
        roof(a)
        joinery(a,i)
        for k,(r,col) in enumerate([(2.28,blue),(2.08,jade),(1.97,gold),(1.88,red),(1.67,jade),(1.54,gold)]):
            # Mitred returns prevent coincident faces at the four corners.
            w=.11 if k%3!=2 else .033
            pts=[frame(a,side*depth,y,depth) for y in (4.78+k*.076,5.31)
                 for depth in (r-w,r+w) for side in sides]
            mesh('Stepped coffer',pts,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),
                                      (0,2,6,4),(1,5,7,3)],col,solid=True)
        for j in range(4):
            u=(j-1.5)*1.56
            picture('Masonry joints',a,u-.779,u+.779,-.064,.257,deck+.004,'course','course')
            picture('Dressed plinth',a,u-.779,u+.779,.257,floor-.14,deck+.004,'stone','stone')
        if i>=2:
            seat(a,-post+.13,post-.13)
        else:
            for side in sides:
                seat(a,*sorted([side*1.055,side*(post-.13)]))
        x,_,z=frame(a,post,0,post)
        kit.shaft(x,z,floor,4.94,r=.192)
        for y,r,col in [(floor+.124,.209,wood),(3.79,.191,gold),(3.83,.204,jade)]:
            kit.round_post('Column band',x,z,[(y,r),(y+.038,r)],col,sectors=20,layer='near')
    # A weathered ceramic cap and a ring of upturned lotus petals.
    kit.round_post('Lotus finial',0,0,[(7.31,.27),(7.51,.41),(7.61,.404),(7.66,.33),
                   (7.72,.322),(7.91,.187),(8.033,.181),(8.163,.285),(8.329,.246),(8.52,.052),(8.59,.016)],ash,sectors=24)
    for j in range(12):
        a=j*math.tau/12
        mesh('Lotus petal',[frame(a,u,y,v) for u,y,v in [(0,7.62,.33),(.09,7.71,.32),(0,7.79,.36),
             (-.09,7.71,.32),(0,7.695,.411)]],[(i,(i+1)%4,4) for i in range(4)],stone,layer='near')
    box('Rubble core',0,-.33,0,deck*2,floor+.17,deck*2,base)
    box('Overhanging cap',0,floor-.169,0,deck*2+.145,.161,deck*2+.145,stone,bevel=.026)
    box('Stone bedding',0,floor-.015,0,6.18,.011,6.18,ash)
    for j in range(8):
        for i in range(8):
            flag('Pavilion floor',(i-3.5)*.771,(j-3.5)*.771,floor,.762,.762,'paving','paving',variation=(i+j)%4)
    for i in range(3):
        z=deck+.25+.36*i
        y=floor-(i+1)*(floor-.061)/4
        box('Approach tread',0,-.15,z,2.52,y+.144,.38,stone,bevel=.019)
        for u in [-.82,0,.82]:
            picture('Chiselled riser',0,u-.407,u+.407,y-.148,y-.024,z+.193,'riser','riser',layer='near')
        flag('Worn nosing',0,z,y,2.47,.349,'paving','paving',variation=i)
    for s in sides:
        edge('Sloping stair cheek',(s*1.359,floor,deck),(s*1.359,.062,deck+1.22),.224,.143,stone)

    # Return to the existing covered arcade. Two half steps meet its lower floor.
    start=deck+.072
    end=-plan['u']-17.565
    for i in range(2):
        box('Side tread',start+.18+.36*i,-.12,0,.36,floor+.12-(i+1)*.13,2.23,stone,bevel=.013)
    length=end-start-.72
    center=end-length/2
    box('Gallery extension',center,-.15,0,length,.44,2.23,base)
    for i in range(3):
        flag('Arcade flags',center,(i-1)*.73,.297,length,.722,'path','path',variation=i)
    for s in sides:
        kit.shaft(5.23,s*.966,.29,3.24,r=.121)
        box('Recessed link tie',4.5,2.963,s*.966,4.9,.273,.22,jade)
        box('Gallery rail',4.83,.824,s*.966,3.27,.091,.213,jade,bevel=.012)
        for j in range(6):
            x=3.34+.599*j
            low=.55 if j==0 else .29
            box('Gallery banister',x,low,s*.966,.077,.824-low,.085,wood)
            if j>0:
                box('Bench stretcher',x-.299,.573,s*.966,.607,.058,.072,jade)
                fret(0,x-.565,x-.034,s*.966,.626,.824,1,jade)
        # The short gallery meets the raised platform. Retain a clear central aisle.
        a=math.pi if s>0 else 0
        for j in range(2):
            u=-s*(3.096+j*1.99)
            picture('Arcade vine',a,u-.988,u+.988,2.991,3.206,-.853,'floral','floral',layer='near')
        box('Arcade inner bead',4.1,2.968,s*.851,3.99,.022,.031,gold,layer='near')
        # The west gable is seen from the benches and both lamps. Close the
        # cut ends of the tile bed, with a raking verge and a lower tie.
        edge('Sloped bargeboard',(2.127,3.978,0),(2.127,3.159,s*1.478),.123,.121,red)
        edge('Gable edge',(2.123,3.87,0),(2.123,3.066,s*1.461),.139,.037,jade,layer='near')
        pts=[(x,y,z*s) for x,y,z in [(2.17,3.965,0),(7.51,3.965,0),(7.51,3.155,1.45),(2.17,3.155,1.45)]]
        mesh('Passage roof',pts,[(3,2,1,0) if s==1 else (0,1,2,3)],'tile',
             uv=[atlas('tile',u,v) for u,v in [(0,1),(1,1),(1,0),(0,0)]])
        for i in range(22):
            x=2.255+.245*i
            # Round tile caps and alternate pan ends meet the gallery eave.
            arc=[(math.cos(k*math.pi/6),math.sin(k*math.pi/6)) for k in range(7)]
            pts=[(x+.083*u,3.98-.81*j+.082*v,s*j*1.48) for j in (0,1) for u,v in arc]
            indices=[(k,k+1,k+8,k+7) for k in range(6)]
            mesh('Passage barrel tile',pts,indices if s>0 else [q[::-1] for q in indices],
                 'tile',layer='near',uv=[atlas('tile',.33+.026*u,.93-.87*j) for j in (0,1) for u,v in arc])
            if i<16:
                for key,cx,cy,r,ring in [
                    ('disc',x,3.183,.084,[(math.cos(k*math.tau/12),math.sin(k*math.tau/12)) for k in range(12)]),
                    ('drip',x+.1225,3.114,.105,[(-1,.55),(-.73,-.23),(0,-.81),(.73,-.23),(1,.55)])]:
                    mesh('Passage '+key,[(cx+s*r*u,cy+r*v,s*1.485) for u,v in ring],[tuple(range(len(ring)))],
                         key,layer='near',uv=[atlas(key,.5+.48*u,.5+.48*v) for u,v in ring])
        picture('Link frieze',0 if s>0 else math.pi,2.37 if s>0 else -5.88,
                5.88 if s>0 else -2.37,2.97,3.162,1.483,'fascia','fascia',layer='near')
        box('Arcade fascia',4.19,3.038,s*1.435,4.04,.151,.093,red)
    mesh('Timber gable',[(2.138,3.12,-1.448),(2.138,3.12,1.448),(2.138,3.959,0)],
         [(0,1,2)],'Ink green')
    for j in range(-5,6):
        box('Gable lath',2.117,3.162,.222*j,.048,.739-.119*abs(j),.033,blue,layer='near')
    box('Link gable tie',2.081,3.036,0,.146,.224,2.852,wood)
    picture('Painted gable tie',-math.pi/2,-1.399,1.399,3.055,3.242,-2.004,'floral','floral',layer='near')
    box('Gable arris',2.007,3.038,0,.026,.021,2.827,gold,layer='near')
    box('Link ceiling',4.19,3.106,0,4.04,.093,2.81,wood)
    for j in range(9):
        x=2.24+.482*j
        box('Passage joist',x,3.027,0,.074,.085,1.736,red,layer='near')
        if j==8:continue
        for t in sides:
            z=t*.421
            mesh('Gallery painted ceiling',[(x+.241+r*.198,3.101,z+v*.406)
                 for r,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(0,1,2,3)],'vine',
                 uv=[atlas('vine',u,v) for u,v in [(0,0),(0,1),(1,1),(1,0)]],layer='near')
    box('Carved gallery spine',4.17,3.048,0,3.919,.073,.085,jade,layer='near')
    # Follow the lake path rather than ending the stairs on the grass.
    for x,z,w,d,n,m in [(0,7.912,2.28,7.274,3,10),(1.95,12.344,6.18,1.59,8,3)]:
        box('Mortar',x,-.1,z,w,.145,d,ash)
        for i in range(n):
            for j in range(m):
                key='path' if i in (0,n-1) or m==3 else 'paving'
                flag('Lakeside slab',x+w*((i+.5)/n-.5),z+d*((j+.5)/m-.5),.061,
                     w/n-.012,d/m-.012,key,key,variation=(i+3*j)%4)
