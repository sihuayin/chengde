"""Build Pule Temple's Xuguang Pavilion and its square terrace in Blender."""
import argparse
import json
import math
from pathlib import Path
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_building_export import encode_runtime, export_glb

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=ROOT/'build/blender-pule')
parser.add_argument('--runtime', type=Path, default=ROOT/'src/buildings/models/pulePavilionMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True, exist_ok=True)
regions = json.loads((ROOT/'src/buildings/pulePhotoRegions.json').read_text())
sources = json.loads((ROOT/'docs/v448/pule-photo-provenance.json').read_text())['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['Photo credits'] = '\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    'https://creativecommons.org/publicdomain/zero/1.0/',
])
image = bpy.data.images.load(str(ROOT/'src/buildings/pulePhoto.webp'))
image.pack()
layers = {}
for layer, name in (
    ('near', 'Glazed tile rolls, rafters and rail carvings'),
    ('shared', 'Xuguang Pavilion and square terrace'),
    ('far', 'Glazed roofs at distance'),
):
    layers[layer] = bpy.data.collections.new(name)
    scene.collection.children.link(layers[layer])
materials, finishes = {}, {}
for name, kind, rgb, roughness in (
    ('Yellow glaze from photograph', 'pulePhoto', 0xf6e9c9, .49),
    ('Warm yellow glaze on upper roof', 'pulePhoto', 0xfff6dc, .45),
    ('Golden glazed tile edges', 'paintedBracket', 0xb98232, .55),
    ('Photo of painted beams', 'pulePhoto', 0xffffff, .74),
    ('Photo of dark red lacquer', 'pulePhoto', 0xffeee7, .78),
    ('Photo of dressed stone', 'pulePhoto', 0xfaf4e7, .89),
    ('Photo of weathered ashlar', 'pulePhoto', 0xf2e5d7, .92),
    ('Gilded cup finial', 'stoneCoping', 0xb88942, .5),
    ('Bronze finial collar', 'paintedBracket', 0x536657, .62),
    ('Ochre window moulding', 'stoneCoping', 0xb98c62, .76),
    ('Cream glazed stupa', 'stoneCoping', 0xd4ba82, .71),
    ('Pale sandstone ashlar', 'dressedFoundation', 0xb2a38f, .9),
    ('Grey brick and plaster joints', 'dressedFoundation', 0x80766a, .93),
    ('Pale coping', 'stoneCoping', 0xb2a694, .88),
    ('Dark red door backing', 'nanmu', 0x60372b, .83),
    ('Vermilion round columns', 'roundLacquerPost', 0x9e4d3b, .66),
    ('Red lacquer frame', 'paintedBracket', 0xa65239, .71),
    ('Blue-grey painted rafter', 'paintedBracket', 0x385965, .79),
    ('Jade bracket tier', 'paintedBracket', 0x3e6d63, .74),
    ('Blue painted bracket tier', 'paintedBracket', 0x3c5365, .75),
    ('Dark wooden lining', 'nanmu', 0x534437, .86),
    ('Shadow inside gallery', 'nanmu', 0x30241f, .88),
):
    material = bpy.data.materials.new(name)
    material.diffuse_color = tuple((((rgb >> shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = material.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    if kind=='pulePhoto':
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


stone = 'Pale sandstone ashlar'
coping = 'Pale coping'
paint = 'Photo of painted beams'
yellow = 'Golden glazed tile edges'
gold = 'Yellow glaze from photograph'
blue = 'Blue painted bracket tier'
jade = 'Jade bracket tier'
dark = 'Dark wooden lining'
frame = 'Red lacquer frame'
timber = 'Dark red door backing'
rng = random.Random(448)

# The local +Z face is the entrance. Rotate terrace and front bay together on export.
terrace_y = 9.36
terrace_half = 17.86
landing_y = 3.65
landing_half = 23.48
landing_offset = 2.7
stair_width = 6.2
apron = .84
arch_center, arch_radius = -7.52, 1.42
spring = landing_y+1.80
wall_depth = terrace_half-3.7

box('Lower terrace dressed masonry mass',0,-2.10,landing_offset,2*landing_half,landing_y+2.10-.19,
    2*landing_half,stone,bevel=.17)
box('Lower terrace coping course',0,landing_y-.22,landing_offset,2*landing_half+.28,.229,2*landing_half+.28,
    coping,bevel=.055)
box('Upper terrace masonry behind front passage',0,landing_y,(wall_depth-terrace_half)/2,2*terrace_half,
    terrace_y-landing_y-.24,wall_depth+terrace_half,stone,bevel=.11)
for a,b in ((-terrace_half,arch_center-arch_radius),(arch_center+arch_radius,terrace_half)):
    box('Upper terrace masonry beside front passage',(a+b)/2,landing_y,(wall_depth+terrace_half)/2,
        b-a,terrace_y-landing_y-.24,terrace_half-wall_depth,stone,bevel=.055)
# Extrude the facing above the semicircular entrance, preserving the deep arch shadow.
for i in range(20):
    a,b=math.pi*i/20,math.pi*(i+1)/20
    endpoints=[(arch_center+arch_radius*math.cos(t),spring+arch_radius*math.sin(t)) for t in (a,b)]
    (x,y),(u,v)=endpoints
    t=terrace_y-.24
    points=[(xx,yy,z) for z in (wall_depth,terrace_half) for xx,yy in ((x,y),(u,v),(u,t),(x,t))]
    mesh('Masonry above the arched passage',points,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),
         (2,3,7,6),(3,0,4,7)],stone,solid=True)
    wedge=[(arch_center+r*math.cos(t),spring+r*math.sin(t),terrace_half+.026)
           for r,t in ((arch_radius,a),(arch_radius,b),(arch_radius+.24,b),(arch_radius+.24,a))]
    mesh('Stone voussoirs around arched opening',wedge,[(3,2,1,0)],coping,layer='near')
box('Upper terrace paving bed',0,terrace_y-.25,0,2*terrace_half+.13,.267,2*terrace_half+.13,coping,bevel=.042)

for level,(edge,bottom,high) in enumerate(((landing_half,-.10,landing_y),(terrace_half,landing_y,terrace_y))):
    courses = 4 if level==0 else 6
    for side in range(4):
        before=set(scene.objects) if level==0 else None
        angle=side*math.pi/2
        for j in range(courses):
            lo=bottom+(high-bottom-.37)*j/courses
            step=(high-bottom-.37)/courses
            for k in range(-8,9):
                center=k*edge/8.5+(j%2-.5)*1.03
                left,right=max(-edge+.04,center-edge/17+.018),min(edge-.04,center+edge/17-.018)
                if side==0 and level==1 and left<arch_center+arch_radius+.23 and right>arch_center-arch_radius-.23 and lo<spring+arch_radius+.20:
                    continue
                photograph('Rectified ashlar facing course',angle,left,right,lo+.031,lo+step-.018,edge+.019,
                           'ashlar','Photo of weathered ashlar',layer='near')
        for j in range(-8,9):
            u=j*edge/8.06
            if side==0 and not level and abs(u)<stair_width/2:
                continue
            if level:
                panel_box('Pier of upper stone balustrade',angle,u,high,edge-.45,.31,1.13,.42,coping,bevel=.035)
                panel_box('Rounded cap of balustrade pier',angle,u,high+1.105,edge-.45,.41,.126,.48,coping,
                          bevel=.037,layer='near')
                if j<8:
                    span=edge/8.06
                    panel_box('Carved footboard of upper balustrade',angle,u+span*.5,high+.15,edge-.45,
                              span-.30,.35,.26,stone,bevel=.025)
                    panel_box('Open stone balustrade handrail',angle,u+span*.5,high+.78,edge-.45,
                              span-.27,.145,.36,coping,bevel=.025)
                    panel_box('Small baluster under stone handrail',angle,u+span*.5,high+.44,edge-.45,
                              .206,.36,.241,coping,bevel=.028,layer='near')
            else:
                panel_box('Grey lower terrace crenellation',angle,u,high,edge-.38,2.75,.44,.68,stone,bevel=.035)
                panel_box('Raised stone battlement',angle,u,high+.39,edge-.38,1.48,.31,.72,coping,bevel=.042)
        if level:
            count=60
            for i in range(count):
                u=(i+.5)*2*edge/count-edge
                panel_box('Yellow glazed drip on upper terrace coping',angle,u,high-.26,edge+.15,.64,.134,.37,
                          yellow,bevel=.029,layer='near')
        if before is not None:
            for obj in set(scene.objects)-before:
                obj.data.transform(Matrix.Translation((0,-landing_offset,0)))

for j in range(20):
    reach=landing_half+landing_offset+.39*(20-j)
    h=.27+j*(landing_y-.27)/19
    box('Deep stone tread on entrance stair',0,-.55,reach-.19,stair_width,h+.55,.47,coping,bevel=.023)
    for side in (-1,1):
        box('Blocks of the entrance stair cheek',side*(stair_width+.45)/2,-.58,reach-.19,.50,h+1.04,.49,
            stone,bevel=.021)
for side in (-1,1):
    box('End pier of entrance stair',side*(stair_width+.45)/2,landing_y,landing_half+landing_offset-.15,
        .61,.94,.58,coping,bevel=.048)

for i in range(-6,7):
    for j in range(-6,7):
        x,z=i*2.67,j*2.67
        if math.hypot(x,z)<10.6:
            continue
        corners=[(x+u,terrace_y+.025,z+v) for u,v in ((-1.32,1.32),(1.32,1.32),(1.32,-1.32),(-1.32,-1.32))]
        uv=[atlas_point('stone',u,v) for u,v in ((0,0),(1,0),(1,1),(0,1))]
        if (i+j)%2:
            uv=uv[2:]+uv[:2]
        mesh('Paved surface of upper terrace',corners,[(0,1,2,3)],'Photo of dressed stone',layer='near',uv=uv)

# Circular moulded stone plinth, with separate fillets under the timber frame.
ring('Moulded outer rim of round stone plinth',coping,[
    (terrace_y,12.23),(terrace_y+.13,12.32),(terrace_y+.29,12.25),(terrace_y+.40,11.97),
    (terrace_y+.64,11.85),(terrace_y+.70,11.63),(terrace_y+apron,11.49)],cap=True)
for i in range(48):
    angle=i*math.tau/48
    panel_box('Cut shallow seam in the stone plinth',angle,0,terrace_y+.045,12.27,.024,.17,.074,
              'Grey brick and plaster joints',layer='near')
for j in range(4):
    box('Stone access steps to the round hall',0,terrace_y,11.52+(j+.5)*.33,4.76,apron-j*.194,.44,
        coping,bevel=.023)

hall_y = terrace_y+apron
bay_count = 16
bay_angle = math.tau/bay_count
lower_posts = 10.68
upper_posts = 8.00
lower_eave = hall_y+6.05
upper_eave = hall_y+11.25


def gallery(radius, floor, eave, *, upper=False):
    # The wall panels follow the chords behind columns, leaving a recessed portico.
    core = radius-.98 if not upper else radius-.38
    rim = radius*math.cos(bay_angle/2)
    half = core*math.tan(bay_angle/2)
    to_window = (eave-floor)*.28
    to_head = eave-floor-.91
    if upper:
        ring('Continuously painted clerestory backing',blue,[(floor,rim-.07),(eave,rim-.07)],cap=True)
    for j in range(bay_count):
        angle = j*bay_angle
        if not upper:
            x,_,z = frame_point(angle+bay_angle/2,0,floor,radius)
            ring('Profiled stone column base',coping,[(floor,.37),(floor+.105,.37),(floor+.21,.29),
                 (floor+.29,.27)],x=x,z=z,sectors=14,cap=True)
            ring('Round lacquered column','Vermilion round columns',[(floor+.23,.235),(floor+.45,.242),
                 (eave-.81,.207)],x=x,z=z,sectors=18,cap=True)
            panel_box('Shadow behind the lattice',angle,0,floor,core-.09,2*(half+.045),eave-floor-.60,.18,
                      'Shadow inside gallery')
            panel_box('Red timber baseboard',angle,0,floor,core+.035,2*half,to_window,.13,frame,bevel=.025)
            divisions=3
            trim='Ochre window moulding'
            for k in range(divisions):
                width=2*half/divisions
                u=-half+k*width
                for lo,hi in ((floor+to_window,eave-1.71),(eave-1.57,eave-.987)):
                    photograph('Recessed rectified lattice screen',angle,u+.06,u+width-.06,
                               lo,hi,core+.119,'lattice','Photo of dark red lacquer')
                    for y in (lo,hi-.047):
                        panel_box('Gold-line lattice window frame',angle,u+width*.5,y,core+.15,
                                  width-.105,.045,.058,trim,layer='near')
                for edge in (u+.045,u+width-.045):
                    panel_box('Warm outline of wooden screen',angle,edge,floor+to_window,core+.157,
                              .044,to_head-to_window,.056,trim,layer='near')
            for band in (floor+to_window,eave-.975,eave-1.665):
                panel_box('Carved horizontal window rail',angle,0,band,core+.17,2*half,.103,.13,frame,bevel=.015)
        else:
            photograph('Continuous painted clerestory by bay',angle,-.91*radius*math.sin(bay_angle/2),
                       .91*radius*math.sin(bay_angle/2),floor+.042,eave-.90,rim+.164,'beam',paint)
            panel_box('Clerestory moulded dark base',angle,0,floor,rim+.096,2*radius*math.sin(bay_angle/2)+.025,
                      .11,.19,frame,bevel=.021)
        for y,h,key,thickness in ((eave-.88,.48,'beam',.38),(eave-.38,.28,'frieze',.44)):
            panel_box('Visible round beam behind eave painting',angle,0,y,rim,2*radius*math.sin(bay_angle/2)+.036,
                      h,thickness,blue,bevel=.018)
            photograph('Rectified polychrome beam panel',angle,-radius*math.sin(bay_angle/2)+.11,
                       radius*math.sin(bay_angle/2)-.11,y+.018,y+h-.024,rim+thickness/2+.01,key,paint)
        for k in (-1,0,1):
            u=k*radius*math.sin(bay_angle/2)*.72
            for f,(y,extent,w,h) in enumerate(((eave-1.025,.26,.42,.145),(eave-.87,.43,.56,.14),
                                               (eave-.71,.57,.42,.157),(eave-.54,.72,.62,.16))):
                panel_box('Stacked timber dougong with painted cap',angle,u,y,rim+extent/2,w,h,extent+.26,
                          jade if f%2 else blue,bevel=.023,layer='near')

gallery(lower_posts,hall_y,lower_eave)
gallery(upper_posts,lower_eave+3.22,upper_eave,upper=True)


def roof(radius, inner, eave, rise, spring, finish):
    # Both levels use radial barrel tiles. The lower roof straightens,
    # while the upper one rises much more steeply into the finial neck.
    count = round(math.tau*radius/.33)
    courses = round(math.hypot(radius-inner,rise)/.46)
    soffit_inner = (lower_posts if radius>11 else upper_posts)-.4
    sections = 128

    def profile(t):
        return radius+(inner-radius)*t,eave+rise*(spring*t+(1-spring)*t*t)

    def point(angle, t, lift=0):
        depth,y=profile(t)
        return frame_point(angle,0,y+lift,depth)

    for layer,use_rolls in (('far',False),('near',True)):
        slices = count if use_rolls else sections
        for first,last in ((0,slices//2),(slices//2,slices)):
            vertices, uv, faces = [],[],[]
            for col in range(first,last):
                angle=math.tau*col/slices
                next_angle=math.tau*(col+1)/slices
                variation=rng.uniform(.15,.84)
                if use_rolls:
                    # Split each barrel at its lap so the edge catches the light.
                    for course in range(courses):
                        start=len(vertices)
                        t0,t1=course/courses,(course+1)/courses
                        for t,lip in ((t0,1.07),(t1,.82)):
                            depth,_=profile(t)
                            for k,lift in enumerate((.062,.114,.153,.114,.062)):
                                frac=(k/4-.5)*.58
                                vertices.append(point(angle+(next_angle-angle)*frac,t,lip*lift))
                                uv.append(atlas_point('glaze',variation+.13*frac,.26+.43*t))
                        faces.extend((start+k,start+k+1,start+k+6,start+k+5) for k in range(4))
                else:
                    start=len(vertices)
                    for j in range(13):
                        t=j/12
                        for a in (angle,next_angle):
                            vertices.append(point(a,t,.012))
                            uv.append(atlas_point('glaze',.045+.91*((a/math.tau*9)%1),.09+.83*t))
                    faces.extend((start+j*2,start+j*2+1,start+j*2+3,start+j*2+2) for j in range(12))
            mesh('Individual glazed barrel tiles' if use_rolls else 'Glazed roof at distance',vertices,faces,finish,
                 layer=layer,uv=uv)
    # The common pan tiles fill the joints at all distances and shade the underside.
    vertices, uv, faces = [],[],[]
    for c in range(sections):
        start=len(vertices)
        a,b=(math.tau*j/sections for j in (c,c+1))
        shade=rng.uniform(.2,.8)
        for j in range(13):
            for angle in (a,b):
                vertices.append(point(angle,j/12,-.034 if c%2 else -.032))
                uv.append(atlas_point('glaze',shade,.27+.47*j/12))
        faces.extend((start+j*2,start+j*2+1,start+j*2+3,start+j*2+2) for j in range(12))
    mesh('Yellow glazed pan tiles between each rib',vertices,faces,finish,uv=uv)
    ring('Red fascia below rolled tile ends',frame,[(eave-.229,radius-.10),(eave-.038,radius-.045)],sectors=sections)
    ring('Golden border to the eave',yellow,[(eave-.047,radius-.069),(eave+.042,radius+.016),
         (eave+.095,radius-.044)],sectors=sections)
    ring('Continuous underside of the roof',dark,[(eave-.34,soffit_inner),(eave-.17,radius-.10)],
         sectors=sections,cap=True)
    for c in range(count):
        angle=c*math.tau/count
        panel_box('Golden circular tile end',angle,0,eave-.065,radius+.029,.164,.182,.109,
                  yellow,bevel=.043,layer='near')
        panel_box('Painted radial eave rafter',angle,0,eave-.296,(radius+soffit_inner)/2,.164,.139,
                  radius-soffit_inner+.16,jade if c%2 else blue,layer='near')
        if c%2==0:
            panel_box('Square rafter tip',angle,0,eave-.287,radius-.095,.16,.141,.178,
                      'Blue-grey painted rafter',bevel=.016,layer='near')


roof(12.92,7.98,lower_eave,3.24,.64,gold)
roof(9.67,1.10,upper_eave,8.28,.16,'Warm yellow glaze on upper roof')
peak=upper_eave+8.28
ring('Zinc-green lower waist of finial','Bronze finial collar',[(peak-.18,1.15),(peak+.18,1.12),
     (peak+.46,.94),(peak+.69,.68),(peak+.91,.67),(peak+1.13,.81)],sectors=48,cap=True)
ring('Gilt petal moulding under the cup','Gilded cup finial',[(peak+1.03,.78),(peak+1.16,.86),
     (peak+1.30,.88),(peak+1.41,.67),(peak+1.50,.65)],sectors=48,cap=True)
cup='Gilded cup finial'
ring('Wide-mouthed gilt cup finial',cup,[(peak+1.46,.64),(peak+1.73,.69),(peak+2.17,.82),
      (peak+2.80,.99),(peak+3.29,1.11),(peak+3.54,1.12),(peak+3.66,1.03),(peak+3.70,.83)],
     sectors=72,cap=True)

# Small glazed stupas stand on the lower terrace. The broken shapes at their
# bases suggest moulded lotus petals without smoothing away the cast joints.
for j,(x,z) in enumerate(((-21,-21),(21,-21),(-21,21),(21,21),(-7.8,22),(7.8,22),(-21,1.7),(21,1.7))):
    z+=landing_offset
    base=landing_y
    glaze='Cream glazed stupa' if j%3 else blue
    box('Square base of glazed stupa',x,base,z,2.16,.31,2.16,coping,bevel=.082)
    box('Bevelled stone socle of glazed stupa',x,base+.27,z,1.88,.52,1.88,stone,bevel=.117)
    ring('Lotus courses under stupa',glaze,[(base+.77,1.00),(base+.88,1.06),(base+1.08,.92),
         (base+1.35,.73),(base+1.52,.69)],x=x,z=z,sectors=22,cap=True)
    ring('Moulded glazed vase of stupa',glaze,[(base+1.45,.65),(base+1.71,.74),(base+2.21,.78),
         (base+2.52,.64),(base+2.78,.49)],x=x,z=z,sectors=26,cap=True)
    for k in range(10):
        y=base+2.69+k*.185
        r=.50-k*.026
        ring('Tapered glazed umbrella band',glaze,[(y,r-.055),(y+.021,r),(y+.078,r),(y+.112,r-.039)],
             x=x,z=z,sectors=15,cap=True)
    ring('Gilded stupa roof and finial',yellow,[(base+4.43,.20),(base+4.58,.37),(base+4.65,.37),
         (base+4.80,.22),(base+4.92,.16),(base+5.12,.06)],x=x,z=z,sectors=20,cap=True)

def pavilion(cx,cz):
    floor=landing_y+.06
    box('Moulded stone base of side pavilion',cx,floor,cz,5.35,.27,4.02,coping,bevel=.046)
    box('Recessed red wall of side pavilion',cx,floor+.26,cz,4.64,2.36,3.28,timber,bevel=.052)
    for i in range(4):
        x=cx+(i-1.5)*1.18
        ring('Red columns on gold-roofed side pavilion','Vermilion round columns',
             [(floor+.25,.136),(floor+2.46,.116)],x=x,z=cz+1.74,sectors=12,cap=True)
        if i<3:
            photograph('Small side pavilion lattice',0,x+.15,x+1.03,floor+.74,floor+2.27,
                       cz+1.661,'lattice','Photo of dark red lacquer')
    eave=floor+2.65
    box('Deep green side pavilion beam',cx,eave-.24,cz,5.38,.32,3.77,jade,bevel=.038)

    def p(u,v,t):
        return (cx+u*(3.12-2.15*t), eave+1.28*(.32*t+.68*t*t)+.24*(u*v)**6*(1-t)**2,
                cz+v*(2.43-2.37*t))

    for side in (-1,1):
        for axis in (0,1):
            vertices,uv,faces=[],[],[]
            index=lambda u,t:p(side,u,t) if axis else p(u,side,t)
            for course in range(7):
                for col in range(24):
                    u0,u1=col/24*2-1,(col+1)/24*2-1
                    t0,t1=course/7,(course+1)/7
                    start=len(vertices)
                    vertices.extend(index(u,t) for u,t in ((u0,t0),(u1,t0),(u1,t1),(u0,t1)))
                    uv.extend(atlas_point('glaze',.5+u*.46,.19+t*.64)
                              for u,t in ((u0,t0),(u1,t0),(u1,t1),(u0,t1)))
                    order=(start,start+1,start+2,start+3)
                    faces.append(order if (1 if axis else -1)!=side else order[::-1])
            mesh('Yellow-glazed roof of side pavilion',vertices,faces,gold,uv=uv)
            for col in range(24):
                u=(col+.5)/12-1
                x,y,z=index(u,0)
                box('Tile ends on the smaller pavilion',x,y-.04,z,.145,.181,.150,yellow,bevel=.031,layer='near')
                ridge,coords=[],[]
                for i in range(8):
                    t=i/7
                    for j,lift in ((-.023,.023),(0,.092),(.023,.023)):
                        x,y,z=index(u+j,t)
                        ridge.append((x,y+lift,z))
                        coords.append(atlas_point('glaze',.5+(u+j)*.41,.23+t*.52))
                faces=[(i*3+k,i*3+k+1,(i+1)*3+k+1,(i+1)*3+k) for i in range(7) for k in range(2)]
                if (1 if axis else -1)==side:
                    faces=[f[::-1] for f in faces]
                mesh('Continuous glazed rolls on side pavilion',ridge,faces,gold,uv=coords,layer='near')
    box('Golden ridge on side pavilion',cx,eave+1.23,cz,2.04,.21,.24,yellow,bevel=.055)


pavilion(-14.5,20.62)
pavilion(14.5,20.62)

# Rotate the local front to point along the temple's real west-southwest axis.
# The Blender file, GLB and scene then all share the same north alignment.
rotation=-math.pi/2+.10
for obj in scene.objects:
    obj.rotation_euler.z=rotation

encode_runtime(args.runtime,Path(__file__).name,layers,finishes,position_scale=750)
layers['far'].hide_render = True
layers['far'].hide_viewport = True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='TEXTURE'
            view.shading.show_cavity=True
            view.overlay.show_floor=False
            view.overlay.show_axis_x=False
            view.overlay.show_axis_y=False
            view.region_3d.view_location=(0,0,14)
            view.region_3d.view_rotation=Vector((.82,-.69,-.45)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=104
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'普乐寺_旭光阁与方城台.blend'))
export_glb(scene,args.output/'普乐寺_旭光阁与方城台.glb',export_extras=True)
