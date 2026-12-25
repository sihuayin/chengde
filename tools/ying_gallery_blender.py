"""Four mitred returns around Hushan. Distances in the local arm frame."""
from math import pi, cos, sin, tau, hypot

NEAR = dict(layer='near')
SIDES = (-1, 1)


def lantern(k):
    """One shallow, hexagonal paper lantern on the turn's ceiling rose."""
    # The ceiling rose is common to both arms. Keep the centreline clear
    # for the walk camera and seat the upper rail into the lower ring.
    for y, radius, h, finish in [
        (2.89,.425,.047,'Ink green'), (2.872,.378,.022,'Ochre'),
        (2.849,.353,.029,k.wood), (2.811,.22,.04,k.green),
        (2.772,.193,.04,k.wood), (2.755,.199,.018,k.gold),
        (2.542,.183,.214,'Warm paper'), (2.527,.196,.024,k.wood),
        (2.516,.166,.014,k.gold), (2.499,.112,.017,k.wood)]:
        k.round_post('Turn lantern' if finish=='Warm paper' else 'Ceiling rose',
                     0,0,[(y,radius),(y+h,radius)],finish,sectors=6 if radius<.3 else 12,**NEAR)
    # Recess the translucent lower light behind its hexagonal lip.
    k.round_post('Lower diffuser',0,0,[(2.493,.084),(2.501,.084)],'Warm paper',sectors=6,**NEAR)
    for i in range(6):
        a=tau*i/6
        k.box('Lantern muntin',.182*cos(a),2.535,.182*sin(a),.017,.228,.017,k.wood,**NEAR)
        k.picture('Lamp fret',pi/3-i*pi/3,-.091,.091,2.55,2.598,.162,
                  'lampBand','lampBand',**NEAR)


def ceiling(k, length, inside, first):
    # Keep the mitre plane x=inside*z. Each board is cut to meet its
    # counterpart instead of running through the neighbouring gallery.
    for i in range(10):
        a,b=(i-5)*.184+.003,(i-4)*.184-.003
        p=[(inside*z+t*(length-inside*z),2.931,z) for t,z in [(0,a),(1,a),(1,b),(0,b)]]
        k.mesh('Mitred lacquer boards',p,[(0,1,2,3)],'barge',
               uv=[k.atlas('barge',u,v) for u,v in [(0,0),(1,0),(1,1),(0,1)]],**NEAR)
    for s in SIDES:
        z=s*.58
        k.edge('Ceiling side rail',(inside*z,2.936,z),(length,2.936,z),.044,.048,'Ink green',**NEAR)
    count=max(2,round((length-1)/1.39))
    for j in range(count):
        x=1+j*(length-1)/count
        k.box('Painted ceiling tie',x,2.791,0,.124,.146,1.865,k.wood,**NEAR)
        k.box('Tie soffit bead',x,2.779,0,.098,.014,1.813,'Ink green',**NEAR)
        for s in SIDES:
            k.picture('Ceiling crossbeam scroll',s*pi/2,-.868,.868,2.808,2.906,s*x+.065,
                      'floral','floral',**NEAR)
    if first:
        k.edge('Diagonal tie',(-.94,2.93,-inside*.94),(.94,2.93,inside*.94),
               .108,.071,'Ink green',**NEAR)
        lantern(k)


def openwork(k,x,y,z,width,height,seat):
    """Pierced rails, with returns on the fine bars for oblique views."""
    pts,faces=[],[]
    def bar(a,b,c,d,w=.017):
        u,v=(d-b),(a-c)
        scale=w/(2*hypot(u,v))
        dx,dy=u*scale,v*scale
        n=len(pts)
        for depth in (-.017,.017):
            pts.extend((x+p,y+q,z+depth) for p,q in
                       [(a+dx,b+dy),(c+dx,d+dy),(c-dx,d-dy),(a-dx,b-dy)])
        for face in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(2,3,7,6)]:
            faces.append(tuple(n+i for i in face))
    count=max(3,round(width/(.35 if seat else .42)))
    pitch=width/count
    for i in range(count):
        u=(i-(count-1)/2)*pitch
        if i:bar(u-pitch/2,0,u-pitch/2,height,.023)
        if seat:
            # Narrow mirrored returns around a central light.
            for s in SIDES:
                p=u+s*pitch*.274
                bar(p,0,p,height)
                bar(p,height*.5,u+s*pitch*.5,height*.5)
            for v in (.23,.77):
                bar(u-pitch*.274,height*v,u+pitch*.274,height*v)
        else:
            # Chamfered octagons inside the red hanging rail.
            poly=[(u+pitch*a,height*b) for a,b in
                  [(-.35,0),(.35,0),(.5,.27),(.5,.73),(.35,1),(-.35,1),(-.5,.73),(-.5,.27)]]
            for j in (0,1,3,4,5,7):
                bar(*poly[j],*poly[j+1 if j<7 else 0],.022)
    k.mesh('Pierced bench fret' if seat else 'Octagon transom',pts,faces,
           'Rear lattice' if seat else k.wood,**NEAR)


