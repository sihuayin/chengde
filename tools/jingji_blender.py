"""South elevation of Jingji Shanfang. Local coordinates, in metres."""
from math import cos, sin, hypot, pi
from random import Random
from yue_walk_blender import rails

NEAR = dict(layer='near')
SIDES = (-1, 1)


def stone_cells(width, height, rng):
    """Clipped Voronoi cells with alternating large and small fieldstones."""
    count = round(width / .56)
    seeds = [(width * (i + .5 + rng.uniform(-.29, .29)) / n,
              height * (row + .5 + rng.uniform(-.26, .26)) / 2)
             for row, n in enumerate([count, count+2]) for i in range(n)]
    for x, y in seeds:
        poly = [(0, 0), (width, 0), (width, height), (0, height)]
        for u, v in seeds:
            dx, dy = u-x, v-y
            if not (dx or dy) or abs(dx) > 2:
                continue
            def side(p):
                return dx*(p[0]-(x+u)/2) + dy*(p[1]-(y+v)/2)
            clipped = []
            for i, b in enumerate(poly):
                a = poly[i-1]
                sa, sb = side(a), side(b)
                if (sa < 0) != (sb < 0):
                    t = sa / (sa-sb)
                    clipped.append((a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])))
                if sb < 0:
                    clipped.append(b)
            poly = clipped
        yield x, y, poly


def fieldstone(k, *, front=None, extent=12.04, stair=2.57, height=1.32):
    """Dress the two side panels of the front plinth, clear of the stairs."""
    rng = Random(1703)
    z = k.hall+5.15 if front is None else front
    # The same coursing fits the lower terrace of Yingxin Hall. Change
    # elevation only, so the coping still projects past the outermost faces.
    scale_y = height/1.32
    for start in (-extent, stair):
        width = extent-stair
        mid = start+width/2
        k.box('Lime pointing', mid, .097*scale_y, z+.016, width, .94*scale_y, .026, k.ash, **NEAR)
        pts, faces, uv = [], [], []
        for cx, cy, cell in stone_cells(width, .867, rng):
            # Each irregular face uses a continuous crop, including its bevel.
            i = len(pts)
            n = len(cell)
            key = rng.choice(['path', 'slate', 'slate', 'stone'])
            depth = rng.uniform(.057, .091)
            ux, uy = rng.choice(SIDES), rng.choice(SIDES)
            scale = .436 / max(hypot(a-cx, b-cy) for a,b in cell)
            for ratio, dz in [(1., .022), (.971, depth-.019), (.896, depth)]:
                for a, b in cell:
                    du, dv = (a-cx)*ratio, (b-cy)*ratio
                    pts.append((start+cx+du, (.141+cy+dv)*scale_y, z+dz))
                    uv.append(k.atlas(key, .5+du*scale*ux, .5+dv*scale*uy))
            for row in range(2):
                for j in range(n):
                    a = i+j+row*n
                    b = i+(j+1)%n+row*n
                    faces.append((a, b, b+n, a+n))
            faces.append(tuple(range(i+2*n, i+3*n)))
        k.mesh('Pitched fieldstone facing', pts, faces, 'stone', uv=uv, **NEAR)
        for bottom, rise, width_z in [(.032,.104,.131),(1.009,.063,.122),(1.069,.19,.146)]:
            k.box('Projecting plinth course',mid,bottom*scale_y,z+.043,width,rise*scale_y,width_z,k.stone,bevel=.012,**NEAR)
        count=round(width/1.35)
        for i in range(count):
            x = start+(i+.5)*width/count
            k.face('riser',x,1.083*scale_y,z+.12,width/count-.012,.161*scale_y,**NEAR)


def scroll_knee(k, x, y, z, sign):
    """Pierce the spandrel between the round post and transom rail."""
    pts, faces = [], []
    def ribbon(curve, radius):
        start = len(pts)
        for j, (u,v) in enumerate(curve):
            a,b = curve[max(0,j-1)], curve[min(len(curve)-1,j+1)]
            dx,dy = b[0]-a[0], b[1]-a[1]
            t = radius/hypot(dx,dy)
            for d in (-.036, .036):
                for s in SIDES:
                    pts.append((x+sign*(u-s*dy*t),y-v-s*dx*t,z+d))
            if j:
                p = start+(j-1)*4
                for a,b in [(0,1),(1,3),(3,2),(2,0)]:
                    faces.append((p+a,p+b,p+b+4,p+a+4))
        end = len(pts)
        faces.extend([(start,start+2,start+3,start+1),(end-4,end-3,end-1,end-2)])
    ribbon([(.153,.311),(.215,.303),(.265,.225),(.374,.205),(.459,.13),(.583,.115),(.724,.004)],.021)
    for u,v,r in [(.273,.111,.098),(.419,.078,.067),(.539,.055,.045)]:
        ribbon([(u+r*(1-.77*j/16)*cos(-pi/2+j*.51),
                 v+r*(1-.77*j/16)*sin(-pi/2+j*.51)) for j in range(17)],.011)
    k.mesh('Pierced scroll knee',pts,faces,'Chestnut',solid=True,**NEAR)
    for u,v in [(.254,.212),(.376,.121),(.491,.074)]:
        k.box('Gilded leaf tip',x+sign*u,y-v,z+.039,.033,.039,.015,k.gold,**NEAR)


