"""Build Chengde Shuxiang Temple's Huicheng Hall in Blender."""
import argparse
from array import array
import json
import math
from pathlib import Path
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_building_export import encode_runtime, export_glb

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=ROOT/'build/blender-shuxiang')
parser.add_argument('--runtime', type=Path, default=ROOT/'src/buildings/models/shuxiangHallMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True, exist_ok=True)
regions = json.loads((ROOT/'src/buildings/shuxiangPhotoRegions.json').read_text())
provenance = json.loads((ROOT/'docs/v448/shuxiang-photo-provenance.json').read_text())
sources=provenance['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['Photo credits'] = '\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    provenance['atlasLicense']+' · '+provenance['atlasLicenseUrl'],
])
image = bpy.data.images.load(str(ROOT/'src/buildings/shuxiangPhoto.webp'))
image.pack()
layers = {}
for layer, name in (
    ('near', 'Glazed tiles, rafters and stone details'),
    ('shared', 'Huicheng Hall and the stepped forecourt'),
    ('far', 'Glazed roofs at distance'),
):
    layers[layer] = bpy.data.collections.new(name)
    scene.collection.children.link(layers[layer])
materials, finishes = {}, {}
for name, kind, rgb, roughness in (
    ('Glazed roof tile from photograph','shuxiangPhoto',0xeee6cc,.51),
    ('Olive glaze on the border','shuxiangPhoto',0xe6efce,.56),
    ('Photographed beam colour','shuxiangPhoto',0xffffff,.74),
    ('Green glaze on Baoxiang Pavilion','shuxiangPhoto',0xf4f4e7,.57),
    ('Photographed Baoxiang door panels','shuxiangPhoto',0xffffff,.82),
    ('Weathered photo grey tile','shuxiangPhoto',0xe6ddd0,.81),
    ('Local lattice finish','shuxiangPhoto',0xfff5eb,.8),
    ('Dressed photographed stone','shuxiangPhoto',0xf5eee2,.91),
    ('Weathered brick of the court','shuxiangPhoto',0xf7f3e8,.89),
    ('Real plaster grain','shuxiangPhoto',0xfbf2ea,.92),
    ('Grey capstone and steps','stoneCoping',0xb6a58d,.89),
    ('Rough grey stone plinth','dressedFoundation',0xa39a8b,.91),
    ('Recessed unlit timber','nanmu',0x3f2a24,.88),
    ('Dark soffit boards','nanmu',0x3d4038,.85),
    ('Grey brick backing','dressedFoundation',0x777668,.94),
    ('Aged vermilion plaster','paintedBracket',0x9e4c3c,.9),
    ('Vermilion round column','paintedPost',0x9e5140,.69),
    ('Weathered red door frame','paintedBracket',0x8c4a3b,.8),
    ('Muted ochre moulding','stoneCoping',0xaa8050,.76),
    ('Grey-blue dougong','paintedBracket',0x3a5260,.77),
    ('Dark malachite dougong','paintedBracket',0x425e52,.76),
    ('Burnished eave tiles','stoneCoping',0xab8351,.65),
    ('Aged green ridge tile','paintedBracket',0x646a48,.67),
    ('Pale limewashed gable edge','stoneCoping',0xb1a182,.87),
):
    material = bpy.data.materials.new(name)
    material.diffuse_color = tuple((((rgb >> shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = material.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    if kind=='shuxiangPhoto':
        texture = material.node_tree.nodes.new('ShaderNodeTexImage')
        texture.image = image
        material.node_tree.links.new(texture.outputs['Color'],shader.inputs['Base Color'])
        material.node_tree.nodes.active = texture
    materials[name] = material
    finishes[name] = kind, rgb


def mesh(name, vertices, faces, finish, *, layer='shared', uv=None, bevel=0, solid=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata([(x,-z,y) for x,y,z in vertices], [], faces)
    if solid:
        editable = bmesh.new()
        editable.from_mesh(data)
        bmesh.ops.recalc_face_normals(editable, faces=list(editable.faces))
        editable.to_mesh(data)
        editable.free()
    data.update()
    obj = bpy.data.objects.new(name, data)
    layers[layer].objects.link(obj)
    data.materials.append(materials[finish])
    if uv is not None:
        coords = data.uv_layers.new().data
        for loop in data.loops:
            coords[loop.index].uv = uv[loop.vertex_index]
    if bevel:
        edges = obj.modifiers.new('Bevelled edges', 'BEVEL')
        edges.width, edges.segments = bevel, 1
    return obj


def frame_point(angle, offset, height, depth):
    return (math.sin(angle)*depth+math.cos(angle)*offset, height,
            math.cos(angle)*depth-math.sin(angle)*offset)


def box(name, x, y, z, width, height, depth, finish, *, angle=0, **options):
    points = []
    for j in (0,1):
        for k in (-1,1):
            for i in (-1,1):
                u,v,t = frame_point(angle, i*width/2, y+j*height, k*depth/2)
                points.append((u+x,v,t+z))
    return mesh(name, points, [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],
                finish, solid=True, **options)


def panel_box(name, angle, u, y, depth, width, height, thickness, finish, **options):
    x,y,z = frame_point(angle, u, y, depth)
    return box(name,x,y,z,width,height,thickness,finish,angle=angle,**options)


def ring(name, finish, levels, *, x=0, z=0, sectors=96, cap=False, **options):
    vertices = [(x+r*math.sin(j*math.tau/sectors), y, z+r*math.cos(j*math.tau/sectors))
                for y,r in levels for j in range(sectors)]
    faces = [(k+j,k+(j+1)%sectors,k+sectors+(j+1)%sectors,k+sectors+j)
             for k in range(0,len(vertices)-sectors,sectors) for j in range(sectors)]
    if cap:
        faces += [tuple(reversed(range(sectors))),tuple(range(len(vertices)-sectors,len(vertices)))]
    return mesh(name,vertices,faces,finish,solid=cap,**options)


def atlas_point(key, u, v):
    x,y,w,h = regions[key]
    return x+w*u, y+h*v


def photograph(name, angle, u0, u1, lo, hi, depth, key, finish, **options):
    vertices = [frame_point(angle,u,y,depth) for u,y in ((u0,lo),(u1,lo),(u1,hi),(u0,hi))]
    return mesh(name,vertices,[(0,1,2,3)],finish,
                uv=[atlas_point(key,a,b) for a,b in ((0,0),(1,0),(1,1),(0,1))],**options)





stone='Rough grey stone plinth'
coping='Grey capstone and steps'
red='Weathered red door frame'
post='Vermilion round column'
wall='Aged vermilion plaster'
dark='Recessed unlit timber'
paint='Photographed beam colour'
blue='Grey-blue dougong'
green='Dark malachite dougong'
gilt='Burnished eave tiles'
jade='Aged green ridge tile'
rng=random.Random(1774)


def roof(cx,cz,eave,w,d,ridge,rise,*,detail=True,hipped=True,skirt_depth=0,grey=False):
    """Build a continuous shell, with individual glaze rolls inside the near draw range."""
    top=.46
    for side in range(4):
        angle=side*math.pi/2
        end_type=bool(side%2)
        def point(u,t,lift=0):
            # The front/back roof meets the triangular gable above the short side hip.
            s=min(1,t/top) if hipped else t
            shortened=w+(ridge-w)*s
            narrow=d+(skirt_depth-d)*t
            if end_type:
                x,z=shortened,narrow*u
            else:
                x,z=shortened*u,narrow
            y=eave+rise*(.37*t+.63*t*t)+min(w*.10,.66)*u**8*(1-t)**3*(1-s*.61)+lift
            if end_type:
                return cx+x*(1 if side==1 else -1),y,cz+z*(-1 if side==1 else 1)
            return cx+x*(1 if side==0 else -1),y,cz+z*(1 if side==0 else -1)
        extent=top if end_type and hipped else 1
        bands=((0,extent,'grey'),) if grey else ((0,.115,'edge'),(.115,extent,'tile'))
        for start,end,key in bands:
            rows=4 if key=='edge' else 13
            segments=26 if detail else 15
            coords,vertices,faces=[],[],[]
            for j in range(rows+1):
                t=start+(end-start)*j/rows
                for i in range(segments+1):
                    v=i/segments
                    vertices.append(point(v*2-1,t))
                    coords.append(atlas_point(key,.055+.89*v,.067+.86*j/rows))
            for j in range(rows):
                for i in range(segments):
                    k=j*(segments+1)+i
                    faces.append((k,k+1,k+segments+2,k+segments+1))
            finish={'tile':'Glazed roof tile from photograph','edge':'Olive glaze on the border','grey':'Weathered photo grey tile'}[key]
            mesh('Continuous glazed roof between tile rolls',vertices,faces,finish,uv=coords)
            if not detail:
                continue
            count=max(14,round((d if end_type else w)*2/.37))
            divisions=max(2,round(1.76*(end-start)*(w-ridge if end_type else d)))
            vertices,coords,faces=[],[],[]
            for j in range(count):
                u=2*(j+.5)/count-1
                shade=rng.uniform(.16,.84)
                for i in range(divisions):
                    root=len(vertices)
                    for k,lip in ((i,1.08),(i+1,.91)):
                        t=start+(end-start)*k/divisions
                        for offset,lift in ((-.57,.035),(0,.107),(.57,.035)):
                            vertices.append(point(u+offset/count,t,lift*lip))
                            coords.append(atlas_point(key,shade+.052*offset,.29+.51*t))
                    faces.extend(((root,root+1,root+4,root+3),(root+1,root+2,root+5,root+4)))
            mesh('Individual damp glazed barrel tiles',vertices,faces,finish,uv=coords,layer='near')

        vertices=[point(i/10-1,t,lift) for t,lift in ((0,-.14),(.38,-.27)) for i in range(21)]
        mesh('Dark continuous lining to the projecting eaves',vertices,
             [(i+21,i+22,i+1,i) for i in range(20)],'Dark soffit boards')
        vertices=[point(i/10-1,0,lift) for lift in (-.198,-.031) for i in range(21)]
        mesh('Glazed front lip under barrel tiles',vertices,[(i,i+1,i+22,i+21) for i in range(20)],jade)
        cuts=round(2*(d if end_type else w)/(.42 if detail else .74))
        for i in range(cuts):
            u=(i+.50)*2/cuts-1
            x,y,z=point(u,0)
            box('Rounded tile end and drip edge',x,y-.109,z,.185,.155,.135,gilt,
                angle=angle,bevel=.028,layer='near')
            x,y,z=point(u,.08)
            box('Short dark rafter exposed below tiles',x,y-.27,z,.109,.132,.56,green if i%2 else blue,
                angle=angle,layer='near')
        if end_type and hipped:
            sx=1 if side==1 else -1
            y0=eave+rise*(.37*top+.63*top*top)
            y1=eave+rise-.06
            verts=[(cx+sx*ridge,y,cz+z) for z,y in ((-d*(1-top),y0),(d*(1-top),y0),(0,y1))]
            mesh('Recessed grey hipped-gable wall',verts,[(0,1,2) if sx>0 else (2,1,0)],'Grey brick backing')
            for sign in (-1,1):
                for j in range(14):
                    q=j/13
                    box('Pale raked trim at hipped gable',cx+sx*ridge,y0+(y1-y0)*q-.055,
                        cz+sign*d*(1-top)*(1-q),.16,.165,.36,'Pale limewashed gable edge',
                        bevel=.023,layer='near')
        if not end_type:
            for sign in (-1,1):
                count=11
                for j in range(count):
                    x,y,z=point(sign,j/count,.108)
                    box('Weathered ridge tile on the corner hip',x,y,z,.223,.191,.249,jade,bevel=.02,layer='near')
                x,y,z=point(sign,0)
                ring('Terminal figure on the upturned roof',jade,[(y-.02,.085),(y+.075,.126),(y+.24,.085),
                     (y+.37,.028)],x=x,z=z,sectors=10,cap=True)
    if skirt_depth:
        return
    box('Moulded long ridge following the building axis',cx,eave+rise-.025,cz,2*ridge+.34,.26,.36,jade,
        bevel=.048)
    for side in (-1,1):
        ring('Weathered zoomorphic ridge end',jade,[(eave+rise,.145),(eave+rise+.19,.168),
             (eave+rise+.31,.112),(eave+rise+.46,.041)],x=cx+side*(ridge+.045),z=cz,sectors=15,cap=True)


def floor_tile(x,z,y,w,d,finish='Weathered brick of the court',key='paving',layer='near'):
    points=[(x+u*w/2,y,z+v*d/2) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))]
    coords=[atlas_point(key,u,v) for u,v in ((0,0),(1,0),(1,1),(0,1))]
    if (round(x)+round(z))%2:
        coords=coords[2:]+coords[:2]
    mesh('Dressed photographic paving slab',points,[(0,1,2,3)],finish,uv=coords,layer=layer)


def stairs(x,z,low,high,w,length,*,count):
    run=length/count
    for i in range(count):
        y=low+(high-low)*(i+1)/count
        at=z-i*run
        box('Shallow dressed stone tread',x,low-.40,at,w,y-low+.40,run+.041,coping,bevel=.024)
        for side in (-1,1):
            box('Squared stone stair cheek',x+side*(w/2+.16),low-.47,at,.36,y-low+.64,run+.055,stone,
                bevel=.034)
        floor_tile(x,at,y+.013,w-.08,run-.044,'Dressed photographed stone','stone')


# Thick, grounded plinth with larger separate bedding courses and a recessed timber hall.
base=1.60
box('Rough raised plinth under the hall',0,-2.70,0,23.69,4.05,17.14,stone,bevel=.109)
box('Pale stepped moulding of the raised plinth',0,1.35,0,23.77,.247,17.35,coping,bevel=.060)
for side in range(4):
    angle=side*math.pi/2
    half,depth=(11.84,8.57) if not side%2 else (8.57,11.84)
    count=round(half*2/3.35)
    for i in range(count):
        a=half*(2*i/count-1)
        b=a+2*half/count
        photograph('Continuous photographed sandstone facing on the plinth',angle,a+.03,b-.029,
                   -.56,1.33,depth+.022,'stone','Dressed photographed stone')
for x,w in ((-6.76,2.63),(0,4.22),(6.76,2.63)):
    stairs(x,11.69,-.43,base,w,3.13,count=10)
for i in range(-5,6):
    floor_tile(i*2.06,7.30,base+.014,2.027,2.60)
for side in (-1,1):
    for j in range(8):
        floor_tile(side*10.82,-6.65+j*1.67,base+.014,1.71,1.64)
for i in range(-5,6):
    floor_tile(i*2.06,-7.65,base+.014,2.027,1.70)
box('Interior floor within Huicheng Hall',0,base-.034,0,20.33,.19,12.02,stone,bevel=.037)

eave=7.14
for side in range(4):
    angle=side*math.pi/2
    width,depth=(10.36,6.35) if not side%2 else (6.35,10.36)
    bays=7 if not side%2 else 3
    span=2*width/bays
    for j in range(bays+1):
        u=-width+j*span
        x,_,z=frame_point(angle,u,base,depth+.22)
        ring('Moulded pale stone beneath the red column',coping,[(base,.304),(base+.072,.331),
             (base+.19,.281),(base+.26,.229)],x=x,z=z,sectors=16,cap=True)
        ring('Vermilion timber portico column',post,[(base+.223,.221),(base+.38,.229),
             (eave-.72,.191)],x=x,z=z,sectors=18,cap=True)
        if j==bays:
            continue
        center=u+span*.5
        outer=depth-1.10
        main=side==0 and j==bays//2
        if main:
            # The central opening is clear until the rear of the vestibule.
            for sign in (-1,1):
                panel_box('Deep red jamb beside the centre entrance',angle,center+sign*span*.355,base,
                          outer,span*.286,4.02,.37,red,bevel=.031)
                panel_box('Warm painted inner stop of the door opening',angle,center+sign*span*.215,
                          base+.058,outer+.189,.074,3.04,.07,'Muted ochre moulding',bevel=.012)
            panel_box('Centre door lintel over deep shadow',angle,center,base+3.11,outer,span,1.02,.36,red)
            panel_box('Shadow wall at the back of the centre entrance',angle,center,base,outer-2.62,
                      span+.13,3.19,.28,dark)
        else:
            panel_box('Opaque masonry or door panel behind the portico',angle,center,base,outer-.098,span+.045,
                      4.01,.47,wall,bevel=.035)
            if side==0:
                for i in (-1,0,1):
                    v=center+i*span*.251
                    photograph('Lattice visible behind the foreground round columns',angle,
                               v-span*.116,v+span*.116,base+.65,base+3.69,outer+.151,
                               'lattice','Local lattice finish')
                    panel_box('Slim red window stile',angle,v-span*.123,base+.54,outer+.175,.085,
                              3.23,.127,red,bevel=.015,layer='near')
                for h in (.55,3.72):
                    panel_box('Wide wooden lintel or sill',angle,center,base+h,outer+.183,span*.81,.091,.20,
                              'Muted ochre moulding',bevel=.018)
            else:
                photograph('Textured vermilion infill on the exterior wall',angle,
                           center-span*.48,center+span*.48,base+.11,base+3.92,outer+.143,'plaster','Real plaster grain')
        panel_box('Deep painted tie beam above the windows',angle,center,eave-.902,depth+.08,span+.036,.56,.49,
                  blue,bevel=.025)
        photograph('Blue-green and yellow beam panel under the projecting eave',angle,
                   center-span*.47,center+span*.47,eave-.858,eave-.386,depth+.337,'beam',paint)
        for k in (-1,0,1):
            u=center+k*span*.32
            for f,(w,d) in enumerate(((.31,.22),(.419,.32),(.33,.51),(.56,.77))):
                panel_box('Shaped projecting tier of a bracket set',angle,u,eave-.821+f*.177,
                          depth+.21+d*.32,w,.155,d,green if f%2 else blue,bevel=.023,layer='near')
box('Continuous soffit behind the exposed rafter ends',0,eave-.29,0,21.70,.21,13.8,
    'Dark soffit boards',bevel=.022)

roof(0,0,eave,12.42,8.28,8.65,2.28,hipped=False,skirt_depth=5.37)
box('Vermilion wall between the two main eaves',0,8.61,0,17.35,2.20,10.8,wall,bevel=.065)
for side in range(4):
    angle=side*math.pi/2
    width,depth=(8.65,5.39) if not side%2 else (5.39,8.65)
    count=7 if not side%2 else 5
    pitch=2*width/count
    for j in range(count):
        u=-width+(j+.5)*pitch
        panel_box('Dark standing timber against the upper eave wall',angle,u-pitch*.48,8.84,depth+.062,.122,
                  1.59,.17,red,bevel=.019)
        photograph('Narrow windows behind the upper eave',angle,u-pitch*.40,u+pitch*.40,9.05,10.05,
                   depth+.046,'lattice','Local lattice finish')
        photograph('Decorated beam running along the upper eaves',angle,u-pitch*.46,u+pitch*.46,
                   10.28,10.64,depth+.063,'beam',paint)
roof(0,0,10.84,10.01,6.54,5.14,3.92)

# Site dimensions are in the local metre grid. Only the hall axis is tilted.
site_x,site_z=-1755,-3611
angle=math.radians(-5.5)
c,s=math.cos(angle),math.sin(angle)
terrain=array('h',(ROOT/'assets/graded.bin').read_bytes())
if sys.byteorder!='little':
    terrain.byteswap()


def elevation(x,z):
    u,v=x/16+384,z/16+384
    i,j=int(u),int(v)
    dx,dz=u-i,v-j
    k=i+j*769
    if dx+dz<=1:
        return .1*(terrain[k]*(1-dx-dz)+terrain[k+1]*dx+terrain[k+769]*dz)
    return .1*(terrain[k+770]*(dx+dz-1)+terrain[k+769]*(1-dx)+terrain[k+1]*(1-dz))


site_y=elevation(site_x,site_z)


def local(x,z):
    return (x-site_x)*c-(z-site_z)*s,(x-site_x)*s+(z-site_z)*c


def ground(x,z):
    return elevation(site_x+x*c+z*s,site_z-x*s+z*c)-site_y


def court_path(x,z,width,length):
    points=[(x+u*width/2,z+v*length/2) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))]
    mesh('Stone path following the ground',[(a,ground(a,b)+.078,b) for a,b in points],[(0,1,2,3)],
         'Weathered brick of the court',uv=[atlas_point('paving',u,v) for u,v in ((0,0),(1,0),(1,1),(0,1))])


# Aerial imagery shows two square former pavilion platforms, which stay open here.
def plinth(x,z,w,d):
    y=ground(x,z)
    box('Grounded rectangle of a surviving courtyard foundation',x,y-1.09,z,w,1.35,d,stone,
        bevel=.074)
    box('Low cap on an open former pavilion platform',x,y+.24,z,w-.22,.20,d-.21,coping,bevel=.041)
    for j in range(4):
        for k in range(4):
            floor_tile(x+(j-1.5)*w*.23,z+(k-1.5)*d*.23,y+.458,w*.226,d*.226,
                       'Dressed photographed stone','stone',layer='shared')


for world_x,world_z,w,d in ((-1797.4,-3560.6,13.6,16.2),(-1735.9,-3555.6,14.2,16.8),
                             (-1775,-3644,10.,9.6),(-1735,-3644,10.,9.6)):
    x,z=local(world_x,world_z)
    plinth(x,z,w,d)

# Historical imagery shows the southern wall and three vaulted gate openings.
gate_x,gate_z=local(-1769,-3505)
gate_y=ground(gate_x,gate_z)+.21
gate_w,gate_d=8.73,2.22
gate_arches=((-4.42,1.06),(0,1.28),(4.42,1.06))
spring=gate_y+1.94
gate_top=gate_y+4.18
face_z=gate_z+gate_d
back_z=gate_z-gate_d
box('Gate sill laid in dressed stone',gate_x,gate_y-.32,gate_z,17.73,.31,4.88,coping,bevel=.058)
entry_points=[-gate_w]
for x,r in gate_arches:
    entry_points.extend((x-r,x+r))
entry_points.append(gate_w)
for a,b in zip(entry_points[::2],entry_points[1::2]):
    box('Tall solid gate pier between three vaulted openings',gate_x+(a+b)*.5,gate_y,gate_z,b-a,
        gate_top-gate_y,gate_d*2,wall,bevel=.035)
    photograph('Vermilion plaster on gate pier',0,gate_x+a+.023,gate_x+b-.022,gate_y+.43,gate_top-.08,
               face_z+.026,'plaster','Real plaster grain')
    photograph('Stone foot of the red gate pier',0,gate_x+a+.021,gate_x+b-.023,gate_y+.03,gate_y+.43,
               face_z+.032,'stone','Dressed photographed stone')
for x,radius in gate_arches:
    x+=gate_x
    for j in range(20):
        theta,phi=(k*math.pi/20 for k in (j,j+1))
        arc=[(x+radius*math.cos(t),spring+radius*math.sin(t)) for t in (theta,phi)]
        (a,b),(u,v)=arc
        verts=[(X,Y,Z) for Z in (back_z,face_z) for X,Y in ((a,b),(u,v),(u,gate_top),(a,gate_top))]
        mesh('Solid masonry above an open gate arch',verts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),
             (2,3,7,6),(3,0,4,7)],wall,solid=True)
        band=[(x+r*math.cos(t),spring+r*math.sin(t),face_z+.065) for r,t in
              ((radius,theta),(radius,phi),(radius+.24,phi),(radius+.24,theta))]
        mesh('Curved sandstone voussoir at the gate',band,[(3,2,1,0)],coping)
    for sign in (-1,1):
        box('Stone jamb under the gate arch',x+sign*(radius+.115),gate_y,face_z+.022,.24,
            spring-gate_y,.13,coping,bevel=.019)
