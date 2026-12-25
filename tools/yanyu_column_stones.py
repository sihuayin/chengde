"""Ground-floor column stones. Proportions estimated from Yanyu 3 and 5."""
import math


# Heights are relative to the gallery datum. The first course extends
# below the least elevated flags, and the top beds into the lacquer post.
# Each triple gives height, radius at a valley and the rise of the petal.
LOW = ((.009,.421,0),(.032,.421,.004),(.047,.409,.012),
       (.076,.389,.017),(.108,.374,.014),(.124,.363,.006),
       (.133,.345,0),(.134,.288,0))
BELL = ((.116,.442,0),(.154,.442,0),(.177,.413,0),(.188,.387,0),
        (.218,.383,0),(.236,.402,0),(.274,.389,0),(.302,.352,0),
        (.314,.337,0),(.324,.361,0),(.347,.360,0),(.360,.328,0),
        (.360,.290,0))


def column_stones(bays, swatch, loft, cylinder):
    u,v,w,h = swatch
    for side in (-1,1):
        for index,x in enumerate(bays):
            z = 6.60*side
            lake = index == 0
            profile = BELL if lake else LOW
            phase = .83*index+side*.76
            # The closed profile uses a polar projection. Allocate the
            # texture by arc length, even across a nearly vertical fillet.
            path = [0.]
            for a,b in zip(profile,profile[1:]):
                path.append(path[-1]+math.dist(a[:2],b[:2]))
            rings,uv = [],[]
            petals = 12
            # Sample more densely beside a cut, keeping a broad face.
            samples = [i/48 for i in range(48)] if lake else [
                (i+t)/petals for i in range(petals) for t in (0,.06,.24,.5,.76,.94)]
            for (y,r,depth),distance in zip(profile,path):
                ring = []
                rho = .477-.318*distance/path[-1]
                for s in samples:
                    a = math.tau*s+phase
                    lobe = abs(math.sin(math.pi*petals*s))**.54
                    # Vary individual shoulders but leave the bearing flat.
                    wear = .86+.12*math.sin(5*a+phase)+.07*math.cos(9*a-phase)
                    radius = r+depth*lobe*wear
                    ring.append((x+radius*math.cos(a),y,z+radius*math.sin(a)))
                    uv.append((u+w*(.5+rho*math.cos(a+phase)),
                               v+h*(.5+rho*math.sin(a+phase))))
                rings.append(ring)
            obj = loft('Bell shaped column base' if lake else 'Scalloped column base',
                       rings,'shoe',uv=uv,layer='near')
            for face in obj.data.polygons:
                face.use_smooth = len(face.vertices)==4 and abs(face.normal.z)<.98
            # Distant silhouettes follow the same bedding levels without
            # modelling the grooves, chip-scale wear or the inner fillet.
            levels = [(y,r+.55*relief) for y,r,relief in profile[:-1]]
            if not lake:
                levels = [levels[i] for i in (0,1,4,6)]
            cylinder('Distant column stone',x,z,levels,'Pale capstone',20,layer='far')
