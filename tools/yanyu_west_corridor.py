"""Short garden return at the west end of Yanyu 3, fitted to the existing terrace."""
import math


def _scenic_window(mesh, x, z, spec):
    """Closed sweeps around the opening. No internal faces at the mitres."""
    height = spec['centre']
    half_w, half_h = spec['halfWidth'], spec['halfHeight']
    # The exposed right corner in Yanyu 3 has two curved shoulders with
    # a short return at 45 degrees. Mirror that partial outline, retaining
    # the same silhouette samples on the plaster and the outer frame.
    shoulder = [(0,1),(.24,.986),(.43,.941),(.56,.86),(.63,.75),
                (.665,.689),(.677,.677)]
    quadrant = shoulder+[(v,u) for u,v in reversed(shoulder[:-1])]

    for layer in ('near','far'):
        close = layer=='near'
        corner = [quadrant[i] for i in (0,2,4,5,6,7,8,10,12)] if close else quadrant[::6]
        def loop(depth,inset,wall=False):
            w,h = half_w-inset,half_h-inset
            radius = .178-inset*.38
            result = []
            for i,(u,v) in enumerate(corner):
                if wall:
                    # Map the midpoint of the shoulder to the outer corner
                    # of the plaster panel. Each wall edge remains straight.
                    a = min(1,2*i/(len(corner)-1))
                    b = min(1,2-2*i/(len(corner)-1))
                    result.append((.26+.656*a,.28+.72*b))
                else:
                    result.append((w-radius+u*radius,h-radius+v*radius))
            path = []
            for i,(sz,sy) in enumerate(((1,1),(1,-1),(-1,-1),(-1,1))):
                for u,v in (reversed(result) if i%2 else result):
                    y = (2.825-height if sy>0 else height-.96)*v if wall else v
                    path.append((x+depth,height+sy*y,z+sz*u))
            return path

        def sweep(name,profile,material):
            rings = [loop(*p) for p in profile]
            n = len(rings[0])
            faces = []
            for j in range(len(rings)):
                a,b = j*n,((j+1)%len(rings))*n
                faces.extend((a+i,a+(i+1)%n,b+(i+1)%n,b+i) for i in range(n))
            mesh(name if close else 'Distant '+name,
                 [p for ring in rings for p in ring],faces,material,layer=layer)

        sweep('West plaster surround',[(-.083,0,True),(.083,0,True),(.083,.022),(-.083,.022)],'Lime wall')
        # A splayed, pale throat connects both dark frames. Keep plaster
        # clear of the two lips so the opposite side reads through the cut.
        sweep('West splayed reveal',[(-.089,.069),(.089,.069),(.089,.153),(.042,.146),
                                    (-.042,.146),(-.089,.153)],'Lime wall')
        for side in (-1,1):
            def trim(name,section,finish):
                sweep(name,[(side*d,r) for d,r in section],finish)
            outline = [(.078,.006),(.108,0),(.126,.014),(.128,.030),
                       (.119,.042),(.116,.104),(.138,.118),(.137,.136),
                       (.112,.148),(.088,.158),(.071,.147),(.071,.03)]
            if not close:
                outline = [(.076,.006),(.126,0),(.126,.136),(.088,.158),(.071,.147)]
            trim('West ink casing',outline,'Ink moulding')
            if close:
                trim('West outer roll',[(.12,.012),(.133,.014),(.14,.020),(.14,.026),
                                        (.134,.032),(.119,.033)],'Green paint')
                trim('West inner roll',[(.127,.115),(.144,.116),(.151,.124),(.15,.131),
                                        (.142,.138),(.126,.138)],'Blue-green paint')
                trim('West fine fillet',[(.114,.052),(.121,.053),(.121,.058),(.114,.059)],
                     'Window wood')


