"""Build Puning Temple's Mahayana Hall and its stepped platform in Blender."""
import argparse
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
parser.add_argument('--output', type=Path, default=ROOT/'build/blender-puning')
parser.add_argument('--runtime', type=Path, default=ROOT/'src/buildings/models/puningHallMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True, exist_ok=True)
regions = json.loads((ROOT/'src/buildings/puningPhotoRegions.json').read_text())
sources = json.loads((ROOT/'docs/v448/puning-photo-provenance.json').read_text())['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['Photo credits'] = '\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    'https://creativecommons.org/publicdomain/zero/1.0/',
])
image = bpy.data.images.load(str(ROOT/'src/buildings/puningPhoto.webp'))
image.pack()
layers = {}
for layer, name in (
    ('near', 'Glazed tile rolls, rafters and rail carvings'),
    ('shared', 'Mahayana Hall, portico and stone platform'),
    ('far', 'Glazed roofs at distance'),
):
    layers[layer] = bpy.data.collections.new(name)
    scene.collection.children.link(layers[layer])
materials, finishes = {}, {}
for name, kind, rgb, roughness in (
    ('Warm glazed tiles','puningPhoto',0xffeecf,.49),
    ('Upper glazed tile rolls','puningPhoto',0xffebd0,.48),
    ('Glaze on the small Tibetan pavilions','puningPhoto',0xf5e4cc,.52),
    ('Painted beams','puningPhoto',0xffffff,.75),
    ('Lattice infill','puningPhoto',0xffffff,.71),
    ('Upper gold-edged windows','puningPhoto',0xffffff,.74),
    ('Original blue plaque','puningPhoto',0xffffff,.69),
    ('Weathered wall stone','puningPhoto',0xf0e9df,.91),
    ('Worn paving slabs','puningPhoto',0xf3f0e7,.87),
    ('Tibetan whitewash','puningPhoto',0xffffff,.90),
    ('Worn sandstone','dressedFoundation',0xa49986,.91),
    ('Cut stone rail','stoneCoping',0xaea08a,.86),
    ('Red limewashed masonry','paintedBracket',0x9f493b,.89),
    ('Upper grey-brown plaster','paintedBracket',0x9e9184,.9),
    ('Red lacquer columns','roundLacquerPost',0x9a4d42,.64),
    ('Red timber stiles','paintedBracket',0x88483e,.75),
    ('Ochre trim and roof edges','stoneCoping',0xb08750,.63),
    ('Slate-blue dougong','paintedBracket',0x395959,.76),
    ('Jade dougong','paintedBracket',0x446757,.77),
    ('Dark soffit boards','nanmu',0x533f34,.87),
    ('Deep warm timber recess','nanmu',0x302521,.92),
    ('Patinated yellow roof hips','stoneCoping',0xaa7c43,.66),
    ('Brown-patinated finials','stoneCoping',0x877446,.55),
):
    material = bpy.data.materials.new(name)
    material.diffuse_color = tuple((((rgb >> shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = material.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    if kind=='puningPhoto':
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


stone='Worn sandstone'
rail='Cut stone rail'
red='Red timber stiles'
post='Red lacquer columns'
dark='Deep warm timber recess'
gilt='Ochre trim and roof edges'
paint='Painted beams'
tile='Warm glazed tiles'
jade='Jade dougong'
blue='Slate-blue dougong'
rng=random.Random(502)
hall_floor=1.68

# Face panels are recessed into framed bays. Three axial doors are actual openings.
def hall_storey(center, floor, eave, width, depth, bays, lower=False):
    for side in range(4):
        angle=side*math.pi*.5
        half=(width if not side%2 else depth)/2
        face_depth=(depth if not side%2 else width)/2
        count=bays if not side%2 else max(3,bays-2)
        face_depth+=center*math.cos(angle)
        across=-center*math.sin(angle)
        pitch=2*half/count
        top=eave-(1.34 if lower else .70)
        finish='Red limewashed masonry' if lower or eave<16 else 'Upper grey-brown plaster'
        for j in range(count+1):
            u=across-half+j*pitch
            x,_,z=frame_point(angle,u,floor,face_depth+.11)
            if lower:
                ring('Worn lacquered round column',post,[(floor+.14,.227),(floor+.38,.253),
                     (eave-.81,.211)],x=x,z=z,sectors=20,cap=True)
                ring('Moulded stone shoe',rail,[(floor,.335),(floor+.095,.355),(floor+.17,.268)],
                     x=x,z=z,sectors=16,cap=True)
            else:
                panel_box('Upright painted timber division',angle,u,floor,face_depth+.068,.175,
                          top-floor,.24,red,bevel=.025)
            if j==count:
                continue
            u+=pitch*.5
            door=lower and side==0 and abs(j-(count-1)/2)<=1
            lintel=floor+3.24 if lower else floor+1.14
            if door:
                for s in (-1,1):
                    panel_box('Deep door jamb section',angle,u+s*pitch*.343,floor,face_depth-.28,pitch*.315,
                              top-floor,.72,finish,bevel=.026)
                    panel_box('Gilt edge on door reveal',angle,u+s*pitch*.178,floor+.04,face_depth+.095,.063,
                              lintel-floor-.06,.085,gilt,bevel=.008)
                panel_box('Solid transom above open doorway',angle,u,lintel,face_depth-.25,pitch,
                          top-lintel,.64,finish)
                photograph('Carved lattice transom above entry',angle,u-pitch*.25,u+pitch*.25,lintel+.16,
                           top-.25,face_depth+.083,'lattice','Lattice infill')
                panel_box('Dark inner wall beyond the opening',angle,u,floor,face_depth-2.95,pitch+.10,
                          lintel-floor+.27,.31,dark)
            else:
                panel_box('Continuous recessed wall bay',angle,u,floor,face_depth-.29,pitch+.035,
                          top-floor,.71,finish)
                if lower and side%2:
                    panel_box('White stone edge of the side blind window',angle,u,floor+3.53,face_depth+.12,
                              .69,.93,.14,rail,bevel=.035)
                    panel_box('Closed dark red blind window',angle,u,floor+3.65,face_depth+.208,
                              .43,.68,.04,red,bevel=.012)
                elif lower:
                    h0,h1=floor+.76,top-.47
                    for k in range(4):
                        window_width=pitch*.172
                        v=u+(k-1.5)*window_width
                        photograph('Tall lacquered lattice leaf',angle,v-window_width*.47,v+window_width*.47,
                                   h0,h1,face_depth+.082,'lattice','Lattice infill')
                        panel_box('Gilt upright framing each lattice leaf',angle,v-window_width*.5,h0-.065,
                                  face_depth+.128,.054,h1-h0+.122,.065,gilt,layer='near')
                    for y in (h0-.064,h1):
                        panel_box('Horizontal gilt window frame',angle,u,y,face_depth+.146,pitch*.72,.075,.085,
                                  gilt,bevel=.011)
                elif side%2 and eave<16:
                    for y in (floor+.77,floor+2.24):
                        panel_box('Limewashed square blind window on the red side',angle,u,y,face_depth+.12,
                                  .53,.63,.14,rail,bevel=.027,layer='near')
                else:
                    h0,h1=floor+.43,top-.24
                    photograph('Photo of upper gold-framed window group',angle,u-pitch*.415,u+pitch*.415,
                               h0,h1,face_depth+.077,'window','Upper gold-edged windows')
                    for y in (h0-.085,h1):
                        panel_box('Projecting upper lintel or sill',angle,u,y,face_depth+.138,pitch*.9,.08,.16,
                                  red,bevel=.012,layer='near')
            panel_box('Beam base under the painted architrave',angle,u,top,face_depth,
                      pitch+.055,eave-top-.24,.60,blue,bevel=.018)
            photograph('Real polychrome rectangular architrave',angle,u-pitch*.475,u+pitch*.475,top+.05,
                       min(top+.47,eave-.32),face_depth+.31,'beam',paint)
            for k in (-1,0,1):
                v=u+k*pitch*.296
                for j,(w,h) in enumerate(((.37,.17),(.49,.17),(.405,.165),(.61,.145))):
                    panel_box('Layered curved-looking dougong blocks',angle,v,eave-.86+j*.168,
                              face_depth+.24+j*.111,w,h,.28+j*.17,jade if j%2 else blue,
                              bevel=.027,layer='near')
    box('Solid opaque ceiling under the great roof',0,eave-.32,center,width+.34,.25,depth+.34,
        'Dark soffit boards',bevel=.026)


def roof(cx,cz,eave,half_w,half_d,top_w,top_d,rise,*,front_only=False):
    finish=tile if eave<22 and half_w>10 else ('Upper glazed tile rolls' if eave>=22 else 'Glaze on the small Tibetan pavilions')
    # The near roof retains continuous shell coverage and lifts the individual barrel rolls above it.
    for side in (range(1) if front_only else range(4)):
        angle=side*math.pi*.5
        width,depth=(half_w,half_d) if not side%2 else (half_d,half_w)
        tip_w,tip_d=(top_w,top_d) if not side%2 else (top_d,top_w)
        def point(u,t,lift=0):
            radius=depth+(tip_d-depth)*t
            across=u*(width+(tip_w-width)*t)
            y=eave+rise*(.37*t+.63*t*t)+(.47 if width>9 else .24)*u**8*(1-t)**2
            x,y,z=frame_point(angle,across,y+lift,radius)
            return x+cx,y,z+cz
        rows,columns=12,28
        vertices,uv,faces=[],[],[]
        for j in range(rows+1):
            for i in range(columns+1):
                t,u=j/rows,i/columns*2-1
                vertices.append(point(u,t))
                uv.append(atlas_point('glaze',.085+(u+1)*.43,.12+t*.75))
        for j in range(rows):
            for i in range(columns):
                a=j*(columns+1)+i
                faces.append((a,a+1,a+columns+2,a+columns+1))
        mesh('Continuous concave yellow glazed roof',vertices,faces,finish,uv=uv)
        count=max(13,round(width*2/.49))
        steps=max(5,round(math.hypot(depth-tip_d,rise)/.91))
        vertices,uv,faces=[],[],[]
        for col in range(count):
            u=2*(col+.5)/count-1
            shade=rng.uniform(.16,.85)
            for j in range(steps):
                a=len(vertices)
                for t,lip in ((j/steps,1.1),((j+1)/steps,.83)):
                    for k,lift in ((-.52,.065),(0,.126),(.52,.065)):
                        vertices.append(point(u+k/count,t,lip*lift))
                        uv.append(atlas_point('glaze',shade+k*.068,.22+t*.53))
                faces.extend(((a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)))
            x,y,z=point(u,0)
            box('Rounded glazed eaves tile end',x,y-.071,z,.23,.181,.13,gilt,angle=angle,bevel=.043,
                layer='near')
            x,y,z=point(u,.11)
            box('Painted rafter under glazed eave',x,y-.335,z,.11,.168,max(.45,(depth-tip_d)*.28),
                jade if col%2 else blue,angle=angle,layer='near')
        mesh('Raised barrel-tile courses and lapped ends',vertices,faces,finish,layer='near',uv=uv)
        # Cover the annular part between fascia and main ceiling with dark boards.
        vertices=[point(i/14-1,t,-.24) for t in (0,.36) for i in range(29)]
        mesh('Dark soffit at the projecting eaves',vertices,[(i+29,i+30,i+1,i) for i in range(28)],
             'Dark soffit boards')
        fascia=[point(i/12-1,0,lift) for lift in (-.183,-.025) for i in range(25)]
        mesh('Continuous glazed eave fascia',fascia,[(i,i+1,i+26,i+25) for i in range(24)],gilt)
        if side%2==0:
            for sign in (-1,1):
                for j in range(10):
                    x,y,z=point(sign,j/10,.108)
                    box('Moulded golden ridge bead',x,y,z,.28,.174,.28,'Patinated yellow roof hips',bevel=.03,layer='near')
                x,y,z=point(sign,0)
                ring('Small hanging eave bell',gilt,[(y-.43,.104),(y-.32,.084),(y-.22,.037)],
                     x=x,z=z,sectors=9,cap=True,layer='near')


def vase(x,z,y,scale):
    levels=((-.07,.57),(.15,.53),(.37,.39),(.59,.40),(.81,.47),(.94,.37),
            (1.12,.37),(1.43,.52),(1.85,.69),(2.17,.74),(2.42,.65),(2.59,.49),(2.64,.28))
    ring('Silhouette of a dark gilt bronze vase','Brown-patinated finials',
         [(y+h*scale,r*scale) for h,r in levels],x=x,z=z,sectors=36,cap=True)
    for h,r in ((.57,.43),(.77,.48),(2.51,.57)):
        ring('Metal collar on the gilded vase',gilt,[(y+h*scale,r*scale),
             (y+(h+.075)*scale,(r+.013)*scale)],x=x,z=z,sectors=32,cap=True)


# Main gate, lower glazed skirt, two upper masonry levels and the crowned central roof.
hall_storey(0,hall_floor,9.02,31.5,22.3,7,True)
roof(0,0,9.02,18.4,13.55,15.0,10.30,2.32)
hall_storey(0,10.89,15.85,32.3,21.0,7)
roof(0,0,15.85,18.7,13.25,13.91,9.4,2.29)
hall_storey(-.28,17.8,22.16,26.3,18.8,5)
roof(0,-.28,22.16,15.03,11.03,12.03,8.64,2.30)
hall_storey(-.42,24.05,28.38,22.25,16.0,5)
roof(0,-.42,28.38,12.65,9.63,7.21,5.75,2.36)
# Small corner roofs overlap the main skirt, covering the clerestory corners.
for sx in (-1,1):
    for sz in (-1,1):
        x,z=sx*9.22,-.42+sz*6.09
        roof(x,z,28.55,4.16,3.71,.48,.47,2.23)
        vase(x,z,30.69,.87)
box('Central timber lantern below the top roof',0,30.17,-.42,10.49,2.65,8.3,blue,bevel=.09)
for side in (0,2):
    angle=side*math.pi
    for j in (-1,0,1):
        photograph('Clerestory painted side',angle,j*3.26-1.48,j*3.26+1.48,31.24,32.07,
                   4.21+(-.42)*math.cos(angle),'beam',paint)
roof(0,-.42,32.76,7.15,5.82,.58,.52,2.47)
vase(0,-.42,35.15,1.22)

# The projecting southern entrance canopy supplies the additional front eave.
for x in (-13.4,-9.60,-5.8,-1.97,1.97,5.8,9.60,13.4):
    ring('Entrance canopy lacquer column',post,[(hall_floor+.09,.284),(hall_floor+.33,.296),
         (7.29,.24)],x=x,z=13.57,sectors=20,cap=True)
    ring('Grey canopy column shoe',rail,[(hall_floor,.36),(hall_floor+.13,.36),
         (hall_floor+.25,.291)],x=x,z=13.57,sectors=16,cap=True)
box('Beam under the projecting entrance canopy',0,7.04,13.62,28.4,.73,.50,blue,bevel=.039)
for j in range(-4,5):
    if j:
        photograph('Painted facade canopy panel',0,j*3.12-1.48,j*3.12+1.48,7.12,7.57,13.891,'beam',paint)
box('Solid timber behind the real inscribed tablet',0,6.57,14.50,3.77,1.15,.26,red,bevel=.038)
photograph('Original blue and gilt inscribed tablet',0,-1.82,1.82,6.627,7.656,14.652,'plaque',
           'Original blue plaque')
roof(0,4.85,7.79,17.03,10.18,15.1,5.30,1.51,front_only=True)
box('Painted entrance canopy ceiling',0,7.49,12.76,28.88,.24,4.62,'Dark soffit boards',bevel=.025)

# Rock-faced platform, paired stair flights and open stone balustrades.
def wall_photos(angle, center, half, bottom, top, depth):
    count=math.ceil(half*2/7.9)
    for j in range(count):
        start=center-half+j*2*half/count
        photograph('Rectified sandstone retaining wall',angle,start+.019,start+2*half/count-.019,
                   bottom,top,depth+.031,'ashlar','Weathered wall stone')


def stone_rail(x,z,y,start,end,front=True):
    bays=math.ceil((end-start)/2.15)
    step=(end-start)/bays
    for j in range(bays+1):
        t=start+j*step
        X,Z=(x+t,z) if front else (x,z+t)
        box('Pale stone railing post',X,y,Z,.28,1.15,.29,rail,bevel=.04)
        box('Round cap on stone railing post',X,y+1.105,Z,.35,.126,.35,rail,bevel=.06)
        if j==bays:
            continue
        q=x+t+step*.5 if front else z+t+step*.5
        X,Z=(q,z) if front else (x,q)
        w,d=(step-.25,.17) if front else (.17,step-.25)
        box('Footboard under carved stone railing',X,y+.14,Z,w,.25,d,stone,bevel=.017)
        box('Rounded upper stone handrail',X,y+.78,Z,w,.14,d,rail,bevel=.022)
        for k in (-1,0,1):
            box('Carved slim rail baluster',X+k*.21 if front else X,y+.36,Z if front else Z+k*.21,
                .13,.432,.15,rail,layer='near',bevel=.026)


def stair(cx,z,floor,landing,w,length):
    steps=round((landing-floor)/.188)
    step=length/steps
    for j in range(steps):
        y=floor+(landing-floor)*(j+1)/steps
        Z=z-j*step
        box('Broad shallow step of the main terrace',cx,floor-.25,Z,w,y-floor+.25,step+.065,stone,bevel=.020)
        for s in (-1,1):
            box('Stone stair curb',cx+s*(w*.5+.108),floor-.30,Z,.25,y-floor+.50,step+.068,
                rail,bevel=.022)
    for s in (-1,1):
        for k in range(4):
            t=k/3
            box('Sloped stone bannister post',cx+s*(w*.5+.158),floor+(landing-floor)*t,z-(length-.28)*t,
                .265,1.02,.28,rail,bevel=.033)
        x=cx+s*(w*.5+.158)
        points=[(x+i*.10,floor+.84+j*.15+(landing-floor)*k,z-length*k) for k in (0,1)
                for j in (0,1) for i in (-1,1)]
        mesh('Inclined dressed-stone stair handrail',points,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),
             (0,2,6,4),(1,5,7,3)],rail,solid=True,bevel=.028)


box('Continuous massive sandstone foundation of the main hall',0,-7.65,-.65,36.4,9.19,34.4,stone,bevel=.16)
box('Shallow stone lip below the rail and entrance',0,1.47,-.65,36.82,.20,34.75,rail,bevel=.04)
wall_photos(0,0,18.16,-6.8,1.48,16.55)
wall_photos(math.pi*.5,.65,17.12,-6.8,1.48,18.20)
wall_photos(math.pi*1.5,-.65,17.12,-6.8,1.48,18.20)
for j in range(-8,9):
    for k in range(3):
        x,z=j*2.09,12.05+k*1.73
        points=[(x+u,1.675,z+v) for u,v in ((-1.02,.849),(1.02,.849),(1.02,-.849),(-1.02,-.849))]
        uv=[atlas_point('paving',a,b) for a,b in ((0,0),(1,0),(1,1),(0,1))]
        if (j+k)%2:
            uv=uv[2:]+uv[:2]
        mesh('Real stone surface on the entrance landing',points,[(0,1,2,3)],'Worn paving slabs',uv=uv)
for cx in (-11.75,0,11.75):
    stair(cx,22.53,-3.36,hall_floor,4.12 if cx else 4.47,6.17)
for a,b in ((-17.95,-14.09),(-9.37,-2.54),(2.54,9.37),(14.09,17.95)):
    stone_rail(0,16.7,hall_floor,a,b)
for s in (-1,1):
    stone_rail(s*18.08,0,hall_floor,-11.1,16.68,front=False)
# Ground-level apron ties the broad stair to the court on the existing slope.
box('Shallow raised court in front of the stair flights',0,-9.47,24.2,42.3,6.02,9.82,stone,bevel=.09)
wall_photos(0,0,21.09,-8.5,-3.5,29.13)


def terrace_tower(cx,cz,floor):
    box('Retaining masonry below square Tibetan wing',cx,floor-7.7,cz,16.68,7.7,13.44,stone,bevel=.16)
    for side in range(4):
        angle=side*math.pi*.5
        u=cx*math.cos(angle)-cz*math.sin(angle)
        d=cx*math.sin(angle)+cz*math.cos(angle)+(6.72 if not side%2 else 8.34)
        wall_photos(angle,u,8.30 if not side%2 else 6.68,floor-6.82,floor-.055,d)
    box('White lower masonry of a gallery pavilion',cx,floor,cz,13.28,2.85,10.05,stone,bevel=.075)
    box('Red upper masonry of stepped gallery pavilion',cx,floor+2.81,cz,12.71,2.57,9.55,
        'Red limewashed masonry',bevel=.13)
    for side in range(4):
        angle=side*math.pi*.5
        u=cx*math.cos(angle)-cz*math.sin(angle)
        d=cx*math.sin(angle)+cz*math.cos(angle)+(5.025 if not side%2 else 6.64)
        for j in (-1,0,1):
            v=u+j*2.7
            photograph('Weathered Tibetan white plaster',angle,v-1.35,v+1.35,floor+.15,floor+2.73,
                       d+.043,'whitewash','Tibetan whitewash')
            panel_box('Oxide red lower recessed window',angle,v,floor+.87,d+.10,.49,.76,.10,red,bevel=.018)
            d2=d-(.25 if not side%2 else .285)
            panel_box('White splayed blind opening on red wall',angle,v,floor+3.69,d2+.053,.48,.62,.11,rail,
                      bevel=.022)
    roof(cx,cz,floor+5.28,7.02,5.46,2.79,.34,1.91)


for sx in (-1,1):
    for z,y in ((-21.7,6.61),(-6.81,2.88),(9.11,-1.36)):
        terrace_tower(sx*27.2,z,y)
    box('Long connecting vermilion gallery wing',sx*22.35,-3.8,6.2,8.4,6.38,18.8,
        'Red limewashed masonry',bevel=.096)
    roof(sx*22.35,6.2,2.47,4.61,9.93,.37,6.44,1.86)

# Rotate around the photographed site axis, approximately ten degrees east of south.
for obj in scene.objects:
    obj.rotation_euler.z=math.radians(10)
encode_runtime(args.runtime,Path(__file__).name,layers,finishes,position_scale=540)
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
            view.region_3d.view_location=(0,0,15)
            view.region_3d.view_rotation=Vector((-.43,.82,-.38)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=138
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'普宁寺_大乘之阁与石台.blend'))
export_glb(scene,args.output/'普宁寺_大乘之阁与石台.glb',export_extras=True)
