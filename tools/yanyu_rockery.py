"""Mossy Rock scan, weathered ledges and pinnate understory for Yanyu."""
import math
import random
import bpy
import numpy as np
from mathutils import Vector


def rock_material(path, materials, surface):
    # Split the same packed web tile without requiring the original 4K scans.
    scan = bpy.data.images.load(str(path))
    scan.colorspace_settings.name = 'Non-Color'
    w,h = scan.size[0]//2,scan.size[1]
    rgba = np.empty((h,w*2,4),dtype=np.float32)
    scan.pixels.foreach_get(rgba.ravel())
    bpy.data.images.remove(scan)
    mat = bpy.data.materials.new('Lichen stone')
    connect_scan(mat,rgba[:,:w],rgba[:,w:],'Lichen')
    materials[mat.name] = mat
    surface[mat.name] = ('mossRock',0xFFF9ED)


def connect_scan(mat, colour, fields, label):
    h,w = colour.shape[:2]
    mat.use_nodes = True
    mat.diffuse_color = (.24,.19,.13,1)
    tree = mat.node_tree
    bsdf = tree.nodes.get('Principled BSDF')

    def packed(name, pixels, y, color=False):
        image = bpy.data.images.new(name,width=w,height=h,alpha=False)
        if not color:
            image.colorspace_settings.name = 'Non-Color'
        image.pixels.foreach_set(np.ascontiguousarray(pixels).ravel())
        image.update()
        image.pack()
        texture = tree.nodes.new('ShaderNodeTexImage')
        texture.image = image
        texture.location = (-910,y)
        return texture.outputs['Color']
    tree.links.new(packed(label+' colour',colour,400,True),bsdf.inputs['Base Color'])
    norm = fields.copy()
    norm[:,:,2] = .5+.5*np.sqrt(np.maximum(0,1-((fields[:,:,:2]*2-1)**2).sum(axis=2)))
    normal = tree.nodes.new('ShaderNodeNormalMap')
    normal.inputs['Strength'].default_value = .74
    normal.location = (-530,-170)
    tree.links.new(packed(label+' normal',norm,-230),normal.inputs['Color'])
    tree.links.new(normal.outputs['Normal'],bsdf.inputs['Normal'])
    rough = fields.copy()
    rough[:,:,:3] = fields[:,:,2:3]
    tree.links.new(packed(label+' roughness',rough,80),bsdf.inputs['Roughness'])


def tree_bark(mat, folder, key):
    def load(key):
        image = bpy.data.images.load(str(folder/(key+'.webp')))
        image.colorspace_settings.name = 'Non-Color'
        w,h = image.size
        rgba = np.empty((h,w,4),dtype=np.float32)
        image.pixels.foreach_get(rgba.ravel())
        bpy.data.images.remove(image)
        return rgba
    connect_scan(mat,load(key),load(key+'Surface'),mat.name)


def fern(mesh,origin,size,rng):
    # Bow the rachis towards the ground and fold paired pinnae along it.
    points,faces = [],[]
    for j in range(rng.randrange(5,8)):
        a = j*2.4+rng.uniform(-.42,.42)
        side = Vector((-math.sin(a),0,math.cos(a)))
        up = Vector((0,1,0))
        front = side.cross(up)*-1
        length = size*rng.uniform(.71,1.13)
        incline = rng.uniform(.62,1.19)
        def axis(t):
            return origin+length*(up*(t*incline-.56*t*t)+front*(.31*t+.39*t*t))
        previous = None
        for k in range(10):
            t = k/9
            base = axis(t)
            width = max(.0018,length*(.010-.006*t))
            points.extend([base-side*width,base+side*width])
            i = len(points)-2
            if previous is not None:
                faces.append((previous,previous+1,i+1,i))
            previous = i
            if k<2 or k==9:
                continue
            for sign in (-1,1):
                span = length*(.029+.176*math.sin(math.pi*t))*rng.uniform(.81,1.17)
                tip = base+side*span*sign+front*length*.118+up*span*rng.uniform(-.39,.24)
                mid = base.lerp(tip,.43)+up*(.11*span)
                delta = (front+up*(incline-t))*length*.031
                q = len(points)
                points.extend([base,mid-delta,tip,mid+delta,mid+up*(.046*span)])
                faces.extend([(q,q+1,q+4),(q+1,q+2,q+4),(q+2,q+3,q+4),(q+3,q,q+4)])
    obj = mesh('Fern rosette',points,faces,rng.choice(('Sage','Reed green','Fern shade','Fern light')),
               closed=False,layer='near')
    obj.data.materials[0].use_backface_culling = False


