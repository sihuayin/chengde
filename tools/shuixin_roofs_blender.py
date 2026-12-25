"""Tiled double eaves, square finials and the long hall's rolled crest."""
from math import cos, sin, tau, pi, ceil
from random import Random
import shuixin_hips_blender
from shuixin_finial_blender import crown

NEAR=dict(layer='near')
SIDES=(-1,1)
ART='Photographed decorative paint'
CLAY='Ridge terracotta'


def patch(k,key,u,v):
    x,y,w,h=k.REGIONS[key]
    return x+w*u,y+h*v


def roof(k,move,h,w,d,rise,inner,upper,square):
    iw,iz=inner
    def surface(u,v,t,lift=0):
        bend=(u*v)**6*(1-t)**2
        return move(u*(w+(iw-w)*t),h+rise*(.39*t+.61*t*t)+.366*bend+lift,v*(d+(iz-d)*t))
    for axis in (0,1):
        count=ceil((d if axis else w)*2/.259)
        rows=7 if upper else 6
        for side in SIDES:
            def at(u,t,lift=0,out=0):
                x,z=(side,u) if axis else (u,side)
                # Offset in local space so the ends follow the rotated bridge
                # stations and never separate from their own tile courses.
                return move(x*(w+(iw-w)*t)+(side*out if axis else 0),
                            h+rise*(.39*t+.61*t*t)+.366*u**6*(1-t)**2+lift,
                            z*(d+(iz-d)*t)+(0 if axis else side*out))
            sign=side*(-1 if axis else 1)
            for detailed in (True,False):
                grain=Random(count*491+axis*73+side)
                cols,levels=(count*2,rows) if detailed else (count//2,4)
                vs,uv,faces=[],[],[]
                for j in range(levels+1):
                    t=j/levels
                    for i in range(cols+1):
                        if detailed:
                            # Raise the sides of the valley under the barrels.
                            # Fold the continuous patch at hidden high points.
                            lift=.004+(.039 if i%2 else 0)*(1-.45*t)
                            vs.append(at(i*2/cols-1,t,lift))
                            # Keep the mirrored edge of the crop inside
                            # the clay. Vary the exposed part of each valley.
                            s=(.27,.58,.87,.58)[i%4]+grain.uniform(-.066,.066)
                            v=(.23 if j%2 else .77)+grain.uniform(-.16,.16)
                            uv.append(patch(k,'smokedClay',s,v))
                        else:
                            vs.append(at(i*2/cols-1,t,.038))
                            uv.append((i*count/cols,rows*t))
                        if j and i:
                            q=len(vs)-cols-3
                            f=(q,q+1,q+cols+2,q+cols+1)
                            faces.append(f if sign>0 else f[::-1])
                k.mesh('Continuous pan tile bed',vs,faces,'Shaded pans' if detailed else 'Pavilion barrel tile',uv=uv,closed=False,
                       layer='near' if detailed else 'far')
            rng=Random(721+count+side+axis*151)
            pts,fs,uv=[],[],[]
            # Half-round cover tiles. Roll the end of each sleeve over
            # its neighbour and leave a narrow reveal at the transverse seam.
            joints,edges=[],[]
            arch=[(-1,0),(-.89,.46),(-.54,.84),(0,1),(.54,.84),(.89,.46),(1,0)]
            stride=len(arch)
            for i in range(count):
                seam=[0]+[(j+rng.uniform(-.09,.09))/rows for j in range(1,rows)]+[1]
                for j,(lo,hi) in enumerate(zip(seam,seam[1:])):
                    n=len(pts)
                    clay=rng.choice(('stampedClay','stampedClay','ashClay','smokedClay'))
                    start=rng.uniform(.01,.50)
                    # Curl the leading edge over the previous sleeve. The
                    # lower seat and the upper lip share a plan position.
                    lift=rng.uniform(.012,.019)
                    for t,v,b in ((lo,start,lift),(hi,start+.48,0)):
                        for a,r in arch:
                            # Seat the first arch inside the barrel collar.
                            y=.003+.087*r*(1-.46*t)+(b if j else 0)
                            pts.append(at((2*i+1+.71*a)/count-1,t,y))
                            uv.append(patch(k,clay,.5+.45*a,v))
                    # Give each overlap a matching strip of its upper
                    # sleeve so no triangle interpolates unrelated UVs.
                    if j:
                        joints.extend(pts[n-stride:n+stride])
                        edges.extend(patch(k,clay,.5+.45*a,v) for v in (start-.009,start+.028)
                                     for a,r in arch)
                    for a in range(stride-1):
                        q=n+a
                        f=(q,q+1,q+stride+1,q+stride)
                        fs.append(f if sign>0 else f[::-1])
            lips=[(q,q+1,q+stride+1,q+stride)[::sign]
                  for start in range(0,len(joints),2*stride)
                  for q in range(start,start+stride-1)]
            k.mesh('Exposed sleeve edges',joints,lips,'Kiln shadows',uv=edges,closed=False,**NEAR)
            barrels=k.mesh('Lapped tile courses',pts,fs,'Crown clay' if upper else 'Porch clay',uv=uv,closed=False,**NEAR)
            for p in barrels.data.polygons:p.use_smooth=True
            for name,level,width,height,mat in [('Vermilion fascia',-.144,.143,.128,'Dark red'),
                                                 ('Kiln bedding',-.039,.15,.096,CLAY)]:
                k.beam(name,[at(j/16,0,level) for j in range(-16,17)],width,height,mat)
            # Close the soffit all the way back to the top of the ceiling.
            t_end=.78/(d-iz if axis==0 else w-iw)
            pts=[at(i/16,t,b) for t,b in [(0,-.182),(t_end,-.105-rise*(.39*t_end+.61*t_end*t_end))]
                 for i in range(-16,17)]
            fs=[(j,j+33,j+34,j+1) for j in range(32)]
            k.mesh('Tapered eave lining',pts,[f if sign>0 else f[::-1] for f in fs],
                   'Sooted soffit',closed=False)
            tile_ends(k,at,count,sign,w if not axis else d,t_end)
    shuixin_hips_blender.build(k,move,surface,w,d,iw,iz,upper,square)
    if not upper:
        for side in SIDES:
            k.beam('Upper sill flashing',[move(side*iw,h+rise+.067,v*iz) for v in SIDES],.206,.148,CLAY)
            k.beam('Upper sill flashing',[move(v*iw,h+rise+.067,side*iz) for v in SIDES],.206,.148,CLAY)
    elif square:
        finial(k,move,h+rise)
    else:
        crest(k,move,h+rise,iw)


def tile_ends(k,at,n,sign,half,t_end):
    pts,fs,uv=[],[],[]
    # Form each return, rim and recessed stamp as one continuous surface.
    # Reuse the same ring vertices around the shoulder and inset. Avoid
    # coincident discs on the front, even on the 2 mm runtime grid.
    def stamp(label,name,u,dy,rx,ry,shape,rings,centre,clay,phase=0):
        round_end=name!='drip'
        c,s=cos(phase),sin(phase)
        points,faces,coords=[],[],[]
        m=len(shape)
        for j,(scale,out) in enumerate(rings):
            for i,(x,y) in enumerate(shape):
                # Petal tips meet the ridge of the printed motif.
                off=out+(centre[1] if j==len(rings)-2 and i%(4 if name=='curledEnd' else 2)==0 else 0)
                points.append(at(u+x*rx*scale/half,0,dy+y*ry*scale,off))
                uv_radius=(.475 if round_end else .45)*scale
                coords.append(patch(k,name,.50+uv_radius*(x*c-y*s),.50+uv_radius*(y*c+x*s)))
                if j:
                    a=(j-1)*m+i
                    b=(j-1)*m+(i+1)%m
                    faces.append((a,b,b+m,a+m))
        faces.append(tuple(reversed(range(m))))
        n=len(points)
        points.append(at(u,0,dy,centre[0]))
        coords.append(patch(k,name,.5,.5))
        for i in range(m):
            faces.append((n-m+i,n-m+(i+1)%m,n))
        # The runtime stores one UV per vertex. Split only the side of
        # the rim and the wrap seam, keeping the two contours coincident.
        for i in range(m):
            coords[i]=patch(k,clay,i/m,.28)
        base=len(points)
        points.extend(points[m:2*m])
        points.extend((points[0],points[m]))
        coords.extend(patch(k,clay,i/m,.52) for i in range(m))
        coords.extend((patch(k,clay,1,.28),patch(k,clay,1,.52)))
        for i in range(m):
            faces[i]=(i,i+1 if i+1<m else base+m,base+i+1 if i+1<m else base+m+1,base+i)
        obj=k.mesh(label,points,[f if sign>0 else f[::-1] for f in faces],
               ('Scroll clay' if name=='curledEnd' else 'Pressed clay') if round_end else 'Drip clay',uv=coords,closed=False,**NEAR)
        if round_end:
            for poly in obj.data.polygons:
                poly.use_smooth=True
            for edge in obj.data.edges:
                # Split the weathered outer rim from the sides and the seal.
                a,b=edge.vertices
                if a//m==b//m and a//m in (0,1,3):
                    edge.use_edge_sharp=True
    # Fourfold and sixfold moulds have different numbers of control points.
    circles={m:[(cos(tau*i/m),sin(tau*i/m)) for i in range(m)] for m in (12,16)}
    seed=Random(3523+7*n+sign)
    lower_pts,lower_faces=[],[]
    # A bowed top edge collects the rain. The lower edge narrows to a point.
    vee=[(-1,.95),(-.76,-.24),(0,-1),(.76,-.24),(1,.95),(.55,.72),(0,.65),(-.55,.72)]
    box=[(-1,-1),(1,-1),(1,1),(-1,1)]
    for i in range(n):
        u=(2*i+1)/n-1
        clay=('ashClay','stampedClay','smokedClay','stampedClay','ashClay')[i%5]
        scroll=(i+sign+n)%5 in (1,4)
        stamp('Shaped barrel return','curledEnd' if scroll else 'lotusEnd',
              u,.012,.089,.089,circles[16 if scroll else 12],
              [(1,-.048),(1,.134),(.86,.15),(.71,.136),(.43,.139),(.139,.144)],(.149,.007),clay,
              seed.uniform(-.08,.08)+(-.10 if scroll else .15))
        if i:
            stamp('Cupped drip tile','drip',u-1/n,-.065,.118,.075,vee,
                  [(.96,-.042),(1,.114),(.83,.128),(.69,.116)],(.121,0),clay)
        k.beam('Tapered flying rafter',[at(u,0,-.195,.102),at(u,t_end,-.188-.54*t_end)],
               .112,.116,'flyingWood',seed=i+n,**NEAR)
        # The smaller dark end sits behind the gold flying rafter.
        # Raise its tail to meet the soffit, leaving the face recessed.
        base=len(lower_pts)
        for offset,size in ((-.365,.051),(-.052,.051),(-.043,.044)):
            lower_pts.extend(at(u+x*size/half,0,-.297+y*size+(.046 if offset<-.30 else 0),offset) for x,y in box)
        for j in (base,base+4):
            for a in range(4):
                q=j+a
                r=j+(a+1)%4
                lower_faces.append((q,r,r+4,q+4)[::sign])
        lower_faces.append(tuple(range(base,base+4))[::-sign])
        upper='rafterCloud' if (i+n)%3==0 else 'rafter'
        for key,level,dx,dy,out in ((upper,-.195,.055,.057,.106),('eaveFlower',-.297,.044,.044,-.043)):
            start=len(pts)
            for x,y in box:
                pts.append(at(u+dx*x/half,0,level+dy*y,out))
                uv.append(patch(k,key,.5+.49*x*sign,.5+.49*y))
            fs.append(tuple(range(start,start+4))[::sign])
    k.timber_faces('Recessed lower rafters',lower_pts,lower_faces,'soffitWood',n,**NEAR)
    k.mesh('Patterned rafter faces',pts,fs,ART,uv=uv,closed=False,**NEAR)


def finial(k,move,h):
    profile=[(.01,.32),(.149,.337),(.184,.349),(.214,.264),(.268,.241),(.296,.166),
             (.468,.151),(.502,.19),(.541,.217),(.592,.274),(.686,.282),(.718,.306),(.755,.221)]
    rings=[[move(u*r,h+y,v*r) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]] for y,r in profile]
    k.loft('Square stone finial',rings,CLAY,bevel=.009,layer='far')
    crown(k,move,h)