def knee(k,root,sign,side):
    # A solid painted knee. Both faces follow the edge of the cloud scroll.
    outline=[(0,0),(.365,0),(.34,.079),(.29,.068),(.225,.085),(.112,.093),
             (.091,.134),(.069,.152),(0,.152)]
    pts=[]
    for depth in (-.041,.041):
        pts.extend((root+side*u,2.437-v,sign+depth) for u,v in outline)
    n=len(outline)
    faces=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    faces.extend([tuple(range(n)),tuple(range(n,n*2))])
    k.mesh('Cloud knee core',pts,faces,'Ink green',solid=True,**NEAR)
    for f in SIDES:
        p=[(root+side*u,2.437-v,sign+f*.045) for u,v in outline]
        order=tuple(range(n))
        k.mesh('Turquoise cloud knee',p,[order[::-1] if f*side>0 else order],'cloudEnd',
               uv=[k.atlas('cloudEnd',1-u/.365,1-v/.152) for u,v in outline],**NEAR)


def bay(k,a,b,sign,deck,paint):
    x=(a+b)/2
    w=b-a-.212
    # Gold ochre fillets and frames are separate from the recessed paintings.
    for h,depth,finish in [(2.644,.231,'Ochre'),(2.918,.23,k.green)]:
        k.box('Frieze bead',x,h,sign,w,.019,depth,finish,**NEAR)
    for face in SIDES:
        angle=0 if face>0 else pi
        u=face*x
        v=face*sign+.11
        def strip(l,r,key):
            k.picture('Inner floral beam',angle,u+l,u+r,2.674,2.902,v,key,key,**NEAR)
        if paint:
            half=min(.411,w*.285)
            for s in SIDES:
                start,end=(half,w/2) if s>0 else (-w/2,-half)
                strip(start,end,'vine')
            # The packed photo is rotated through 90 degrees.
            k.picture('Ink bamboo panel',angle,u-half,u+half,2.674,2.902,v,'bamboo','bamboo',
                      uv=[(0,1),(0,0),(1,0),(1,1)],**NEAR)
            for s in SIDES:
                k.panel('Panel stile',angle,u+s*half,2.671,v+.003,.023,.236,.023,k.gold,**NEAR)
        else:
            strip(-w/2,w/2,'tendril')
    for side in SIDES:
        knee(k,x+side*w/2,sign,-side)
    openwork(k,x,2.449,sign,w,.181,False)
    k.box('Open transom rail',x,2.406,sign,w,.046,.087,k.wood)
    k.box('Transom pinstripe',x,2.425,sign,w,.009,.095,'Ochre',**NEAR)
    k.box('Gallery seat',x,deck+.42,sign,w+.055,.096,.31,k.green,bevel=.012)
    k.box('Bench foot rail',x,deck+.054,sign,w+.06,.061,.112,k.wood)
    k.box('Rebated apron',x,deck+.36,sign,w,.062,.152,'Ink green',**NEAR)
    for s in SIDES:
        # The carved edge and the column pad stay within the seat footprint.
        k.box('Seat leg',x+s*w*.303,deck,sign,.062,.419,.15,k.wood,**NEAR)
        k.picture('Bench carved edge',0 if s>0 else pi,s*x-w/2,s*x+w/2,
                  deck+.373,deck+.416,s*sign+.08,'wave','wave',**NEAR)
        k.box('Lacquer seat rim',x,deck+.464,sign+s*.152,w,.018,.015,'Ink green',**NEAR)
    openwork(k,x,deck+.112,sign,w,.25,True)