stairs(gate_x,gate_z+4.43,gate_y-.49,gate_y,12.28,2.05,count=3)
box('Dark horizontal wood beam of the gate',gate_x,gate_top-.13,gate_z,18.12,.40,4.73,blue,
    bevel=.027)
for i in range(6):
    x=gate_x+3.0*(i-2.5)
    photograph('Regional painted motif on the gate tie beam',0,x-1.46,x+1.46,
               gate_top-.082,gate_top+.229,gate_z+2.385,'beam',paint)
roof(gate_x,gate_z,gate_top+.28,10.11,3.63,7.16,2.38,detail=False,grey=True)
for sign in (-1,1):
    for j in range(6):
        x=gate_x+sign*(11.63+5.23*j)
        y=ground(x,gate_z)
        box('Remnant red wall following the terrain at the southern entrance',x,y-.54,gate_z,5.29,
            2.48,.69,wall,bevel=.034)
        box('Grey coping on the southern enclosure',x,y+1.91,gate_z,5.32,.18,.92,coping,bevel=.037)
travel=gate_z-17.25
for j in range(24):
    z=12.67+(j+.5)*travel/24
    for x in (-1.05,1.05):
        court_path(x,z,2.095,travel/24-.014)
for j in range(7):
    z=-11.9-j*4.3
    court_path(.04,z,2.55,4.23)
