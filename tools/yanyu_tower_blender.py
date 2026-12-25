"""Build the exterior of Yanyu Tower in Blender with a matched distant roof.

blender -b -t 4 --python-exit-code 1 --python tools/yanyu_tower_blender.py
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

sys.path.insert(0, str(Path(__file__).resolve().parent))
from yanyu_shore import build_shore
from yanyu_grove import build_grove
from yanyu_veranda import build_veranda, garden_windows
from yanyu_gallery import upper_gallery
from yanyu_west_corridor import west_corridor
from yanyu_fascia import build_fascia
from yanyu_column_stones import column_stones
from yanyu_entrance import door_lock, apron_line, door_roundels, apron_scroll, transom, TRANSOM_SILL, west_end_door
from yanyu_tablet import inscription,tablet_fittings
from yanyu_rockery import tree_bark,rock_material,weathered,understory
from blender_building_export import encode_runtime, export_glb

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=ROOT/'build/blender-yanyu')
parser.add_argument('--runtime', type=Path, default=ROOT/'src/buildings/models/yanyuTowerMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True, exist_ok=True)
args.runtime.parent.mkdir(parents=True, exist_ok=True)
source = subprocess.run(['node','--no-warnings',str(ROOT/'tools/yanyu_context.mjs')],cwd=ROOT,
                        check=True,capture_output=True,text=True)
context = json.loads(source.stdout)
BAYS = context['bays']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
layers = {}
for key, name in (
    ('near','Near geometry'),('shared','Structure and silhouette'),
    ('far','Distant roof surfaces'),('context','Existing terrace and joinery')
):
    layers[key] = bpy.data.collections.new(name)
    scene.collection.children.link(layers[key])

materials = {}
surface = {}
for finish, kind, color, roughness in (
    ('Corridor lacquer','paintedPost',0x34675E,.61),
    ('Lime wall','limewash',0xE5DFD2,.92),
    ('Ink moulding','paintedBracket',0x283B3B,.66),
    ('Recess timber','beamX',0x54312B,.74),
    ('Recess floor','beamZ',0x795239,.66),
    ('Screen fret','paintedBracket',0x48302B,.68),
    ('Dark pin','beamX',0x593A29,.80),
    ('Warm decking','beamX',0xAE8159,.69),
    ('Bank soil','courtSoil',0x716B4A,.95),
    ('Pond jade','lilyPad',0x476937,.45),
    ('Pond olive','lilyPad',0x768339,.49),
    ('Pond lime','lilyPad',0x92A54F,.42),
    ('Outer petal','lilyPetal',0xE99BA9,.52),
    ('Ivory petal','lilyPetal',0xFFF1DF,.47),
    ('Anthers','lilyPetal',0xFFB738,.59),
    ('Willow bark','beamX',0x706052,.93),
    ('Pine bark','beamX',0x493727,.92),
    ('Birch bark','beamX',0xC9C1AD,.82),
    ('Fissured bark','beamX',0x604736,.91),
    ('Old pine Shade','gardenSedge',0x293F26,.88),
    ('Old pine Green','gardenSedge',0x415A31,.84),
    ('Old pine Light','gardenSedge',0x658046,.78),
    ('Lake willow Shade','gardenSedge',0x445527,.85),
    ('Lake willow Green','gardenSedge',0x688537,.8),
    ('Lake willow Light','gardenSedge',0x92A84D,.76),
    ('Fern shade','gardenSedge',0x3D5C28,.83),
    ('Fern light','gardenSedge',0x829838,.78),
    ('Sage','gardenSedge',0x687D42,.85),
    ('Reed green','gardenSedge',0x506332,.90),
    ('Olive tips','gardenSedge',0x8D954F,.87),
    ('Clay tiles','historicTile',0x6D6B62,.80),
    ('Lighter clay','stoneCoping',0x969286,.82),
    ('Oxidised clay','stoneCoping',0x817C71,.87),
    ('Covered ridges','stoneCoping',0x777268,.83),
    ('Smoked ceramic','stoneCoping',0x4D4A43,.84),
    ('Grey gable frame','cutStone',0x8A8074,.82),
    ('Rafter ends','beamX',0xAA8D6C,.76),
    ('Rafters','beamZ',0x764B3B,.79),
    ('Dark soffit','beamX',0x4C3930,.83),
    ('Red lacquer','paintedPost',0x903C34,.58),
    ('Deep red lacquer','paintedBracket',0x72362E,.62),
    ('Worn red edge','paintedBracket',0xA05D49,.69),
    ('Green paint','paintedBracket',0x38645A,.66),
    ('Rail lacquer','paintedBracket',0x9F483B,.57),
    ('Baluster blue','paintedBracket',0x4679A4,.58),
    ('Blue-green paint','paintedBracket',0x345A68,.67),
    ('Pale green trim','paintedBracket',0x709081,.72),
    ('Celadon fret','paintedBracket',0x809980,.64),
    ('Window wood','paintedBracket',0x687866,.75),
    ('Brass fittings','exteriorBrass',0xD9A555,.41),
    ('Aged bronze','exteriorBrass',0x604434,.57),
    ('Leaf gold','exteriorBrass',0xE1B875,.51),
    ('Ochre trim','beamX',0xB39864,.76),
    ('Stone cornice','cutStone',0xB7AE9D,.82),
    ('Pale capstone','stoneCoping',0xC9BFAD,.80),
    ('Weathered balustrade','stoneCoping',0xB8AC99,.84),
    ('Stone plinth','dressedFoundation',0xA89C87,.89),
):
    surface[finish] = (kind,color)
    materials[finish] = bpy.data.materials.new(finish)
    materials[finish].diffuse_color = tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    materials[finish].use_nodes = True
    bsdf = materials[finish].node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = materials[finish].diffuse_color
    bsdf.inputs['Roughness'].default_value = roughness
    if kind=='exteriorBrass':
        bsdf.inputs['Metallic'].default_value = .72


def mesh(name, points, faces, finish, *, layer='shared', bevel=0, closed=True, uv=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata([(x,-z,y) for x,y,z in points],[],faces)
    data.update()
    obj = bpy.data.objects.new(name,data)
    layers[layer].objects.link(obj)
    data.materials.append(materials[finish])
    if closed:
        editable = bmesh.new()
        editable.from_mesh(data)
        bmesh.ops.recalc_face_normals(editable,faces=list(editable.faces))
        editable.to_mesh(data)
        editable.free()
    if uv is not None:
        name = 'Course or painting coordinates'
        for loop, value in zip(data.loops, data.uv_layers.new(name=name).data):
            value.uv = uv[loop.vertex_index]
    if bevel:
        modifier = obj.modifiers.new('Cut edges','BEVEL')
        modifier.width = bevel
        modifier.segments = 1
    return obj


def block(name, center, size, finish, **options):
    points = [tuple(c+sign*d/2 for c,d,sign in zip(center,size,(i,j,k)))
              for k in (-1,1) for j in (-1,1) for i in (-1,1)]
    return mesh(name,points,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],finish,**options)


def loft(name, rings, finish, **options):
    n = len(rings[0])
    faces = [(a+i,a+(i+1)%n,a+(i+1)%n+n,a+i+n)
             for a in range(0,(len(rings)-1)*n,n) for i in range(n)]
    b = (len(rings)-1)*n
    faces += [tuple(reversed(range(n))),tuple(range(b,b+n))]
    return mesh(name,[p for ring in rings for p in ring],faces,finish,**options)


def beam(name,path,width,height,finish,**options):
    rings = []
    for i,(x,y,z) in enumerate(path):
        a,b = path[max(i-1,0)],path[min(i+1,len(path)-1)]
        dx,dz = b[0]-a[0],b[2]-a[2]
        norm = math.hypot(dx,dz)
        sx,sz = -dz*width/(2*norm),dx*width/(2*norm)
        rings.append([(x+sx*s,y+v*height/2,z+sz*s) for s,v in ((-1,-1),(1,-1),(1,1),(-1,1))])
    return loft(name,rings,finish,**options)


def facade(axis, side, u, y, v):
    return (side*v,y,u) if axis else (u,y,side*v)


def facing_block(name,axis,side,u,y,v,w,h,d,finish,**options):
    return block(name,facade(axis,side,u,y,v),(d,h,w) if axis else (w,h,d),finish,**options)


def cylinder(name,x,z,levels,finish,sectors=20,smooth=False,**options):
    angles = [i*math.tau/sectors for i in range(sectors)]
    rings = [[(x+r*math.cos(a),y,z+r*math.sin(a)) for a in angles] for y,r in levels]
    obj = loft(name,rings,finish,**options)
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = abs(poly.normal.z)<.5
    return obj


HIP = .34
CROWN = .94


def roof(u,side,t):
    half = 15.10-2.41*min(1,t/HIP)
    # Round the two slopes into one continuous crown. Match both the
    # height and slope of the pitch where the roll starts.
    rise = 3.50*t*(.63+.37*t)
    if t>CROWN:
        rise -= 3.50*(.63+.74)/(2*(1-CROWN))*(t-CROWN)**2
    return (u*half,10.97+rise+.61*u**8*(1-t)**2,side*8.75*(1-t))


def end_roof(u,side,t):
    x,y,z = roof(side,1,t)
    return x,y-.27*(1-u*u)*(1-t/HIP),u*z


def roof_panel(name,point,axis,courses,detailed,reverse):
    # Keep the tile rolls parallel, cutting the last ones at the hip.
    # Stitch rows of unequal width without collapsed triangles at the ends.
    points,faces,uv = [],[],[]
    cross = 2 if axis else 0
    pitch = 2*point(1,0)[cross]/courses
    length = math.dist(point(0,0),point(0,1))
    # One crest and one valley per roll survive in the aerial mesh.
    divisions = 6 if detailed else 2
    rows = 6 if axis else 11
    if not detailed:
        rows = 4 if axis else 10
    steps = [r/rows for r in range(rows+1)]
    if not axis:
        steps = sorted({t for t in steps if t<.935} | {HIP,CROWN,.97,1.})
    last = []
    for t in steps:
        half = point(1,t)[cross]
        lo = courses/2-half/pitch
        hi = courses-lo
        row = []
        samples = [k/divisions for k in range(math.floor(lo*divisions)+1,math.ceil(hi*divisions))
                   if lo+.016<k/divisions<hi-.016]
        for s in [lo,*samples,hi]:
            u = (s-courses/2)*pitch/half
            x,y,z = point(u,t)
            cap = math.sin(math.pi*(s%1))**2.24
            y += cap*min(1,4*(s-lo),4*(hi-s))*(.082-.016*t)
            row.append((s,len(points)))
            points.append((x,y,z))
            uv.append((s,length*t/.38))
        if last:
            i = j = 0
            while i+1<len(last) or j+1<len(row):
                a,b = last[i][1],row[j][1]
                if j+1==len(row) or (i+1<len(last) and last[i+1][0]<=row[j+1][0]):
                    i += 1
                    face = (a,last[i][1],b)
                else:
                    j += 1
                    face = (a,row[j][1],b)
                faces.append(tuple(reversed(face)) if reverse else face)
        last = row
    mesh(name,points,faces,'Clay tiles',layer='near' if detailed else 'far',closed=False,uv=uv)


# Yanyu shares the Jinshan atlas, including the last cell of row two.
eaves = json.loads((ROOT/'src/buildings/yanyuEavesRegions.json').read_text())
paint = bpy.data.images.load(str(ROOT/'src/buildings/jinshan.webp'))
paint.pack()
for key in eaves:
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = paint
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = {'yanyuTablet':.43,'yanyuLacquer':.56,'yanyuPeach':.46,'yanyuRidge':.79,'yanyuGable':.89}.get(key,.61)
    if key=='yanyuPeach':
        bsdf.inputs['Metallic'].default_value = .53
    mat.node_tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
    materials[key] = mat
    surface[key] = ('jinshanPainting',0xD4D9D7 if key in ('yanyuRidge','yanyuGable') else 0xfff9ed)


def lacquer_post(name,x,z,levels,sectors=28):
    # Give the vulnerable first 65 cm more texels. Only the right entrance
    # column carries the photographed loss. Other feet use intact rows.
    lo,r = levels[1]
    hi,r2 = levels[2]
    shoulder = lo+.60
    rings = [*levels[:2],(shoulder,r+(r2-r)*(shoulder-lo)/(hi-lo)),*levels[2:]]
    u,v,w,h = eaves['yanyuLacquer']
    phase = (x*.731+z*.343+lo*.812)%1
    damaged = x==BAYS[3] and z>6 and lo<1
    if damaged:
        y = lo+.245
        rings.insert(2,(y,r+(r2-r)*(y-lo)/(hi-lo)))
        rows = [0,.101,100/240,.62,.98,1.]
    else:
        offset = .535 if lo>5 else .39+.096*phase
        rows = [offset,offset+.041,.69+.06*phase,.98,1.]
    # Duplicate the meridian so each web vertex has exactly one UV.
    theta = -math.pi/2+.39 if damaged else math.tau*phase
    vertices,faces,uv = [],[],[]
    for j,(y,radius) in enumerate(rings):
        t = rows[j]
        for i in range(sectors+1):
            a = theta+math.tau*i/sectors
            vertices.append((x+radius*math.cos(a),y,z+radius*math.sin(a)))
            # Six of the 28 facets cover the 120px centre sample.
            s = i/sectors
            if damaged:
                s = i/44 if i<11 else 1-(28-i)/44 if i>17 else .25+(i-11)/12
            uv.append((u+w*s,v+h*t))
            if i and j:
                k = len(vertices)-1
                faces.append((k-sectors-2,k-1,k,k-sectors-1))
    # The eaves and stone collar conceal the ends. Use an independent fan
    # so no UV on a visible face spans the longitudinal seam.
    for j in (0,len(rings)-1):
        center = len(vertices)
        vertices.append((x,rings[j][0],z))
        uv.append((u+w*.5,v+h*rows[j]))
        start = j*(sectors+1)
        for i in range(start,start+sectors):
            faces.append((center,i+1,i) if j else (center,i,i+1))
    obj = mesh(name,vertices,faces,'yanyuLacquer',uv=uv,closed=False)
    for poly in obj.data.polygons:
        poly.use_smooth = abs(poly.normal.z)<.5


def painted_face(name, key, points, coords, layer='near'):
    u,v,w,h = eaves[key]
    uv = [(u+w*s,v+h*t) for s,t in coords]
    mesh(name,points,[tuple(range(len(points)))],key,uv=uv,closed=False,layer=layer)


def rafter_caps(axis,side,a,y,d):
    # A square tip above a round tip. Both sit against the fascia, with
    # the second row recessed so the circles read from below the eave.
    sign = -side if axis else side
    def at(x,h,v):
        return facade(axis,side,a+sign*x,y+h,d+v)
    corners = [(-1,-1),(1,-1),(1,1),(-1,1)]
    painted_face('Square fret tip','yanyuSquare',
                 [at(i*.061,k*.061,.003) for i,k in corners],
                 [(.5+i*.5,.5+k*.5) for i,k in corners])
    if axis:
        return
    circle = [(math.cos(i*math.tau/10),math.sin(i*math.tau/10)) for i in range(10)]
    rim = [at(.073*i,-.138+.073*k,-.159) for i,k in circle]
    back = [at(.069*i,-.10+.069*k,-.443) for i,k in circle]
    faces = [(i,(i+1)%10,(i+1)%10+10,i+10) for i in range(10)]
    mesh('Round under-rafter',rim+back,faces,'Rafters',layer='near',closed=False)
    painted_face('Round gilt tip','yanyuRound',rim,[(.5+.50*i,.5+.5*k) for i,k in circle])


def column_bands(x,side):
    # Half sleeve on the exposed side of the upper post, UV unwrapped once.
    ring = [(math.sin(i*math.pi/12),math.cos(i*math.pi/12)) for i in range(-6,7)]
    vertices,uv,faces = [],[],[]
    for j,(y,r) in enumerate([(9.82,.294),(9.857,.302),(9.905,.294),
                              (10.08,.294),(10.125,.302),(10.17,.294)]):
        for i,(s,t) in enumerate(ring):
            vertices.append((x+side*s*r,y,side*(6.60+t*r)))
            uv.append((i/12,(y-9.82)/.35))
            if i and j:
                k = len(vertices)-1
                faces.append((k-14,k-13,k,k-1))
    u,v,w,h = eaves['yanyuCollar']
    mesh('Painted collar',vertices,faces,'yanyuCollar',
         uv=[(u+w*s,v+h*t) for s,t in uv],closed=False,layer='near')


def open_spandrel(x,side,direction,top=9.244):
    # Three graduated open curls between the stile and the sloping lower edge.
    # Extrude each stroke along z so the carving is visible from the gallery.
    points,faces = [],[]
    def stroke(path,r):
        base = len(points)
        for i,(u,v) in enumerate(path):
            a,b = path[max(0,i-1)],path[min(i+1,len(path)-1)]
            du,dv = b[0]-a[0],b[1]-a[1]
            scale = r*(1-.26*i/(len(path)-1) if len(path)>10 else 1)/math.hypot(du,dv)
            for k,z in [(-1,6.693),(1,6.693),(1,6.736),(-1,6.736)]:
                points.append((x+direction*(u-k*dv*scale),top-v-k*du*scale,side*z))
            if i:
                k = len(points)-8
                for j in range(4):
                    m = k+(j+1)%4
                    faces.append((k+j,m,m+4,k+j+4))
        end = len(points)-4
        faces.extend([(base+3,base+2,base+1,base),(end,end+1,end+2,end+3)])
    # The tall end seats into the round post. Sink each scroll into the
    # lower edge of the lintel and taper the stroke towards its centre.
    stroke([(-.024,-.018),(-.024,.345)],.014)
    stroke([(-.024,.315),(.072,.254),(.171,.202),(.289,.145),
            (.406,.099),(.554,.049),(.723,-.004)],.012)
    for cx,r,count in ((.103,.111,20),(.288,.079,17),(.439,.055,15)):
        path = []
        for i in range(count+1):
            t = i/count
            a = -math.pi/2+t*math.tau*1.29
            radius = r*(1-.79*t)
            path.append((cx+math.cos(a)*radius,r-.012+math.sin(a)*radius))
        stroke(path,min(.012,r*.156))
    stroke([(-.018,.308),(.013,.218),(.023,.19),(.05,.18),(.071,.192),
            (.077,.211),(.062,.227),(.046,.219)],.009)
    mesh('Gilt openwork spandrel',points,faces,'Brass fittings',layer='near')


def painted_bay(side,a,b,index):
    mid,span = (a+b)/2,b-a-.556
    def strip(name,y,z,w,h,d,finish,layer='shared'):
        facing_block(name,0,side,mid,y,z,w,h,d,finish,layer=layer)
    # Faceted lower roll under the painting. Follow its surface with the UVs.
    profile = [(9.875,6.757),(9.909,6.808),(9.972,6.834),(10.457,6.834),(10.506,6.796)]
    section = [(9.875,6.43)]+profile+[(10.506,6.43)]
    loft('Frieze timber',[[(x,y,side*z) for y,z in section] for x in (a+.27,b-.27)],'Blue-green paint')
    def panel(key,left,right,flip=False):
        for (y,z),(Y,Z) in zip(profile,profile[1:]):
            points = [(mid+side*span*u,h,side*(v+.004)) for u,h,v in
                      [(left,y,z),(right,y,z),(right,Y,Z),(left,Y,Z)]]
            painted_face('Painted architrave',key,points,
                         [(s,(h-profile[0][0])/.631) for s,(_,h,_) in
                          zip((1,0,0,1) if flip else (0,1,1,0),points)],'shared')
    if index in (0,2,4):
        panel('yanyuBeam',-.5,.5,index==4)
    else:
        for l,r,key in ((-.5,-.37,'yanyuEnd'),(-.37,-.173,'yanyuFlower'),(-.173,0.,'yanyuScroll')):
            panel(key,l,r)
            panel(key,-r,-l,True)
    strip('Top fillet',10.531,6.695,span,.052,.34,'Deep red lacquer')
    for y in (9.28,9.836):
        strip('Red transom rail',y,6.68,span,.078,.155,'Red lacquer')
        strip('Worn rail edge',y+.023,6.76,span,.017,.016,'Worn red edge','near')
    for j in range(4):
        strip('Open transom bar',9.373+j*.123,6.655,span,.029,.058,'Pale green trim')
    for i in range(1,5):
        x = mid+span*(i/5-.5)
        facing_block('Fret backing',0,side,x,9.559,6.67,.192,.484,.087,'Green paint',layer='near')
        painted_face('Green fret','yanyuFret',[(x+side*s*.096,9.559+t*.242,side*6.718)
                     for s,t in ((-1,-1),(1,-1),(1,1),(-1,1))],[(0,0),(1,0),(1,1),(0,1)])
        for sign in (-1,1):
            facing_block('Fret return',0,side,x+.154*sign,9.559,6.655,.026,.484,.055,'Green paint',layer='near')
    for x,direction in ((a+.267,1),(b-.267,-1)):
        open_spandrel(x,side,direction)


# Both the door border and the rail scroll are rectified crops from Yanyu 3.
# Reuse the shared atlas and its padded UV bounds on the web and in Blender.
regions = json.loads((ROOT/'src/buildings/yuePhotoRegions.json').read_text())
atlas = bpy.data.images.load(str(ROOT/'src/buildings/yuePhoto.webp'))
atlas.pack()
for key, tint, rough in [('giltPanel',0xffebe4,.56), ('vine',0xe3f3f1,.69), ('brick',0xdce0df,.90),
                         ('disc',0xbcb7aa,.80)]:
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = atlas
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = rough
    mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    materials[key] = mat
    surface[key] = ('yuePhoto',tint)


def eave(axis,side,point,count):
    edge = [point(2*i/28-1,0) for i in range(29)]
    soffit = [(x*.836,y-.33,z*.805) for x,y,z in edge]
    faces = [(i,i+1,i+30,i+29) for i in range(28)]
    if side==(-1 if axis else 1):
        faces = [tuple(reversed(f)) for f in faces]
    mesh('Recessed timber soffit',edge+soffit,faces,'Dark soffit',closed=False)
    beam('Painted fascia',[(x,y-.137,z) for x,y,z in edge],.209,.198,'Deep red lacquer',bevel=.013)
    beam('Clay bedding',[(x,y-.044,z) for x,y,z in edge],.269,.137,'Smoked ceramic')
    angles = [i*math.tau/10 for i in range(10)]
    for i in range(count):
        u = 2*(i+.5)/count-1
        x,y,z = point(u,0)
        a,d = (z,abs(x)) if axis else (x,abs(z))
        color = 'Oxidised clay' if (i+3*axis+side)%8 in (0,6) else 'Lighter clay'
        r = .087+.004*math.sin(i*3.2+side)
        rings = [[facade(axis,side,a+math.cos(k)*r*scale,y-.018+math.sin(k)*r*scale,d+v)
                  for k in angles] for v,scale in ((-.048,.94),(.155,1),(.179,.76),(.166,.52))]
        loft('Moulded circular tile end',rings,color,layer='near')
        # Place the recessed flower inside the projecting rim.
        left,bottom,w,h = regions['disc']
        sign = -side if axis else side
        disc = [facade(axis,side,a+sign*r*.57*math.cos(k),y-.018+r*.57*math.sin(k),d+.173)
                for k in angles]
        uv = [(left+w*(.5+.422*math.cos(k)),bottom+h*(.5+.422*math.sin(k))) for k in angles]
        mesh('Flower end disc',disc,[tuple(range(len(angles)))],'disc',uv=uv,layer='near',closed=False)
        target = point(u,.36 if axis else .21)
        start = facade(axis,side,a,y-.265,d-.026)
        beam('Exposed rafter', [start,(target[0],target[1]-.39,target[2])],.131,.135,'Rafters',layer='near')
        rafter_caps(axis,side,a,start[1],d)
        facing_block('Pale rafter end',axis,side,a,start[1],d-.016,.126,.124,.029,'Rafter ends',layer='near')


def rain_lips(axis,side,point,count):
    # Concave pan mouths reach out from under the round covers.
    points,faces = [],[]
    for i in range(1,count):
        base = len(points)
        for j in range(7):
            k = (j-3)/3
            x,y,z = point(2*(i+.30*k)/count-1,0)
            a,d = (z,abs(x)) if axis else (x,abs(z))
            h = y-.062+.061*k*k
            for v,drop in ((.036,0),(.169,0),(.169,.022+.03*(1-abs(k))),(.046,.022)):
                points.append(facade(axis,side,a,h-drop,d+v))
            if j:
                n = len(points)-8
                for edge in range(4):
                    m = (edge+1)%4
                    faces.append((n+edge,n+m,n+m+4,n+edge+4))
        n = len(points)-4
        faces.extend([(base+3,base+2,base+1,base),(n,n+1,n+2,n+3)])
    mesh('Curved pan mouths',points,faces,'Oxidised clay',layer='near')


def corner_beast(side,sign):
    # Small grey pottery head on the descending hip. Local +u faces
    # the corner; the two cheek reliefs are mirrored across the ridge.
    x,y,z = roof(side,sign,.061)
    def at(u,h,v):
        return (x+side*(.63*u-.777*v),y+.147+h-.16*u,z+sign*(.777*u+.63*v))
    def oval(label,cent,radii,finish,layer='near'):
        u,h,v = cent
        a,b,c = radii
        rings = []
        for j in (-.98,-.81,-.49,0,.49,.81,.98):
            r = math.sqrt(1-j*j)
            rings.append([at(u+a*r*math.cos(k*math.tau/10),h+b*j,v+c*r*math.sin(k*math.tau/10))
                          for k in range(10)])
        loft(label,rings,finish,layer=layer)
    def sweep(label,path,finish,layer='near'):
        rings = []
        for i,(u,h,v,r,w) in enumerate(path):
            a,b = path[max(0,i-1)],path[min(i+1,len(path)-1)]
            du,dh = b[0]-a[0],b[1]-a[1]
            scale = r/math.hypot(du,dh)
            rings.append([at(u-dh*scale*math.cos(k*math.pi/4),h+du*scale*math.cos(k*math.pi/4),
                             v+w*math.sin(k*math.pi/4)) for k in range(8)])
        loft(label,rings,finish,layer=layer)
    sweep('Hip beast head',[(-.31,.052,0,.077,.083),(-.18,.137,0,.171,.145),
          (-.045,.172,0,.18,.177),(.089,.194,0,.122,.151),(.219,.23,0,.074,.116),
          (.297,.282,0,.077,.092),(.324,.328,0,.038,.064)],'Smoked ceramic','shared')
    sweep('Lower jaw',[(-.11,.058,0,.093,.128),(.089,.046,0,.055,.123),
          (.214,.08,0,.045,.108),(.261,.118,0,.033,.081)],'Covered ridges','shared')
    for k in (-1,1):
        sweep('Curled ear',[(-.082,.224,k*.099,.073,.048),(-.192,.295,k*.128,.062,.049),
              (-.237,.367,k*.136,.062,.046),(-.241,.413,k*.13,.054,.043),
              (-.218,.44,k*.122,.034,.034),
              (-.183,.444,k*.115,.015,.019)],'Covered ridges','shared')
        oval('Ear curl',(-.218,.419,.135*k),(.064,.063,.058),'Covered ridges')
        oval('Ceramic brow',(.052,.26,.131*k),(.087,.067,.056),'Covered ridges')
        oval('Deep set eye',(.071,.26,.18*k),(.037,.028,.016),'Smoked ceramic')
        oval('Muzzle roll',(.259,.277,.074*k),(.052,.056,.035),'Covered ridges')
        oval('Nostril',(.285,.295,.103*k),(.023,.019,.012),'Smoked ceramic')
        for j in range(3):
            sweep('Swept cheek',[(.073-j*.042,.149+j*.033,k*.14,.014,.014),
                  (-.029-j*.053,.113+j*.038,k*.174,.026,.022),
                  (-.124-j*.048,.136+j*.042,k*.162,.021,.019),
                  (-.177-j*.051,.165+j*.054,k*.135,.008,.012)],'Oxidised clay')


def gable(side):
    # Brick infill below two raking courses and the lower scroll band.
    base = end_roof(0,side,HIP)[1]
    for sign in (-1,1):
        path = [roof(side,sign,HIP+(CROWN-HIP)*i/15) for i in range(15)]
        path += [roof(side,sign,t) for t in (CROWN,.97,1.)]
        points,faces,uv = [],[],[]
        u,v,w,h = eaves['yanyuGable']
        for i,(x,y,z) in enumerate(path):
            for level in (base-.04,y-.008):
                points.append((x,level,z))
                uv.append((u+w*abs(z)/5.775,v+h*(level-base+.04)/2.4))
            if i:
                a = 2*i-2
                f = (a,a+2,a+3,a+1)
                faces.append(f if side==sign else tuple(reversed(f)))
        mesh('Buff gable brickwork',points,faces,'yanyuGable',uv=uv,closed=False)
        # Outer bands follow the roll over the apex, with offset profiles
        # set into the brick plane to keep the joints closed from below.
        for label,offset,dy,width,height,finish in (
                ('Gable roll',.037,.067,.278,.224,'Smoked ceramic'),
                ('Gable round cap',.054,.168,.183,.104,'Covered ridges'),
                ('Gable drip edge',.094,-.061,.197,.046,'Oxidised clay'),
                ('Gable pale border',.043,-.255,.125,.314,'Grey gable frame'),
                ('Gable lower bead',.08,-.431,.105,.051,'Covered ridges')):
            beam(label,[(x+side*offset,y+dy,z) for x,y,z in path],width,height,finish)
        for i,((x,y,z),(X,Y,Z)) in enumerate(zip(path,path[1:])):
            s,t = i%5/5,(i%5+1)/5
            if i//5%2:
                s,t = 1-s,1-t
            points = [(x+side*.181,y-.016,z),(X+side*.181,Y-.016,Z),
                      (X+side*.181,Y+.153,Z),(x+side*.181,y+.153,z)]
            coords = [(s,0),(t,0),(t,1),(s,1)]
            if side!=sign:
                points.reverse()
                coords.reverse()
            painted_face('Raking scroll tile','yanyuRidge',points,coords)
            if i>2:
                block('Pale joint',(x+side*.114,y-.259,z),(.021,.29,.033),'Pale capstone',layer='near')
            for j in (0,.5):
                block('Serrated rake',(x+side*.143,y+(Y-y)*j-.098,z+(Z-z)*j),
                      (.104,.072,.093),'Smoked ceramic',layer='near',bevel=.014)
    for z in (-1.88,0,1.88):
        facing_block('Masonry vent',1,side,z,base+(.642 if z else 1.213),12.701,
                     .061,.18 if z else .254,.028,'Smoked ceramic',layer='near')
    for label,dy,w,h,finish in (('Gable sill',.093,.433,.215,'Smoked ceramic'),
                                ('Sill roll',.214,.327,.084,'Covered ridges')):
        facing_block(label,1,side,0,base+dy,12.715,11.63,h,w,finish)
    for i in range(6):
        a,b = (i-3)*1.926,(i-2)*1.926
        painted_face('Horizontal scroll tile','yanyuRidge',
                     [(side*12.936,base+y,side*z) for y,z in
                      ((.014,b),(.014,a),(.173,a),(.173,b))],
                     [(0,0),(1,0),(1,1),(0,1)])


for side in (-1,1):
    front = lambda u,t:roof(u,side,t)
    end = lambda u,t:end_roof(u,side,t*HIP)
    for detailed in (True,False):
        roof_panel('Long slope',front,0,81,detailed,side<0)
        roof_panel('Lower gable-side skirt',end,1,47,detailed,side>0)
    for axis,point,count in ((0,front,81),(1,end,47)):
        eave(axis,side,point,count)
        rain_lips(axis,side,point,count)
    for sign in (-1,1):
        hip = [roof(side,sign,HIP*i/12) for i in range(13)]
        beam('Rolled diagonal ridge',[(x,y+.057,z) for x,y,z in hip],.32,.22,'Smoked ceramic',bevel=.038)
        beam('Hip cover roll',[(x,y+.171,z) for x,y,z in hip],.187,.113,'Covered ridges',bevel=.038)
        corner_beast(side,sign)
    gable(side)


# Eaves, round posts and the gallery run share the original centre lines.
for side in (-1,1):
    # A narrow return covers the gap behind the end rafters.
    facing_block('End soffit return',1,side,0,10.514,12.922,14.38,.153,1.167,'Dark soffit')
    # Close the reveal between the rear of the soffit and the painted beam.
    facing_block('Recessed eave plate',0,side,0,10.653,6.595,26.78,.263,.895,'Dark soffit')
    for x in BAYS:
        column_bands(x,side)
        for base,height,r in ((0,5.38,.315),(5.44,4.80,.315)):
            z = side*6.60
            foot = base+.114
            if x==BAYS[0] and not base:
                block('Lake column stylobate',(x,.064,z),(.95,.128,.95),'Stone plinth',bevel=.026)
                foot = .318
            elif base:
                cylinder('Chamfered stone base',x,z,[(base,.40),(base+.041,.40),(base+.124,.353),(base+.156,.326)],
                         'Pale capstone')
            lacquer_post('Tapered lacquered column',x,z,[(foot,r*.96),(foot+.096,r),
                     (base+height-.08,r*.885),(base+height+.01,r*.87)])
            if base:
                continue
            cylinder('Painted upper collar',x,z,[(base+height-.30,r*.93),(base+height-.20,r*.937)],
                     'Ochre trim',20,layer='near')
            facing_block('Square bearing pad',0,side,x,base+4.37,6.60,.69,.176,.74,'Deep red lacquer',bevel=.022)
    for x in sorted(BAYS+[(a+b)/2 for a,b in zip(BAYS,BAYS[1:])]):
        # The gold tablet occupies the midpoint of the central bay.
        if side==1 and abs(x)<.001:
            facing_block('Central plate over tablet',0,side,x,10.65,7.44,.52,.186,1.72,'Green paint',layer='near')
            continue
        for course,(bottom,reach,finish) in enumerate(((10.23,7.58,'Blue-green paint'),
                             (10.37,7.94,'Green paint'),(10.50,8.32,'Worn red edge'))):
            if x not in BAYS and course==0:
                continue
            shape = [(6.68,0),(reach-.35,0),(reach-.13,.046),(reach,.112),(reach,.205),(6.68,.205)]
            w = (.52-course*.096)/2
            loft('Rising gallery bracket', [[(x+k*w,bottom+h,side*d) for d,h in shape] for k in (-1,1)],
                 finish,layer='near',bevel=.013)
        facing_block('Bracket cap',0,side,x,10.72,7.49,.66,.169,1.96,'Green paint',bevel=.017)
    for index,(a,b) in enumerate(zip(BAYS,BAYS[1:])):
        painted_bay(side,a,b,index)
    for xsign in (-1,1):
        z = side*3.3
        lacquer_post('End gallery support',xsign*13.1,z,[(5.49,.239),(5.55,.244),(10.28,.222),(10.36,.217)],24)


def pierced_fret(x,side):
    # Three opposing pairs of open hooks around a narrow vertical spine.
    # A thin double-sided mesh preserves the little apertures from inside.
    points,faces = [],[]
    path = [(0,.054),(.058,.054),(.075,.046),(.081,.032),(.081,-.03),
            (.073,-.045),(.060,-.052),(.038,-.052),(.029,-.038),(.029,-.014)]
    for row in (-1,0,1):
        for direction in (-1,1):
            for i,(u,v) in enumerate(path):
                a,b = path[max(0,i-1)],path[min(i+1,len(path)-1)]
                du,dv = b[0]-a[0],b[1]-a[1]
                r = .011/math.hypot(du,dv)
                for k in (-1,1):
                    points.append((x+direction*(u-k*dv*r),4.603+row*.139+v+k*du*r,side*6.707))
                if i:
                    j = len(points)-4
                    face = (j,j+2,j+3,j+1)
                    faces.append(face if direction==side else tuple(reversed(face)))
    mesh('Pierced fret hooks',points,faces,'Pale green trim',closed=False,layer='near')
    facing_block('Fret spine',0,side,x,4.603,6.695,.028,.443,.082,'Green paint',layer='near')
    for direction in (-1,1):
        facing_block('Flanking stile',0,side,x+direction*.146,4.603,6.675,
                     .022,.443,.048,'Pale green trim',layer='near')


def lower_gallery(side,a,b):
    mid,span = (a+b)/2,b-a-.55
    def rail(name,y,z,h,d,finish,layer='near'):
        facing_block(name,0,side,mid,y,z,span,h,d,finish,layer=layer)
    rail('Lower gallery lintel',4.342,6.67,.098,.19,'Rail lacquer','shared')
    rail('Upper gallery lintel',4.87,6.67,.1,.19,'Deep red lacquer','shared')
    rail('Sunlit lower bead',4.369,6.77,.021,.023,'Worn red edge')
    for row in (-1,0,1):
        rail('Open lower transom',4.603+row*.139,6.654,.025,.053,'Pale green trim',
             'shared' if row else 'near')
    for i in range(1,6):
        pierced_fret(mid+span*(i/6-.5),side)
    for x,direction in ((a+.267,1),(b-.267,-1)):
        open_spandrel(x,side,direction,top=4.301)


def clerestory(side,x,width):
    # Frame the deep reveal with a mitred red lip; the four slats sit
    # forward of the dark rebate and behind the face of the surround.
    w = width*.35
    y = 3.854
    entrance_vent = side==1 and abs(x)<BAYS[3]
    mesh('Clerestory shadow',[(x+side*s*w,y+t*.147,side*5.261)
          for s,t in ((-1,-1),(1,-1),(1,1),(-1,1))],[(0,1,2,3)],'Dark soffit',closed=False)
    points,faces = [],[]
    for i,(dx,dy,z) in enumerate(((w+.034,.188,5.168),(w+.034,.188,5.313),
                                  (w+.014,.17,5.336),(w-.018,.138,5.336),(w-.018,.138,5.246))):
        points.extend((x+s*dx,y+t*dy,side*z) for s,t in ((-1,-1),(1,-1),(1,1),(-1,1)))
        if i:
            for j in range(4):
                k = (j+1)%4
                n = (i-1)*4
                face = (n+j,n+k,n+k+4,n+j+4)
                faces.append(face if side==1 else tuple(reversed(face)))
    mesh('Mitred clerestory frame',points,faces,'Red lacquer',closed=False,layer='near')
    if entrance_vent:
        # A dark lining inside the mitred surround, behind the red lip.
        for sign in (-1,1):
            facing_block('Vent liner',0,side,x,y+sign*.126,5.309,2*w-.022,.028,.03,
                         'Screen fret',layer='near',bevel=.004)
            facing_block('Vent cheek lining',0,side,x+sign*(w-.032),y,5.308,.034,.23,.028,
                         'Screen fret',layer='near',bevel=.004)
    for sign in (-1,1):
        facing_block('Vent divider',0,side,x+sign*w*.655,y,5.282,.021,.287,.042,
                     'Green paint',layer='near')
    for j in range(4):
        facing_block('Vent slat',0,side,x,y+(j-1.5)*.057,5.297,2*w-.02,.017,.037,
                     'Window wood',layer='near',bevel=.003 if entrance_vent else 0)


for side in (-1,1):
    for x in BAYS:
        facing_block('Painted ceiling tie',0,side,x,4.838,5.906,.214,.154,1.57,
                     'Blue-green paint',layer='near')
    for a,b in zip(BAYS,BAYS[1:]):
        lower_gallery(side,a,b)
        if side==1 and a==BAYS[0]:
            # Clear the solid lake return. A single vent is centred over
            # the narrow door, with two vents per remaining casement.
            clerestory(side,context['westDoor']['center'],.83)
            bay = context['gardenWindowBays'][0]
            for x in bay['centers']:
                for k in (-1,1):
                    clerestory(side,x+k*bay['width']/4,bay['width']/2)
            continue
        # Five wider vents above the garden entrance span the six leaves.
        count = 5 if side==1 and a<0<b else 6
        for i in range(count):
            clerestory(side,a+(i+.5)*(b-a)/count,(b-a)/count)


def inlay(key,axis,side,x,y,depth,w,h,layer='near',crop=(0,0,1,1)):
    u,v,du,dv = regions[key]
    left,low,right,high = crop
    # Order from outside the building, including both gable returns.
    sign = -side if axis else side
    points = [facade(axis,side,x+sign*i*w/2,y+j*h/2,depth)
              for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    uv = [(u+du*s,v+dv*t) for s,t in [(left,low),(right,low),(right,high),(left,high)]]
    mesh(key+' inlay',points,[(0,1,2,3)],key,layer=layer,closed=False,uv=uv)


def front(x,y,z,w,h,d,finish,name,**options):
    facing_block(name,0,1,x,y,5.20+z,w,h,d,finish,**options)


def door_pull(x):
    # Small, turned bosses and a handle bowed away from its backplate.
    # Only the close mesh needs the hardware. Profile dimensions in metres.
    front(x,1.513,.216,.042,.372,.035,'Brass fittings','Brass plate',layer='near',bevel=.006)
    angles = [i*math.tau/12 for i in range(12)]
    for sign in (-1,1):
        y = 1.513+sign*.186
        cylinder('Plate finial',x,5.416,[(y-.023,.010),(y,.026),(y+.023,.010)],
                 'Brass fittings',sectors=8,layer='near')
        for name,cy,profile in (
            ('Plate stud',y,[(5.433,.009),(5.442,.009),(5.447,.005)]),
            ('Pull rosette',1.513+sign*.108,[(5.43,.023),(5.438,.024),(5.445,.019),(5.451,.015)])
        ):
            loft(name,[[(x+r*math.cos(a),cy+r*math.sin(a),z) for a in angles]
                       for z,r in profile],'Brass fittings',layer='near')
    half = [(.108,5.44,.011),(.108,5.476,.011),(.105,5.489,.013),(.096,5.497,.014),
            (.085,5.501,.012),(.079,5.502,.015),(.073,5.503,.015),(.067,5.504,.012)]
    path = [(-y,z,r) for y,z,r in half]+[(0,5.509,.013)]+half[::-1]
    rings = []
    for i,(y,z,r) in enumerate(path):
        a,b = path[max(i-1,0)],path[min(i+1,len(path)-1)]
        angle = math.atan2(b[1]-a[1],b[0]-a[0])
        rings.append([(x+r*math.cos(t),1.513+y-r*math.sin(t)*math.sin(angle),
                       z+r*math.sin(t)*math.cos(angle)) for t in angles])
    loft('Rounded grip',rings,'Brass fittings',layer='near')


def entrance_leaf(x,w,j):
    front(x,.63,.035,w*.99,1.20,.115,'Deep red lacquer','Door apron')
    for k in (-1,1):
        front(x+k*w*.44,.66,.108,.074,1.21,.134,'Red lacquer','Door stile')
    for y in (.135,.333,.998,1.194):
        front(x,y,.117,w*.83,.065,.102,'Red lacquer','Apron rail',layer='near',bevel=.006)
    front(x,.664,.102,w*.754,.617,.065,'Red lacquer','Raised apron field')
    inlay('giltPanel',0,1,x,.664,5.337,w*.745,.61,'far')
    apron_scroll(x,.664,w,mesh)
    for y in (.235,1.095):
        apron_line(x,y,w,mesh,front)
    # One pull per leaf, paired across the three closing seams.
    door_pull(x+(.44 if j%2==0 else -.44)*w)


def entrance():
    # Stop the return at +8 mm, behind the outer pane at +35 mm.
    front(BAYS[-1]-.296,2.011,-.315,.59,3.979,.646,'Deep red lacquer','Return pier')
    for a,b in zip(BAYS,BAYS[1:]):
        x,w = (a+b)/2,b-a
        if a<0<b:
            front(x,.064,.122,w,.128,.305,'Stone plinth','Entrance threshold',bevel=.012)
            for j in range(6):
                entrance_leaf(a+(j+.5)*w/6,w/6,j)
            door_lock(block,loft,mesh)
            transom(w/6,front,mesh)
            front(0,4.21,-.006,w,1.276,.10,'Deep red lacquer','Entrance lintel board')
            for sign in (-1,1):
                front(sign*w/3,3.601,.257,w/3,.012,.021,'Ochre trim','Lintel pinstripe',
                      layer='near',bevel=.003)
        for k in (-1,1):
            front(x+k*(w/2-.073),2.34,.12,.139,2.63,.22,'Red lacquer','Bay surround',bevel=.009)


entrance()


# Garden elevation, Yanyu 3. Each painted member has an open silhouette
# between the rails. One photo is projected on both faces, with a narrow
# bevel between the painted faces and the returns.
def baluster(axis,side,x,depth):
    sign = -side if axis else side

    def shaped(name,key,sections,vertical):
        u,v,w,h = eaves[key]
        points,uv,rings = [],[],[]
        # Rounded silhouette in six facets. The same perimeter forms both
        # front and rear edges, so a grazing view never sees a detached decal.
        profile = ((0,0),(.12,-1),(.88,-1),(1,0),(.88,1),(.12,1))
        for at,lo,hi,t,low,high,r in sections:
            ring = []
            for k,d in profile:
                cross = lo+(hi-lo)*k
                sample = low+(high-low)*k
                dx,y,s,q = (cross,at,sample,t) if vertical else (at,cross,t,sample)
                ring.append(len(points))
                points.append(facade(axis,side,x+sign*dx,y,depth+d*r))
                uv.append((u+w*s,v+h*q))
            rings.append(ring)
        faces = [tuple(rings[0]),tuple(reversed(rings[-1]))]
        for a,b in zip(rings,rings[1:]):
            faces.extend((a[i],a[i-1],b[i-1],b[i]) for i in range(len(profile)))
        mesh(name,points,faces,key,uv=uv,layer='near')

    # Trace the narrow foot, waist and swelling shoulders in the source.
    # Crop bounds narrow at the waist to exclude the background windows.
    stem = [(5.908,.049,.01,.31,.71,.044),(5.942,.050,.082,.344,.728,.045),
            (5.958,.033,.136,.413,.632,.036),(6.01,.037,.28,.38,.65,.039),
            (6.155,.076,.64,.127,.865,.051),(6.203,.080,.76,.069,.914,.053),
            (6.254,.067,.894,.12,.843,.048),(6.286,.047,.973,.228,.73,.041)]
    shaped('Blue vase baluster','yanyuVase',
           [(y,-r,r,t,l,h,d) for y,r,t,l,h,d in stem],True)
    # Vary both the top and bottom contours of the flared leaf carving.
    half = [(0,6.278,6.4,.50,.145,.89,.056),(.046,6.282,6.391,.614,.22,.815,.053),
            (.082,6.324,6.38,.70,.45,.77,.046),(.159,6.353,6.392,.897,.71,.866,.038),
            (.19,6.373,6.405,.957,.795,.932,.031)]
    wing = [(-k,b,a,1-t,l,h,d) for k,b,a,t,l,h,d in half[:0:-1]]+half
    shaped('Lotus bearing','yanyuLotus',wing,False)

    # The flower's centre projects slightly in front of the coloured petals.
    petals = [(math.cos(i*math.tau/8),math.sin(i*math.tau/8)) for i in range(8)]
    loft('Flower heart',[[facade(axis,side,x+.032*a,6.312+.014*b,depth+k*.061)
                          for a,b in petals] for k in (-1,1)],'Brass fittings',layer='near')
    # The far range keeps the blue silhouette and leaf colour in two pieces.
    facing_block('Distant blue stem',axis,side,x,6.098,depth,.099,.376,.085,'Baluster blue',layer='far')
    facing_block('Distant leaf',axis,side,x,6.338,depth,.29,.114,.09,'Green paint',layer='far')


def gallery_rail(axis,side,stations,depth):
    sign = -side if axis else side
    foot = 5.59 if axis else 5.56

    def timber(name,x,y,w,h,d,finish,**options):
        facing_block(name,axis,side,x,y,depth,w,h,d,finish,**options)

    def scroll_panel(x,width,finish):
        # One continuous hollow frame. Its inner lip covers the edge of the
        # scroll on each face. No coplanar backing can show through at a distance.
        section = [(width,.154,-.048),(width,.154,.048),
                   (width-.044,.114,.048),(width-.054,.106,.035),
                   (width-.054,.106,-.035),(width-.044,.114,-.048)]
        corners = [(-1,-1),(1,-1),(1,1),(-1,1)]
        points = [facade(axis,side,x+i*w/2,5.774+j*h/2,depth+z)
                  for w,h,z in section for i,j in corners]
        faces = []
        for i in range(len(section)):
            a,b = 4*i,4*((i+1)%len(section))
            for k in range(4):
                nxt = (k+1)%4
                faces.append((a+k,a+nxt,b+nxt,b+k))
        mesh('Recessed scroll frame',points,faces,finish,layer='near')
        for k in (-1,1):
            inlay('vine',axis,k*side,x,5.774,k*depth+.029,width-.046,.115)
        timber('Distant scroll panel',x,5.774,width,.154,.086,'Green paint',layer='far')

    def newel(x):
        timber('Red newel',x,(foot+6.569)/2,.144,6.569-foot,.155,'Red lacquer',bevel=.009)
        timber('Newel shoe',x,foot+.032,.17,.067,.181,'Deep red lacquer',layer='near')
        timber('Newel gilt collar',x,6.535,.166,.027,.179,'Brass fittings',layer='near')
        timber('Newel head',x,6.627,.163,.162,.171,'Deep red lacquer',bevel=.01)
        timber('Gilt newel cap',x,6.714,.175,.022,.178,'Brass fittings',layer='near',bevel=.004)
        for k in (-1,1):
            timber('Gilt cap edge',x+k*.073,6.627,.016,.162,.176,'Brass fittings',layer='near')
            # Face the motif into the gallery as well as out to the lake.
            points = [facade(axis,side,x+i*sign*k*.064,6.627+j*.071,depth+k*.089)
                      for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
            painted_face('Gilt peach','yanyuPeach',points,[(0,0),(1,0),(1,1),(0,1)])

    # The shorter end supports have smaller bases. There is no centre
    # post at the gable. Run one continuous handrail over the long bay.
    def setback(station):
        return .30 if axis and abs(station)<6 else .373

    for index,(a,b) in enumerate(zip(stations,stations[1:])):
        left,right = a+setback(a),b-setback(b)
        newel(left)
        newel(right)
        mid,span = (left+right)/2,right-left-.124
        timber('Rounded red handrail',mid,6.453,span,.11,.144,'Rail lacquer',bevel=.016)
        timber('Worn lower lip',mid,6.395,span,.024,.111,'Worn red edge',layer='near')
        timber('Lower red rail',mid,5.68,span,.062,.132,'Deep red lacquer',bevel=.008)
        timber('Raised panel rail',mid,5.879,span,.074,.14,'Rail lacquer',bevel=.009)
        count = round((b-a)/1.1)
        step = span/count
        for j in range(count):
            x = mid+(j+.5-count/2)*step
            baluster(axis,side,x,depth)
            if j:
                timber('Panel joint',x-step/2,(5.861+foot)/2,.058,5.861-foot,.121,'Red lacquer')
            # Recessed scroll panels, visible from either side of the walkway.
            frame = 'Green paint' if (j+index)%3 else 'Baluster blue'
            scroll_panel(x,step-.051,frame)


for side in (-1,1):
    gallery_rail(0,side,BAYS,6.814)
    gallery_rail(1,side,[-6.60,-3.3,3.3,6.60],13.265)

# Keep the original plaque footprint; register the high-resolution crop once
# on the shared layer, ahead of the red backing used by the web scene.
painted_face('Photographed gold plaque','yanyuTablet',
             [(-1.83,9.30,7.058),(1.83,9.30,7.058),(1.83,10.41,7.058),(-1.83,10.41,7.058)],
             [(0,0),(1,0),(1,1),(0,1)],'shared')
for side in (-1,1):
    block('Tablet bearer',(side*1.16,9.92,6.814),(.165,.96,.225),'Deep red lacquer')
    block('Lower tablet cleat',(side*1.16,9.237,7.04),(.225,.185,.215),'Red lacquer',layer='near',bevel=.012)
inscription(mesh,eaves['yanyuTablet'])
tablet_fittings(mesh,loft,block,painted_face)
for level in (9.293,10.419):
    block('Bevelled horizontal plaque surround',(0,level,7.084),(3.84,.074,.091),'Deep red lacquer',bevel=.013)
    block('Inner ochre fillet',(0,level,7.131),(3.74,.024,.035),'Ochre trim',layer='near')
for side in (-1,1):
    block('Bevelled vertical plaque surround',(side*1.872,9.856,7.084),(.103,1.14,.088),'Deep red lacquer',bevel=.013)


# Lake-side elevation. Z increases to the right when looking east.
def west(name,z,y,depth,w,h,d,finish,**options):
    facing_block(name,1,-1,z,y,depth,w,h,d,finish,**options)


def gilt_cartouche(z):
    # Three concentric, clipped rectangles form a raised, mitred fillet.
    points,faces = [],[]
    for i,(depth,inset) in enumerate(((12.671,0),(12.686,.008),(12.672,.019))):
        w,h = .177-inset,.070-inset
        tip = .045-.5*inset
        for u,v in ((-w+tip,-h),(w-tip,-h),(w,-h+tip),(w,h-tip),
                    (w-tip,h),(-w+tip,h),(-w,h-tip),(-w,-h+tip)):
            points.append((-depth,1.269+v,z+u))
        if i:
            for j in range(8):
                a,b = 8*(i-1)+j,8*(i-1)+(j+1)%8
                faces.append((a,b,b+8,a+8))
    mesh('Gilt skirt moulding',points,faces,'Brass fittings',closed=False,layer='near')


def west_leaf(z,w):
    west('Skirt panel',z,1.268,12.602,w-.04,.344,.14,'Red lacquer')
    gilt_cartouche(z)
    for sign in (-1,1):
        west('Meeting stile',z+sign*(w/2-.024),2.407,12.624,.046,2.64,.164,
             'Red lacquer',bevel=.005)
        west('Gilt inner bead',z+sign*(w/2-.058),2.552,12.676,.016,2.208,.026,
             'Ochre trim',layer='near')
    for y in (1.432,3.676):
        west('Leaf cross rail',z,y,12.631,w-.089,.085,.13,'Worn red edge')
    # Recess five fine bars behind the rails; retain alternating bars at distance.
    for i in range(-2,3):
        west('Lake window mullion',z+i*(w-.122)/6,2.551,12.618,.017,2.17,.044,
             'Window wood',layer='near' if i%2 else 'shared')
    west('Jade waist rail',z,2.552,12.643,w-.094,.151,.088,'Green paint')
    for y in (1.484,2.483,2.621,3.622):
        west('Ochre glazing bead',z,y,12.683,w-.105,.018,.023,'Ochre trim',layer='near')
    west('Jade inset',z,2.552,12.69,w-.156,.072,.012,'Pale green trim',layer='near')
    for sign in (-1,1):
        west('Waist pin',z+sign*(w/2-.082),2.552,12.697,.027,.044,.02,
             'Brass fittings',layer='near',bevel=.006)


def brick_courses(center,width):
    # Sample individual faces from the Wenjin photograph. Narrow chamfers
    # meet the recessed mortar bed. All eight courses share one mesh per bay.
    u,v,du,dv = regions['brick']
    points,faces,uv = [],[],[]
    count = round(width/.36)
    pitch = width/count
    for row in range(8):
        y = .202+(row+.5)*.09
        for col in range(count+row%2):
            start = pitch*(col-.5*(row%2))
            a,b = max(0,start),min(width,start+pitch)
            z = center-width/2+(a+b)/2
            seed = row*13+col*31+round(center*100)
            # Pixel rows centred between mortar lines in the 320px crop.
            line = (32,45,57,69,81,94,106,118,130,142,154,166,178)[seed%13]
            tx = .28+.44*((seed*19)%37)/36
            depth = 12.704+.001*(seed%5)
            n = len(points)
            for projection,cut in ((12.694,.001),(depth,.006)):
                for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1)):
                    points.append((-projection,y+sy*(.045-cut),z+sx*((b-a)/2-cut)))
                    uv.append((u+du*(tx+sx*.22*(b-a)/pitch),v+dv*(1-(line-sy*4)/320)))
            faces.append((n+4,n+5,n+6,n+7))
            for i in range(4):
                j = (i+1)%4
                faces.append((n+i,n+j,n+4+j,n+4+i))
    mesh('West running bond',points,faces,'brick',uv=uv,closed=False,layer='near')


def lake_elevation():
    bays = context['lakeWindowBays']
    posts = [b['left'] for b in bays]+[bays[-1]['right']]
    span = posts[-1]-posts[0]
    west('Window backing',0,2.49,12.47,span,4.98,.15,'Deep red lacquer')
    west('Timber lintel',0,3.801,12.621,span,.171,.221,'Red lacquer',bevel=.012)
    west('Upper crossbeam',0,4.531,12.618,span,.514,.244,'Deep red lacquer')
    west('Upper fascia',0,4.77,12.735,span,.131,.263,'Red lacquer',bevel=.017)
    for z in posts:
        # Keep the end returns behind the outermost garden window panes.
        if z in (posts[0],posts[-1]):
            z = math.copysign(4.99,z)
            west('End casing',z,2.452,12.976,.382,4.48,.273,'Deep red lacquer',bevel=.015)
            west('Return stone',z,.113,12.793,.446,.226,.692,'Stone plinth',bevel=.021)
        else:
            west('Sill pier shoe',z,.092,12.68,.49,.184,.526,'Stone plinth',bevel=.024)
            west('Sill pier cap',z,.203,12.68,.441,.06,.462,'Pale capstone',bevel=.009)
        west('Lake jamb',z,2.522,12.681,.36,4.60,.402,'Red lacquer',bevel=.018)
        west('Lake jamb head',z,4.664,12.724,.444,.156,.454,'Deep red lacquer',bevel=.012)
    for bay in bays:
        left,right = bay['left'],bay['right']
        z,w = (left+right)/2,right-left
        west('Lake sill wall',z,.529,12.543,w-.32,.962,.304,'Grey gable frame')
        west('Sill wall foot',z,.085,12.571,w-.328,.17,.36,'Grey gable frame',bevel=.015)
        west('Stone string',z,.183,12.637,w-.335,.05,.203,'Stone cornice',layer='near',bevel=.008)
        brick_courses(z,w-.334)
        west('Shadow under sill',z,.953,12.639,w-.323,.076,.171,'Dark soffit')
        west('Projecting lake sill',z,1.036,12.677,w-.33,.14,.343,'Red lacquer',bevel=.014)
        west('Sill drip bead',z,1.063,12.849,w-.349,.03,.03,'Worn red edge',layer='near')
        for sign in (-1,1):
            west('Window surround',z+sign*(bay['count']*bay['pitch']/2+.068),2.412,12.627,
                 .14,2.66,.226,'Red lacquer',bevel=.012)
        for center in bay['centers']:
            west_leaf(center,bay['pitch'])
        # A short transom over each pair of leaves.
        for a,b in zip(bay['centers'][::2],bay['centers'][1::2]):
            u = (a+b)/2
            west('Lake vent recess',u,4.082,12.569,.755,.386,.042,'Dark soffit')
            for sign in (-1,1):
                west('Vent cheek',u+sign*.387,4.082,12.624,.061,.41,.146,'Red lacquer')
                west('Vent border',u,4.082+sign*.167,12.652,.732,.04,.05,'Ochre trim',layer='near')
            for j in range(4):
                west('Lake vent louvre',u,4.082+(j-1.5)*.073,12.627,.73,.023,.056,
                     'Window wood',layer='near')


lake_elevation()


def shutters(axis,side,center,width,depth,floor,bottom,top):
    garden = not axis and side==1 and floor==0
    short = garden and abs(center)<BAYS[3]/3
    if short:
        top = TRANSOM_SILL
    mid = (bottom+top)/2+floor
    height = top-bottom
    # Stop short stiles inside the sill. The normal 70 mm overshoot would
    # emerge on either side of the transom spine.
    trim = .05 if short else 0
    for k in (-1,1):
        facing_block('Chamfered lacquered stile',axis,side,center+k*.44*width,mid-trim/2,depth+.099,
                     .067,height+.14-trim,.215,'Red lacquer',bevel=.009)
    for y in ((bottom,) if short else (bottom,top)):
        facing_block('Projecting window sill',axis,side,center,floor+y,depth+.12,width*.96,.082,.283,
                     'Deep red lacquer',bevel=.012)
    upper = not axis and side==1 and floor>0
    if garden:
        front(center,2.302,.153,width*.81,.026,.032,'Green paint','Roundel waist',layer='near')
        door_roundels(center,width*.131,mesh,not short)
        for k in (-1,1):
            front(center+k*width*.393,mid,.14,.018,height,.03,'Window wood','Door grille edge',layer='near')
        for y in (1.409,2.492,2.852 if short else 3.387):
            front(center,y,.143,width*.81,.022,.032,'Pale green trim','Door crossbar',layer='near')
    for i in (-2,-1,0,1,2):
        facing_block('Vertical window grille',axis,side,center+i*width*(.131 if garden or upper else .136),mid,depth+.136,
                     .019,height,.032,'Window wood',layer='near' if i%2 else 'shared')
    if garden or upper:
        return
    for t in (.18,.45,.51,.85):
        facing_block('Horizontal window grille',axis,side,center,floor+bottom+height*t,depth+.134,
                     width*.80,.028,.064,'Pale green trim',layer='near' if t in (.18,.85) else 'shared')
    for t in (.44,.56):
        facing_block('Fine red panel border',axis,side,center,floor+t,depth+.096,width*.55,.025,.038,
                     'Worn red edge',layer='near')


for side in (-1,1):
    for a,b in zip(BAYS,BAYS[1:]):
        width = (b-a)/6
        for j in range(6):
            for floor in (0,5.49):
                if side==1 and not floor and not a<0<b:
                    continue
                if side==1 and floor and a<0<b and j in (2,3):
                    continue
                shutters(0,side,a+(j+.5)*width,width,5.20,floor,1.24,3.56)
    for i in range(-2,3):
        for floor in (0,5.5):
            if side<0 and not floor:
                continue
            shutters(1,side,i*1.7,1.66,12.54,floor,1.10,3.33)

garden_windows(context['gardenWindowBays'],mesh,block)
west_end_door(context['westDoor'],front,mesh,block,loft,inlay)
upper_gallery(context['galleryRoom'],BAYS,mesh,block,loft)


def garden_walk(swatches):
    from random import Random
    rng = Random(492)
    # Each stone follows its four terrain samples. The recessed backing
    # remains visible in the joints and becomes the walk at aerial scale.
    for corners in context['stones']:
        key = 'flag'+str(rng.randrange(6))
        u,v,w,h = swatches[key]
        points,uv = [],[]
        turn = rng.choice((0,2))
        for inset,drop,margin in ((.003,.094,0),(.003,.009,.013),(.011,0,.034)):
            for i,p in enumerate(corners):
                a,b = corners[i-1],corners[(i+1)%4]
                da,db = inset/math.dist(a,p),inset/math.dist(b,p)
                x,y,z = (c+(s-c)*da+(t-c)*db for c,s,t in zip(p,a,b))
                points.append((x,y-drop,z))
                s,t = ((0,0),(0,1),(1,1),(1,0))[(turn+i)%4]
                uv.append((u+w*(margin+s*(1-2*margin)),v+h*(margin+t*(1-2*margin))))
        faces = [(i+j,i+(j+1)%4,i+(j+1)%4+4,i+j+4) for i in (0,4) for j in range(4)]
        mesh('Garden path flag',points,faces+[(8,9,10,11)],key,uv=uv,closed=False,layer='near')
        mesh('Path bedding',[(x,y-.019,z) for x,y,z in corners],[(0,1,2,3)],'Grey gable frame',closed=False)

    # Small chips retain a radial projection of the original sandstone.
    for j,(x,y,z,w,d,h) in enumerate(context['rocks']+context['chips']):
        chip = j>=len(context['rocks'])
        lean = rng.uniform(-.34,.34)
        notch = rng.uniform(.31,.69)
        n = 7 if chip else 18
        outline = [(i*math.tau/n+rng.uniform(-.13,.13),rng.uniform(.78,1.12)) for i in range(n)]
        levels = [(-.28,.89),(.08,1.),(notch-.13,.99),(notch-.045,.94),(notch,.72),
                  (notch+.062,.88),(.64+.32*notch,.77),(.96,.60),(1.,.32)]
        if chip:
            levels = [(-.35,1.),(.46,.91),(.89,.55)]
        rings,uv = [],[]
        key = ('course0','course2','course1','quay')[j%4]
        u,v,du,dv = swatches[key]
        phase = rng.random()*math.tau
        for k,(dy,scale) in enumerate(levels):
            ring = []
            for angle,r in outline:
                a = r*scale*rng.uniform(.89,1.10)
                a *= 1.+.13*math.cos(3*angle+phase+.84*dy)
                dx,dz = math.cos(angle)*a,math.sin(angle)*a
                rise = h*(dy+.17*dx-.12*dz+.08*math.sin(3*angle+phase)+rng.uniform(-.021,.021))
                if dy<0:
                    rise = -.10 if chip else -.39
                ring.append((x+w*(dx+lean*dy),y+rise,z+d*(dz-.10*dy)))
                if chip:
                    radius = .48-.39*k/(len(levels)-1)
                    uv.append((u+du*(.5+radius*math.cos(angle)),v+dv*(.5+radius*math.sin(angle))))
            rings.append(ring)
        if chip:
            loft('Rock fragment',rings,key,uv=uv,layer='near')
            continue
        weathered(mesh,rings,x,y,z,w,d,h,j,False)
        loft('Distant outcrop',[rings[i][::3] for i in (0,2,6,8)],'Grey gable frame',layer='far')

    # Group arching, tapered blades by clump. Only the near mesh carries
    # these silhouettes. The lower blade is sunk into the sampled soil.
    for x,y,z,size in context['tufts']+context['understory']:
        points,faces = [],[]
        for i in range(rng.randint(8,14)):
            angle = i*2.4+rng.random()*.38
            a,b = math.cos(angle),math.sin(angle)
            width = size*rng.uniform(.013,.036)
            reach = size*rng.uniform(.24,1.04)
            height = size*rng.uniform(.56,1.16)
            start = len(points)
            for s,t,k in ((.08,-.083,1),(.23,height*.65,.86),(.56,height*.89,.54)):
                for side in (-1,1):
                    points.append((x+a*reach*s-b*side*width*k,y+t,z+b*reach*s+a*side*width*k))
            points.append((x+a*reach,y+height*rng.uniform(.33,.97),z+b*reach))
            for k in (start,start+2):
                faces.append((k,k+1,k+3,k+2))
            faces.append((start+4,start+5,start+6))
        tuft = mesh('Sedge clump',points,faces,rng.choice(('Sage','Reed green','Olive tips')),
                    closed=False,layer='near')
        tuft.data.materials[0].use_backface_culling = False


def court_paving(swatches):
    from random import Random
    rng = Random(3187)
    c = context['yanyuCourt']
    top,edge = c['paving'],c['terraceEnd']
    end,side = c['landingEnd'],c['landingHalf']
    step,run,count = c['rise'],c['run'],c['steps']
    half,cheek = c['stairHalf'],c['cheek']
    low = top-step

    def slab(x0,x1,z0,z1,y,name='Court flag',key=None,depth=.033):
        # Three rings preserve the stone's grain over the worn arris.
        key = key or 'flag'+str(rng.randrange(6))
        u,v,w,h = swatches[key]
        turn = rng.randrange(4)
        y += rng.uniform(-.002,.002)
        points,uv = [],[]
        for inset,dy,margin in ((.002,-depth,0),(.002,-.006,.008),(.009,0,.024)):
            for i,(x,z,s,t) in enumerate(((x0,z0,1,1),(x0,z1,1,-1),(x1,z1,-1,-1),(x1,z0,-1,1))):
                cut = inset+(rng.uniform(-.003,.004) if dy==0 else 0)
                points.append((x+s*cut,y+dy,z+t*cut))
                a,b = ((0,0),(0,1),(1,1),(1,0))[(turn+i)%4]
                uv.append((u+w*(margin+a*(1-2*margin)),v+h*(margin+b*(1-2*margin))))
        faces = [(i+j,i+(j+1)%4,i+(j+1)%4+4,i+j+4) for i in (0,4) for j in range(4)]
        mesh(name,points,faces+[(8,9,10,11)],key,uv=uv,closed=False,layer='near')

    def field(a,b,z0,z1,y,rows,span,across=False,name='Court flag'):
        n = max(1,round((b-a)/span))
        for row in range(rows):
            start = z0+row*(z1-z0)/rows
            stop = z0+(row+1)*(z1-z0)/rows
            shift = (.21 if row%2 else -.21) if rows>1 else 0
            cuts = [a]+[a+(b-a)*(i+shift+rng.uniform(-.064,.064))/n for i in range(1,n)]+[b]
            for x0,x1 in zip(cuts,cuts[1:]):
                bounds = (start,stop,x0,x1) if across else (x0,x1,start,stop)
                slab(*bounds,y,name)

    # Leave the room core empty. Long border courses frame both the walk
    # and the principal axis. Hide the bedding under the existing terrace.
    for s in (-1,1):
        a,b = sorted((s*4.98,s*9.60))
        field(-16.56,16.56,a,b,top,7,1.09)
        field(-16.56,16.56,*sorted((s*9.60,s*edge)),top,1,1.67,name='Terrace margin')
        field(-9.60,9.60,*sorted((s*12.44,s*16.56)),top,6,1.14,True)
        field(-edge,edge,*sorted((s*16.56,s*17.175)),top,1,1.69,True,'Terrace margin')
    # At distance this shallow cap also keeps the turf below the paving.
    block('Distant court deck',(0,.006,0),(34.34,.028,20.33),'Stone cornice',layer='far')

    def wall(name,x0,x1,z0,z1,y,depth):
        block(name,((x0+x1)/2,y-depth/2,(z0+z1)/2),(x1-x0,depth,z1-z0),'Grey gable frame')
    def face(name,x0,x1,z,y,h,key):
        # Split from the tread to keep the grain on the vertical face.
        u,v,w,d = swatches[key]
        pts = [(x0,y-h,z),(x1,y-h,z),(x1,y,z),(x0,y,z)]
        uv = [(u,v),(u+w,v),(u+w,v+d),(u,v+d)]
        if rng.randrange(2):
            uv = [uv[i] for i in (1,0,3,2)]
        mesh(name,pts,[(0,1,2,3)],key,uv=uv,layer='near',closed=False)

    wall('Forecourt bed',-side,side,edge-.018,end-.013,low-.018,2.51)
    field(-half,half,edge,end-.41,low,4,.94,name='Axial flag')
    for s in (-1,1):
        lo,hi = sorted((s*(half+cheek),s*side))
        field(edge,end-.41,*sorted((s*half,s*(half+cheek))),low,1,1.31,True,'Axial border')
        # Dress the exposed return as well as the front of each wing.
        for row in range(6):
            y = low-.111-row*.398
            cuts = [edge,edge+1.53+.29*(-1)**row,end-.01]
            for a,b in zip(cuts,cuts[1:]):
                key = 'course'+str((row+int(a))%4)
                u,v,w,h = swatches[key]
                pts = [(s*(side+.006),y+dy,z) for dy,z in
                       ((-.392,a+.003),(0,a+.003),(0,b-.003),(-.392,b-.003))]
                uv = [(u,v),(u,v+h),(u+w,v+h),(u+w,v)]
                mesh('Court side facing',pts,[(0,1,2,3) if s>0 else (3,2,1,0)],key,
                     uv=uv,layer='near',closed=False)
        block('Landing return cap',(s*(side-.106),low-.065,(edge+end)/2),
              (.267,.094,end-edge),'Stone cornice',bevel=.009)
        block('Landing front cap',((lo+hi)/2,low-.064,end-.077),
              (hi-lo,.092,.184),'Stone cornice',bevel=.01)
        # Recessed faces below the side platforms, with an overlapping cap.
        for course in range(6):
            for i in range(3):
                a = lo+i*(hi-lo)/3
                face('Landing ashlar',a+.003,a+(hi-lo)/3-.003,end-.008,low-.105-course*.398,.392,
                     'course'+str((i+course)%4))
    field(-half-cheek,half+cheek,end-.41,end,low,1,1.38,name='Landing edge')
    for i in range(10):
        x = side*(2*i/10-1)
        face('Gallery sill face',x+.003,x+side*.2-.003,edge+.004,top-.018,step-.018,'riser')
    # Solid steps shared between both mesh ranges. Treads and risers have
    # separate scans, with each vertical joint centred below a worn edge.
    for j in range(count):
        z,y = end+j*run,low-(j+1)*step
        wall('Entrance step',-half,half,z-.018,z+run-.01,y-.018,2.58+y)
        for i in range(4):
            a,b = half*(i/2-1),half*((i+1)/2-1)
            slab(a,b,z,z+run,y,'Worn tread',depth=.054)
            face('Step riser',a+.003,b-.003,z-.004,y+step-.022,step-.018,'arris' if (i+j)%3 else 'riser')
    # Recessed tool marks wrap across the low leading edge of the last step.
    for i in range(4):
        a,b = half*(i/2-1),half*((i+1)/2-1)
        face('Bottom riser',a+.003,b-.003,end+count*run-.004,low-count*step-.022,.216,'riser')
    for s in (-1,1):
        # A continuous inclined side stone terminates the exposed ends.
        x = s*(half+cheek*.5)
        for j in range(count):
            rings = []
            for k in (j,j+1):
                y,z = low-k*step,end+k*run
                rings.append([(x+dx*cheek,y+dy if dy>-.5 else -2.64,z)
                              for dx,dy in ((-.5,-1),(.5,-1),(.5,.009),(.44,.032),(-.44,.032),(-.5,.009))])
            loft('Sloping cheek stone',rings,'Weathered balustrade')


# The stone balustrade surrounds three sides of the existing terrace.
# The garden entrance remains open between the two terminating posts.
def terrace_stone():
    source = ROOT/'src/buildings'
    atlas = bpy.data.images.load(str(source/'shuixinPhoto.webp'))
    atlas.pack()
    swatches = json.loads((source/'shuixinPhotoRegions.json').read_text())
    for key in ('shoe','tide','quay','nosing','chisel','course0','course1','course2','course3','parapet','riser','arris',*(f'flag{i}' for i in range(6))):
        mat = bpy.data.materials.new(key)
        mat.use_nodes = True
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = atlas
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = .73 if key=='tide' else .87
        mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
        materials[key] = mat
        surface[key] = ('shuixinStone',0xE1E3E2 if key!='parapet' else 0xFFF9ED)

    rock_material(source/"yanyuRock.webp",materials,surface)
    column_stones(BAYS,swatches['shoe'],loft,cylinder)
    build_fascia(swatches,facade,loft,facing_block)
    court_paving(swatches)
    wood = build_veranda(source,context['yanyuCourt'],BAYS,context['gardenWindowBays'],mesh,loft,block,materials,surface)
    garden_walk(swatches)
    build_shore(context,swatches,mesh,loft)
    for name,key in [('Fissured bark','bark'),('Pine bark','pineBark'),('Willow bark','willowBark')]:
        tree_bark(materials[name], ROOT/'src/environment',key)
    build_grove(context,mesh,loft)
    understory(context,mesh)
    # Offset each bed joint and carry the profile round the corner.
    # A deep return buries the cut behind the existing solid terrace.
    def course(axis,side,row,lo,hi,projection,key):
        length = 10+projection if axis else 17
        count = 12 if axis else 20
        depth = (17 if axis else 10)+projection
        cuts = [-length]+[length*(2*(i+(.22 if row%2 else -.22)+
                .066*math.sin(i*17+row*13))/count-1) for i in range(1,count)]+[length]
        for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
            shade = key or 'course'+str((row+i*3+axis)%4)
            u,v,w,h = swatches[shade]
            a,b = a+.003,b-.003
            bevel = min(.014,.13*(hi-lo))
            rings,uv = [],[]
            for x,dip in ((a,.015),(a+.019,0),(b-.019,0),(b,.015)):
                s = (x-a)/(b-a)
                if (i+row)%2:
                    s = 1-s
                s = s*.86+.06*(1+math.sin(i*24.5+row))
                profile = [(projection+.058,lo,0),(dip+bevel,lo,.025),
                           (dip,lo+bevel,.065),(dip,hi-bevel,.94),
                           (dip+bevel,hi,.98),(projection+.058,hi,1)]
                rings.append([facade(axis,side,x,y,depth-d) for d,y,_ in profile])
                uv.extend((u+w*(s*(1-.35*d)+.16*d),v+h*t) for d,_,t in profile)
            loft('Water shoe' if row==0 else 'Staggered ashlar',rings,shade,uv=uv,layer='near')

    beds = [(-2.93,-2.096,.203,'tide'),(-2.088,-1.985,.26,'nosing'),
            (-1.977,-1.822,.19,'chisel'),(-1.814,-1.732,.233,'nosing'),
            (-1.724,-1.31,.141,None),(-1.302,-.875,.143,None),
            (-.867,-.444,.14,'quay'),(-.436,-.186,.202,'chisel')]
    for axis,side in ((1,-1),(0,-1),(0,1)):
        for row,bed in enumerate(beds):
            course(axis,side,row,*bed)
        for y,h,d,finish in ((-2.49,.86,.193,'Stone plinth'),(-1.91,.334,.207,'Pale capstone'),
                             (-1.08,1.32,.126,'Stone plinth'),(-.311,.249,.17,'Stone cornice')):
            facing_block('Distant terrace course',axis,side,0,y,(17 if axis else 10)+d/2-.01,
                         20.34 if axis else 34,h,d,finish,layer='far')

    def post(x,z):
        def section(y,r):
            t = r*.76
            return [(x+u,y,z+v) for u,v in ((-t,-r),(t,-r),(r,-t),(r,t),(t,r),(-t,r),(-r,t),(-r,-t))]
        levels = [(-.012,.174),(.058,.174),(.12,.131),(.718,.116),(.789,.138),
                  (.838,.14),(.871,.114),(1.094,.122),(1.134,.097),(1.151,.047)]
        loft('Lakeside newel',[section(y,r) for y,r in levels],'Weathered balustrade')
        loft('Collar bead',[section(y,r) for y,r in ((.842,.131),(.858,.141),(.883,.136),(.895,.115))],
             'Pale capstone',layer='near')
        # Project a low lozenge carved into each face of the square head.
        u,v,w,h = swatches['parapet']
        for axis in (0,1):
            for side in (-1,1):
                rings,uv = [],[]
                for depth,scale in ((.11,.089),(.133,.075),(.137,.036),(.128,.024)):
                    ring = []
                    for i,j in ((-1,0),(-.37,-.37),(0,-1),(.37,-.37),(1,0),(.37,.37),(0,1),(-.37,.37)):
                        a,b,c = facade(axis,side,i*scale,.991+j*scale,depth)
                        ring.append((x+a,b,z+c))
                        uv.append((u+w*(.54+scale*i*4),v+h*(.50+scale*j*4)))
                    rings.append(ring)
                loft('Carved lozenge',rings,'parapet',uv=uv,layer='near')

    def panel(axis,side,d,a,b):
        mid,span = (a+b)/2,b-a-.206
        def at(x,y,v):
            return facade(axis,side,mid+x,y,d+v)
        def strip(label,profile,finish,layer='shared'):
            loft(label,[[at(x,y,v) for y,v in profile] for x in (-span/2,span/2)],finish,layer=layer)
        strip('Chamfered handrail',[(.649,-.097),(.649,.097),(.682,.125),(.745,.125),
              (.787,.091),(.787,-.091),(.745,-.125),(.682,-.125)],'Pale capstone')
        strip('Foot of pierced panel',[(-.005,-.122),(-.005,.122),(.095,.122),(.124,.094),
              (.124,-.094),(.095,-.122)],'Weathered balustrade')
        # A thin raised margin frames the apron on both faces.
        for face in (-1,1):
            for level in (.143,.281):
                facing_block('Panel margin',axis,side,mid,level,d+face*.085,
                             span-.096,.017,.017,'Pale capstone',layer='near')
        # The two arched openings and their central pendant share the same
        # carved outline on both faces. Join them to an unbroken low apron.
        facing_block('Stone apron',axis,side,mid,.21,d,span,.218,.162,'Weathered balustrade')
        facing_block('Apron fillet',axis,side,mid,.317,d,span,.045,.186,'Pale capstone',layer='near')
        for sign in (-1,1):
            facing_block('Panel jamb',axis,side,mid+sign*(span/2-.051),.486,d,
                         .11,.357,.17,'Weathered balustrade')
        # Longitudinal sections keep the undercut clear even at grazing angles.
        profile = [(0,.444),(.027,.435),(.048,.448),(.068,.484),(.088,.491),(.117,.475),
                   (.139,.476),(.158,.493),(.177,.533),(.21,.571),(.233,.586),
                   (.25,.589),(.275,.582),(.298,.567),(.326,.523),(.349,.505),
                   (.376,.498),(.402,.504),(.426,.48),(.447,.415),(.475,.39)]
        rings = []
        for t,h in [(-t,h) for t,h in profile[:0:-1]]+profile:
            rings.append([at(t*span,y,v) for y,v in ((h,-.059),(h,.059),(h+.017,.082),
                          (.66,.082),(.66,-.082),(h+.017,-.082))])
        loft('Twin cloud arch',rings,'Weathered balustrade',layer='near')
        # Low cusps rise from the sill at the ends and below the pendant.
        for k in (-1,0,1):
            x = k*.407*span
            rings = []
            for u,h in ((-.153,.34),(-.084,.37),(-.047,.405),(0,.467 if not k else .42),(.047,.405),(.084,.37),(.153,.34)):
                rings.append([at(x+u,y,v) for y,v in ((.306,-.073),(.306,.073),(h,.073),(h,-.073))])
            loft('Stone cusp',rings,'Weathered balustrade',layer='near')
        facing_block('Distant panel head',axis,side,mid,.594,d,span,.127,.16,'Weathered balustrade',layer='far')

    xs = [16.91*i/7 for i in range(-7,8)]
    zs = [1.98*i for i in range(-5,6)]
    for z in zs:
        post(xs[0],z)
    for a,b in zip(zs,zs[1:]):
        panel(1,-1,16.91,a,b)
    for side in (-1,1):
        for x in xs[1:]:
            if side<0 or abs(x)>7.2:
                post(x,side*9.9)
        for a,b in zip(xs,xs[1:]):
            if side<0 or a>=7.2 or b<=-7.2:
                panel(0,side,9.9,a,b)
    west_corridor(mesh,block,loft,beam,painted_face,regions,context['westWindow'],wood)


terrace_stone()


def pane_finish(color):
    name = f'Veranda glass {color:06x}'
    if name not in materials:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.diffuse_color = tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
        node = mat.node_tree.nodes.get('Principled BSDF')
        node.inputs['Base Color'].default_value = mat.diffuse_color
        node.inputs['Roughness'].default_value = .37
        materials[name] = mat
    return name


def context_finish(color, kind):
    if kind == 72:
        return pane_finish(color)
    name = f'Existing {kind} · {color:06x}'
    if name not in materials:
        materials[name] = bpy.data.materials.new(name)
        materials[name].diffuse_color = tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    return name


ox,oy,oz = context['origin']
for x,y,z,w,h,d,color,*mat in context['box']:
    block('Existing wall or terrace',(x-ox,y-oy+h/2,z-oz),(w,h,d),
          context_finish(color,mat[0] if mat else 0),layer='context')
patches = defaultdict(lambda:([],[],[]))
for a,b,c,d,color,kind,*mapping in context['quad']:
    vertices,faces,uv = patches[context_finish(color,kind)]
    start = len(vertices)
    vertices.extend((x-ox,y-oy,z-oz) for x,y,z in (a,b,c,d))
    faces.append((start,start+1,start+2,start+3))
    width,height,u,v = (mapping+[1,1,0,0][len(mapping):])[:4]
    uv.extend([(u,v),(u+width,v),(u+width,v+height),(u,v+height)])
for finish,(vertices,faces,uv) in patches.items():
    mesh('Inlaid panel or existing masonry',vertices,faces,finish,layer='context',uv=uv,closed=False)

# The southern bend extends beyond the signed 32.767 m range. Only its
# batches need a 1.25 mm position grid. Keep all joinery at full precision.
# The narrow brush tips can flip triangles on a 1 mm grid. The nearby
# lettering fits the same 16-bit coordinates at one third of a millimetre.
batch_scales = {('near','yanyuTablet'):3000}
for layer in ('near','shared','far'):
    for obj in layers[layer].objects:
        if obj.name.startswith(('Shore ','Floating leaf','Water lily','Distant shore')):
            batch_scales[layer,obj.data.materials[0].name] = 800
encode_runtime(args.runtime,Path(__file__).name,layers,surface,batch_scales=batch_scales)
layers['far'].hide_viewport = True
layers['far'].hide_render = True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.shading.color_type = 'MATERIAL'
            view.shading.show_cavity = True
            view.overlay.show_floor = False
            view.overlay.show_axis_x = False
            view.overlay.show_axis_y = False
            view.region_3d.view_location = (0,0,5.8)
            view.region_3d.view_rotation = Vector((.58,.81,-.16)).to_track_quat('-Z','Y')
            view.region_3d.view_distance = 41
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'烟雨楼_临水精修.blend'))
export_glb(scene,args.output/'烟雨楼_临水精修.glb')