def tiles(k,at,count,sign):
    """Cover the tapered arms with four courses and a continuous grey bed."""
    pts,faces,uv=[],[],[]
    for row in range(6):
        for i in range(2):
            pts.append(at(i,row/5))
            uv.append(k.atlas('tile',.05+.9*i,.09+.16*row))
        if row:
            a=row*2
            face=(a-2,a-1,a+1,a)
            faces.append(face if sign>0 else face[::-1])
    k.mesh('Turning tile field',pts,faces,'Rear tile',uv=uv)
    pts,faces,uv=[],[],[]
    for i in range(count):
        for row in range(4):
            for end in (0,1):
                for col,r in enumerate((-1,-.35,.35,1)):
                    u=(i+.5+r*.327)/count
                    pts.append(at(u,(row+end)/4,(.006 if end else .016)+(.076 if abs(r)<1 else 0)))
                    uv.append(k.atlas('clay',end,.5+.45*r*(1 if i%2 else -1)))
                    if col and (end or row):
                        a=len(pts)-6
                        face=(a,a+1,a+5,a+4)
                        faces.append(face if sign>0 else face[::-1])
    k.mesh('Lapped gallery tiles',pts,faces,'Gallery clay',uv=uv,**NEAR)
    for key in ('disc','drip'):
        pts,faces,uv=[],[],[]
        ring=([(cos(i*tau/10),sin(i*tau/10)) for i in range(10)] if key=='disc'
              else [(-1,1),(-.76,-.22),(0,-1),(.76,-.22),(1,1)])
        n=len(ring)
        for j in range(count):
            x,y,z=at((j+.5)/count if key=='disc' else j/count,0)
            base=len(pts)
            for depth in (-.009,.092):
                for u,v in ring:
                    pts.append((x+sign*u*(.083 if key=='disc' else .13),
                                y+.078*v+(.004 if key=='disc' else -.072),z+depth*sign))
                    # Sample a quiet strip for the return instead of dragging
                    # the dark rim of the photo backwards across the tile.
                    scale=.49 if depth>0 else .34
                    uv.append(k.atlas(key,.5+scale*u,.5+scale*v))
            for m in range(n):
                p,q=base+m,base+(m+1)%n
                faces.append((p,q,q+n,p+n))
            faces.append(tuple(range(base+n,base+2*n)))
        k.mesh('Gallery '+key,pts,faces,key,uv=uv,**NEAR)


def stone_walk(k, length, inside, deck):
    """Cut the first stone of each row against the mitre, leaving a fine joint."""
    from random import Random
    rng=Random(round(100*length)+inside)
    groups={}
    for row in range(3):
        a,b=(row-1.5)*.77+.005,(row-.5)*.77-.005
        first=inside*(a+b)/2
        count=max(2,round((length-first)/.884))
        pitch=(length-first)/count
        # A straight transverse joint clears the pointed end of the first slab.
        cuts=[first+pitch*(j+(.22 if row==1 else -.07)) for j in range(1,count)]+[length]
        for j,stop in enumerate(cuts):
            tone=rng.choice(('slate','Slate shadow','Slate sun'))
            pts,faces,uv=groups.setdefault(tone,([],[],[]))
            base=len(pts)
            start=rng.uniform(.01,.155)
            turn=rng.randrange(4)
            for inset,h in [(.007,deck),(.003,deck-.011)]:
                for m,(f,z) in enumerate([(0,b),(1,b),(1,a),(0,a)]):
                    v=z+(-1 if z==b else 1)*(inset-.003)
                    x=stop-inset if f else (cuts[j-1] if j else inside*v)+inset
                    pts.append((x,h,v))
                    u,t=[(0,0),(1,0),(1,1),(0,1)][(m+turn)%4]
                    uv.append(k.atlas('slate',start+.83*u,.06+.87*t))
            faces.append(tuple(range(base,base+4)))
            for m in range(4):
                p,q=base+m,base+(m+1)%4
                faces.append((p,p+4,q+4,q))
    for tone,(pts,faces,uv) in groups.items():
        k.mesh('Rebated courtyard flags',pts,faces,tone,uv=uv)