# Short, low traces of the forecourt terraces, visible under the mature trees.
for z in (68.4,76.0):
    for side in (-1,1):
        for j in range(6):
            x=side*(4.21+j*3.52)
            y=ground(x,z)
            box('Low dry-stone edge of the approach terrace',x,y-.42,z,3.53,.57,.69,stone,
                bevel=.062)
for x,z in (local(-1789,-3528),local(-1746,-3526)):
    plinth(x,z,8.1,7.4)

# Roof and timber body of the surviving octagonal Baoxiang Pavilion on the rear slope.
bx,bz=local(-1747,-3664)
by=ground(bx,bz)+.39
octant=math.tau/8
# Vertex radii, measured at the corners of the octagon.
ring('Stepped stone platform at the octagonal pavilion',coping,[(by-1.54,6.78),(by-.40,6.78),
     (by-.13,6.62),(by+.03,6.48)],x=bx,z=bz,sectors=8,cap=True)
for y,r,h in ((by+.02,5.45,4.58),(by+6.41,3.74,1.95)):
    ring('Octagonal timber enclosure behind the pavilion doors',dark,[(y,r),(y+h,r)],x=bx,z=bz,
         sectors=8,cap=True)
    if h>4:
        ring('Octagonal lime-grey masonry skirt below the doors',stone,
             [(y-.023,r+.08),(y+.66,r+.08)],x=bx,z=bz,sectors=8,cap=True)
    apothem=r*math.cos(octant/2)
    bay=r*math.sin(octant/2)
    for side in range(8):
        bearing=(side+.5)*octant
        dp=bx*math.sin(bearing)+bz*math.cos(bearing)+apothem
        across=bx*math.cos(bearing)-bz*math.sin(bearing)
        for i in (-1,0,1):
            v=across+i*bay*.575
            photograph('Baoxiang Pavilion photographed timber door',bearing,v-bay*.275,v+bay*.275,
                       y+(.69 if h>4 else .22),y+h-.61,dp+.048,'baoPanel','Photographed Baoxiang door panels')
            panel_box('Slim stile on the octagonal pavilion',bearing,v-bay*.297,y+.18,dp+.12,.096,h-.62,.104,red,
                      bevel=.017)
        panel_box('Painted green-blue architrave on the octagonal pavilion',bearing,across,y+h-.523,
                  dp+.067,bay*2,.50,.268,blue,bevel=.022)
        photograph('Painted strip above the octagonal lattice panels',bearing,across-bay*.95,across+bay*.95,
                   y+h-.484,y+h-.073,dp+.218,'baoBeam',paint)


