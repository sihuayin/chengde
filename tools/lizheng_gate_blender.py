"""Model Lizheng Gate and export its editable, portable and web versions.

blender -b -t 4 --python-exit-code 1 --python tools/lizheng_gate_blender.py
"""
import argparse
import json
import math
from pathlib import Path
import random
import subprocess
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from resort_eaves import drips
from blender_building_export import encode_runtime, export_glb

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-lizheng')
parser.add_argument('--runtime',type=Path,default=ROOT/'src/buildings/models/lizhengGateMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
args.runtime.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
layers = {}
for key,title in (
    ('near','Near detail · tiles, brickwork and screens'),
    ('shared','Structure · masonry and timber'),('far','Distant roof'),
    ('context','Photographed inscription and existing lanterns'),
):
    layers[key] = bpy.data.collections.new(title)
    scene.collection.children.link(layers[key])

materials, surface = {}, {}


def material(name, rgb, roughness, kind=None):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = tuple((((rgb>>bit)&255)/255)**2.2 for bit in (16,8,0))+(1,)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    materials[name] = mat
    if kind is not None:
        surface[name] = kind,rgb
    return mat


for name,rgb,rough,kind in (
    ('Grey brick',0x8e897c,.90,'grayBrick'),
    ('Deep mortar',0x7c776a,.93,'grayBrick'),
    ('Portal limestone',0xa49a88,.84,'cutStone'),
    ('Weathered limestone',0x958e80,.88,'stoneCoping'),
    ('Course coping',0xa6a090,.86,'stoneCoping'),
    ('Lacquer timber',0x8b4233,.54,'paintedPost'),
    ('Deep red frame',0x713b30,.70,'paintedBracket'),
    ('Sawn timber',0xa58e73,.78,'beamX'),
    ('Timber shadow',0x52382a,.80,'beamZ'),
    ('Screen backing',0x413c30,.84,'nanmu'),
    ('Screen redwood',0x865b3e,.71,'beamZ'),
    ('Ochre edging',0xa89463,.76,'beamX'),
    ('Patinated door studs',0x8e7952,.66,'beamZ'),
    ('Cyan lintel',0x325866,.69,'paintedBracket'),
    ('Green bracket paint',0x4a7263,.73,'paintedBracket'),
    ('Pale painted bands',0x839487,.76,'paintedBracket'),
    ('Unglazed roof tile',0x818074,.79,'historicTile'),
    ('Clay barrel ends',0x8e8c81,.81,'stoneCoping'),
    ('Clay ridge',0x76776e,.80,'stoneCoping'),
):
    material(name,rgb,rough,kind)
brick_colors = ('8c887e','939083','8c8a80','9a9486','868178','929086')
for i,rgb in enumerate(brick_colors):
    material(f'Brick shade {i}',int(rgb,16),.91,'stoneCoping')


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


rng = random.Random(448)
piers = ((-17.90,-12.10),(-7.90,-2.10),(2.10,7.90),(12.10,17.90))
for a,b in piers:
    block('Full-depth masonry pier',(a+b)/2,-4,0,b-a,9.46,11,'Grey brick',bevel=.037)
block('Masonry above the three openings',0,5.46,0,35.8,4.63,11,'Grey brick',bevel=.038)


def masonry_courses(a,b,low,high,side,edge=None):
    # Build thin stones into the face of the core, with varying widths and
    # staggered starts. The front and rear both read correctly in close shots.
    row_count = round((high-low)/.345)
    step = (high-low)/row_count
    for row in range(row_count):
        left = a
        while left<b-.09:
            span = rng.uniform(.58,.94)
            if left==a and row%2:
                span *= .56
            right = min(b,left+span)
            if 0<b-right<.28:
                right = b
            shade = rng.randrange(len(brick_colors))
            base = low+row*step+.011
            depth = (5.55 if edge is None else edge+.028)+rng.uniform(-.009,.009)
            # A chamfer on the visible face is enough; the rear is buried
            # in the wall core. Keep the mortar in the recessed base mesh.
            border = ((left+.009,base),(right-.009,base),(right-.009,base+step-.020),(left+.009,base+step-.020))
            face = ((left+.018,base+.009),(right-.018,base+.009),
                    (right-.018,base+step-.029),(left+.018,base+step-.029))
            rings = [[(u,y,side*d) if edge is None else (side*d,y,u) for u,y in ring]
                     for d,ring in ((depth-.061,border),(depth-.010,border),(depth,face))]
            loft('Individual masonry face',rings,f'Brick shade {shade}',layer='near')
            left = right


for side in (-1,1):
    for a,b in piers:
        masonry_courses(a,b,-.53,5.46,side)
    masonry_courses(-17.9,17.9,5.46,9.65,side)
    masonry_courses(-5.5,5.5,-.53,9.65,side,edge=17.9)
    for level,w,h,d in ((9.46,36.00,.17,.82),(9.60,36.22,.35,1.08),(9.92,36.29,.098,1.11)):
        block('Continuous parapet moulding',0,level,side*5.84,w,h,d,'Course coping',bevel=.029)
    for i in range(23):
        x = (i-11)*1.55
        block('Recessed parapet merlon',x,10,side*6.10,1.077,.755,.79,'Grey brick',bevel=.043)
        block('Bevelled merlon cap',x,10.735,side*6.10,1.107,.102,.829,'Course coping',bevel=.019)
        block('Merlon joint',x,10.373,side*6.105,1.002,.021,.768,'Deep mortar',layer='near')
    for center in (-10,0,10):
        # The inner portal edges follow the original 4.2 m opening.
        for direction in (-1,1):
            x = center+direction*2.287
            for i in range(7):
                block('Dressed stone jamb',x,-.31+i*.81,side*5.558,.369,.797,.282,
                      'Portal limestone' if i%3 else 'Weathered limestone',bevel=.015)
            block('Inner dressed return',center+direction*2.188,-.38,0,.175,5.84,10.93,
                  'Weathered limestone',bevel=.013)
        block('Deep portal lintel',center,5.423,side*5.571,4.93,.481,.352,'Portal limestone',bevel=.027)
        block('Stepped lintel weathering',center,5.886,side*5.568,4.98,.095,.231,'Weathered limestone',bevel=.014)

for i in range(15):
    block('Stone lintel soffit course',0,5.415,(i-7)*.728,4.14,.070,.713,
          'Weathered limestone',layer='near',bevel=.011)

# The central doors stay pinned against the jambs. The flanking doors are
# recessed behind the front plane of the masonry.
for sign in (-1,1):
    block('Open gate leaf',sign*1.994,-1.8,3.62,.195,7.16,2.93,'Deep red frame',bevel=.023)
    for z in (2.25,4.99):
        block('Open leaf end stile',sign*1.982,-.65,z,.219,6.0,.194,'Lacquer timber',bevel=.016)
    for y in (.38,2.72,4.82):
        block('Recessed open leaf crosspiece',sign*1.968,y,3.62,.236,.124,2.76,'Lacquer timber',bevel=.01)
    for z in (2.51,3.06,3.61,4.16,4.71):
        for y in (.69,1.31,1.93,2.55,3.17,3.79,4.41):
            x = sign*1.873
            block('Small open leaf studs',x,y,z,.033,.069,.069,'Patinated door studs',layer='near',bevel=.012)
    center = sign*10
    for direction in (-1,1):
        x = center+direction*1.057
        block('Recessed red door leaf',x,-1.8,4.69,2.105,7.25,.32,'Deep red frame',bevel=.021)
        for offset in (-.96,.96):
            block('Door stile',x+offset,-.88,4.879,.145,6.24,.116,'Lacquer timber',bevel=.013)
        for y in (.19,4.99):
            block('Door cross rail',x,y,4.897,1.96,.162,.133,'Lacquer timber',bevel=.014)
        for j in range(7):
            y = .57+j*.619
            for i in range(5):
                cx = x+(i-2)*.335
                a = [k*math.tau/8 for k in range(8)]
                rings = [[(cx+r*math.cos(t),y+r*math.sin(t),z) for t in a]
                         for z,r in ((4.855,.049),(4.929,.049),(4.954,.027))]
                loft('Domed door stud',rings,'Patinated door studs',layer='near')
        grip = x-direction*.77
        block('Ring handle backplate',grip,1.45,4.894,.151,.276,.113,'Patinated door studs',layer='near',bevel=.026)
        arc = [i*math.tau/16 for i in range(16)]
        tube = [i*math.tau/6 for i in range(6)]
        points = [(grip+(.101+.013*math.cos(b))*math.cos(a),
                   1.482+(.132+.013*math.cos(b))*math.sin(a),5.002+.013*math.sin(b))
                  for a in arc for b in tube]
        faces = [(i*6+j,i*6+(j+1)%6,((i+1)%16)*6+(j+1)%6,((i+1)%16)*6+j)
                 for i in range(16) for j in range(6)]
        mesh('Worn ring pull',points,faces,'Patinated door studs',layer='near')

# Substantial timber floor and an enclosed core leave the perimeter gallery open.
block('Stone gallery floor',0,10,0,29,.885,12,'Portal limestone',bevel=.050)
block('Dark timber core',0,10.875,0,24.8,4.80,7.66,'Timber shadow',bevel=.024)
for side in (-1,1):
    z = side*5.11
    for i in range(6):
        x = (i-2.5)*5.23
        cylinder('Stone column shoe',x,z,[(10.805,.336),(10.838,.343),(10.91,.331),(11.001,.266)],'Portal limestone')
        cylinder('Tapering lacquer post',x,z,[(10.974,.239),(11.15,.245),(15.17,.217),(15.43,.214)],
                 'Lacquer timber',28,smooth=True)
        cylinder('Restrained collar at post head',x,z,[(14.652,.226),(14.741,.229)],'Ochre edging',layer='near')
        for course,(y,r,w,finish) in enumerate(((14.66,.49,.34,'Deep red frame'),
                                      (14.83,.74,.31,'Green bracket paint'),(15.01,1.01,.26,'Cyan lintel'))):
            profile = [(-.28,0),(r-.29,0),(r-.075,.044),(r,.121),(r,.173),(-.25,.173)]
            rings = [[(x+s*w/2,y+h,z+side*d) for d,h in profile] for s in (-1,1)]
            loft(f'Stepped bracket {course+1}',rings,finish,bevel=.013)
        block('Bearing cap',x,15.15,z+side*.28,.676,.169,1.28,'Green bracket paint',bevel=.023)
        for axis in (-1,1):
            profile = [(.14,14.65),(.88,14.66),(.96,14.77),(.64,14.864),(.10,14.86)]
            rings = [[(x+axis*w,y,z+offset) for w,y in profile] for offset in (-.17,.17)]
            loft('Wing under the lintel',rings,'Green bracket paint',layer='near',bevel=.012)
    block('Blue-green main frieze',0,14.94,z,26.98,.53,.552,'Cyan lintel',bevel=.022)
    for y in (14.95,15.435):
        block('Muted ochre lintel band',0,y,z+side*.245,26.97,.055,.092,'Ochre edging',bevel=.009)
    for i in range(5):
        x = (i-2)*5.23
        block('Framed lintel inset',x,15.058,z+side*.305,4.75,.270,.082,'Green bracket paint',bevel=.018)
        block('Deep blue panel',x,15.091,z+side*.352,4.41,.196,.031,'Cyan lintel',bevel=.010)
        for y in (15.091,15.267):
            block('Thin ochre panel trim',x,y,z+side*.376,4.47,.016,.026,'Ochre edging',layer='near')
        for off in (-2.06,0,2.06):
            block('Painted lintel key',x+off,15.084,z+side*.379,.185,.225,.051,'Pale painted bands',layer='near',bevel=.011)
    for j in range(-17,18):
        x = j*.765
        block('Short bearing timber',x,15.45,z+side*.032,.31,.315,.77,'Cyan lintel',bevel=.013)
        block('Secondary bearing seat',x,15.684,z+side*.305,.51,.215,.83,'Green bracket paint',bevel=.012)
        block('Pale bracket end',x,15.517,z+side*.435,.19,.101,.067,'Pale painted bands',layer='near')


def line_in_screen(name, a, b, z, width, finish, side):
    ax,ay = a
    bx,by = b
    length = math.hypot(bx-ax,by-ay)
    if length<.02:
        return
    dx,dy = -(by-ay)*width/(2*length),(bx-ax)*width/(2*length)
    rings = [[(x+s*dx,y+s*dy,z+side*v) for x,y,s in ((ax,ay,-1),(bx,by,-1),(bx,by,1),(ax,ay,1))]
             for v in (-.016,.018)]
    loft(name,rings,finish,layer='near')


for side in (-1,1):
    for i in range(30):
        width = 26.15/30
        x = -13.075+(i+.5)*width
        z = side*3.987
        block('Recessed opaque screen backing',x,11.15,z-side*.117,width-.027,3.32,.161,'Screen backing')
        block('Redwood screen base panel',x,11.18,z-side*.025,width-.068,.59,.135,'Deep red frame',bevel=.010)
        for direction in (-1,1):
            block('Redwood screen stile',x+direction*.388,11.36,z,.064,3.103,.153,'Screen redwood',bevel=.008)
        for y in (11.753,13.114,14.435):
            block('Overhanging screen rail',x,y,z,width-.058,.082,.147,'Screen redwood',bevel=.007)
        for low, high in ((11.823,13.12),(13.18,14.44)):
            half = .366
            for direction in (-1,1):
                for step in range(-2,12):
                    intercept = step*.166
                    left = max(0,-intercept)
                    right = min(2*half,high-low-intercept)
                    if right-left<.025:
                        continue
                    line_in_screen('Intersecting diamond muntin',
                        (x+direction*(-half+left),low+intercept+left),
                        (x+direction*(-half+right),low+intercept+right),
                        z+side*(.062+.013*(direction>0)),.020,'Ochre edging',side)


def roof(u, v, t):
    return (u*(15.5-6.72*t),16+3.65*(.46*t+.54*t*t)+.71*(u*v)**6*(1-t)**2,v*7*(1-t))


for axis in (0,1):
    for side in (-1,1):
        point = lambda u,t:roof(side,u,t) if axis else roof(u,side,t)
        count = 42 if axis else 86
        for detailed in (True,False):
            cols,rows = (count*4,15) if detailed else (count//2,10)
            points,faces,uv = [],[],[]
            for row in range(rows+1):
                t = row/rows
                for col in range(cols+1):
                    q = col/cols
                    x,y,z = point(q*2-1,t)
                    if detailed:
                        crest = math.sin(math.pi*((q*count)%1))**1.5
                        y += crest*(.055-.018*t)*min(1,2*count*min(q,1-q))
                    points.append((x,y,z))
                    uv.append((q*count,t*(19.2 if axis else 21.9)))
            stride = cols+1
            for row in range(rows):
                for j in range(cols):
                    i = row*stride+j
                    face = (i,i+1,i+stride) if axis and row==rows-1 else (i,i+1,i+stride+1,i+stride)
                    faces.append(tuple(reversed(face)) if side==(1 if axis else -1) else face)
            mesh('Continuous curved roof tiles',points,faces,'Unglazed roof tile',closed=False,uv=uv,layer='near' if detailed else 'far')
        edge = [point(2*j/30-1,0) for j in range(31)]
        beam('Red painted eave fascia',[(x,y-.137,z) for x,y,z in edge],.258,.214,'Deep red frame')
        drips(mesh,point,count,axis,side,'Clay ridge',.129)
        beam('Continuous clay eave edge',[(x,y-.016,z) for x,y,z in edge],.196,.089,'Clay ridge')
        soffit = [(x*.84,y-.285,z*.75) for x,y,z in edge]
        faces = [(i,i+1,i+32,i+31) for i in range(30)]
        if side==(-1 if axis else 1):
            faces = [tuple(reversed(f)) for f in faces]
        mesh('Underside of the eave',edge+soffit,faces,'Timber shadow',closed=False)
        for j in range(count):
            u = 2*(j+.5)/count-1
            x,y,z = point(u,0)
            radius = .081+.004*math.sin(j*3.78+side)
            angles = [i*math.tau/8 for i in range(8)]
            def end_ring(depth,r):
                return [(x+side*depth,y-.018+r*math.sin(a),z+r*math.cos(a)) if axis else
                        (x+r*math.cos(a),y-.018+r*math.sin(a),z+side*depth) for a in angles]
            loft('Raised ceramic tile end',[end_ring(d,radius*s) for d,s in ((-.039,.91),(.116,1),(.141,.75),(.127,.50))],
                 'Clay barrel ends',layer='near')
            x1,y1,z1 = point(u,.27)
            start = (x-side*.025,y-.271,z) if axis else (x,y-.271,z-side*.025)
            beam('Exposed eave rafter',[start,(x1,y1-.365,z1)],.111,.142,'Timber shadow',layer='near')
            block('Pale sawn rafter end',start[0]+side*.007*axis,start[1]-.058,start[2]+side*.007*(1-axis),
                  .026 if axis else .101,.111,.101 if axis else .026,'Sawn timber',layer='near')

for sx in (-1,1):
    for sz in (-1,1):
        path = [roof(sx,sz,j/20) for j in range(21)]
        beam('Raised diagonal hip ridge',[(x,y+.080,z) for x,y,z in path],.278,.269,'Clay ridge',bevel=.043)
        # Two lifted clay courses echo the small upward tips in the photograph.
        for offset in (0,.094):
            tip = [(x,y+.178+offset,z) for x,y,z in path[:3]]
            beam('Upturned outer hip cap',tip,.213,.111,'Clay ridge',bevel=.024)
beam('Curved main ridge',[(-8.93,19.965,0),(-8.31,19.819,0),(8.31,19.819,0),(8.93,19.965,0)],
     .44,.346,'Clay ridge',bevel=.067)
for side in (-1,1):
    rings = [[(side*d,y+.076*math.sin(t),.168*math.cos(t)) for t in [i*math.tau/12 for i in range(12)]]
             for d,y in ((8.57,19.96),(8.94,20.02),(9.12,20.21),(9.15,20.34))]
    loft('Raised main ridge end',rings,'Clay ridge',bevel=.031)

# The original photographed stone plaque and frame lamps travel with the
# editable model and portable export. The site continues to light them in place.
existing = json.loads(subprocess.run(['node','--no-warnings',str(ROOT/'tools/lizheng_context.mjs')],
                            cwd=ROOT,capture_output=True,text=True,check=True).stdout)
plaque = material('Photographed stone inscription',0xffffff,.87)
tex = plaque.node_tree.nodes.new('ShaderNodeTexImage')
tex.image = bpy.data.images.load(str(ROOT/'src/buildings/nanmu.webp'))
tex.image.pack()
plaque.node_tree.links.new(tex.outputs['Color'],plaque.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
for x,y,z,w,h,d,color,*_ in existing['box']:
    name = f'Existing stone or lantern · {color:06x}'
    if name not in materials:
        material(name,color,.75)
    block('Existing plaque or frame lamp',x,y,z,w,h,d,name,layer='context',bevel=.004)
for a,b,c,d,_,_,w,h,u,v in existing['quad']:
    mesh('Stone inscription photo',[a,b,c,d],[(0,1,2,3)],plaque.name,layer='context',
         closed=False,uv=[(u,v),(u+w,v),(u+w,v+h),(u,v+h)])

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
            view.region_3d.view_location = (0,0,8.8)
            view.region_3d.view_rotation = Vector((.53,.83,-.13)).to_track_quat('-Z','Y')
            view.region_3d.view_distance = 48
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'丽正门_门楼精修.blend'))
export_glb(scene,args.output/'丽正门_门楼精修.glb')
