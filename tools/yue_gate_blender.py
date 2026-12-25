"""Moon Island entrance. Inward and outward elevations share a local facade frame."""
from math import pi, tau, sin, cos

near={'layer':'near'}
sides=(-1,1)


def tracery(k,a,x,y,v,width,height,transom=False):
    """Build the screen on the exterior side of the glass, in one editable mesh."""
    pts,faces=[],[]
    def rail(u,h,w,d):
        i=len(pts)
        for z in (v,v+.033):
            for s,t in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                pts.append(k.frame(a,x+u+s*w/2,y+h+t*d/2,z))
        # The backs of the window bars terminate against the glass.
        quads=[(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
        if transom:quads.append((3,2,1,0))
        faces.extend(tuple(i+j for j in q) for q in quads)
    if transom:
        n=round(width/.57)
        p=width/n
        for z in (0,.24,.76,1):
            rail(0,height*z,width,.023)
        for j in range(n):
            c=(j+.5)*p-width/2
            rail(c-p/2,height*.5,.024,height)
            for s in sides:
                rail(c+s*p*.36,height*.5,.018,height)
                rail(c+s*p*.155,height*.5,p*.319,.018)
    else:
        for s in sides:
            rail(s*width*.333,height*.5,.023,height)
            for f in (.122,.5,.878):
                rail(s*width*.414,height*f,width*.172,.022)
        for f in (.057,.185,.43,.57,.815,.943):
            rail(0,height*f,width,.023)
        for u in (-.108,.108):
            for f in (.3075,.6925):
                rail(u*width,height*f,.021,height*.245)
        for f in (.103,.476,.524,.897):
            rail(0,height*f,width*.666,.02)
        for s in sides:
            for f in (.08,.5,.92):
                rail(s*width*.17,height*f,.019,height*.046)
    k.mesh('Open transom' if transom else 'Recessed geometric lattice',pts,faces,
           k.wood if transom else 'Chestnut',**near)


def window_bay(k,a,u,v,span,count):
    y=k.gf
    def board(name,h,depth,w,b,d,finish,**options):
        k.panel(name,a,u,y+h,v+depth,w,b,d,finish,**options)
    board('Blue brick dado',0,0,span,.958,.3,'Brickwork')
    for j in range(3):
        x=u+span*((j+.5)/3-.5)
        k.picture('Brick course',a,x-span/6+.005,x+span/6-.005,y+.025,y+.877,v+.153,'brick','brick')
    board('Dado cap',.872,.015,span,.083,.37,'Sill',**near)
    board('Sill',.945,.019,span,.122,.378,k.wood)
    board('Upper rail',3.016,0,span,.253,.215,k.wood)
    board('Glass backing',1.052,-.048,span,2.037,.082,'Glazing')
    pitch=(span-.18)/count
    for j in range(count):
        x=u+(j+.5-count/2)*pitch
        k.panel('Carved apron',a,x,y+1.056,v+.031,pitch-.008,.227,.142,k.wood)
        k.picture('Carved dragons',a,x-pitch*.421,x+pitch*.421,y+1.109,y+1.218,
                  v+.106,'dragonRail','dragonRail',**near)
        for h in (1.073,1.241,3.022):
            k.panel('Raised bead',a,x,y+h,v+.098,pitch-.016,.031,.048,k.red,**near)
        tracery(k,a,x,y+1.279,v-.004,pitch-.057,1.752)
    for j in range(count+1):
        x=u+pitch*(j-count/2)
        k.panel('Stepped stile',a,x,y+1.064,v+.018,.068,2.053,.176,k.wood)
        k.panel('Glazing stop',a,x,y+1.082,v+.108,.035,1.99,.022,k.red,**near)
    for sign in sides:
        k.panel('Window jamb',a,u+sign*(span/2-.039),y+1.036,v,.113,2.172,.224,k.wood)
    board('Top moulding',3.132,.11,span,.046,.035,k.red,**near)


def scarlet_lamp(k,x,z,y):
    # Smooth convex silk body with raised brass seams. Keep the same lamp
    # centre and clear height in all three open bays.
    def turn(name,profile,finish,n=16,layer='near'):
        k.round_post(name,x,z,[(y+h,r) for h,r in profile],finish,sectors=n,layer=layer)
    profile=[(-.209,.106),(-.19,.198),(-.151,.268),(-.086,.318),
             (0,.336),(.084,.318),(.151,.268),(.19,.198),(.209,.106)]
    turn('Silk globe',profile,'Silk',28,'shared')
    for s in sides:
        turn('Lacquer lamp collar',[(s*.212-.034,.119),(s*.212+.034,.119)],k.wood)
        turn('Fine collar bead',[(s*.232-.008,.123),(s*.232+.008,.123)],k.gold)
    turn('Suspension',[(.23,.012),(.824,.012)],k.wood,8,'shared')
    turn('Suspension socket',[(.737,.019),(.77,.058),(.822,.058)],k.gold,12)
    turn('Silk knot',[(-.306,.031),(-.28,.055),(-.244,.032)],k.gold,10)
    turn('Pendant fringe',[(-.451,.06),(-.42,.056),(-.295,.032)],'Ochre',14)
    pts,faces=[],[]
    for i in range(14):
        a=i*tau/14
        for j,(h,r) in enumerate(profile):
            for b in (a-.014,a+.014):
                pts.append((x+(r+.004)*cos(b),y+h,z+(r+.004)*sin(b)))
            if j:
                n=len(pts)-4
                faces.append((n,n+2,n+3,n+1))
        for h,r,w in [(-.452,.061,.074),(-.299,.034,.062)]:
            for b in (a-w,a+w):
                pts.append((x+r*cos(b),y+h,z+r*sin(b)))
        n=len(pts)-4
        faces.append((n,n+2,n+3,n+1))
    k.mesh('Silk ribs and threads',pts,faces,k.gold,**near)


def jamb(k,x):
    # The full inscription is obscured in both frontal references. Retain
    # the blue ground and its gilded outer border without invented text.
    v,y=k.gate,k.gf
    k.box('Lacquer backing',x,y+.075,v+.074,.477,2.959,.154,k.dark,bevel=.017)
    k.box('Blue inset',x,y+.153,v+.158,.366,2.797,.033,'Cobalt')
    for s in sides:
        k.box('Raised border',x+s*.196,y+.135,v+.178,.038,2.844,.045,k.gold,**near)
        for j in range(4):
            u=x+.202*s
            h=y+.139+.705*j
            k.picture('Chased frame',0,u-.021,u+.021,h,h+.704,v+.204,'chasedRim','chasedRim',
                      uv=[(0,0),(0,1),(1,1),(1,0)],**near)
        k.box('Inner rule',x+.166*s,y+.174,v+.178,.008,2.754,.014,k.gold,**near)
    for h in (.137,2.916):
        k.picture('Chased end rail',0,x-.201,x+.201,y+h,y+h+.057,v+.205,'chasedRim','chasedRim',**near)
        k.box('Carved rail core',x,y+h,v+.175,.403,.056,.051,k.wood,**near)
    for h in (.2,2.847):
        k.picture('Gilt return',0,x-.159,x+.159,y+h,y+h+.065,v+.182,'lampBand','lampBand',**near)


def gate_details(k):
    v,y=k.gate,k.gf
    for sign in sides:
        # The courtyard and gallery walls face in different directions. All
        # ornaments stand in front of each wall in its own local frame.
        for a,depth in [(0,v+2.89),(pi,2.89-v)]:
            window_bay(k,a,sign*7.075,depth,3.28,6)
        for x in (5.43,8.72):
            s=sign if x>6 else -sign
            window_bay(k,s*pi/2,-s*v,sign*s*x,5.77,8)
        jamb(k,sign*2.21)
        for x in (3.02,4.67):
            scarlet_lamp(k,sign*x,v-.68,y+2.31)
    # Recess the rafters behind the plaque, and terminate both runs against
    # a real header instead of passing through the upper lettering.
    for s in sides:
        for j in range(-15,16):
            k.box('Recessed rafter',j*.342,y+3.604,v+s*1.501,.113,.085,2.55,k.red,**near)
        k.box('Ceiling tie',0,y+3.512,v+s*1.572,10.76,.156,.143,k.wood,**near)
        k.box('Purlin',0,y+3.505,v+s*.271,10.76,.162,.146,k.wood,**near)
    for side in sides:
        x=3.766*side
        k.box('Lantern beam',x,y+3.102,v-.68,3.347,.53,.174,k.wood)
        k.box('Gilded lower bead',x,y+3.124,v-.68,3.35,.017,.19,k.gold,**near)
        k.picture('Carved lamp rail',0,x-1.582,x+1.582,y+3.169,y+3.346,
                  v-.589,'chasedRim','chasedRim',**near)
        k.picture('Reverse carved lamp rail',pi,x-1.582,x+1.582,y+3.169,y+3.346,
                  .771-v,'chasedRim','chasedRim',**near)
    for x in (-3.79,0,3.79):
        width=2.99 if x else 3.83
        for a,d in [(0,v),(pi,-v)]:
            for h in (3.011,3.519):
                k.panel('Gilt line',a,x,y+h,d+.177,width,.012,.016,k.gold,**near)
            for s in sides:
                k.panel('Gilt return',a,x+s*width/2,y+3.011,d+.177,.012,.52,.016,k.gold,**near)
        k.box('Transom sill',x,y+2.506,v,width,.053,.111,k.wood)
        tracery(k,0,x,y+2.556,v-.019,width,.313,True)
        k.box('Transom head',x,y+2.867,v,width,.088,.138,k.wood)
    k.box('Tablet mounting board',0,y+2.923,v+.211,2.284,.72,.092,k.dark,bevel=.014)
    k.plaque('gate',v+.304,y+2.964,2.147,.638)
    for s in sides:
        k.box('Tablet gilt reveal',s*1.103,y+2.938,v+.319,.017,.686,.046,k.gold,**near)
    eave_details(k)
    for i in range(3):
        top=y-.138*(i+1)
        z=v-3.85-i*.345
        for j in range(-2,3):
            x=j*.904
            k.flag('Court tread',x,z,top+.005,.896,.334,'paving','paving',variation=(j+i)%4,**near)
            k.picture('Worn court riser',pi,x-.448,x+.448,top-.133,top-.017,.188-z,'riser','riser',**near)


def eave_details(k):
    # Fill the actual depth between the outer pilasters and the frame. Use
    # collar and cloud samples on the return, visible when leaving the court.
    v,y=k.gate,k.gf
    for sign in sides:
        a=0 if sign>0 else pi
        depth=v*sign+2.89
        for u in k.layout['gateBays']:
            x=u-.136*u/8.72
            if sign<0:
                k.panel('Rear collar block',a,x,y+3.119,depth,.67,.695,.491,k.green)
                k.picture('Rear painted collar',a,x-.339,x+.339,y+3.123,y+3.818,
                          depth+.251,'neck','neck',**near)
            for s in sides:
                outline=[(0,0),(1,0),(.85,.57),(.64,.53),(.53,.73),(.33,.71),(.24,1),(0,1)]
                def arm(offset):
                    return [k.frame(a,x+s*(.146+t*.69),y+3.188-h*.302,depth+offset) for t,h in outline]
                pts=arm(-.151)+arm(.151)
                faces=[tuple(range(8)),tuple(range(8,16))]
                faces.extend((j,(j+1)%8,(j+1)%8+8,j+8) for j in range(8))
                k.mesh('Carved bracket body',pts,faces,k.wood,solid=True,**near)
                for facing in ([-1,1] if sign<0 else [-1]):
                    face=tuple(range(8))
                    if facing*s>0:face=face[::-1]
                    k.mesh('Return painted cloud',arm(.158*facing),[face],'bracket',
                           uv=[k.atlas('bracket',1-t,1-h) for t,h in outline],**near)
        for j in range(-34,35):
            u=(j+.5)*.2534
            lift=.60*abs(u/10.39)**8
            # Second row of rafters with individually painted ends.
            k.panel('Lower eave rafter',a,u,y+3.642+lift,depth+.946,.113,.124,1.01,k.red,**near)
            k.picture('Rafter return',a,u-.056,u+.056,y+3.644+lift,y+3.759+lift,
                      depth+1.455,'keyEnd','keyEnd',**near)
        # Inward-facing beam, viewed from inside the open bays.
        for left,right in zip(k.layout['gateBays'],k.layout['gateBays'][1:]):
            k.picture('Inner eave floral band',a+pi,left+.19,right-.19,y+3.225,y+3.636,
                      .219-depth,'floral','floral',**near)
        for h in (3.193,3.646):
            k.panel('Beam reveal',a,0,y+h,depth-.22,17.37,.023,.02,k.gold,**near)