def _tile_slope(mesh, point, side, mid, half, count):
    """Continuous bed with seven raised laps, in tile units for the clay shader."""
    pitch = 2*half/count
    courses = 7
    # The last point of each profile is the first of the next. Share
    # vertices along each trough to avoid daylight between the rolls.
    profile = [(0,-.024),(.128,-.014),(.192,.014),(.246,.036),(.353,.058),
               (.5,.066),(.647,.058),(.754,.036),(.808,.014),(.872,-.014)]
    for layer in ('near','far'):
        close = layer=='near'
        section = profile if close else [(0,.014)]
        rows = [(0,0)]
        if close:
            for r in range(1,courses):
                rows.extend([(r-.023,0),(r,.012),(r+.046,.014)])
        else:
            rows.extend([(courses*i/4,0) for i in (1,2,3)])
        rows.append((courses,0))
        points,faces,uv = [],[],[]
        stride = count*len(section)+1
        for j,(row,lip) in enumerate(rows):
            for i in range(stride):
                k,u = divmod(i,len(section))
                fraction,rise = section[u]
                s = k+fraction
                # Small offsets move the lap and UV seam together. Both
                # ends stay fixed at the fascia and under the ridge saddle.
                phase = .71*s+side*2.1+1.93*round(row)
                shift = .083*math.sin(phase)+.033*math.cos(phase*2.38)
                t = (row+(shift if close and 0<row<courses else 0))/courses
                x,y,z = point(side,t,mid-half+pitch*s)
                wear = .003*math.sin(phase*3.2) if close else 0
                points.append((x,y+rise+lip+wear,z))
                uv.append((s,row))
                if i and j:
                    a = len(points)-1
                    face = (a-stride-1,a-stride,a,a-1)
                    faces.append(face if side<0 else face[::-1])
        mesh('Corridor tile field' if close else 'Distant corridor field',
             points,faces,'Clay tiles',layer=layer,uv=uv,closed=False)


