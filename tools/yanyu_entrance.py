"""Near detail on the six garden doors, registered to Yanyu 3.
Lengths in metres. Dimensions behind the photographed faces are estimated.
"""
import math


def door_lock(block, loft, mesh):
    # A pair of dark straps turns out from the meeting stiles. Each eye
    # is pierced along X so the bow can pass through both without a backing.
    bronze = 'Aged bronze'
    brass = 'Brass fittings'
    y,z = 1.104,5.431
    angles = [i*math.tau/16 for i in range(16)]
    for side in (-1,1):
        x = side*.046
        block('Lock strap',(x,y,5.378),(.068,.032,.012),bronze,bevel=.004,layer='near')
        for u in (.033,.067):
            loft('Strap pin',[[(side*u+r*math.cos(a),y+r*math.sin(a),d) for a in angles]
                              for d,r in [(5.383,.005),(5.387,.005),(5.389,.003)]],
                 brass,layer='near')
        x = side*.009
        block('Turned strap',(x,y,5.398),(.009,.024,.044),bronze,bevel=.002,layer='near')
        points,faces = [],[]
        for i,a in enumerate(angles):
            for dx,r in [(-.004,.018),(.004,.018),(.004,.0095),(-.004,.0095)]:
                points.append((x+dx,y+r*math.cos(a),z+r*math.sin(a)))
            j = (i+1)%len(angles)
            for k in range(4):
                t = (k+1)%4
                faces.append((4*i+k,4*i+t,4*j+t,4*j+k))
        mesh('Pierced lock eye',points,faces,bronze,layer='near')

    # Sweep a round bow through the eyes, leaving a gap below the straps.
    half = [(.023,1.059),(.023,1.095),(.022,1.10),(.019,1.104),(.015,1.106)]
    path = [(-x,h) for x,h in half]+half[::-1]
    rings = []
    for i,(x,h) in enumerate(path):
        a,b = path[max(i-1,0)],path[min(i+1,len(path)-1)]
        t = math.atan2(b[1]-a[1],b[0]-a[0])
        rings.append([(x-.005*math.cos(u)*math.sin(t),h+.005*math.cos(u)*math.cos(t),
                       z+.005*math.sin(u)) for u in angles[::2]])
    loft('Lock bow',rings,bronze,layer='near')
    block('Brass padlock',(0,1.038,z),(.072,.056,.036),brass,bevel=.005,layer='near')
    for h in (1.019,1.057):
        block('Lock edging',(0,h,z),(.071,.003,.038),brass,bevel=.001,layer='near')


def apron_line(x,y,w,mesh,front):
    # Lay the narrow gold return on a recessed lacquer tablet. Its rounded
    # corners and two inward cusps follow the short panels above/below the skirt.
    front(x,y,.096,w*.746,.124,.019,'Red lacquer','Short apron tablet',layer='near',bevel=.005)
    points,faces = [],[]
    half = w*.313
    for i,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for j in range(5):
            angle = (i+j/4)*math.pi/2
            for offset,d in ((.006,5.305),(.002,5.309),(-.006,5.307)):
                r = .025+offset
                points.append((x+sx*(half-.025)+r*math.cos(angle),
                               y+sy*.022+r*math.sin(angle),d))
            a = (i*5+j)*3
            b = (a+3)%60
            for k in (0,1):
                faces.append((a+k,b+k,b+k+1,a+k+1))
    for sign in (-1,1):
        start = len(points)
        for dx,dy in ((.004,-.022),(.023,-.011),(.014,0),(.023,.011),(.004,.022)):
            points.append((x+sign*(half-dx),y+dy,5.307))
        for i in range(1,4):
            f = (start,start+i,start+i+1)
            faces.append(f if sign<0 else f[::-1])
    mesh('Gilded tablet outline',points,faces,'Leaf gold',closed=False,layer='near')


