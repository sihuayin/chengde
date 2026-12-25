"""Author the three-storey Jinshan pavilion and export the editable and web models.

blender -b -t 4 --python-exit-code 1 --python tools/jinshan_pavilion_blender.py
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
from resort_eaves import drips
from blender_building_export import encode_runtime, export_glb

ROOT = Path(__file__).resolve().parents[1]
BUILDINGS = ROOT / 'src/buildings'
TIERS = json.loads((BUILDINGS / 'jinshanTiers.json').read_text())
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=ROOT / 'build/blender-jinshan-pavilion')
parser.add_argument('--runtime', type=Path, default=BUILDINGS / 'models/jinshanPavilionMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True, exist_ok=True)
args.runtime.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'


def collection(name, parent=scene.collection):
    result = bpy.data.collections.new(name)
    parent.children.link(result)
    return result


near = collection('Close · tiled roof and fine joinery')
shared = collection('Pavilion · columns, lattice and balustrades')
far = collection('Distance · roof shell')
context = collection('Scene context · platform, painted beams and inset panes')
layers = {'near': near, 'shared': shared, 'far': far, 'context': context}
materials = {}
surface = {}
finishes = {
    'roof': (0x818175, .80, 'historicTile'),
    'ridge': (0x76766D, .81, 'stoneCoping'),
    'tile': (0x86867C, .81, 'stoneCoping'),
    'tile dark': (0x76776D, .84, 'stoneCoping'),
    'end grain': (0x918168, .80, 'beamZ'),
    'red fascia': (0x825044, .68, 'paintedBracket'),
    'rafter': (0x705445, .77, 'beamZ'),
    'soffit': (0x503C32, .82, 'beamZ'),
    'bracket': (0x4D7562, .67, 'paintedBracket'),
    'bracket edge': (0x789276, .72, 'paintedBracket'),
    'red bracket': (0x824C40, .68, 'paintedBracket'),
    'lacquered column': (0x934D40, .53, 'roundLacquerPost'),
    'column stone': (0xB1A28B, .87, 'stoneCoping'),
    'stile': (0x774438, .62, 'paintedPost'),
    'inner frame': (0x695239, .75, 'beamZ'),
    'fretwork': (0x937C5D, .73, 'beamZ'),
    'sill': (0x8F7656, .75, 'beamZ'),
    'jade rail': (0x72937B, .69, 'paintedBracket'),
    'dark jade': (0x456C5C, .73, 'paintedBracket'),
    'inlay': (0xAA956D, .73, 'beamZ'),
}


def material(name, rgb, roughness):
    color = tuple((((rgb >> shift) & 255) / 255) ** 2.2 for shift in (16, 8, 0))
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    bsdf = result.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = result.diffuse_color
    bsdf.inputs['Roughness'].default_value = roughness
    materials[name] = result
    return result


for name, (rgb, roughness, kind) in finishes.items():
    material(name, rgb, roughness)
    surface[name] = (kind, rgb)


def mesh(name, points, faces, finish, bevel=0, layer='shared', uv=None, closed=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata([(x, -z, y) for x, y, z in points], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    target = active_layers[layer] if layer in active_layers else layers[layer]
    target.objects.link(obj)
    data.materials.append(materials[finish])
    if closed:
        editable = bmesh.new()
        editable.from_mesh(data)
        bmesh.ops.recalc_face_normals(editable, faces=list(editable.faces))
        editable.to_mesh(data)
        editable.free()
    if uv is not None:
        texcoords = data.uv_layers.new(name='Tile and painting coordinates').data
        for loop in data.loops:
            texcoords[loop.index].uv = uv[loop.vertex_index]
    if bevel:
        edge = obj.modifiers.new('Chamfered edges', 'BEVEL')
        edge.width = bevel
        edge.segments = 1
    return obj


def block(name, center, size, finish, bevel=0, layer='shared'):
    x, y, z = center
    a, b, c = (length / 2 for length in size)
    points = [(x+i*a,y+j*b,z+k*c) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
    faces = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    return mesh(name, points, faces, finish, bevel, layer)


def loft(name, rings, finish, bevel=0, layer='shared'):
    count = len(rings[0])
    faces = []
    for start in range(0, (len(rings)-1)*count, count):
        faces.extend((start+i,start+(i+1)%count,start+(i+1)%count+count,start+i+count) for i in range(count))
    end = (len(rings)-1)*count
    faces += [tuple(reversed(range(count))),tuple(range(end,end+count))]
    return mesh(name, [point for ring in rings for point in ring], faces, finish, bevel, layer)


def swept_beam(name, path, width, height, finish, bevel=0, layer='shared'):
    rings = []
    for i, (x,y,z) in enumerate(path):
        a, b = path[max(0,i-1)], path[min(len(path)-1,i+1)]
        dx, dz = b[0]-a[0], b[2]-a[2]
        length = math.hypot(dx,dz)
        sx, sz = -dz/length*width/2, dx/length*width/2
        rings.append([(x+sx*s,y+height/2*v,z+sz*s) for s,v in ((-1,-1),(1,-1),(1,1),(-1,1))])
    return loft(name, rings, finish, bevel, layer)


def face(axis, side, across, y, depth):
    return (side*depth,y,across) if axis else (across,y,side*depth)


def face_block(name, axis, side, across, y, depth, width, height, thick, finish, bevel=0, layer='shared'):
    return block(name, face(axis,side,across,y,depth),
                 (thick,height,width) if axis else (width,height,thick), finish, bevel, layer)


def roof_point(tier, u, v, t):
    s = TIERS[tier]
    next_tier = TIERS[tier+1] if tier+1 < len(TIERS) else None
    eave = s['base'] + s['storey'] + .05
    width, depth = s['roofWidth']/2, s['roofDepth']/2
    inner_width = next_tier['width']/2+.17 if next_tier else width-s['roofDepth']*.43
    inner_depth = next_tier['depth']/2+.17 if next_tier else 0
    rise = next_tier['base']-.065-eave if next_tier else s['rise']
    return (u*(width+(inner_width-width)*t),
            eave+rise*(.47*t+.53*t*t)+.38*(u*v)**6*(1-t)**2,
            v*(depth+(inner_depth-depth)*t))


def slope_point(tier, axis, side, u, t):
    return roof_point(tier,side,u,t) if axis else roof_point(tier,u,side,t)


def roof_skin(tier, axis, side, count, detailed):
    # The barrel profile is part of a continuous surface, including the eave.
    # Both versions share their roof outline and course coordinates.
    steps = count*4 if detailed else math.ceil(count/2)
    rows = 8 if detailed else 6
    lower = slope_point(tier,axis,side,0,0)
    upper = slope_point(tier,axis,side,0,1)
    courses = math.dist(lower,upper)/.34
    points, uv, faces = [], [], []
    for r in range(rows+1):
        t = r/rows
        for i in range(steps+1):
            u = i/steps*2-1
            x,y,z = slope_point(tier,axis,side,u,t)
            along = i/steps*count
            profile = math.sin(math.pi*(along%1))**1.55
            join = min(1, 2*(1-abs(u))*count)
            if detailed:
                # Upper courses flatten a little toward the ridge. At the hip
                # the skirts meet at exactly the same height on both slopes.
                y += join*(profile*(.058-.020*t)+.005*(1-(t*courses)%1))
            points.append((x,y,z))
            uv.append((along,t*courses))
    stride = steps+1
    reverse = side == (1 if axis else -1)
    for r in range(rows):
        for i in range(steps):
            a = r*stride+i
            if r==rows-1 and tier==2 and axis:
                panel = (a,a+1,a+stride)
            else:
                panel = (a,a+1,a+stride+1,a+stride)
            faces.append(tuple(reversed(panel)) if reverse else panel)
    mesh('Tiled roof surface',points,faces,'roof',layer='near' if detailed else 'far',uv=uv,closed=False)


def roof_tier(tier, s, scale):
    for axis in (0,1):
        for side in (-1,1):
            span = s['roofDepth' if axis else 'roofWidth']
            count = math.ceil(span/.35)
            point = lambda u,t: slope_point(tier,axis,side,u,t)
            roof_skin(tier,axis,side,count,True)
            roof_skin(tier,axis,side,count,False)
            edge = [point(2*i/24-1,0) for i in range(25)]
            fascia = [(x,y-.071,z) for x,y,z in edge]
            swept_beam('Continuous painted eave fascia',fascia,.116*scale,.12*scale,'red fascia')
            top = [face(axis,side,z if axis else x,y+.010,abs(x if axis else z)+.021)
                   for x,y,z in edge]
            swept_beam('Clay bedding at eave',top,.105*scale,.037*scale,'ridge')
            inside = [(x*.82,y-.28*scale,z*.82) for x,y,z in edge]
            faces = [(i,i+1,i+26,i+25) for i in range(24)]
            if side == (-1 if axis else 1):
                faces = [tuple(reversed(p)) for p in faces]
            mesh('Timber soffit',edge+inside,faces,'soffit',closed=False)
            drips(mesh,point,count,axis,side,'ridge',.083*scale,scale)
            for i in range(count):
                u = 2*(i+.5)/count-1
                x,y,z = point(u,0)
                y -= .024*scale
                across,depth = (z,abs(x)) if axis else (x,abs(z))
                radius = .073*scale*(1+.035*math.sin(i*5.21+axis+side))
                tile_finish = 'tile dark' if (i+3*axis+side)%9 in (0,4) else 'tile'
                angles = [j*math.tau/8 for j in range(8)]
                rings = [[face(axis,side,across+radius*r*math.cos(a),y+radius*r*math.sin(a),depth+out*scale)
                          for a in angles] for out,r in ((-.035,.91),(.074,1),(.095,.78),(.082,.52))]
                loft('Moulded circular tile end',rings,tile_finish,layer='near')
                # One rafter per tile. Alternate the exposed end grain lightly
                # along the painted fascia, as on the reference photographs.
                x,y,z = point(u,.32)
                rafter = [face(axis,side,across,point(u,0)[1]-.159*scale,depth-.033),
                          (x,y-.235*scale,z)]
                swept_beam('Exposed timber rafter',rafter,.077*scale,.109*scale,'rafter',layer='near')
                if i%3!=1:
                    face_block('Pale sawn rafter end',axis,side,across,rafter[0][1],depth-.027,
                               .065*scale,.092*scale,.016,'end grain',layer='near')
    for sx in (-1,1):
        for sz in (-1,1):
            hip = [roof_point(tier,sx,sz,j/16) for j in range(17)]
            dx, dz = hip[-1][0]-hip[0][0], hip[-1][2]-hip[0][2]
            length = math.hypot(dx,dz)
            nx,nz = -dz/length*.109*scale,dx/length*.109*scale
            profile = [(-1,-.08),(1,-.08),(1,.067),(.72,.101),(0,.122),(-.72,.101),(-1,.067)]
            rings = [[(x+nx*w,y+h*scale,z+nz*w) for w,h in profile] for x,y,z in hip]
            loft('Rounded diagonal clay ridge',rings,'ridge')
            post = (sx*s['width']/2,s['base']+s['storey']-.18*scale,sz*s['depth']/2)
            path = [post]+[(x,y-.221*scale,z) for x,y,z in (roof_point(tier,sx,sz,t) for t in (.47,.25,.075,.005))]
            swept_beam('Rising diagonal corner timber',path,.18*scale,.18*scale,'rafter',.014*scale)
    if tier==2:
        left, right = (roof_point(tier,sign,0,1) for sign in (-1,1))
        swept_beam('Main ridge with raised ends',
                   [(left[0]-.08,left[1]+.13,0),(left[0]+.26,left[1]+.047,0),
                    (right[0]-.26,right[1]+.047,0),(right[0]+.08,right[1]+.13,0)],
                   .235,.17,'ridge',.037)


def columns(tier, s, scale):
    width, depth = s['width']/2, s['depth']/2
    y, ht = s['base'], s['storey']
    lo, hi = (.255,.219) if tier==0 else (.205,.177)
    for axis in (0,1):
        half, standing = (depth,width) if axis else (width,depth)
        for side in (-1,1):
            for j in range(4):
                u = half*(j/1.5-1)
                x,_,z = face(axis,side,u,0,standing)
                if not axis or j in (1,2):
                    plinth = .31 if tier==0 else .25
                    angle = [i*math.tau/20 for i in range(20)]
                    def ring(level,radius):
                        return [(x+math.cos(a)*radius,y+level,z+math.sin(a)*radius) for a in angle]
                    loft('Chamfered stone column shoe',
                         [ring(h,plinth*r) for h,r in ((.052,.94),(.077,1),(.151,.96),(.184,.85))],'column stone')
                    loft('Tapered lacquered post',
                         [ring(h,r) for h,r in ((.147,lo*.97),(.184,lo),(ht-.09,hi),(ht-.044,hi*.97))],
                         'lacquered column')
                    block('Square bearing cushion',(x,y+ht-.549*scale,z),
                          (.41*scale,.158*scale,.41*scale),'soffit',.02*scale)
                for course,(lift,reach,w,finish) in enumerate(((0,.43,.29,'red bracket'),
                                       (.118,.65,.24,'bracket'),(.23,.88,.21,'bracket edge'))):
                    # The carved rise gives the stepped arm a distinct end grain.
                    shape = [(-.33,0),(.10,0),(reach-.25,.023),(reach-.10,.061),
                             (reach,.101),(reach,.155),(-.30,.155),(-.35,.11)]
                    def arm(sign):
                        return [face(axis,side,u+sign*w*scale/2,y+ht+(-.55+lift+h)*scale,standing+d*scale)
                                for d,h in shape]
                    loft(f'Stepped bracket arm {course+1}',[arm(-1),arm(1)],finish,.012*scale,'near')
                face_block('Bracket cap',axis,side,u,y+ht-.13*scale,standing+.045*scale,
                           .57*scale,.114*scale,.42*scale,'bracket',.016*scale)
                face_block('Bracket arm at distance',axis,side,u,y+ht-.292*scale,standing+.19*scale,
                           .245*scale,.24*scale,.85*scale,'bracket',layer='far')


def shutters(tier, s):
    base, ht = s['base'], s['storey']
    bottom = base+.15+(.24 if tier else .62)
    lower = bottom+.81
    upper = lower+ht-1.17-(.24 if tier else .62)-.78
    for axis in (0,1):
        span = s['coreDepth' if axis else 'core']
        opening = s['core' if axis else 'coreDepth']/2
        w = span/8
        for side in (-1,1):
            for j in range(8):
                u = (j-3.5)*w
                def joinery(name, across, y, offset, width, height, thick, finish, bevel=0, layer='shared'):
                    face_block(name,axis,side,u+across,y,opening+offset,w*width,height,thick,finish,bevel,layer)
                height = upper-lower
                for sign in (-1,1):
                    joinery('Lacquered outer stile',sign*.455,(upper+bottom)/2,.101,.06,upper-bottom+.052,.157,'stile')
                    joinery('Beaded inner stile',sign*.39,(lower+upper)/2,.119,.033,height,.097,'inner frame',.004,'near')
                for y in (lower-.037,upper+.023):
                    joinery('Projecting sash rail',0,y,.133,.90,.063,.173,'sill')
                    joinery('Small sash bead',0,y+.015,.223,.87,.021,.029,'inlay',.003,'near')
                for i in range(-2,3):
                    joinery('Long glazing bar',i*.186,(lower+upper)/2,.079,.026,height,.064,'fretwork',
                            layer='near' if i%2 else 'shared')
                for row in (.0,.15,.34,.58,.82,1.):
                    joinery('Cross glazing bar',0,lower+row*height,.097,.76,.022,.056,'fretwork',
                            layer='near' if row in (.15,.82) else 'shared')
                for row,neighbor in ((.078,.15),(.907,.82)):
                    joinery('Paired horizontal band',0,lower+row*height,.103,.74,.018,.053,'fretwork',layer='near')
                    for k in (-1,1):
                        for across in (.086,.282):
                            joinery('Short paired fret',k*across,lower+(row+neighbor)*height/2,.082,
                                    .021,abs(row-neighbor)*height+.018,.061,
                                    'fretwork',layer='near')


def balustrades(tier, s):
    y = s['base']+.14
    for axis in (0,1):
        half = s['depth' if axis else 'width']/2+.10
        depth = s['width' if axis else 'depth']/2+.10
        count = math.ceil((half-.10)*2/.88)
        for side in (-1,1):
            def rail(name, a, b, h, width, height, finish, bevel=0, layer='shared'):
                face_block(name,axis,side,(a+b)/2,y+h,depth,b-a,height,width,finish,bevel,layer)
            ends = []
            for i in range(count):
                a, b = -half+2*half*i/count,-half+2*half*(i+1)/count
                mid = (a+b)/2
                if tier==0 and axis==0 and side==1 and abs(mid)<2.02:
                    continue
                ends.append((a,b))
                rail('Raised inner web', a+.070, b-.070, .724,.055,.059,'jade rail')
                for across in (.23,.77):
                    u = a+(b-a)*across
                    face_block('Open fret upright',axis,side,u,y+.513,depth,.049,.424,.070,'jade rail',layer='near')
                    rail('Short horizontal return',u-.075,u+.075,.547,.061,.043,'inlay',layer='near')
                face_block('Pale central baluster',axis,side,mid,y+.50,depth,.05,.424,.068,'inlay')
            if not ends:
                continue
            # Continuous handrails end at the entrance posts. The lowest
            # front gallery has two distinct runs with the original opening.
            starts = [a for i,(a,b) in enumerate(ends) if i==0 or a>ends[i-1][1]+1e-6]
            stops = [b for i,(a,b) in enumerate(ends) if i==len(ends)-1 or b<ends[i+1][0]-1e-6]
            for a,b in zip(starts,stops):
                rail('Bevelled handrail',a,b,1.012,.14,.107,'jade rail',.014)
                rail('Lipped lower rail',a,b,.263,.111,.106,'dark jade',.008)
                rail('Inset rail fillet',a,b,.949,.111,.031,'dark jade',layer='near')
            for u in sorted({v for ends_pair in ends for v in ends_pair}):
                if abs(u)>half-.001:
                    continue
                width = .102 if u in starts or u in stops else .078
                face_block('Balustrade newel',axis,side,u,y+.552,depth,width,1.072,width,'dark jade')
                face_block('Capped newel',axis,side,u,y+1.109,depth,width+.023,.055,width+.023,'jade rail',.007,'near')


active_layers = {}
for tier, s in enumerate(TIERS):
    active_layers = {key:collection(f'Storey {tier+1}',layers[key]) for key in ('near','shared','far')}
    scale = [1,.88,.78][tier]
    roof_tier(tier,s,scale)
    columns(tier,s,scale)
    shutters(tier,s)
    balustrades(tier,s)
active_layers = {}


def append_scene_context():
    source = subprocess.run(['node','--no-warnings',str(ROOT / 'tools/jinshan_context.mjs')],
                            cwd=ROOT,check=True,capture_output=True,text=True)
    context_data = json.loads(source.stdout)
    ox,oy,oz = context_data['origin']
    atlas = bpy.data.images.load(str(BUILDINGS/'jinshan.webp'))
    atlas.pack()
    painting = material('Photographed beam paintings',0xffffff,.70)
    image = painting.node_tree.nodes.new('ShaderNodeTexImage')
    image.image = atlas
    painting.node_tree.links.new(image.outputs['Color'],painting.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])

    def context_finish(color, kind):
        if kind==49:
            return painting.name
        if kind==50:
            color = 0x3C4742
        name = f'Context {kind} · {color:06x}'
        if name not in materials:
            material(name,color,.52 if kind==50 else .82)
        return name

    for x,y,z,w,h,d,c,k,*_ in context_data['box']:
        block('Platform and wall timber',(x-ox,y-oy+h/2,z-oz),(w,h,d),context_finish(c,k),layer='context')
    for a,b,w,h,c,k in context_data['line']:
        path = [(x-ox,y-oy-h/2,z-oz) for x,y,z in (a,b)]
        swept_beam('Transverse veranda beam',path,w,h,context_finish(c,k),layer='context')
    patches = defaultdict(lambda:([],[],[]))
    for a,b,c,d,color,kind,*mapping in context_data['quad']:
        vertices,faces,uv = patches[context_finish(color,kind)]
        start = len(vertices)
        face_indices = [start,start+1,start+2] if d==c else [start,start+1,start+2,start+3]
        vertices.extend((x-ox,y-oy,z-oz) for x,y,z in (a,b,c,d)[:len(face_indices)])
        faces.append(face_indices)
        width,height,u,v = (mapping+[1,1,0,0][len(mapping):])[:4]
        uv.extend([(u,v),(u+width,v),(u+width,v+height),(u,v+height)][:len(face_indices)])
    for finish, (vertices,faces,uv) in patches.items():
        mesh('Paint, glass and flagstones',vertices,faces,finish,layer='context',uv=uv,closed=False)




encode_runtime(args.runtime, Path(__file__).name, layers, surface)
append_scene_context()
far.hide_viewport = True
far.hide_render = True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view = area.spaces.active
            view.shading.color_type = 'MATERIAL'
            view.shading.show_cavity = True
            view.overlay.show_floor = False
            view.overlay.show_axis_x = False
            view.overlay.show_axis_y = False
            view.region_3d.view_location = (0,0,7.2)
            view.region_3d.view_rotation = Vector((.62,.76,-.22)).to_track_quat('-Z','Y')
            view.region_3d.view_distance = 29
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'小金山亭_三层精修.blend'))
export_glb(scene, args.output/'小金山亭_三层精修.glb')