def weathered(mesh,rings,x,y,z,w,d,h,seed,large,name=None):
    rng = random.Random(9172+seed)
    n = len(rings[0])
    # Refine the main edges and retain the sharper re-entrant notches.
    # Use symmetric neighbours around the UV seam so it cannot open.
    rows = []
    for k,ring in enumerate(rings):
        row = []
        for i,p in enumerate(ring):
            p = Vector(p)
            q = (Vector(ring[i-1])+Vector(ring[(i+1)%n]))*.5
            r = (Vector(rings[max(0,k-1)][i])+Vector(rings[min(len(rings)-1,k+1)][i]))*.5
            row.append(p.lerp(q,.35).lerp(r,.20 if k>1 else .04))
        if rows and large:
            prev = rows[-1]
            mid = []
            for i,(a,b) in enumerate(zip(prev,row)):
                v = a.lerp(b,.50)
                radial = Vector((v.x-x,0,v.z-z)).normalized()
                v += radial*rng.uniform(-.032,.035)*min(w,d)
                mid.append(v)
            rows.append(mid)
        rows.append(row)
    # Match the endpoints on both half-circuits. Skew the interior of
    # the second half and keep the turns out of the main approach view.
    points,uv,faces = [],[],[]
    last = len(rows)-1
    shoulder = last-(4 if large else 2)
    span = min(.94,max(.42,1.08*w))
    height = min(.93,max(.31,h*.63))
    u0,v0 = rng.uniform(.025,.975-span),rng.uniform(.025,.975-height)
    cols = n//2+1
    # Use average arc length along each row transition instead of assigning
    # equal UV space to a three-centimetre crack and a half-metre wall.
    heights = [0.]
    for a,b in zip(rows,rows[1:shoulder+1]):
        heights.append(heights[-1]+sum((v-u).length for u,v in zip(a,b))/n)
    for section in range(2):
        for k,row in enumerate(rows[:shoulder+1]):
            for i in range(cols):
                j = (section*(cols-1)+i+n//8)%n
                a = len(points)
                points.append(row[j])
                along = i/(cols-1)
                t = heights[k]/heights[-1]
                if section:
                    along = 1-along+.082*math.sin(math.tau*along)
                    t += .34*t*(1-t)*math.sin(math.pi*along)
                uv.append((u0+along*span,v0+height*t))
                if k and i:
                    faces.append((a-cols-1,a-1,a,a-cols))
    # Cap each end separately; trace the true perimeter at the shared rim.
    for indices,top in [(range(shoulder,last+1),True),([0],False)]:
        start = len(points)
        for k in indices:
            for i,p in enumerate(rows[k]):
                a = len(points)
                b = a-i+(i+1)%n
                points.append(p)
                uv.append((.5+.27*(p.x-x)/w,.5+.27*(p.z-z)/d))
                if k!=indices[0]:
                    faces.append((a-n,a,b,b-n))
        cap = tuple(range(len(points)-n,len(points)))
        faces.append(cap[::-1] if top else cap)
    assert all(.008<a<.992 and .008<b<.992 for a,b in uv)
    obj = mesh(name or ('Folded rockery' if large else 'Garden outcrop'),points,faces,'Lichen stone',
               uv=uv,layer='near',closed=False)
    for poly in obj.data.polygons:
        poly.use_smooth = True

    # Roots sit a little inside an exposed bed, not in the air above it.
    for k in ([6,14,20] if large and h>1.3 else [3] if h>.54 and not name else []):
        i = rng.randrange(n//4,n//2+1)
        p = rows[k][i].copy()
        p = p.lerp(Vector((x,p.y,z)),.038)
        p.y -= .024
        fern(mesh,p,min(.67,.29+h*.13)*rng.uniform(.7,1.23),rng)


def understory(context,mesh):
    rng = random.Random(484)
    for group in ('tufts','understory'):
        chosen = []
        for x,y,z,size in context[group]:
            if size<.33 or rng.random()>.43:
                continue
            if any(math.hypot(x-a,z-b)<.49 for a,b in chosen):
                continue
            if group=='tufts' and (abs(x)<3.6 or abs(z-17.5)<.55):
                continue
            chosen.append((x,z))
            fern(mesh,Vector((x,y-.052,z)),size*rng.uniform(1.02,1.48),rng)