def door_roundels(x,pitch,mesh,upper):
    # Two bands at the waist and one between the sill and the first rail.
    # Place each opening between the existing vertical bars, with a narrow
    # convex face to catch the light at a grazing angle.
    points,faces = [],[]
    levels = [1.34,2.302-pitch*.54,2.302+pitch*.54]
    if upper:
        levels.append(3.454)
    for k in range(-3,3):
        for y in levels:
            start = len(points)
            for j in range(16):
                a = j*math.tau/16
                for r,d in ((.50,5.349),(.477,5.365),(.409,5.365),(.382,5.349)):
                    points.append((x+(k+.5+r*math.cos(a))*pitch,y+r*pitch*math.sin(a),d))
                u,v = start+j*4,start+((j+1)%16)*4
                for t in range(3):
                    faces.append((u+t,v+t,v+t+1,u+t+1))
    mesh('Door roundel bands',points,faces,'Pale green trim',closed=False,layer='near')


def apron_scroll(x,y,w,mesh):
    # Trace the four paired scrolls in the Yanyu 3 apron crop. The short
    # strokes start at the middle of an edge. Coordinates run from each
    # corner along the outside line (u) and in towards the panel (v).
    points,faces = [],[]
    half = (w*.302,.251)

    def brush(path,radius,depth):
        for i,(u,v) in enumerate(path):
            a,b = path[max(0,i-1)],path[min(len(path)-1,i+1)]
            du,dv = b[0]-a[0],b[1]-a[1]
            scale = radius/math.hypot(du,dv)
            if i==len(path)-1:
                scale *= .64
            k = len(points)
            for side in (-1,0,1):
                points.append((x+u-side*dv*scale,y+v+side*du*scale,depth-.002*abs(side)))
            if i:
                faces.extend([(k-3,k,k+1,k-2),(k-2,k+1,k+2,k-1)])

    for sx in (-1,1):
        for sy in (-1,1):
            for axis,span in enumerate(half):
                def stroke(path,r,d):
                    coords = []
                    for u,v in path:
                        a,b = (v,u) if axis else (u,v)
                        coords.append((sx*(half[0]-a),sy*(half[1]-b)))
                    brush(coords,r,d)

                stroke([(span,0),(.085,0),(.066,.002),(.052,.009),(.042,.019),
                        (.039,.031),(.041,.044),(.048,.052),(.06,.055),(.074,.052),
                        (.081,.045),(.081,.036),(.075,.03),(.065,.03),(.061,.036)],.006,5.339)
                stroke([(span,.052),(.186,.052),(.173,.048),(.153,.032),
                        (.143,.029),(.134,.031),(.129,.039)],.0055,5.339)
                stroke([(.079,.043),(.093,.04),(.113,.049),(.126,.05),
                        (.148,.04),(.16,.039),(.174,.046),(.185,.056)],.005,5.34)
            # A small mitred corner joins the horizontal and vertical vines.
            start = len(points)
            for a,b in ((.012,.012),(.052,.015),(.04,.04),(.015,.052)):
                points.append((x+sx*(half[0]-a),y+sy*(half[1]-b),5.341))
            points.append((x+sx*(half[0]-.028),y+sy*(half[1]-.028),5.345))
            for k in range(4):
                f = (start+k,start+(k+1)%4,start+4)
                faces.append(f if sx==sy else f[::-1])
    mesh('Gilt apron scroll',points,faces,'Leaf gold',closed=False,layer='near')


# Garden transom, Yanyu 3. The paired leaves stop inside the lower rail.
# Six openings fall between the five horizontal bars and the frame.
TRANSOM_SILL = 2.91
TRANSOM_HEAD = 3.58