def bench(k, x, width):
    z, y = k.hall+4.53, k.hf
    w = width-.075
    k.box('Porch seat',x,y+.438,z,w,.105,.487,k.green,bevel=.017)
    for s in SIDES:
        v = z+s*.197
        k.box('Bench edging',x,y+.388,v,w,.057,.065,'Ink green',**NEAR)
        k.box('Foot rail',x,y+.066,v,w,.057,.076,k.red,**NEAR)
        rails(k,'Open bench apron',x,y+.121,v,w-.033,.269,k.green,seat=True)
    for j in range(-2,3):
        u = x+j*(w-.129)/4
        k.box('Bench foot',u,y+.012,z,.081,.426,.395,k.wood,bevel=.006)
        k.box('Stone shoe',u,y+.006,z,.119,.052,.419,k.stone,**NEAR)


def portico(k, bays):
    z, y = k.hall+4.51, k.hf
    span = bays[-1]*2+.33
    for v, h, d in [(3.77,.327,.412),(4.239,.348,.463)]:
        k.box('Double painted lintel',0,y+v,z,span,h,d,'Ink green')
    k.box('Recess behind ties',0,y+4.085,z-.046,span,.17,.237,k.dark)
    k.box('Transom lower rail',0,y+3.251,z,span,.078,.147,k.red)
    k.box('Transom upper rail',0,y+3.72,z,span,.066,.163,k.red)
    for h in [3.78,4.084,4.243,4.556]:
        k.box('Fine border',0,y+h,z+(.234 if h>4.2 else .21),span,.014,.018,'Ochre',**NEAR)
    for x in bays:
        k.box('Painted capital',x,y+3.755,z,.721,.86,.504,'Ink green')
        k.face('neck',x,y+3.768,z+.256,.701,.809)
        k.round_post('Column collar',x,z,[(y+3.697,.21),(y+3.733,.236),(y+3.771,.236)],k.wood,sectors=16,**NEAR)
        k.round_post('Collar fillet',x,z,[(y+3.73,.239),(y+3.748,.239)],'Ochre',sectors=16,**NEAR)
        k.round_post('Worn foot ring',x,z,[(y+.108,.227),(y+.139,.227),(y+.16,.217)],k.wood,sectors=16,**NEAR)
    for a,b in zip(bays,bays[1:]):
        w = b-a
        x = (a+b)/2
        # Three interlocking sections on each side of the hanging board.
        rails(k,'Pierced transom',x,y+3.322,z,w-.31,.404,'Lacquer grille')
        for s in SIDES:
            scroll_knee(k,x+s*w/2,y+3.263,z,-s)
        for t in (-.36,-.18,0,.18,.36):
            u = x+t*w
            k.box('Short tie',u,y+4.089,z,.193,.168,.437,k.green,**NEAR)
            k.face('keyEnd',u,y+4.111,z+.223,.144,.118,**NEAR)
        for level, center, depth, half in [(3.801,'phoenix',.211,.202*w),(4.269,'tendril',.236,.198*w)]:
            k.face(center,x,y+level,z+depth,2*half,.269)
            for s in SIDES:
                # Rotate the packed Ruyi spray back to horizontal and face
                # both sprigs inwards, leaving the bright tips at the centre.
                start,end = sorted((x+s*(half+.009),x+s*(w*.5-.348)))
                uv = [(0,1),(0,0),(1,0),(1,1)]
                if s>0:
                    uv = [(u,1-v) for u,v in uv]
                k.picture('Paired blossom spray',0,start,end,y+level,y+level+.269,
                          z+depth,'spray','spray',uv=uv,**NEAR)
        # Painted underside is visible while walking along the front porch.
        for j in range(6):
            u = a+w*(j+.5)/6
            k.box('Porch joist',u,y+4.445,z-.742,.105,.149,1.45,'Ink green',**NEAR)
    # Keep the lettering plane in front of both the lattice and its frame.
    k.box('Tablet ground',0,y+3.229,z+.123,2.275,.531,.146,k.wood,bevel=.015)
    k.face('hall',0,y+3.266,z+.201,2.18,.46)
    for s in SIDES:
        k.box('Tablet beading',0,y+3.485+s*.243,z+.204,2.237,.021,.031,k.gold,bevel=.005,**NEAR)
        k.box('Tablet end',s*1.114,y+3.243,z+.201,.039,.503,.042,k.gold,bevel=.006,**NEAR)
        k.face('chasedRim',0,y+3.478+s*.246,z+.222,2.193,.033,**NEAR)