def _ridge_and_verges(mesh, loft, point, centre, mid, half, regions):
    """Low saddle, overlapping crest tiles and continuous gable mouldings."""
    def height(z):
        return point(1,1,z)[1]
    def crown(z,radius):
        return [(centre+radius*math.cos(a),height(z)+.063+radius*math.sin(a),z)
                for a in (math.pi*i/10 for i in range(11))]
    def bed(z):
        return [(centre+dx,height(z)+dy,z) for dx,dy in
                ((-.132,-.137),(.132,-.137),(.132,.038),(.095,.084),(-.095,.084),(-.132,.038))]
    stations = [mid+(half+.101)*i/9 for i in range(-9,10)]
    loft('Corridor ridge saddle',[bed(z) for z in stations],'Smoked ceramic')
    loft('Distant rounded crest',[crown(z,.106) for z in stations],'Covered ridges',layer='far')
    for i in range(16):
        a,b = [mid+(half+.112)*(j/8-1) for j in (i,i+1)]
        # Raised edges at each end hide the joint without coplanar caps.
        rings = [crown(z,r) for z,r in ((a+.001,.101),(a+.014,.113),(a+.038,.112),
                                       (a+.048,.104),(b-.012,.103),(b-.001,.098))]
        finish = ('Covered ridges','Oxidised clay','Covered ridges','Lighter clay')[i%4]
        loft('Corridor crest tile',rings,finish,layer='near')
    for end in (-1,1):
        z = mid+half*end
        # Both rakes meet on a common section, without doubled faces at the peak.
        path = [point(1 if i>0 else -1,1-abs(i)/10,z) for i in range(-10,11)]
        def verge(name,profile,finish,layer='shared'):
            loft(name,[[(x,y+dy,z+end*dz) for dz,dy in profile] for x,y,_ in path],finish,layer=layer)
        verge('Corridor bargeboard',[(-.058,-.272),(.060,-.272),(.072,-.261),(.072,-.043),
                                     (.047,-.015),(-.058,-.015)],'Deep red lacquer')
        verge('Corridor rake bead',[(.069,-.244),(.081,-.241),(.084,-.229),(.068,-.225)],
              'Ochre trim','near')
        verge('Corridor verge bed',[(-.053,-.063),(.092,-.063),(.10,-.046),
                                    (.10,.028),(.075,.05),(-.053,.05)],'Smoked ceramic')
        verge('Corridor verge roll',[(-.047,.031),(.119,.031),(.123,.059),(.107,.084),
                                     (.082,.096),(.015,.096),(-.034,.073)],'Oxidised clay')
        verge('Corridor drip bead',[(.084,-.053),(.117,-.053),(.122,-.038),(.112,-.024),(.084,-.024)],
              'Lighter clay','near')
        # Return the existing floral clay stamp on the exposed ridge end.
        y = height(z)+.079
        angles = [i*math.tau/18 for i in range(18)]
        def ring(offset,r):
            return [(centre+end*r*math.cos(a),y+r*math.sin(a),z+end*offset) for a in angles]
        loft('Corridor crest end',[ring(d,r) for d,r in
             ((.073,.103),(.123,.112),(.144,.104),(.15,.091),(.144,.079))],
             'Covered ridges',layer='near')
        u,v,w,h = regions['disc']
        # Shape the centre and eight petals in relief over the existing
        # clay disc. Its sampled colour stays continuous across the flutes.
        pts,uv,faces = [],[],[]
        sectors = 48
        # A centre fan avoids collapsing the innermost ring on the 1 mm grid.
        for radius,depth,relief in ((.011,.009,0),(.016,.002,0),
                                   (.024,.002,.007),(.043,.002,.011),(.054,.002,.006),
                                   (.06,.001,0),(.067,.005,0),(.073,.005,0),(.078,0,0)):
            for k in range(sectors):
                angle = math.tau*k/sectors
                a,b = radius*math.cos(angle),radius*math.sin(angle)
                petal = (.5+.5*math.cos(8*angle))**1.45
                pts.append((centre+end*a,y+b,z+end*(.146+depth+relief*petal)))
                uv.append((u+w*(.5+.44*a/.078),v+h*(.5+.44*b/.078)))
                n = len(pts)-1
                if n>=sectors:
                    m = n+1 if k<sectors-1 else n+1-sectors
                    faces.append((n-sectors,n,m,m-sectors))
        centre_id = len(pts)
        pts.append((centre,y,z+end*.157))
        uv.append((u+.5*w,v+.5*h))
        faces.extend((centre_id,k,(k+1)%sectors) for k in range(sectors))
        flower = mesh('Corridor crest flower',pts,faces,'disc',uv=uv,closed=False,layer='near')
        for face in flower.data.polygons:
            face.use_smooth = True


def _stone_foot(x, z, loft, block):
    """A short square plinth with clipped corners, set into the paving."""
    def course(name, profile, material):
        rings = []
        for y,r,c in profile:
            t = r-c
            rings.append([(x+u,y,z+v) for u,v in ((-t,-r),(t,-r),(r,-t),(r,t),
                                                  (t,r),(-t,r),(-r,t),(-r,-t))])
        loft(name,rings,material,layer='near')
    course('Walk foot plinth',[(.012,.155,.025),(.042,.155,.025),(.051,.148,.023),
                               (.063,.148,.023),(.075,.134,.018),(.103,.128,.014)],
           'Stone plinth')
    course('Walk foot collar',[(.099,.127,.014),(.108,.138,.016),(.117,.138,.016),
                               (.122,.131,.013),(.132,.129,.013),(.141,.119,.011)],
           'Stone cornice')
    block('Distant walk foot',(x,.08,z),(.29,.14,.29),'Stone plinth',layer='far')


