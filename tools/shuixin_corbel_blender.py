"""Pierced spandrels and bracket sets. Measurements fitted to Shuixin 6/7."""
from shuixin_leaf import OUTLINE,OPENINGS,STEMS
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

NEAR={'layer':'near'}
ART='Polychrome bracket'
GILT='Carved gilt edge'
GREEN='Deep green'
TEAL='Teal framing'
SIDES=(-1,1)


def carving():
    loops=[OUTLINE]+[loop[::-1] for loop in OPENINGS]
    coords=[(u/153,v/51) for loop in loops for u,v in loop]
    faces=tessellate_polygon([[Vector((x,y,0)) for x,y in loop] for loop in loops])
    assert len(faces)==len(coords)+2*len(OPENINGS)-2
    walls=[]
    base=0
    for loop in loops:
        for i in range(len(loop)):
            a=base+i
            b=base+(i+1)%len(loop)
            walls.append((a,b,b+len(coords),a+len(coords)))
        base+=len(loop)
    return coords,faces,walls


CARVING=carving()


def spandrel(k,frame,sign,origin,hand,depth,level,span):
    coords,faces,walls=CARVING
    width=min(.615,span*.482)
    height=width*.405
    def at(u,v,d):
        return frame(origin+hand*width*u,level-.092-height*v,depth+d)
    # The two carved faces and the reveals share precisely the same boundary.
    # Keep the cut walls dark, without stretching the face photograph inside.
    pts=[at(u,v,d) for d in (-.053,.053) for u,v in coords]
    n=len(coords)
    # Both diagram axes reverse with the facing and the hand of the bay.
    orientation=-sign*hand
    # A bevel on both lips of each piercing. Keep the traced outline at
    # the face, and leave a narrower throat through the core of the board.
    throat=[]
    for loop in OPENINGS:
        cx=sum(x for x,y in loop)/len(loop)
        cy=sum(y for x,y in loop)/len(loop)
        throat.extend(((x+.14*(cx-x))/153,(y+.14*(cy-y))/51)
                      for x,y in reversed(loop))
    m=len(OUTLINE)
    core=coords[:m]+throat
    inner=[at(u,v,d) for d in (-.047,.047) for u,v in core]
    # The two outer faces share the same through direction. Skip unused
    # outline vertices when assembling the four sections of the rims.
    rim_points=[p for section in (pts,inner) for offset in (0,n)
                for p in section[offset+m:offset+n]]
    q=n-m
    rims=[]
    for i,j,_,_ in walls[m:]:
        u,v=i-m,j-m
        rims.extend([(u,v,v+2*q,u+2*q)[::orientation],
                     (u+3*q,v+3*q,v+q,u+q)[::orientation]])
    k.mesh('Worn openwork lip',rim_points,rims,'Rubbed edge',closed=False,**NEAR)
    # Only the holes change section. Keep the scalloped silhouette full depth.
    for i in range(m):
        inner[i],inner[i+n]=pts[i],pts[i+n]
    k.mesh('Leaf cut walls',inner,[f[::orientation] for f in walls],
           'Pierced chestnut',closed=False,**NEAR)
    a,b,w,h=k.REGIONS['piercedLeaf']
    ends=[]
    for i,j,l in faces:
        x,y=coords[i]
        u,v=coords[j]
        r,t=coords[l]
        area=(u-x)*(t-y)-(v-y)*(r-x)
        assert abs(area)>1.e-7
        f=(i,j,l) if area*orientation>0 else (i,l,j)
        ends.extend([f[::-1],tuple(v+n for v in f)])
    k.mesh('Pavilion carved scroll',pts,ends,ART,
           uv=[(a+w*u,b+h*(1-v)) for u,v in coords]*2,closed=False,**NEAR)
    # Raised fillets follow the main stems and two smaller leaves on each face.
    for side in SIDES:
        for stem in STEMS:
            points=[]
            for j,(x,y) in enumerate(stem):
                l,b=stem[max(0,j-1)]
                r,t=stem[min(len(stem)-1,j+1)]
                radius=min(1.32,.65+.36*min(j,len(stem)-1-j))
                scale=radius/((r-l)**2+(t-b)**2)**.5
                dx,dy=(b-t)*scale,(r-l)*scale
                points.extend(at((x+dx*f)/153,(y+dy*f)/51,side*offset)
                              for f,offset in ((-1,.052),(0,.059),(1,.052)))
            fs=[(i,i+3,i+4,i+1)[::side*orientation] for j in range(len(stem)-1)
                for i in (j*3,j*3+1)]
            k.mesh('Gilded scroll vein',points,fs,GILT,closed=False,**NEAR)


