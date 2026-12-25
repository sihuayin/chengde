"""Model the three open Shuixin pavilions and the existing curved bridge.

blender -b -t 4 --python-exit-code 1 --python tools/shuixin_bridge_blender.py
"""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shuixin_paifang_blender
import shuixin_halls_blender
import shuixin_paving_blender
import shuixin_sluice_blender
from shuixin_lamp_blender import lantern
from blender_building_export import encode_runtime, export_glb

ROOT = Path(__file__).resolve().parents[1]
BUILDINGS = ROOT/'src/buildings'
REGIONS = json.loads((BUILDINGS/'shuixinPhotoRegions.json').read_text())
parser = argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-bridge')
parser.add_argument('--runtime',type=Path,default=BUILDINGS/'models/shuixinBridgeMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
args.runtime.parent.mkdir(parents=True,exist_ok=True)
alignment = json.loads(subprocess.run(['node','--no-warnings',str(ROOT/'tools/shuixin_alignment.mjs')],
    cwd=ROOT,check=True,capture_output=True,text=True).stdout)
BAYS,STEP = alignment['bays'],alignment['step']
OX,OY,OZ = alignment['origin']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
layers = {}
for key,title in (('near','Close tile, masonry and fretwork'),('shared','Deck and open timber pavilions'),
                  ('far','Distant roof shells')):
    layers[key] = bpy.data.collections.new(title)
    scene.collection.children.link(layers[key])
materials, surface = {}, {}

def packed_atlas(name, data=False):
    image = bpy.data.images.load(str(ROOT/'build/blender-finial'/name))
    if data:
        image.colorspace_settings.name = 'Non-Color'
    image.pack()
    return image


img = packed_atlas('shuixinColour.webp')
normals = packed_atlas('shuixinNormal.png', True)
rough = packed_atlas('shuixinRoughness.png', True)

for finish,kind,color,roughness in (
    ('Window paper','shuixinPaint',0xffffff,.86),
    ('Bronze lattice','shuixinPaint',0xffffff,.56),
    ('Painted inlay','shuixinPaint',0xffffff,.59),
    ('Drip clay','shuixinPaint',0xf4f4ef,.84),
    ('Shaded pans','shuixinPaint',0xb8b8b6,.89),
    ('Kiln shadows','shuixinPaint',0xb2afa9,.89),
    ('Hip ceramic','shuixinPaint',0xe4e3e0,.83),
    ('Scroll clay','shuixinPaint',0xffffff,.80),
    ('Finial stone','shuixinStone',0xffffff,.76),
    ('Graphite iron','cutStone',0x494644,.51),
    ('Pressed clay','shuixinPaint',0xffffff,.80),
    ('Porch clay','shuixinPaint',0xd9dfdb,.84),
    ('Crown clay','shuixinPaint',0xd9dfdb,.84),
    ('Hewn sandstone','shuixinStone',0xffffff,.78),
    ('Photographed stone','shuixinStone',0xFFFFFF,.85),
    ('Photographed wall stone','shuixinStone',0xDAD5CB,.90),
    ('Photographed decorative paint','shuixinPaint',0xFFFFFF,.72),
    ('Jade and gilt collar','shuixinPaint',0xffffff,.52),
    ('Shaded rafter','shuixinPaint',0xffffff,.65),
    ('Amber rafter','shuixinPaint',0xffffff,.61),
    ('Polychrome bracket','shuixinPaint',0xffffff,.62),
    ('Recessed pine','paintedBracket',0x1d3831,.79),
    ('Rubbed edge','paintedBracket',0xb07843,.58),
    ('Sage lattice','shuixinPaint',0xffffff,.66),
    ('Dressed limestone','shuixinStone',0xffffff,.77),
    ('Grey paving','shuixinStone',0xffffff,.81),
    ('Lacquered tie','shuixinPaint',0xffffff,.61),
    ('Burnished bench','shuixinPaint',0xffffff,.43),
    ('Aged vermilion','shuixinPaint',0xffffff,.55),
    ('Wet oak','shuixinPaint',0xffffff,.65),
    ('Wrought iron','shuixinPaint',0xffffff,.53),
    ('Lower limestone','cutStone',0x8D816D,.91),
    ('Pale capstone','stoneCoping',0xAFA493,.83),
    ('Warm capstone','stoneCoping',0xA0947F,.85),
    ('Pier coping','cutStone',0xA49683,.86),
    ('Carved gilt edge','paintedBracket',0xd8a052,.41),
    ('Burnished brass','paintedBracket',0xe2ac54,.32),
    ('Carmine thread','paintedBracket',0xad2414,.77),
    ('Amber thread','paintedBracket',0xf66123,.72),
    ('Jade bead','paintedBracket',0x368b78,.23),
    ('Lantern brocade','shuixinPaint',0xffffff,.62),
    ('Oxide silk','architecturalLight',0xe54b27,.75),
    ('Lamp frame','paintedBracket',0x702f1c,.66),
    ('Pierced chestnut','paintedBracket',0x744a32,.59),
    ('Red lacquer','paintedPost',0xA14935,.56),
    ('Dark red','paintedBracket',0x743E30,.71),
    ('Ochre wood','beamX',0xA58050,.78),
    ('Teal framing','paintedBracket',0x3D6556,.73),
    ('Deep green','paintedBracket',0x315649,.77),
    ('Ochre rafters','beamZ',0x826042,.79),
    ('Sooted soffit','beamX',0x57392B,.84),
    ('Pavilion barrel tile','historicTile',0x73736A,.82),
    ('Grey clay','stoneCoping',0x858175,.85),
    ('Fired clay variation','stoneCoping',0x777469,.87),
    ('Ridge terracotta','stoneCoping',0x807667,.85),
):
    m = bpy.data.materials.new(finish)
    m.diffuse_color = tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = m.diffuse_color
    bsdf.inputs['Roughness'].default_value = roughness
    if kind in ('shuixinStone','shuixinPaint'):
        image = m.node_tree.nodes.new('ShaderNodeTexImage')
        image.image = img
        image.location = (-720,300)
        m.node_tree.links.new(image.outputs['Color'],bsdf.inputs['Base Color'])
    if finish=='Burnished brass':
        bsdf.inputs['Metallic'].default_value=.55
    if finish in ('Lantern brocade','Window paper'):
        m.node_tree.links.new(image.outputs['Color'],bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value=.26 if finish=='Lantern brocade' else .075
    if finish in ('Aged vermilion','Jade and gilt collar','Lacquered tie'):
        bsdf.inputs['Coat Weight'].default_value=.18 if finish=='Aged vermilion' else .085
        bsdf.inputs['Coat Roughness'].default_value=.26
    if finish in ('Jade and gilt collar','Shaded rafter','Amber rafter','Polychrome bracket','Shaded pans','Kiln shadows','Hip ceramic','Pressed clay','Drip clay','Scroll clay','Crown clay','Porch clay',
                  'Wet oak','Wrought iron','Hewn sandstone','Photographed wall stone','Sage lattice','Dressed limestone','Grey paving','Aged vermilion','Lacquered tie','Burnished bench','Lantern brocade',
                  'Finial stone','Window paper','Bronze lattice','Painted inlay'):
        nodes, links = m.node_tree.nodes, m.node_tree.links
        grain = nodes.new('ShaderNodeTexImage')
        grain.image, grain.location = normals, (-720,-380)
        bump = nodes.new('ShaderNodeNormalMap')
        bump.location = (-390,-380)
        links.new(grain.outputs['Color'],bump.inputs['Color'])
        links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
        wear = nodes.new('ShaderNodeTexImage')
        wear.image, wear.location = rough, (-720,-40)
        channels = nodes.new('ShaderNodeSeparateColor')
        channels.location = (-390,-40)
        links.new(wear.outputs['Color'],channels.inputs['Color'])
        links.new(channels.outputs['Green'],bsdf.inputs['Roughness'])
    materials[finish] = m
    surface[finish] = kind,color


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


def timber_faces(name,points,faces,key,seed,**options):
    # Web vertices have a single UV. Split the arrises so each cheek has
    # independent grain, oriented with its longest edge on tapered timbers.
    a,b,w,h=REGIONS[key]
    pts,uv,polys=[],[],[]
    for j,face in enumerate(faces):
        quad=[points[i] for i in face]
        if math.dist(quad[0],quad[1])<math.dist(quad[0],quad[3]):
            quad=quad[1:]+quad[:1]
        length=math.dist(quad[0],quad[1])
        span=min(1.,length/1.24)
        offset=((seed*37+j*17)%97)/97*(1-span)
        start=len(pts)
        pts.extend(quad)
        uv.extend((a+w*(offset+u*span),b+h*v) for u,v in ((0,0),(1,0),(1,1),(0,1)))
        polys.append(tuple(range(start,start+4)))
    mat='Amber rafter' if key=='flyingWood' else 'Shaded rafter'
    return mesh(name,pts,polys,mat,uv=uv,closed=False,**options)


def beam(name,path,width,height,finish,*,seed=0,**options):
    rings = []
    for i,(x,y,z) in enumerate(path):
        a,b = path[max(i-1,0)],path[min(i+1,len(path)-1)]
        dx,dz = b[0]-a[0],b[2]-a[2]
        length = math.hypot(dx,dz)
        nx,nz = -dz/length*width/2,dx/length*width/2
        rings.append([(x+nx*s,y+height/2*v,z+nz*s) for s,v in ((-1,-1),(1,-1),(1,1),(-1,1))])
    if finish in ('flyingWood','soffitWood'):
        assert len(rings)==2
        # Width cross up points back down the beam. Reverse to face out.
        faces=[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]
        faces.extend([(3,2,1,0),(4,5,6,7)])
        return timber_faces(name,rings[0]+rings[1],[f[::-1] for f in faces],finish,seed,**options)
    return loft(name,rings,finish,**options)


def cylinder(name,x,z,levels,finish,sectors=20,smooth=False,**options):
    arc = [i*math.tau/sectors for i in range(sectors)]
    rings = [[(x+r*math.cos(t),y,z+r*math.sin(t)) for t in arc] for y,r in levels]
    obj = loft(name,rings,finish,**options)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = abs(p.normal.z)<.6
    return obj


def point(i, across=0, up=0):
    return (alignment['start']+STEP*i-OX,
            alignment['startHeight']+alignment['rise']*math.sin(i*math.pi/BAYS)-OY+up,
            alignment['axis']-alignment['drift']*math.sin(i*alignment['curve'])-OZ+across)


def photo_face(name, points, label, finish, rotation=0, **options):
    u,v,w,h = REGIONS[label]
    uv = [(u,v),(u+w,v),(u+w,v+h),(u,v+h)]
    return mesh(name,points,[(0,1,2,3)],finish,uv=uv[rotation:]+uv[:rotation],closed=False,**options)


# A continuous top follows the original path. The photographed flags sit
# above it by four centimetres, matching the shared walking surface.
step = .25
stations = [i*step for i in range(round(BAYS/step)+1)]
rings = [[point(i,z,h) for z,h in ((-2.55,-.69),(2.55,-.69),(2.55,.0),(-2.55,.0))]
         for i in stations]
loft('Continuous bridge deck',rings,'Lower limestone')
shuixin_paving_blender.walk(sys.modules[__name__])
# A projecting string course and separate stone nosings follow the camber.
for side in (-1,1):
    for i in range(BAYS*2):
        a,b=i/2+.005,(i+1)/2-.005
        beam('Bridge deck drip moulding',[point(t,side*2.55,-.146) for t in (a,b)],
             .166,.127,'Pier coping',bevel=.019,layer='near')
        if not any(abs((a+b)/2-h['station'])*STEP<h['landing']+.45 for h in alignment['halls']):
            beam('Dressed edge return',[point(t,side*2.454,.003) for t in (a,b)],
                 .182,.079,'Warm capstone' if i%3 else 'Pale capstone',bevel=.015,layer='near')

shuixin_sluice_blender.build(sys.modules[__name__])

for hall in alignment['halls']:
    shuixin_halls_blender.build(sys.modules[__name__],hall)

for x,y,z in alignment['lanterns']:
    lantern(sys.modules[__name__],(x-OX,y-OY-.83,z-OZ))
shuixin_paifang_blender.build(sys.modules[__name__])
scene['Photo credits']='H2v5o68z, CC0 1.0. '+ ' '.join(
    f'https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_{n}.jpg' for n in (4,5,6,7))
scene['Photo credits']+=' Rob Tuytel / Poly Haven, CC0 1.0 https://polyhaven.com/a/large_sandstone_blocks_01'
scene['Photo credits']+=' Rob Tuytel / Poly Haven, CC0 1.0 https://polyhaven.com/a/large_grey_tiles'
scene['Photo credits']+=' Rob Tuytel / Poly Haven, CC0 1.0 https://polyhaven.com/a/fine_grained_wood'
scene['Photo credits']+=' Dimitrios Savva / Rob Tuytel, Poly Haven CC0 1.0 https://polyhaven.com/a/wood_peeling_paint_weathered'
scene['Photo credits']+=' Rob Tuytel / Poly Haven, CC0 1.0 https://polyhaven.com/a/mossy_rock'
scene['Photo credits']+=' Rob Tuytel / Poly Haven, CC0 1.0 https://polyhaven.com/a/rough_wood'
scene['Photo credits']+=' Amal Kumar / Poly Haven, CC0 1.0 https://polyhaven.com/a/rusty_metal_04'
scene['Photo credits']+=' Rob Tuytel / Poly Haven, CC0 1.0 https://polyhaven.com/a/grey_roof_tiles'
scene['Photo credits']+=' Rob Tuytel / Poly Haven, CC0 1.0 https://polyhaven.com/a/blue_painted_planks'
scene['Photo credits']+=' Jenelle van Heerden / Rico Cilliers, Poly Haven CC0 1.0 https://polyhaven.com/a/lacquered_cherry_wood'
scene['Photo credits']+=' colormass / Rico Cilliers, Poly Haven CC0 1.0 https://polyhaven.com/a/quatrefoil_jacquard_fabric'
scene['Photo credits']+=' Dimitrios Savva / Rico Cilliers / Dario Barresi, Poly Haven CC0 1.0 https://polyhaven.com/a/dark_wood'
scene['Photo credits']+=' ambientCG CC0 1.0 https://ambientcg.com/a/Paper001'
scene['Photo credits']+=' Dimitrios Savva, Poly Haven CC0 1.0 https://polyhaven.com/a/old_sandstone_02'
scene['Model scope']='Finial courses and metalwork are estimated from Shuixin 7. Stone species unknown. Window paper, wood species, spacing and fittings are estimates. Scenic lanterns are artistic additions. Eight sluice openings with estimated spacing and shutter details. Two square pavilions and a long hall fitted to the scenic bridge. Heights, ornament and portal positions are visual estimates. Only the approach inscription is documented.'
# The pan bed converges to a 54 mm strip over the long hall. Use 1 mm
# for these courses and a finer grid for the silk knots below the lanterns.
encode_runtime(args.runtime,Path(__file__).name,layers,surface,position_scale=500,
               batch_scales={('near',name):1500 for name in ('Finial stone','Burnished brass','Lantern brocade',
                            'Carmine thread','Amber thread','Jade bead','Lamp frame','Window paper','Bronze lattice','Painted inlay')} | {
                             ('near','Polychrome bracket'):1200,('near','Rubbed edge'):1200,
                             ('near','Crown clay'):1200,('near','Porch clay'):1200,
                             ('near','Kiln shadows'):1200,('near','Graphite iron'):1200,
                             ('near','Sage lattice'):1000,('shared','Sage lattice'):1000,
                             ('near','Shaded pans'):1000,('shared','Carved gilt edge'):1600})
layers['far'].hide_viewport = True
layers['far'].hide_render = True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view = area.spaces.active
            view.shading.color_type='TEXTURE'
            view.shading.show_cavity=True
            view.overlay.show_floor=False
            view.overlay.show_axis_x=False
            view.overlay.show_axis_y=False
            view.region_3d.view_location=(0,0,1.0)
            view.region_3d.view_rotation=Vector((.63,.72,-.278)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=68
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'水心榭_曲桥精修.blend'))
export_glb(scene,args.output/'水心榭_曲桥精修.glb',export_extras=True)