def _bench(front, z, mesh, block, loft, wood):
    """Yanyu 3: green seat with a low, through-cut return pattern beneath."""
    near = dict(layer='near')
    x = front-.041
    # Keep the post line, seat height and depth. Leave a dark bed under the
    # narrow seams and stop the ends of the boards against the square posts.
    block('Seat shadow bed',(x,.465,z),(.328,.026,1.826),'Ink moulding',**near)
    block('Distant bench',(x,.498,z),(.347,.079,1.825),'Green paint',layer='far')
    for i,key in enumerate(('Deck 2','Deck 4','Deck 6')):
        u,v,w,h = wood[key]
        rings,uv = [],[]
        for along,drop in ((-.913,.005),(-.906,0),(.906,0),(.913,.005)):
            ring = []
            for edge,y,t in ((-.056,.473,.013),(-.056,.525,.244),(-.053,.533,.284),
                             (-.047,.538,.326),(.047,.538,.674),(.053,.533,.716),
                             (.056,.525,.756),(.056,.473,.987)):
                ring.append((x+(i-1)*.115+edge,y-drop,z+along))
                uv.append((u+w*(.49+along*(.49 if i!=1 else -.49)),v+h*t))
            rings.append(ring)
        loft('Painted seat board',rings,'Seat lacquer',uv=uv,**near)
        for end in (-1,1):
            # Flush timber plugs just proud of the coat.
            ring = [(x+(i-1)*.115+.008*math.cos(j*math.pi/5),.5395,
                     z+end*.851+.008*math.sin(j*math.pi/5)) for j in range(10)]
            mesh('Seat plug',ring,[tuple(reversed(range(10)))],'Window wood',closed=False,**near)
    for s in (-1,1):
        block('Seat rolled edge',(x+s*.157,.463,z),(.029,.034,1.821),'Green paint',bevel=.006,**near)
        block('Seat lower fillet',(x+s*.155,.446,z),(.023,.009,1.81),'Pale green trim',**near)

    # The three lights are framed on both sides. The shaped supports extend
    # across the depth of the seat instead of ending at its centreline.
    for h,depth,thickness in ((.173,.115,.062),(.427,.122,.063)):
        block('Seat rail',(front,h,z),(depth,thickness,1.839),'Deep red lacquer')
        for s in (-1,1):
            block('Seat rail bead',(front+s*depth/2,h+.009,z),(.013,.012,1.825),
                  'Worn red edge',bevel=.002,**near)
    spacing = .582
    for i in (-1.5,-.5,.5,1.5):
        station = z+i*spacing
        block('Seat upright',(front,.30,station),(.108,.218,.072),'Red lacquer')
        shape = [(-.199,.459),(.114,.459),(.114,.427),(.09,.426),(.061,.403),
                 (.049,.369),(-.051,.369),(-.086,.393),(-.111,.397),(-.14,.42),(-.199,.43)]
        loft('Seat corbel',[[(front+dx,y,station+dz) for dx,y in shape]
                             for dz in (-.037,.037)],'Deep red lacquer',**near)
        for s in (-1,1):
            block('Seat tenon',(front+s*.054,.301,station),(.013,.042,.039),
                  'Worn red edge',bevel=.004,**near)
    # Mitre each turn by adding the normals of the two adjacent segments.
    def fret(centre,path):
        rings = []
        for j,(a,b) in enumerate(path):
            du,dv = 0,0
            for k in range(max(0,j-1),min(j+1,len(path)-1)):
                left,right = path[k],path[k+1]
                du -= (right[1]>left[1])-(right[1]<left[1])
                dv += (right[0]>left[0])-(right[0]<left[0])
            rings.append([(front+dx,.30+b+t*dv,centre+a+t*du) for dx,t in
                          ((-.019,-.006),(-.016,-.009),(.016,-.009),(.019,-.006),
                           (.019,.006),(.016,.009),(-.016,.009),(-.019,.006))])
        loft('Seat stepped fret',rings,'Celadon fret',**near)

    for i in (-1,0,1):
        centre = z+i*spacing
        fret(centre,[(-.26,0),(-.197,0),(-.197,.063),(.145,.063),(.145,0),
                     (-.145,0),(-.145,-.063),(.197,-.063),(.197,0),(.26,0)])
        for s in (-1,1):
            block('Seat fret tie',(front,.30+s*.082,centre-s*.197),(.032,.042,.018),
                  'Celadon fret',**near)
            block('Seat fret shoulder',(front,.30+s*.0315,centre+s*.197),(.032,.063,.018),
                  'Celadon fret',**near)
            block('Seat fret stop',(front,.30+s*.063,centre+s*.215),(.034,.018,.085),
                  'Celadon fret',**near)