def bracket(k,frame,sign,u,depth,level,intermediate):
    # A mortised seat, flared block and stepped nose support the soffit.
    # Intermediate sets sit above the frieze and leave its centre readable.
    def at(x,y,r):
        return frame(u+x,level+y,depth+r)
    def block(name,profile,radius,mat):
        rings=[[at(x,y,r) for x,r in ((-w,centre-t),(w,centre-t),(w,centre+t),(-w,centre+t))]
               for y,w,centre,t in profile]
        k.loft(name,rings,mat,bevel=radius,**NEAR)
    if not intermediate:
        block('Painted bearing',[(-.146,.104,.194,.061),(-.112,.135,.194,.082),
                                 (.058,.135,.194,.082),(.098,.152,.194,.096)],.005,GREEN)
        k.photo_face('Bearing ornament',[at(x*sign,y,.279) for x,y in
                     ((-.126,-.105),(.126,-.105),(.126,.052),(-.126,.052))],'lotusBlock',ART,**NEAR)
        # A dark return and a projecting shoulder frame the photographed
        # bearing, without covering the painted cross at its centre.
        block('Bearing heel',[(-.162,.087,.196,.059),(-.146,.12,.196,.078),
                              (-.134,.12,.196,.078)],0,'Rubbed edge')
        for side in SIDES:
            k.beam('Bearing stile',[at(side*x,-.028,.276) for x in (.118,.136)],
                   .024,.168,GILT,**NEAR)
        for y in (-.109,.051):
            k.beam('Bearing rail',[at(x,y,.279) for x in (-.136,.136)],.023,.013,GILT,**NEAR)
    block('Flared bracket block',[(.063,.108,.245,.107),(.105,.166,.249,.146),
                                   (.135,.166,.249,.146)],.004,TEAL)
    # A pale shoulder under the roll remains visible between rafter tails.
    k.beam('Bracket shoulder line',[at(x,.102,.398) for x in (-.159,.159)],.011,.012,GILT,**NEAR)
    k.photo_face('Bracket underside',[at(x*sign,.059,r) for x,r in
                  ((-.106,.163),(.106,.163),(.106,.349),(-.106,.349))],'armCloud',ART,**NEAR)
    # Stepped, splayed returns under the cantilever. The dark hollow
    # between the shoulders stays visible when looking up from the walk.
    block('Recess beneath roll',[(.127,.134,.306,.083),(.153,.123,.313,.089)],
          0,'Recessed pine')
    # Silhouette of the projecting arm in the vertical depth plane.
    profile=[(.14,.129),(.32,.129),(.38,.136),(.43,.152),(.464,.17),
             (.498,.161),(.534,.154),(.568,.158),(.601,.179),(.617,.21),
             (.618,.239),(.603,.264),(.577,.275),(.14,.275)]
    k.loft('Rolled cloud arm',[[at(x,y,r) for r,y in profile] for x in (-.098,.098)],GREEN,**NEAR)
    a,b,w,h=k.REGIONS['paintedArm']
    for side in SIDES:
        x=side*.101
        k.mesh('Cloud return inlay',[at(x,y,r) for r,y in profile],
               [tuple(range(len(profile)))[::-side*sign]],ART,closed=False,
               uv=[(a+w*(r-.14)/.478,
                    b+h*(y-.129)/.146)
                   for r,y in profile],**NEAR)
        # The slot runs into the curved head. Separate wood mouldings
        # catch light along its lips and stop short of the spiral.
        k.beam('Mortise shadow',[at(side*.102,.213,r) for r in (.221,.49)],
               .009,.035,'Recessed pine',**NEAR)
        for y in (.192,.234):
            k.beam('Mortise fillet',[at(side*.105,y,r) for r in (.219,.49)],
                   .011,.009,'Rubbed edge',**NEAR)
        # Section of a carved roll, in the depth/elevation plane.
        path=[(.477,.192),(.509,.176),(.542,.17),(.57,.176),(.593,.194),
              (.601,.22),(.596,.242),(.577,.255),(.552,.254),(.535,.241),
              (.532,.22),(.545,.207),(.559,.211),(.563,.222)]
        rings=[]
        for i,(r,y) in enumerate(path):
            l,bottom=path[max(0,i-1)]
            t,top=path[min(i+1,len(path)-1)]
            scale=(.007 if i<len(path)-3 else .004)/((top-bottom)**2+(t-l)**2)**.5
            dr,dy=(bottom-top)*scale,(t-l)*scale
            rings.append([at(side*x,y+dy*j,r+dr*j) for j,x in ((-1,.099),(0,.112),(1,.099))])
        k.loft('Cloud roll fillet',rings,GILT,**NEAR)
    # Follow the undercut with a tapered, painted tongue. The UVs follow
    # the bends all the way from the supporting block to the roll nose.
    a,b,w,h=k.REGIONS['armCloud']
    stations=[(.382,.131,.076),(.428,.144,.088),(.464,.159,.091),
              (.499,.15,.091),(.534,.143,.09),(.57,.148,.087),
              (.608,.172,.08),(.624,.207,.075)]
    rings=[[at(x,y+v,r) for x,v in ((-t,0),(t,0),(t,.018),(-t,.018))]
           for r,y,t in stations]
    k.loft('Cloud tongue',rings,TEAL,**NEAR)
    # Use only the underside for the photograph to avoid UV stretching
    # across the narrow returns.
    pts=[at(t*side*sign,y-.002,r) for r,y,t in stations for side in SIDES]
    uv=[(a+w*i,b+h*(1-(r-.382)/.242)) for r,_,_ in stations for i in (0,1)]
    k.mesh('Gilt tongue painting',pts,[(j,j+1,j+3,j+2) for j in range(0,len(pts)-2,2)],
           ART,uv=uv,closed=False,**NEAR)
    for side in SIDES:
        k.beam('Tongue edge',[at(side*t,y+.004,r) for r,y,t in stations],
               .012,.013,GILT,**NEAR)
    # A separate, visibly undercut cap bears the end grain. Its upper edge
    # meets the tapered soffit at approximately 32 cm above beam centre.
    k.beam('Painted bracket crown',[at(0,.268,r) for r in (.354,.761)],.174,.094,TEAL,**NEAR)
    k.photo_face('Crown end grain',[at(sign*x,y,.765) for x,y in
                 ((-.087,.221),(.087,.221),(.087,.315),(-.087,.315))],'armCloud',ART,**NEAR)
    k.beam('Ochre arris',[at(x,.218,.699) for x in (-.089,.089)],.116,.013,'Ochre wood',**NEAR)
