"""Build Xumi Fushou Temple's Miaogao Zhuangyan Hall in Blender."""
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
parser.add_argument('--output', type=Path, default=ROOT/'build/blender-xumi')
parser.add_argument('--runtime', type=Path, default=ROOT/'src/buildings/models/xumiHallMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True, exist_ok=True)
regions = json.loads((ROOT/'src/buildings/xumiPhotoRegions.json').read_text())
sources = json.loads((ROOT/'docs/v448/xumi-photo-provenance.json').read_text())['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['Photo credits'] = '\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    *(s['license_url'] for s in sources.values()),
])
image = bpy.data.images.load(str(ROOT/'src/buildings/xumiPhoto.webp'))
image.pack()
layers = {}
for layer, name in (
    ('near', 'Copper shingles, rafters and stone joints'),
    ('shared', 'Miaogao Hall, courtyard and retaining walls'),
    ('far', 'Glazed roofs at distance'),
):
    layers[layer] = bpy.data.collections.new(name)
    scene.collection.children.link(layers[layer])
materials, finishes = {}, {}
for name, kind, rgb, roughness, metal in (
    ('Aged gilt copper','xumiPhoto',0xffeed2,.46,.56),
    ('Light gilt copper','xumiPhoto',0xfff4dc,.43,.62),
    ('Red limewash from photo','xumiPhoto',0xffffff,.91,0),
    ('Real sandstone base','xumiPhoto',0xfef6e8,.89,0),
    ('Photographed pavestone','xumiPhoto',0xece8dc,.91,0),
    ('Blue-green beam painting','xumiPhoto',0xffffff,.72,0),
    ('Green and gold balcony painting','xumiPhoto',0xffffff,.72,0),
    ('Real coffer ceiling','xumiPhoto',0xffffff,.77,0),
    ('Gold-trimmed lattice','xumiPhoto',0xffffff,.73,0),
    ('Recessed terrace opening','xumiPhoto',0xffffff,.87,0),
    ('Sandstone core','dressedFoundation',0xa89981,.9,0),
    ('Sandstone coping','stoneCoping',0xb6a897,.9,0),
    ('Oxide red masonry','paintedBracket',0x995044,.89,0),
    ('Dark timber interior','nanmu',0x3d2924,.83,0),
    ('Red lacquered post','roundLacquerPost',0x994e3e,.66,0),
    ('Red painted timber','paintedBracket',0x864438,.73,0),
    ('Dark painted soffit','nanmu',0x58413a,.79,0),
    ('Turquoise bracket wood','paintedBracket',0x405c53,.74,0),
    ('Blue bracket wood','paintedBracket',0x3b505f,.77,0),
    ('Stone framed window','stoneCoping',0xaaa091,.89,0),
    ('Weathered gilt edges','stoneCoping',0xb38647,.54,.46),
    ('Dark bronze ridge','stoneCoping',0x8e6b42,.62,.42),
    ('Dark grey roof tiles','historicTile',0x5d625c,.84,0),
):
    material = bpy.data.materials.new(name)
    material.diffuse_color = tuple((((rgb >> shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = material.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    if kind=='xumiPhoto':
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



stone='Sandstone core'
cap='Sandstone coping'
plaster='Oxide red masonry'
red='Red painted timber'
post='Red lacquered post'
dark='Dark timber interior'
jade='Turquoise bracket wood'
blue='Blue bracket wood'
gilt='Weathered gilt edges'
bronze='Dark bronze ridge'
paint='Blue-green beam painting'
lattice='Gold-trimmed lattice'
rng=random.Random(3190)
court=18.16
rim=29.77
half_w,half_d=24.1,32.2


def floor_photo(name,x,z,y,w,d,key,finish,**options):
    vertices=[(x+u*w/2,y,z+v*d/2) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))]
    mesh(name,vertices,[(0,1,2,3)],finish,uv=[atlas_point(key,a,b) for a,b in ((0,0),(1,0),(1,1),(0,1))],
         **options)


def roof(cx,cz,eave,w,d,top_w,top_d,rise,finish,*,scale_rows=False):
    grey=finish=='Dark grey roof tiles'
    patch='gold' if finish=='Light gilt copper' else 'copper'
    for side in range(4):
        angle=side*math.pi/2
        width,depth=(w,d) if not side%2 else (d,w)
        ridge_w,ridge_d=(top_w,top_d) if not side%2 else (top_d,top_w)
        columns,rows=28,12
        def point(u,t,lift=0):
            x,y,z=frame_point(angle,u*(width+(ridge_w-width)*t),
                              eave+rise*(.32*t+.68*t*t)+min(.68,width*.09)*u**8*(1-t)**2+lift,
                              depth+(ridge_d-depth)*t)
            return x+cx,y,z+cz
        vertices,uv,faces=[],[],[]
        for j in range(rows+1):
            for i in range(columns+1):
                u,t=i/columns*2-1,j/rows
                vertices.append(point(u,t))
                uv.append((i*.38,j*.52) if grey else atlas_point(patch,.06+.87*i/columns,.11+.79*t))
        for j in range(rows):
            for i in range(columns):
                k=j*(columns+1)+i
                faces.append((k,k+1,k+columns+2,k+columns+1))
        mesh('Continuous curved gilt roof' if not grey else 'Dark glazed pavilion roof',vertices,faces,finish,uv=uv)
        fascia=[point(i/12-1,0,lift) for lift in (-.162,-.025) for i in range(25)]
        mesh('Continuous metal eave nosing',fascia,[(i,i+1,i+26,i+25) for i in range(24)],bronze if grey else gilt)
        ceiling=[point(i/12-1,t,-.23) for t in (0,.44) for i in range(25)]
        mesh('Continuous dark lining to the eaves',ceiling,[(i+25,i+26,i+1,i) for i in range(24)],'Dark painted soffit')
        n=max(15,round(width*2/.42))
        for i in range(n):
            u=(i+.5)*2/n-1
            x,y,z=point(u,0)
            box('Rounded antique gilt tile end',x,y-.079,z,.16,.151,.19,gilt if not grey else bronze,
                angle=angle,layer='near',bevel=.028)
            x,y,z=point(u,.085)
            box('Painted exposed rafter end',x,y-.259,z,.135,.14,.66,blue if i%2 else jade,
                angle=angle,layer='near')
        if scale_rows:
            courses=max(6,round(math.hypot(depth-ridge_d,rise)/.48))
            vertices,uv,faces=[],[],[]
            for j in range(courses):
                t0,t1=j/courses,min(1,(j+1.13)/courses)
                for i in range(n+(j%2)):
                    u0=max(-1,2*(i-.5*(j%2))/n-1)
                    u1=min(1,2*(i+1-.5*(j%2))/n-1)
                    q=(u0+u1)/2
                    shade=rng.uniform(.24,.75)
                    k=len(vertices)
                    outline=[(u0,t0+.23/courses,.08),(q,t0,.121),(u1,t0+.23/courses,.08),
                             (u1,t1,.063),(u0,t1,.063)]
                    for u,t,lift in outline:
                        vertices.append(point(u,t,lift))
                        uv.append(atlas_point(patch,shade+(u-q)*.87,.41+.19*t))
                    faces.append(tuple(range(k,k+5)))
            mesh('Overlapped gilt copper scale plates',vertices,faces,finish,uv=uv,layer='near')
        if side%2==0:
            for sign in (-1,1):
                for j in range(12):
                    x,y,z=point(sign,j/12,.134)
                    box('Ornamental hip ridge and crest',x,y,z,.26,.242,.26,gilt,bevel=.024,angle=angle,
                        layer='near')
                x,y,z=point(sign,0)
                ring('Small bronze bell under a lifted hip',bronze,[(y-.45,.107),(y-.37,.087),(y-.22,.04)],
                     x=x,z=z,sectors=10,cap=True,layer='near')


# Three-storey outer octaves of wall slopes leave the elevated inner court open.
for side in range(4):
    angle=side*math.pi/2
    width,depth=(half_w,half_d) if not side%2 else (half_d,half_w)
    inner=depth-(6.1 if not side%2 else 5.65)
    box_mid=(depth+inner-.60)/2
    panel_box('Masonry supporting three gallery floors',angle,0,-3.01,box_mid,
              2*width-1.73,21.23,depth-inner-.60,stone,bevel=.10)
    panel_box('Squared base of the vermilion facade',angle,0,-4.65,depth-.32,2*width+.07,9.85,1.0,stone,bevel=.085)
    for j in range(7):
        u=width*(2*j/7-1)
        v=u+2*width/7
        photograph('Photo stone courses on the exposed foundation',angle,u+.012,v-.012,-4.45,5.21,
                   depth+.215,'ashlar','Real sandstone base')
    for j in range(9):
        for k,(lo,hi) in enumerate(((5.2,13.4),(13.4,21.6),(21.6,rim))):
            u=width*(2*j/9-1)
            v=u+2*width/9
            # The front edge of the terrace slopes slightly inward above the stone foot.
            corners=[frame_point(angle,x,y,depth+.27-(y-5.2)*.031)
                     for x,y in ((u,lo),(v,lo),(v,hi),(u,hi))]
            coords=[atlas_point('red',a,b) for a,b in ((0,0),(1,0),(1,1),(0,1))]
            if (j+k)%2:
                coords=coords[2:]+coords[:2]
            mesh('Weathered crimson wall plane',corners,[(0,1,2,3)],'Red limewash from photo',uv=coords)
    d=depth-.51
    for y,h,w in ((rim-.34,.22,.64),(rim-.14,.39,.56),(rim+.236,.15,.65)):
        panel_box('Stone and red cornice running round the terrace',angle,0,y,d,2*(width-.39),
                  h,w,cap if h<.3 else plaster,bevel=.033)
    for y in (9.08,16.27,23.45):
        n=14 if side==0 else (17 if side%2 else 13)
        for i in range(n):
            u=(i-(n-1)/2)*2*width/n
            d=depth+.27-(y-5.2)*.031
            panel_box('Splayed sandstone window surround',angle,u,y,d+.043,1.07,1.40,.125,
                      'Stone framed window',bevel=.047)
            photograph('Photo surface inside the deep window',angle,u-.356,u+.356,y+.17,y+1.22,
                       d+.119,'recess','Recessed terrace opening')
            panel_box('Projecting sill under window recess',angle,u,y-.087,d+.15,1.11,.139,.36,cap,
                      bevel=.024)
            panel_box('Polychrome drip beam of the window canopy',angle,u,y+1.48,d+.26,1.50,.26,.62,jade,
                      bevel=.028)
            panel_box('Gold upper rail of glazed window canopy',angle,u,y+1.77,d+.28,1.63,.14,.64,gilt,
                      bevel=.031)
            for k in range(5):
                panel_box('Small moulded tile nose on a wall window',angle,u+(k-2)*.271,y+1.67,d+.526,
                          .213,.162,.135,gilt,bevel=.027,layer='near')

# The exterior stair doubles back across the retaining wall to a small gilded gate.
front=half_d+.22
for sign in (-1,1):
    for j in range(26):
        x=sign*(15.9-j*.492)
        h=-5.47+j*.208
        box('Rectangular stone tread of split stair',x,-6.60,front+1.31,.516,h+6.74,2.32,cap,bevel=.025)
        box('Red stair parapet',x,h+.10,front+2.47,.516,.61,.26,plaster,bevel=.02)
        box('Sandstone nosing over the stair parapet',x,h+.66,front+2.47,.526,.119,.334,
            cap,bevel=.024)
    for j in range(9):
        x=sign*(13.85-j*1.18)
        y=-4.85+j*.50
        panel_box('Square stair foundation stone',0,x,-6.58,front+2.42,1.15,y+6.53,.14,stone,bevel=.038)
box('Central stone landing below the entrance gateway',0,-6.59,front+1.11,7.20,6.61,2.46,stone,bevel=.072)
photograph('Stone facing of stair landing',0,-3.57,3.57,-6.51,-.01,front+2.36,'ashlar','Real sandstone base')
for x in (-1.50,1.50):
    box('Stone gateway jamb',x,.03,front+.43,.36,4.54,.60,cap,bevel=.037)
box('Recessed field inside entrance portal',0,.02,front+.12,2.64,4.31,.15,dark)
for i in range(3):
    box('Dark green corbel on the exterior portal',0,4.18+i*.134,front+.46,3.65+i*.31,.143,.74+i*.12,
        jade,bevel=.029)
for i in range(19):
    x=(i-9)*.227
    box('Golden glazed caps on entrance roof',x,4.64+.16*(abs(i-9)/9)**6,front+.51,.210,.174,1.10,
        gilt,bevel=.033,layer='near')

# Narrow sunken court, with three repeating gallery tiers on its interior walls.
box('Paved elevated courtyard support',0,court-.38,-.2,40.5,.39,56.0,stone,bevel=.066)
for ix in range(-7,8):
    for iz in range(-10,11):
        if abs(ix)<4 and abs(iz)<4:
            continue
        floor_photo('Photo-set slabs in narrow court',ix*2.56,iz*2.57,court+.017,2.54,2.55,'paving',
                    'Photographed pavestone',layer='near')

for side in range(4):
    angle=side*math.pi/2
    frontage=18.75 if not side%2 else 26.55
    depth=26.10 if not side%2 else 18.45
    count=10 if not side%2 else 14
    pitch=frontage*2/count
    for level in range(3):
        y=court+level*3.83
        panel_box('Plastered masonry backing for the recessed gallery',angle,0,y,depth+1.24,2*frontage,
                  3.79,.38,plaster)
        panel_box('Continuous timber gallery deck',angle,0,y,depth+.52,2*frontage,.24,1.73,red,bevel=.034)
        for j in range(count):
            u=-frontage+(j+.50)*pitch
            panel_box('Red painted gallery pilaster',angle,u-pitch*.5,y+.24,depth+.67,.177,3.31,.28,
                      red,bevel=.027)
            photograph('Gold and red shutters along the court gallery',angle,u-pitch*.365,u+pitch*.365,
                       y+.62,y+3.22,depth+1.036,'lattice',lattice)
            panel_box('Dark timber between two photographed shutters',angle,u,y+.64,depth+1.078,.08,2.54,.066,
                      red,layer='near')
            photograph('Painted gold-and-green gallery fascia',angle,u-pitch*.497,u+pitch*.497,
                       y+3.42,y+3.68,depth-.371,'frieze','Green and gold balcony painting')
            panel_box('Gallery fascia backing',angle,u,y+3.39,depth-.22,pitch,.38,.28,red,bevel=.024)
    panel_box('Walkable paved ring on the roof of the galleries',angle,0,rim-.32,
              (depth+(half_d if not side%2 else half_w)-.45)/2,
              2*(half_w-.64 if not side%2 else 26.1),.36,
              (half_d if not side%2 else half_w)-depth-.41,cap,bevel=.044)

# Central hall façade, recessed lattice and stiles seen behind two deep balconies.
for level in range(3):
    y=court+.45+level*4.40
    for side in range(4):
        angle=side*math.pi/2
        width,depth=(9.85,9.52) if not side%2 else (9.52,9.85)
        count=7 if not side%2 else 5
        pitch=width*2/count
        for i in range(count+1):
            u=-width+i*pitch
            x,_,z=frame_point(angle,u,y,depth+.80)
            if not level:
                ring('Round stone shoe under a gallery post',cap,[(y-.45,.249),(y-.33,.243),(y+.026,.194)],
                     x=x,z=z,sectors=14,cap=True)
            ring('Red timber gallery column',post,[(y,.165),(y+.18,.184),(y+4.16,.151)],x=x,z=z,sectors=16,cap=True)
            if i==count:
                continue
            u+=pitch*.5
            d=depth-.72
            gate=side==0 and level==0 and abs(i-3)<=1
            if gate:
                for s in (-1,1):
                    panel_box('Solid wood side of a recessed doorway',angle,u+s*.337*pitch,y,d-.12,pitch*.313,
                              3.98,.41,red,bevel=.030)
                panel_box('Door head frame',angle,u,y+3.34,d-.08,pitch,.63,.48,red,bevel=.028)
                panel_box('Shadowed solid wall behind entrance',angle,u,y,d-2.16,pitch+.22,3.38,.41,dark)
            else:
                panel_box('Solid timber behind the photographed doors',angle,u,y,d-.17,pitch+.044,3.98,.36,
                          red,bevel=.021)
                photograph('Gold-lined shutters across the main hall',angle,u-pitch*.40,u+pitch*.40,
                           y+.48,y+3.51,d+.029,'lattice',lattice)
                for s in (-1,1):
                    panel_box('Gold outline and timber door edge',angle,u+s*pitch*.403,y+.39,d+.077,.065,
                              3.25,.09,gilt,bevel=.013,layer='near')
            if level<2:
                outer_fascia=10.755 if not side%2 else 11.05
                panel_box('Dark timber carrying the balcony edge',angle,u,y+3.93,outer_fascia-.176,pitch+.032,.48,.36,
                          red,bevel=.027)
                photograph('Gold and green apron below the balcony',angle,u-pitch*.49,u+pitch*.49,
                           y+4.01,y+4.37,outer_fascia+.018,'frieze','Green and gold balcony painting')
                if not side%2:
                    floor_photo('Rectified photo of the coffered ceiling',u if side==0 else -u,
                                (depth-.04)*(1 if side==0 else -1),y+3.98,pitch,1.82,'coffer','Real coffer ceiling')
            else:
                panel_box('Upper blue beam below the copper roof',angle,u,y+3.86,depth+.72,pitch,
                          .49,.52,blue,bevel=.026)
                photograph('Original turquoise beam panel under high eaves',angle,u-pitch*.48,u+pitch*.48,
                           y+3.92,y+4.29,depth+.992,'beam',paint)
            for k in (-1,0,1):
                v=u+k*pitch*.33
                for f in range(3):
                    panel_box('Successive dougong shoulders',angle,v,y+3.68+f*.175,depth+.70+f*.12,
                              .21+f*.085,.16,.30+f*.12,jade if f%2 else blue,
                              bevel=.022,layer='near')
                if level:
                    panel_box('Balcony stone spindle',angle,v,y+.22,depth+.95,.09,.64,.11,cap,
                              bevel=.022,layer='near')
            if level:
                panel_box('Lower timber toe rail on the balcony',angle,u,y+.177,depth+.95,pitch+.015,.092,.15,red)
                panel_box('Wooden balcony rail with gilt rim',angle,u,y+.84,depth+.95,pitch+.015,.139,.171,
                          gilt,bevel=.022)
    box('Solid platform floor and opaque ceiling below its cornice',0,y+4.08,0,22.01,.29,21.43,
        'Dark painted soffit',bevel=.022)
    for i in range(4):
        z=10.07+i*.36
        if not level:
            box('Shallow court step to the timber hall',0,court+.028,z,9.85,.422-i*.09,.42,cap,bevel=.025)
roof(0,0,31.93,12.2,11.65,7.66,7.38,2.45,'Aged gilt copper',scale_rows=True)
box('Dark painted recess below the upper gilt roof',0,33.95,0,15.24,1.37,14.65,blue,bevel=.079)
for side in range(4):
    angle=side*math.pi/2
    depth=7.37 if not side%2 else 7.66
    for j in range(6):
        u=(j-2.5)*2.38
        photograph('Frieze between the two gilt roofs',angle,u-1.10,u+1.10,34.11,35.13,
                   depth+.028,'beam',paint)
roof(0,0,35.24,9.03,8.79,.63,.59,4.72,'Light gilt copper',scale_rows=True)

ring('Broad gilded lotus seat on the roof',gilt,[(39.54,1.04),(39.80,1.09),(39.98,.88),
     (40.21,.72),(40.37,.77),(40.50,.51)],sectors=40,cap=True)
ring('Stacked vessel at the central gold apex',bronze,[(40.46,.51),(40.72,.51),(41.01,.33),
     (41.34,.39),(41.62,.29),(41.96,.39),(42.12,.24),(42.53,.13),(42.74,.038)],sectors=36,cap=True)


def dragon(sx,sz,t):
    # Profiled curl, feet and an upright head on the surviving roof hips.
    x=sx*(9.03-8.40*t)
    z=sz*(8.79-8.20*t)
    y=35.24+4.72*(.32*t+.68*t*t)+.68*(1-t)**2+.21
    points=[]
    for j in range(13):
        q=j/12
        points.append((x-sx*.81*(q-.3)+sz*.11*math.sin(4*q),
                       y+.23+.55*math.sin(q*math.pi)+.235*math.sin(q*math.tau),
                       z-sz*.72*(q-.3)-sx*.07*math.sin(q*math.pi)))
    vertices=[]
    for j,(X,Y,Z) in enumerate(points):
        r=.035+.115*math.sin(math.pi*j/14)**.64
        vertices.extend((X+sz*r*math.cos(a),Y+r*math.sin(a),Z-sx*r*math.cos(a))
                        for a in (i*math.tau/8 for i in range(8)))
    faces=[(j*8+i,j*8+(i+1)%8,(j+1)*8+(i+1)%8,(j+1)*8+i)
           for j in range(len(points)-1) for i in range(8)]
    n=(len(points)-1)*8
    faces.extend((tuple(range(7,-1,-1)),tuple(range(n,n+8))))
    mesh('Modeled curled dragon body',vertices,faces,gilt,layer='near',solid=True)
    for q in (.30,.56,.71):
        X,Y,Z=points[round(q*12)]
        box('Leg of hip dragon ornament',X,Y-.26,Z,.127,.31,.32,gilt,angle=sx*sz*.63,
            bevel=.032,layer='near')
    X,Y,Z=points[-1]
    ring('High crest and head of ridge dragon',gilt,[(Y-.03,.114),(Y+.09,.155),(Y+.19,.096),
         (Y+.28,.077),(Y+.38,.029)],x=X,z=Z,sectors=10,cap=True,layer='near')


for sx in (-1,1):
    for sz in (-1,1):
        for t in (.22,.48):
            dragon(sx,sz,t)


def corner_pavilion(x,z):
    box('Pale stone floor of terrace corner pavilion',x,rim-.01,z,7.27,.32,6.58,cap,bevel=.066)
    y=rim+.30
    for sx in (-1,1):
        for sz in (-1,1):
            X,Z=x+sx*2.64,z+sz*2.26
            ring('Lacquer column of corner lookout pavilion',post,[(y,.182),(y+.23,.201),
                 (y+3.87,.161)],x=X,z=Z,sectors=16,cap=True)
        box('Side lintel of open roof pavilion',x+sx*2.67,y+3.60,z,.39,.36,5.07,red,bevel=.027)
    for sz in (-1,1):
        box('Front lintel of open roof pavilion',x,y+3.60,z+sz*2.31,5.70,.36,.33,red,bevel=.026)
        box('Vermilion low railing of terrace pavilion',x,y+.69,z+sz*2.31,5.26,.18,.20,red,bevel=.022)
        for j in range(8):
            box('Wooden rail spindle in corner pavilion',x+(j-3.5)*.59,y+.09,z+sz*2.31,.10,.64,.105,
                red,layer='near',bevel=.019)
    box('Dark soffit joining the lookout eaves',x,y+3.78,z,6.0,.20,5.22,
        'Dark painted soffit',bevel=.024)
    roof(x,z,y+3.88,3.94,3.43,1.76,.19,1.70,'Dark grey roof tiles')
    box('Dark ridgeline on green-grey tiles',x,y+5.49,z,3.82,.24,.45,jade,bevel=.055)


for sign in (-1,1):
    for z in (-27.28,27.28):
        corner_pavilion(sign*17.24,z)

# Low masonry sill in front of the terrace, textured in a broader apron band.
# The floor follows the actual south-side ground height while the court stays level.
box('Shallow stone apron below the red terrace',0,-7.04,36.47,52.70,.46,10.13,stone,bevel=.069)
for i in range(-7,8):
    floor_photo('Real ragstone on the entrance apron',i*3.35,36.43,-6.567,3.31,9.95,'paving',
                'Photographed pavestone',layer='near')

# Face geometry is authored in local metres and oriented with the temple axis.
for obj in scene.objects:
    obj.rotation_euler.z=math.radians(3)
encode_runtime(args.runtime,Path(__file__).name,layers,finishes,position_scale=650)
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
            view.region_3d.view_location=(0,0,20)
            view.region_3d.view_rotation=Vector((.44,-.88,-.39)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=115
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'须弥福寿之庙_妙高庄严殿与大红台.blend'))
export_glb(scene,args.output/'须弥福寿之庙_妙高庄严殿与大红台.glb',export_extras=True)