def transom(half,front,mesh):
    low,high = TRANSOM_SILL,TRANSOM_HEAD
    centre = (low+high)*.5
    pitch = (high-low-.088)/6
    clear = half-.0515
    for s in (-1,1):
        front(s*half,1.89,.233,.103,3.514,.12,'Red lacquer','Centre jamb',bevel=.009)
        front(s*half,3.681,.223,.078,.098,.096,'Rail lacquer','Jamb tenon',layer='near',bevel=.009)
        front(s*(clear-.008),centre,.265,.018,6*pitch+.004,.03,
              'Rail lacquer','Transom side bead',layer='near',bevel=.003)
        for h in (low,high):
            # Return each raised line into the jamb without crossing its face.
            front(0,h+s*.028,.292,2*clear,.012,.012,'Rail lacquer','Transom face bead',
                  layer='near',bevel=.003)
    for h in (low,high):
        front(0,h,.227,2*half,.088,.13,'Red lacquer','Transom frame',bevel=.008)
    # A shadow strip behind the centre decoration masks the space between
    # the two panes but keeps both illuminated reveals in the web model.
    front(0,centre,.021,.149,high-low,.019,'Dark soffit','Transom shade')
    for j in range(-2,3):
        front(0,centre+j*pitch,.183,2*clear+.008,.017,.033,'Window wood',
              'Transom lath',layer='shared' if j%2==0 else 'near',bevel=.003)
    for s in (-1,1):
        front(s*.174,centre,.164,.017,high-low,.036,'Green paint','Transom brace',
              layer='near',bevel=.003)
    front(0,centre,.197,.024,high-low,.045,'Green paint','Transom spine',bevel=.004)

    # Sweep a small chamfered section along each return, so the scrolls
    # still read as carved members when looking along the front gallery.
    points,faces = [],[]
    path = [(0,.041),(.045,.041),(.059,.038),(.066,.029),(.067,.017),
            (.067,-.023),(.063,-.035),(.055,-.041),(.034,-.041),
            (.026,-.036),(.024,-.024),(.024,-.014),(.03,-.009),(.04,-.009)]
    profile = [(-.007,5.386),(.007,5.386),(.007,5.411),(.004,5.415),
               (-.004,5.415),(-.007,5.411)]
    n = len(profile)
    for s in (-1,1):
        for origin,direction in ((s*.006,s),(s*(clear+.005),-s)):
            for row in range(6):
                cy = centre+(row-2.5)*pitch
                start = len(points)
                for i,(u,v) in enumerate(path):
                    a,b = path[max(i-1,0)],path[min(i+1,len(path)-1)]
                    du,dv = b[0]-a[0],b[1]-a[1]
                    length = math.hypot(du,dv)
                    for r,z in profile:
                        points.append((origin+direction*(u-r*dv/length),cy+v+r*du/length,z))
                    if i:
                        for k in range(n):
                            j = start+(i-1)*n+k
                            t = start+(i-1)*n+(k+1)%n
                            faces.append((j,t,t+n,j+n))
                faces.append(tuple(reversed(range(start,start+n))))
                faces.append(tuple(range(len(points)-n,len(points))))
    mesh('Pierced transom scrolls',points,faces,'Pale green trim',layer='near')


