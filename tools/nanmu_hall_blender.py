"""Refine the main hall in Blender and export its near and distant meshes.

blender -b -t 4 --python-exit-code 1 --python tools/nanmu_hall_blender.py
"""
import argparse
from collections import defaultdict
import json
import math
from pathlib import Path
import subprocess
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from resort_eaves import drips
from blender_building_export import encode_runtime, export_glb

ROOT = Path(__file__).resolve().parents[1]
BUILDINGS = ROOT/'src/buildings'
REGIONS = json.loads((BUILDINGS/'nanmuPhotoRegions.json').read_text())
parser = argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-nanmu')
parser.add_argument('--runtime',type=Path,default=BUILDINGS/'models/nanmuHallMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
args.runtime.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
layers = {}
for key,title in (
    ('near','Close roof and hand-finished details'),('shared','Colonnade, structure and coffered ceiling'),
    ('far','Distant roof'),('context','Existing floor, screens and throne furnishings'),
):
    layers[key] = bpy.data.collections.new(title)
    scene.collection.children.link(layers[key])
materials, surface = {}, {}


def material(name, rgb, roughness, kind=None, image=None):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = tuple((((rgb>>bit)&255)/255)**2.2 for bit in (16,8,0))+(1,)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    if image:
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = image
        mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    materials[name] = mat
    if kind:
        surface[name] = kind,rgb
    return mat


for name,rgb,rough,kind in (
    ('Grey barrel tile',0x6d706a,.82,'historicTile'),
    ('Eave tile ends',0x858276,.83,'stoneCoping'),
    ('Covered stoneware ridges',0x747267,.84,'stoneCoping'),
    ('Column plinth',0xa59a89,.84,'stoneCoping'),
    ('Carved limestone collar',0xa79b8c,.83,'cutStone'),
    ('Warm nanmu posts',0x694530,.65,'paintedPost'),
    ('Deep nanmu stain',0x563a2b,.76,'nanmu'),
    ('Sawn nanmu',0x906447,.73,'beamX'),
    ('Under eave',0x594538,.80,'beamX'),
    ('Coffer framing',0x6b4a37,.78,'chamberWood'),
    ('Coffer framing edge',0x866149,.76,'chamberWood'),
    ('Deep coffer',0x574031,.87,'chamberWood'),
    ('Gable plank',0x634734,.77,'nanmu'),
    ('Dark gable plank',0x523c30,.81,'nanmu'),
    ('Faint red eave line',0x763c31,.79,'paintedBracket'),
):
    material(name,rgb,rough,kind)
photo = bpy.data.images.load(str(BUILDINGS/'nanmuPhoto.webp'))
photo.pack()
material('Photographed wood and ceiling',0xffffff,.79,'nanmuPhoto',photo)
ornaments = bpy.data.images.load(str(BUILDINGS/'nanmu.webp'))
ornaments.pack()
material('Existing carved and painted furnishings',0xffffff,.74,image=ornaments)

def mesh(name, points, faces, finish, *, layer='shared', bevel=0, uv=None, closed=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata([(x,-z,y) for x,y,z in points],[],faces)
    data.update()
    obj = bpy.data.objects.new(name,data)
    layers[layer].objects.link(obj)
    obj.data.materials.append(materials[finish])
    if closed:
        editable = bmesh.new()
        editable.from_mesh(data)
        bmesh.ops.recalc_face_normals(editable,faces=list(editable.faces))
        editable.to_mesh(data)
        editable.free()
    if uv is not None:
        coords = data.uv_layers.new(name='Surface coordinates').data
        for loop in data.loops:
            coords[loop.index].uv = uv[loop.vertex_index]
    if bevel:
        mod = obj.modifiers.new('Light-catching arris','BEVEL')
        mod.width = bevel
        mod.segments = 1
    return obj


def block(name,x,y,z,w,h,d,finish,**options):
    # The Y argument is the lower face, matching the retained scene framing.
    vertices = [(x+i*w/2,y+j*h,z+k*d/2) for k in (-1,1) for j in (0,1) for i in (-1,1)]
    return mesh(name,vertices,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],finish,**options)


def loft(name,rings,finish,**options):
    n = len(rings[0])
    faces = [(a+i,a+(i+1)%n,a+(i+1)%n+n,a+i+n) for a in range(0,(len(rings)-1)*n,n) for i in range(n)]
    b = (len(rings)-1)*n
    faces += [tuple(reversed(range(n))),tuple(range(b,b+n))]
    return mesh(name,[p for ring in rings for p in ring],faces,finish,**options)


def beam(name,path,width,height,finish,**options):
    rings = []
    for i,(x,y,z) in enumerate(path):
        a,b = path[max(i-1,0)],path[min(i+1,len(path)-1)]
        dx,dz = b[0]-a[0],b[2]-a[2]
        length = math.hypot(dx,dz)
        nx,nz = -dz/length*width/2,dx/length*width/2
        rings.append([(x+nx*s,y+height/2*v,z+nz*s) for s,v in ((-1,-1),(1,-1),(1,1),(-1,1))])
    return loft(name,rings,finish,**options)


def cylinder(name,x,z,levels,finish,sectors=20,smooth=False,**options):
    arc = [i*math.tau/sectors for i in range(sectors)]
    rings = [[(x+r*math.cos(t),y,z+r*math.sin(t)) for t in arc] for y,r in levels]
    obj = loft(name,rings,finish,**options)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = abs(p.normal.z)<.6
    return obj


# Building coordinates match the live hall floor and its vertical scale.
V = .84
HIPS = .35


def hall_block(name,x,y,z,w,h,d,finish,**options):
    return block(name,x,y*V,z,w,h*V,d,finish,**options)


def photographed(name, points, label, *, layer='shared', rotation=0):
    u,v,w,h = REGIONS[label]
    uv = [(u,v),(u+w,v),(u+w,v+h),(u,v+h)]
    uv = uv[rotation:]+uv[:rotation]
    return mesh(name,points,[(0,1,2,3)],'Photographed wood and ceiling',layer=layer,closed=False,uv=uv)


for side in (-1,1):
    depth = side*8.92
    for i in range(8):
        x = i*5-17.5
        hall_block('Bevelled square base',x,-.012,depth,.783,.091,.77,'Column plinth',bevel=.023)
        cylinder('Shaped limestone column shoe',x,depth,
                 [(y*V,r) for y,r in ((.075,.39),(.14,.382),(.20,.341),(.271,.326),(.297,.284))],
                 'Carved limestone collar',28,smooth=True)
        cylinder('Tapered warm timber column',x,depth,
                 [(y*V,r) for y,r in ((.286,.283),(.39,.276),(4.94,.249),(5.26,.246))],
                 'Warm nanmu posts',28,smooth=True)
        # Vertical grain comes from a column crop, on the solid lantern-side
        # face of the short collar so the round shaft keeps its shape.
        hall_block('Timber bottom collar',x,.294,depth,.544,.182,.544,'Deep nanmu stain',bevel=.021)
        z = depth+side*.274
        verts = [(x-.247,.331*V,z),(x+.247,.331*V,z),(x+.247,.464*V,z),(x-.247,.464*V,z)]
        if side<0:
            verts.reverse()
        photographed('Photographed column grain on foot collar',verts,'column',layer='near')
        hall_block('Square bearing block',x,4.43,depth,.53,.155,.515,'Deep nanmu stain',bevel=.026)
        for level,(y,reach,w) in enumerate(((4.51,.43,.45),(4.66,.70,.34),(4.81,.94,.31))):
            profile = [(-.33,0),(.11,0),(reach-.27,.033),(reach-.10,.087),(reach,.139),(reach,.201),(-.30,.201)]
            rings = [[(x+s*w/2,(y+h)*V,depth+side*d) for d,h in profile] for s in (-1,1)]
            loft(f'Stepped carved bearing arm {level+1}',rings,'Deep nanmu stain',bevel=.018)
        for direction in (-1,1):
            wing = [(0,4.65),(.50,4.66),(.73,4.80),(.83,4.94),(.77,5.01),(0,5.01)]
            rings = [[(x+direction*t,y*V,depth+d) for t,y in wing] for d in (-.142,.142)]
            loft('Short splayed bracket wing',rings,'Sawn nanmu',bevel=.013,layer='near')
        hall_block('Transverse beam end',x,5.12,side*8.70,.39,.41,2.89,'Deep nanmu stain',bevel=.019)
    hall_block('Continuous portico beam',0,4.97,depth,35.84,.52,.42,'Deep nanmu stain',bevel=.024)
    hall_block('Upper beam bead',0,5.46,depth,36.04,.135,.49,'Sawn nanmu',bevel=.015)
    hall_block('Timber closure behind upper bead',0,5.543,depth,36.0,.323,.312,'Under eave',bevel=.012)
    for i in range(7):
        x = (i-3)*5
        p = [(x-2.21,5.03*V,depth+side*.214),(x+2.21,5.03*V,depth+side*.214),
             (x+2.21,5.445*V,depth+side*.214),(x-2.21,5.445*V,depth+side*.214)]
        if side<0:
            p.reverse()
        photographed('Photographed grain in unpainted beam face',p,'beam',layer='near')


def roof(u,side,t):
    return (u*(20-3.6*min(1,t/HIPS)),
            V*(6.21+4.65*t*(.57+.43*t)+.84*u**8*(1-t)**2),side*11*(1-t))


def end_roof(u,side,t):
    x,y,z = roof(side,1,t*HIPS)
    return x,y-.49*(1-u*u)*(1-t),u*z


def tiled_surface(point, count, side, axis):
    for detailed in (True,False):
        nx, ny = (count*4,16 if not axis else 8) if detailed else (count//2,10 if not axis else 5)
        points,uv,faces = [],[],[]
        courses = math.dist(point(0,0),point(0,1))/.345
        split = round(ny*HIPS)
        stations = ([i/ny for i in range(ny+1)] if axis else
                    [HIPS*i/split for i in range(split)] +
                    [HIPS+(1-HIPS)*i/(ny-split) for i in range(ny-split+1)])
        for t in stations:
            for i in range(nx+1):
                q = i/nx
                x,y,z = point(q*2-1,t)
                if detailed:
                    crest = math.sin(math.pi*((q*count)%1))**1.35
                    y += crest*(.058-.020*t)*min(1,2*count*min(q,1-q))
                points.append((x,y,z))
                uv.append((q*count,t*courses))
        for j in range(ny):
            for i in range(nx):
                a = j*(nx+1)+i
                f = (a,a+1,a+nx+2,a+nx+1)
                faces.append(tuple(reversed(f)) if side==(1 if axis else -1) else f)
        mesh('Continuous grey barrel courses',points,faces,'Grey barrel tile',layer='near' if detailed else 'far',
             closed=False,uv=uv)


def eave(point, count, side, axis):
    edge = [point(2*i/34-1,0) for i in range(35)]
    beam('Timber fascia',[ (x,y-.139,z) for x,y,z in edge],.240,.230,'Under eave',bevel=.012)
    beam('Weathered thin red eave edge',[(x,y-.032,z) for x,y,z in edge],.253,.059,'Faint red eave line')
    drips(mesh,point,count,axis,side,'Covered stoneware ridges',.132)
    beam('Clay bedding course',[(x,y+.008,z) for x,y,z in edge],.217,.057,'Covered stoneware ridges')
    lining_edge = [(x,y-.237,z) for x,y,z in edge]
    inset = [(x*.902,5.572*V,z*.828) for x,y,z in edge]
    faces = [(i,i+1,i+36,i+35) for i in range(34)]
    if side==(-1 if axis else 1):
        faces = [tuple(reversed(f)) for f in faces]
    mesh('Continuous eave lining',lining_edge+inset,faces,'Under eave',closed=False)
    angles = [i*math.tau/8 for i in range(8)]
    for i in range(count):
        u = 2*(i+.5)/count-1
        x,y,z = point(u,0)
        r = .085+.004*math.sin(i*3.88)
        def ring(out, radius):
            return [(x+side*out,y-.016+radius*math.sin(a),z+radius*math.cos(a)) if axis else
                    (x+radius*math.cos(a),y-.016+radius*math.sin(a),z+side*out) for a in angles]
        loft('Covered barrel tile end',[ring(d,r*s) for d,s in ((-.046,.95),(.124,1),(.154,.76),(.142,.51))],
             'Eave tile ends',layer='near')
        a = (x-side*.038,y-.277,z) if axis else (x,y-.277,z-side*.038)
        b = (x*.902,5.572*V-.032,z*.828)
        beam('Straight sawn rafter',[a,b],.111,.123,'Under eave',layer='near')
        block('Light sawn rafter end',a[0]+side*.013*axis,a[1]-.058,a[2]+side*.013*(1-axis),
              .026 if axis else .105,.115,.105 if axis else .026,'Sawn nanmu',layer='near')


for side in (-1,1):
    for axis in (0,1):
        point = (lambda u,t:end_roof(u,side,t)) if axis else (lambda u,t:roof(u,side,t))
        count = 66 if axis else 120
        tiled_surface(point,count,side,axis)
        eave(point,count,side,axis)
    for sign in (-1,1):
        hip = [roof(side,sign,HIPS*i/18) for i in range(19)]
        rake = [roof(side,sign,HIPS+(1-HIPS)*i/18) for i in range(19)]
        beam('Rounded diagonal hip ridge',[(x,y+.077,z) for x,y,z in hip],.282,.229,'Covered stoneware ridges',bevel=.039)
        beam('Trim above timber gable',[(x+side*.024,y+.035,z) for x,y,z in rake],.231,.191,
             'Covered stoneware ridges',bevel=.033)
    wide = 11*(1-HIPS)
    for i in range(34):
        a,b = wide*(2*i/34-1),wide*(2*(i+1)/34-1)
        def top(z): return roof(side,1,1-abs(z)/11)[1]-.039
        x = side*16.40
        low = end_roof(0,side,1)[1]-.061
        points = [(x,low,a),(x,low,b),(x,top(b),b),(x,top(a),a)]
        mesh('Vertically boarded gable',points,[(3,2,1,0) if side>0 else (0,1,2,3)],
             'Dark gable plank' if i%6 in (0,2) else 'Gable plank',closed=False)
        if i:
            block('Gable board cover strip',x+side*.012,low,a,.037,max(.03,top(a)-low),.038,
                  'Deep nanmu stain',layer='near')
    beam('Lower gable collar',[(side*16.43,low+.102,-wide),(side*16.43,low+.102,wide)],.18,.145,'Under eave',bevel=.02)
beam('Grey covered main ridge',[(-16.58,9.334,0),(-15.99,9.197,0),(15.99,9.197,0),(16.58,9.334,0)],
     .414,.262,'Covered stoneware ridges',bevel=.052)

# The visible ceiling is under the hallway roof, with shadowed, shallow inset
# boards separated by raised timber rails. Actual grain is sampled per coffer.
hall_block('Closed timber ceiling',0,5.854,0,36.26,.18,19.50,'Deep coffer')
for i in range(-28,29):
    x = i*.625
    hall_block('Long coffer muntin',x,5.736,0,.088,.124,19.4,'Coffer framing',bevel=.009,layer='near')
for j in range(-15,16):
    z = j*.625
    hall_block('Cross coffer muntin',0,5.725,z,35.073,.123,.087,'Coffer framing edge',bevel=.009,layer='near')
for i in range(-28,28):
    for j in range(-15,15):
        x,z = (i+.5)*.625,(j+.5)*.625
        y,r = 5.848*V,.274
        coords = [(x-r,y,z-r),(x+r,y,z-r),(x+r,y,z+r),(x-r,y,z+r)]
        photographed('Inset timber ceiling board',coords,('cofferA','cofferB','cofferC')[(i*5+j*7)%3],
                     layer='near',rotation=(i+j)%4)

# The stand-alone model includes the existing entrance, screens and throne,
# with their atlas coordinates, in a separate collection.
data = json.loads(subprocess.run(['node','--no-warnings',str(ROOT/'tools/nanmu_context.mjs')],
                                cwd=ROOT,capture_output=True,text=True,check=True).stdout)
ox,oy,oz = data['origin']
patches = defaultdict(lambda:([],[],[]))


def context_kind(color,kind):
    if kind==53:
        return 'Photographed wood and ceiling'
    if kind in (21,29,36,41):
        return 'Existing carved and painted furnishings'
    name = f'Scene material {kind} · {color:06x}'
    if name not in materials:
        material(name,color,.65 if kind in (25,27) else .82)
    return name


for x,y,z,w,h,d,color,*kind in data['box']:
    block('Retained hall component',x-ox,y-oy,z-oz,w,h,d,context_kind(color,kind[0] if kind else 0),layer='context')
for a,b,w,h,color,kind in data['line']:
    beam('Retained timber',[(x-ox,y-oy-h/2,z-oz) for x,y,z in (a,b)],w,h,context_kind(color,kind),layer='context')
for x,y,z,r,R,h,n,color,kind in data['drum']:
    if min(r,R)>.0001:
        cylinder('Retained turned furnishing',x-ox,z-oz,[(y-oy,r),(y-oy+h,R)],context_kind(color,kind),n,layer='context')
for a,b,c,d,color,kind,*mapping in data['quad']:
    points,faces,uv = patches[context_kind(color,kind)]
    i = len(points)
    vertices = (a,b,c) if c==d else (a,b,c,d)
    if mapping and isinstance(mapping[-1],list):
        coords = mapping[-1]
    else:
        w,h,u,v = (mapping+[1,1,0,0][len(mapping):])[:4]
        coords = ((u,v),(u+w,v),(u+w,v+h),(u,v+h))
    faces.append(tuple(range(i,i+len(vertices))))
    points.extend((x-ox,y-oy,z-oz) for x,y,z in vertices)
    uv.extend(coords[:len(vertices)])
for finish,(points,faces,uv) in patches.items():
    mesh('Retained inlays and carved faces',points,faces,finish,layer='context',closed=False,uv=uv)

encode_runtime(args.runtime,Path(__file__).name,layers,surface)
layers['far'].hide_viewport = True
layers['far'].hide_render = True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view = area.spaces.active
            view.shading.color_type = 'MATERIAL'
            view.shading.show_cavity = True
            view.overlay.show_floor = False
            view.overlay.show_axis_x = False
            view.overlay.show_axis_y = False
            view.region_3d.view_location = (0,0,3.3)
            view.region_3d.view_rotation = Vector((.53,.83,-.19)).to_track_quat('-Z','Y')
            view.region_3d.view_distance = 45
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'澹泊敬诚殿_实景贴图精修.blend'))
export_glb(scene,args.output/'澹泊敬诚殿_实景贴图精修.glb')