def crest(k,move,h,half):
    for b,width,height in ((.059,.307,.153),(.155,.351,.079),(.217,.272,.075)):
        k.beam('Long hall ridge',[move(x*half,h+b,0) for x in SIDES],width,height,CLAY,bevel=.015)
    # Overlapping crest caps with a recessed joint and a rounded crown.
    for i in range(14):
        a=half*(i/7-1)
        b=half*((i+1)/7-1)
        k.loft('Crest saddle',[[move(x,h+y,v) for v,y in
               ((-.151,.24),(-.137,.279),(-.067,.306),(.067,.306),(.137,.279),(.151,.24))]
               for x in (a+.003,b-.003)],'Fired clay variation' if i%3 else CLAY,bevel=.005,**NEAR)
    # Small arched gable under each end of the rolled crest.
    for side in SIDES:
        def profile(v):
            return h+.085+.284*cos(pi*v/2)**2
        x=side*(half+.162)
        for dy,thick in ((.0,.092),(.082,.064)):
            k.beam('Bell shaped gable',[move(x,profile(j/14)+dy,j*.057) for j in range(-14,15)],
                   .176,thick,CLAY,bevel=.009)
        # The inner mouldings follow the bell curve of the photographed end.
        # The two end returns have a rolled floral band, recessed centre
        # and raised leaves. Stay within the outline of the original gable.
        def clay_line(label,points,w,d,finish):
            # Transport the cross-section in the vertical gable plane.
            # A horizontal beam frame would flip at the scroll extrema.
            rings=[]
            for j,(v,y) in enumerate(points):
                a,b=points[max(j-1,0)],points[min(j+1,len(points)-1)]
                dv,dy=b[0]-a[0],b[1]-a[1]
                scale=.5*w/(dv*dv+dy*dy)**.5
                rings.append([move(x+side*(d+z*w),h+y+dv*r*scale,v-dy*r*scale)
                              for r,z in ((-1,-.44),(1,-.44),(1,.17),(.56,.51),(-.56,.51),(-1,.17))])
            k.loft(label,rings,finish,**NEAR)
        for hand in SIDES:
            for dz in (0,.033):
                clay_line('Crest base fillet',[(hand*v,.008+dz+.018*(v/.755)**4)
                           for v in (.0,.19,.38,.57,.755)],.022,.097,'Grey clay')
            for u in (.18,.47):
                v=hand*u
                top=profile(v/.798)-h
                k.beam('Ridge cap joint',[move(x+side*t,h+top+y,v) for t,y in
                       ((-.091,.121),(.09,.121),(.105,.008))],
                       .025,.022,'Fired clay variation',**NEAR)
            for idx,(u,y,r) in enumerate(((.197,.141,.078),(.458,.098,.038))):
                pts=[]
                for j in range(28):
                    a=-pi*.83+tau*1.31*j/27
                    radius=r*(1-.68*j/27)
                    pts.append((hand*(u+1.30*radius*cos(a)),y+radius*sin(a)))
                clay_line('Relief return scroll',pts,.018 if not idx else .012,.093,'Grey clay')
            clay_line('Crest trailing leaf',[(hand*u,y) for u,y in
                      ((.05,.084),(.069,.166),(.103,.215),(.152,.24),(.189,.244),
                       (.225,.237),(.263,.223),(.312,.19),(.35,.157),(.385,.132),
                       (.415,.113),(.452,.105))],.016,.094,'Grey clay')
        for j in range(8):
            a=tau*j/8
            k.loft('Ridge flower petal',[[move(x+side*depth,h+.158+radius*sin(a)+u*cos(a),
                   radius*cos(a)-u*sin(a)) for radius,u in
                   ((.009,0),(.055,-.018),(.083,0),(.055,.018))]
                   for depth in (.085,.118)],'Grey clay',bevel=.003,**NEAR)
        k.loft('Ridge flower heart',[[move(x+side*depth,h+.158+r*sin(tau*j/12),r*cos(tau*j/12))
               for j in range(12)] for depth,r in ((.11,.029),(.142,.023),(.149,.016))],
               'Fired clay variation',**NEAR)
        for dy,width in ((-.019,.029),(-.062,.022)):
            k.beam('Crest archivolt',[move(x+side*.102,profile(j/12)+dy,j*.053)
                   for j in range(-12,13)],.041,width,'Grey clay',**NEAR)
        pts,uv,fs=[],[],[]
        for j in range(21):
            v=j/10-1
            for y in (h-.018,profile(v)):
                pts.append(move(x+side*.089,y,v*.793))
                uv.append(patch(k,'turtle',.50+.46*v,.09+(y-h)*2.29))
            if j:
                m=j*2
                f=(m-2,m,m+1,m-1)
                fs.append(f if side<0 else f[::-1])
        k.mesh('Carved ridge tympanum',pts,fs,ART,uv=uv,closed=False,**NEAR)