def west_end_door(door,front,mesh,block,loft,inlay):
    """Single shaded west leaf visible to the left of the Yanyu 3 casements."""
    x,w,back = door['center'],door['width'],door['setback']
    # The two reveals have different depths. The western one covers the
    # return of the lake wall, the eastern one closes the cut brick courses.
    jamb = door['divider']
    block('West door brick stop',(jamb+.066,1.817,5.301),(.134,3.603,.276),'Deep red lacquer',bevel=.012)
    block('West door corner return',(-12.784,2.014,5.258),(.628,4.008,.278),
          'Deep red lacquer',bevel=.014)
    block('West door head',(x,3.597,5.292),(w+.17,.115,.229),'Red lacquer',bevel=.012)
    block('West door side lining',(x-w/2-.026,1.813,5.277),(.125,3.51,.251),
          'Red lacquer',bevel=.012)
    block('West door threshold',(x,.072,5.288),(w-.012,.113,.299),'Stone plinth',bevel=.014)
    block('West door worn lip',(x,.128,5.357),(w-.031,.022,.113),'Stone cornice',
          layer='near',bevel=.006)
    block('West corner base',(x-.751,.087,5.271),(.588,.144,.30),
          'Stone plinth',layer='near',bevel=.012)
    block('West corner raised band',(x-.751,.179,5.275),(.575,.041,.293),
          'Stone cornice',layer='near',bevel=.008)
    for k in (-1,1):
        block('West door reveal bead',(x+k*(w/2-.021),1.837,5.393),(.028,3.416,.048),
              'Rail lacquer',layer='near',bevel=.006)
    # Reuse the apron linework and open roundels in the local door plane.
    def recessed(u,y,z,*args,**options):
        front(u,y,z-back,*args,**options)

    def relief(name,points,faces,*args,**options):
        mesh('West leaf '+name,[(u,y,z-back) for u,y,z in points],faces,*args,**options)

    recessed(x,.65,.035,w,1.18,.115,'Deep red lacquer','West door skirt')
    for side in (-1,1):
        recessed(x+side*(w*.5-.052),1.829,.105,.102,3.445,.171,
                 'Red lacquer','West leaf stile',bevel=.008)
    for y in (.16,.331,.998,1.2,3.527):
        recessed(x,y,.113,w-.129,.06,.138,'Red lacquer','West leaf rail',bevel=.006)
    recessed(x,.664,.102,w*.754,.617,.065,'Red lacquer','West leaf field')
    # A taller, narrower composition than the six main door panels.
    def narrow(name,points,faces,*args,**options):
        relief(name,[(x+(u-x)*.81,.664+(y-.664)*1.054,z) for u,y,z in points],faces,*args,**options)
    apron_scroll(x,.664,w,narrow)
    inlay('giltPanel',0,1,x,.664,5.337-back,w*.62,.618,'far')
    for y in (.245,1.095):
        apron_line(x,y,w*.89,relief,recessed)
    pitch = (w-.195)/6
    for k in range(-3,4):
        recessed(x+k*pitch,2.363,.132,.018,2.278,.039,'Window wood',
                 'West leaf bar',layer='near' if k%2 else 'shared',bevel=.003)
    for y in (1.273,1.405,2.146,2.302,2.46,3.391):
        recessed(x,y,.146,w-.182,.023,.046,'Green paint' if y==2.302 else 'Pale green trim',
                 'West leaf tie',layer='shared' if y==2.302 else 'near',bevel=.003)
    door_roundels(x,pitch,relief,True)
    # A dark bronze ring hangs from the projecting keeper.
    px,py,pz = x+w*.5-.098,1.111,5.345
    angles = [math.tau*i/24 for i in range(24)]
    loft('West pull boss',[[(px+r*math.cos(a),py+r*math.sin(a),z) for a in angles]
                           for z,r in [(5.302,.036),(5.318,.038),(5.326,.03),
                                       (5.331,.013),(5.354,.013),(5.362,.017),(5.368,.009)]],
         'Aged bronze',layer='near')
    for side in (-1,1):
        loft('West pull rivet',[[(px+side*.024+r*math.cos(a),py+r*math.sin(a),z)
                                 for a in angles[::2]] for z,r in [(5.325,.005),(5.329,.005),(5.332,.003)]],
             'Brass fittings',layer='near')
    points,faces = [],[]
    for i,a in enumerate(angles):
        for j in range(8):
            t = j*math.tau/8
            r = .049+.006*math.cos(t)
            points.append((px+r*math.cos(a),py-.034+r*math.sin(a),pz+.006*math.sin(t)))
            b,k = (i+1)%24,(j+1)%8
            faces.append((8*i+j,8*b+j,8*b+k,8*i+k))
    mesh('West pull ring',points,faces,'Brass fittings',layer='near')
