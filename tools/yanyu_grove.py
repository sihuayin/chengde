"""East rockery and portable summer trees for the Yanyu scene."""
import math
import random
from mathutils import Vector
from yanyu_rockery import weathered


def build_grove(context, mesh, loft):
    rng = random.Random(4781)
    # Each block has a different profile, but the beds dip the same way.
    # Vary the depth of the fissures around the perimeter, keeping adjacent
    # rings ordered even at the undercut. Use separate planar UVs on top.
    for j,(x,y,z,w,d,h) in enumerate(context['crags']):
        n = 24
        angle = rng.uniform(0,math.tau)
        lean = rng.uniform(-.19,.26)
        # Unequal bedding thickness and interrupted clefts on individual stones.
        bottom = rng.uniform(.15,.32)
        middle = rng.uniform(.45,.59)
        upper = rng.uniform(.73,.84)
        neck = rng.uniform(.38,.64)
        levels = [(-.21,.92),(.05,1),(bottom,.99),(bottom+.035,.64),(bottom+.089,.96),
                  (middle-.075,.89),(middle-.036,.85),(middle,neck),(middle+.08,.82),
                  (upper,.83),(upper+.048,.64),(upper+.09,.72),(.974,.48),(1,.21)]
        rim = []
        for i in range(n):
            a = i*math.tau/n+rng.uniform(-.067,.067)
            radius = .94+.12*math.sin(3*a+angle)+rng.uniform(-.13,.13)
            rim.append((a,radius,.068*math.sin(4*a-angle)+.051*math.cos(a)))
        rings = []
        for k,(t,s) in enumerate(levels):
            ring = []
            for a,r,split in rim:
                u = a+.08*math.sin(6*t+angle)
                pinch = .32*max(0,math.sin(a*3+angle+t*3))**4
                bedding = .064*(1+math.sin(angle+2*a+3*t)) if k in (3,7,10) else 0
                size = (s+bedding+rng.uniform(-.059,.059))*r*(1-pinch)
                dx = size*math.cos(u)+t*lean
                dz = size*math.sin(u)-.13*t
                dy = t+split*(1-.52*t)+rng.uniform(-.009,.009)
                rise = -.53 if k==0 else h*dy+.18*w*dx-.14*d*dz
                ring.append((x+w*dx,y+rise,z+d*dz))
            rings.append(ring)
        weathered(mesh,rings,x,y,z,w,d,h,100+j,True)
        loft('Distant rockery',[rings[i][::3] for i in (0,2,6,9,12)],'Grey gable frame',layer='far')

    # Web vegetation uses wind and seasonal leaf ranks. Bake the identical
    # branch skeleton in the context layer only for standalone Blender/glTF.
    for tree,name in zip(context['grove'],('Old pine','Lake willow','Pagoda tree','Lake birch')):
        bark = {'Old pine':'Pine bark','Lake willow':'Willow bark','Pagoda tree':'Fissured bark','Lake birch':'Birch bark'}[name]
        broad = name in ('Pagoda tree','Lake birch')
        trunk_count = sum(branch.get('trunk',False) for branch in tree['branches'])
        base = Vector(tree['base'])
        width,depth,angle,_ = tree['profile']
        def world(p):
            x,y,z = p
            c,s = math.cos(angle),math.sin(angle)
            return base+Vector((width*x*c-depth*z*s,y,width*x*s+depth*z*c))*tree['height']
        points,faces = [],[]
        for branch in tree['branches']:
            a,b = world(branch['a']),world(branch['b'])
            trunk = branch.get('trunk',False)
            along = Vector((0,1,0)) if trunk else (b-a).normalized()
            side = along.orthogonal().normalized()
            normal = along.cross(side)
            count = 18 if trunk else 12 if branch['r']>.01 else 5
            first = len(points)
            for i in range(count):
                t = i*math.tau/count
                flute = 1+.041*math.sin(5*t+angle)+.021*math.sin(7*t) if trunk else 1
                q = (side*math.cos(t)+normal*math.sin(t))*tree['height']*flute
                points.extend([a+q*branch['r'],b+q*branch['d']])
                j,k = first+i*2,first+((i+1)%count)*2
                faces.append((j,k,k+1,j+1))
            if not trunk or branch is tree['branches'][0]:
                faces.append(tuple(range(first+2*count-2,first-1,-2)))
            if not trunk or branch is tree['branches'][trunk_count-1]:
                faces.append(tuple(range(first+1,first+2*count,2)))
        obj = mesh(name+' wood',points,faces,bark,layer='context',closed=False)
        obj['crown_base']=list(base)
        obj['crown_profile']=list(tree['profile'])
        obj['crown_height']=tree['height']
        # Project across the grain on the dominant axis per face. The vertical
        # coordinate stays continuous over the tapered trunk sections.
        def grain(obj):
            data = obj.data
            coords = data.uv_layers.new(name='Bark').data
            for face in data.polygons:
                axis = 0 if abs(face.normal.y)>abs(face.normal.x) else 1
                for k in face.loop_indices:
                    v = data.vertices[data.loops[k].vertex_index].co
                    coords[k].uv = (v[axis]/.93, (v.z if abs(face.normal.z)<.8 else v[1-axis])/1.55)
        grain(obj)
        for rings in tree['roots']:
            root = loft(name+' root flare',[[world(p) for p in row] for row in rings],
                 bark,layer='context')
            grain(root)
        leaves = [([],[]) for _ in range(3)]
        for spray in tree['sprigs']:
            a,b = Vector(spray['a']),Vector(spray['b'])
            forward = (b-a).normalized()
            side = Vector((0,0,1)).cross(forward).normalized()
            side = side*math.cos(spray['turn'])+forward.cross(side)*math.sin(spray['turn'])
            normal = side.cross(forward)
            pine = name=='Old pine'
            for i in range(21 if broad else 104 if pine else 48):
                t = rng.uniform(.04,1.)
                pos = a.lerp(b,t)+spray['width']*(side*rng.uniform(-.38,.38)+normal*rng.uniform(-.13,.13))
                direction = (forward+side*rng.uniform(-1.3,1.3)+Vector((0,1.4 if pine else .12 if broad else -1.9,0))).normalized()
                lateral = direction.cross(normal).normalized()*(rng.uniform(.003,.006) if broad else rng.uniform(.0013,.0029))
                tip = pos+direction*rng.uniform(.016,.034)
                mid = pos.lerp(tip,.4)
                points,faces = leaves[rng.randrange(3)]
                j = len(points)
                # Fold broad leaves along a raised midrib. The same diagonal
                # splits the two triangles in both Blender and portable glTF.
                if broad:
                    pos = pos-normal*.0015
                    tip = tip-normal*.0015
                if pine:
                    points.extend(world(p) for p in [pos,mid+lateral,tip,mid-lateral])
                    faces.extend([(j,j+1,j+2),(j,j+2,j+3)])
                else:
                    # A pitched midrib, asymmetric shoulders and a drooping tip.
                    crest = mid+normal*(.0018 if broad else .0008)
                    tip.y -= .003 if broad else .006
                    points.extend(world(p) for p in [pos,mid+lateral,tip,mid-lateral*.83,crest])
                    faces.extend((j+k,j+(k+1)%4,j+4) for k in range(4))
        for (points,faces),color in zip(leaves,('Shade','Green','Light')):
            mesh(name+' foliage',points,faces,('Lake willow' if broad else name)+' '+color,closed=False,layer='context')