def _gilt_corner(x, z, direction, loft):
    """Small, stepped west-walk carving in Yanyu 3. Measure down from the rail."""
    def stroke(name, path, radius, depth):
        # A bevel on both faces catches light also when looking out of the walk.
        # Intersect offset lines at the bends to keep the stroke width constant.
        tangents = []
        for (u,v),(a,b) in zip(path,path[1:]):
            length = math.hypot(a-u,b-v)
            tangents.append(((a-u)/length,(b-v)/length))
        rings = []
        for i,(u,v) in enumerate(path):
            a,b = tangents[max(0,i-1)]
            c,d = tangents[min(i,len(tangents)-1)]
            k = radius/(1+a*c+b*d)
            du,dv = -(b+d)*k,(a+c)*k
            rings.append([(x+face,2.536-v-t*dv,z+direction*(u+t*du))
                          for face,t in ((-depth,-.52),(-depth+.005,-1),(depth-.005,-1),
                                         (depth,-.52),(depth,.52),(depth-.005,1),
                                         (-depth+.005,1),(-depth,.52))])
        loft(name,rings,'Leaf gold',layer='near')

    # The upper lip turns down at the free end. The lower edge steps up
    # twice, framing a pair of smaller hooks and the central pierced leaf.
    stroke('Corridor gilt spandrel',[(.04,.216),(.022,.226),(.009,.217),(.009,.022),
           (.019,.01),(.406,.01),(.425,.023),(.436,.04)],.011,.026)
    stroke('West stepped lip',[(.009,.185),(.04,.17),(.061,.146),(.103,.146),
           (.122,.128),(.184,.128),(.199,.109),(.293,.109),(.308,.089),
           (.351,.089),(.369,.068),(.369,.01)],.010,.024)
    stroke('West square hook',[(.112,.136),(.112,.046),(.097,.032),(.057,.032),
           (.042,.046),(.042,.08),(.057,.094),(.078,.094),(.084,.077)],.009,.022)
    stroke('West inward hook',[(.294,.01),(.294,.062),(.308,.075),(.33,.075),
           (.341,.061),(.341,.046)],.008,.021)
    stroke('West heart leaf',[(.193,.114),(.193,.048),(.22,.034),(.26,.034),
           (.269,.05),(.246,.074),(.217,.083),(.195,.103)],.009,.020)
    stroke('West split leaf',[(.193,.051),(.16,.039),(.119,.046),(.143,.073),
           (.166,.083),(.193,.113)],.008,.019)
    stroke('West lower hook',[(.009,.119),(.045,.12),(.065,.145),(.052,.179),
           (.031,.192),(.01,.192)],.008,.020)


def _hanging_grille(front, z, block, loft):
    """Framed horizontal lattice above each opening. Keep both faces open."""
    near = dict(layer='near')
    x = front+.022
    for sign in (-1,1):
        # The stile beds into the face of the post and continues below the rail.
        block('West hanging stile',(x,2.56,z+sign*.896),(.112,.621,.046),
              'Deep red lacquer',bevel=.005,**near)
        block('West stile foot',(x,2.262,z+sign*.896),(.119,.031,.049),
              'Worn red edge',bevel=.005,**near)
        _gilt_corner(x,z+sign*.873,-sign,loft)
    for y in (2.557,2.85):
        block('Distant hanging rail',(x,y,z),(.102,.047,1.855),'Rail lacquer',layer='far')
        block('West hanging rail',(x,y,z),(.104,.046,1.758),'Rail lacquer',bevel=.006,**near)
        for side in (-1,1):
            block('West rail bead',(x+side*.052,y+.005,z),(.012,.012,1.75),
                  'Worn red edge',bevel=.003,**near)
    for y in (2.66,2.752):
        block('West horizontal fret',(x,y,z),(.04,.019,1.661),'Pale green trim',bevel=.003,**near)
    for sign in (-1,1):
        for gap in (.355,.407,.835):
            block('West paired divider',(x,2.704,z+sign*gap),(.046,.254,.019),
                  'Pale green trim',bevel=.003,**near)
        # Short tenons bridge alternate fields, leaving the centre line free.
        for gap,y,h in ((.19,2.79,.081),(.622,2.618,.085),(.622,2.79,.081)):
            block('West grille tie',(x,y,z+sign*gap),(.032,h,.016),'Pale green trim',**near)
        block('West grille key',(x,2.706,z+sign*.856),(.034,.018,.04),'Pale green trim',**near)