def octagonal_roof(y,outer,inner,rise):
    for side in range(8):
        bearing=(side+.5)*octant
        def point(u,t,lift=0):
            r=outer+(inner-outer)*t
            x,Y,z=frame_point(bearing,u*r*math.sin(octant/2),
                              y+rise*(.33*t+.67*t*t)+.31*u**8*(1-t)**2+lift,r*math.cos(octant/2))
            return x+bx,Y,z+bz
        for lo,hi,key,finish in ((0,.12,'edge','Olive glaze on the border'),
                                 (.12,1,'green','Green glaze on Baoxiang Pavilion')):
            vertices,uv=[],[]
            for j in range(10):
                for i in range(9):
                    t=lo+(hi-lo)*j/9
                    vertices.append(point(i/4-1,t))
                    uv.append(atlas_point(key,.091+i*.103,.08+j*.091))
            faces=[(j*9+i,j*9+i+1,j*9+i+10,j*9+i+9) for j in range(9) for i in range(8)]
            mesh('Green glazed roof of the octagonal pavilion',vertices,faces,finish,uv=uv)
        for i in range(14):
            u=(i+.50)/7-1
            x,Y,z=point(u,0)
            box('Golden tile drip below the pavilion eave',x,Y-.09,z,.178,.158,.153,gilt,
                bevel=.031,layer='near',angle=bearing)
        for i in range(12):
            x,Y,z=point(1,i/12,.105)
            box('Golden hip tiles on the eight roof ribs',x,Y,z,.24,.22,.23,gilt,
                bevel=.027,layer='near',angle=bearing)
    ring('Continuous dark pavilion ceiling','Dark soffit boards',[(y-.25,outer-.23),
         (y-.13,outer-.19)],x=bx,z=bz,sectors=8,cap=True)


octagonal_roof(by+4.55,6.64,3.65,2.22)
octagonal_roof(by+8.29,5.24,.41,3.62)
ring('Layered apex of Baoxiang Pavilion',gilt,[(by+11.68,.53),(by+11.97,.58),(by+12.22,.42),
     (by+12.38,.28),(by+12.58,.36),(by+12.76,.29),(by+13.0,.12)],x=bx,z=bz,sectors=30,cap=True)

for obj in scene.objects:
    obj.rotation_euler.z=angle
encode_runtime(args.runtime,Path(__file__).name,layers,finishes,position_scale=280)
layers['far'].hide_render=True
layers['far'].hide_viewport=True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='TEXTURE'
            view.shading.show_cavity=True
            view.overlay.show_floor=False
            view.overlay.show_axis_x=False
            view.overlay.show_axis_y=False
            view.region_3d.view_location=(0,6,7)
            view.region_3d.view_rotation=Vector((.46,.88,-.43)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=128
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'殊像寺_会乘殿与宝相阁.blend'))
export_glb(scene,args.output/'殊像寺_会乘殿与宝相阁.glb',export_extras=True)