def west_corridor(mesh, block, loft, beam, paint, regions, window, wood):
    # Two bays. The red corner column at (-13.1,6.6) and the lake rail at
    # x=-16.91 remain clear. The northern bay is open to the main veranda.
    front, back = -13.94, -16.42
    posts = (5.42, 7.46, 9.50)
    centre = (front+back)/2
    mid = posts[1]
    near = dict(layer='near')
    for z in posts:
        for x in (front, back):
            _stone_foot(x,z,loft,block)
            block('Corridor column',(x,1.556,z),(.216,2.836,.216),'Corridor lacquer',bevel=.009)
            block('Corridor collar',(x,2.826,z),(.232,.142,.232),'Baluster blue')
            for y in (2.752,2.90):
                block('Corridor neck',(x,y,z),(.239,.018,.239),'Pale green trim',**near)
            block('Corridor bearing',(x,3.114,z),(.373,.156,.326),'Blue-green paint')
        block('Corridor crossbeam',(centre,3.005,z),(2.94,.204,.202),'Blue-green paint')
        block('Corridor king post',(centre,3.449,z),(.204,.738,.198),'Green paint')
        block('Corridor ridge seat',(centre,3.762,z),(.38,.114,.243),'Deep red lacquer')
    for side in (-1,1):
        z = mid+2.04*side
        paint('Corridor end painting','yanyuBeam',
              [(centre+side*x,y,z+.103*side) for x,y in
               ((-1.128,2.923),(1.128,2.923),(1.128,3.088),(-1.128,3.088))],
              [(0,0),(1,0),(1,1),(0,1)])
        block('Corridor tie bead',(centre,2.897,z),(2.43,.034,.182),'Rail lacquer',**near)
        for sign in (-1,1):
            beam('Corridor diagonal brace',[(centre+.078*sign,3.206,z),(centre+.58*sign,3.56,z)],
                 .106,.116,'Green paint')
            beam('Corridor knee',[(centre+1.238*sign,2.57,z),(centre+.708*sign,2.921,z)],
                 .112,.118,'Green paint')
    for x in (front,back):
        block('Corridor plate',(x,3.218,mid),(.244,.157,4.80),'Deep red lacquer')
    for a,b in zip(posts,posts[1:]):
        z = (a+b)/2
        block('Corridor lintel',(front,2.966,z),(.194,.219,1.84),'Green paint')
        # West return uses the existing rectified tower paintings, scaled to the lintel.
        paint('Corridor frieze','yanyuBeam',
              [(front+.10,y,z-t) for t,y in ((-.892,2.883),(.892,2.883),(.892,3.05),(-.892,3.05))],
              [(0,0),(1,0),(1,1),(0,1)])
        _hanging_grille(front,z,block,loft)
        # Framed lime wall with a through-opening, seen from the lake as well.
        block('Corridor dado',(back,.467,z),(.182,.898,1.833),'Grey gable frame')
        block('Corridor stone shoe',(back,.105,z),(.255,.172,1.849),'Stone plinth')
        block('Corridor water table',(back,.926,z),(.236,.081,1.843),'Smoked ceramic',bevel=.008)
        block('Corridor head',(back,2.957,z),(.195,.287,1.84),'Blue-green paint')
        for side in (-1,1):
            u,v,w,h = regions['brick']
            # Offset every other joint, and vary the crop within the old brick scan.
            pts,faces,uv = [],[],[]
            for row in range(8):
                for j in range(5+row%2):
                    left = max(0,j-.5*(row%2))
                    right = min(5,j+1-.5*(row%2))
                    s = .28+.44*((row*11+j*3)%17)/16
                    t = 1-(32+12*( (row+3*j)%12))/320
                    n = len(pts)
                    for i,k in ((-1,-1),(1,-1),(1,1),(-1,1)):
                        pts.append((back+side*.096,.191+.087*(row+.5)+k*.041,
                                    z+((left+right-5)*.181+i*((right-left)*.181-.003))*side))
                        uv.append((u+w*(s+i*.216*(right-left)),v+h*(t+k*.012)))
                    faces.append((n,n+3,n+2,n+1))
            mesh('Corridor blue brick',pts,faces,'brick',uv=uv,closed=False,**near)
        _scenic_window(mesh,back,z,window)

    _bench(front,(posts[1]+posts[2])/2,mesh,block,loft,wood)

    # Low concave slopes with raised round covers and recessed pans. UVs
    # stay in tile units even on the low-resolution aerial surface.
    count, half, run = 22, 2.43, 1.664
    pitch = 2*half/count
    def point(side,t,z):
        return (centre+side*run*(1-t),3.44+.31*t+.324*t*t+.055*((z-mid)/half)**6,z)
    for side in (-1,1):
        _tile_slope(mesh,point,side,mid,half,count)
        edge = [point(side,0,mid+half*i/6) for i in range(-6,7)]
        beam('Corridor eave',[(x,y-.155,z) for x,y,z in edge],.096,.122,'Deep red lacquer')
        beam('Corridor bedding',[(x,y-.064,z) for x,y,z in edge],.134,.111,'Smoked ceramic')
        def rafter(z):
            return [(x,y-.197,z) for x,y,z in (point(side,j/5,z) for j in range(6))]
        # A timber lining hides the underside of the single-sided tile sheet.
        lining = [[(x,y+.118,z) for x,y,z in rafter(mid+half*i/6)] for i in range(-6,7)]
        faces = [(i,i+1,i+7,i+6) for i in range(72) if i%6!=5]
        mesh('Corridor soffit',sum(lining,[]),[f if side<0 else f[::-1] for f in faces],
             'Dark soffit',closed=False)
        for k in range(count):
            z = mid-half+pitch*(k+.5)
            x,y,_ = point(side,0,z)
            beam('Corridor rafter',rafter(z),.086,.119,'Blue-green paint',**near)
            block('Corridor rafter cap',(x+side*.023,y-.234,z),(.056,.085,.089),'Blue-green paint',**near)
            paint('Corridor painted tip','yanyuSquare',
                  [(x+side*.052,y-.234+.041*j,z-side*.043*i) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))],
                  [(0,0),(1,0),(1,1),(0,1)])
            circle = [(math.cos(i*math.pi/7),math.sin(i*math.pi/7)) for i in range(14)]
            def ring(dx,r):
                return [(x+side*dx,y-.012+r*j,z-side*r*i) for i,j in circle]
            loft('Corridor round tile',[ring(-.024,.071),ring(.10,.078),ring(.113,.063),ring(.10,.049)],
                 'Oxidised clay' if k%5 else 'Lighter clay',**near)
            u,v,w,h = regions['disc']
            mesh('Corridor floral disc',ring(.105,.051),[tuple(range(14))],'disc',closed=False,
                 uv=[(u+w*(.5+.44*i),v+h*(.5+.44*j)) for i,j in circle],**near)
            if k:
                loft('Corridor pan lip',[[(x+side*dx,y-.048+.044*t*t+dy,z-pitch/2+.058*t)
                      for dx,dy in ((-.01,0),(.114,0),(.114,-.034),(-.01,-.024))]
                      for t in (-1,-.5,0,.5,1)],'Smoked ceramic',**near)
    _ridge_and_verges(mesh,loft,point,centre,mid,half,regions)
