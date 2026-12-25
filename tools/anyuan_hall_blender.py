"""Build Anyuan Temple's Pudu Hall and its courtyard galleries in Blender."""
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
parser.add_argument('--output', type=Path, default=ROOT/'build/blender-anyuan')
parser.add_argument('--runtime', type=Path, default=ROOT/'src/buildings/models/anyuanHallMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True, exist_ok=True)
regions = json.loads((ROOT/'src/buildings/anyuanPhotoRegions.json').read_text())
sources = json.loads((ROOT/'docs/v448/anyuan-photo-provenance.json').read_text())['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['Photo credits'] = '\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    'Adapted photo atlas licensed under CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/',
])
image = bpy.data.images.load(str(ROOT/'src/buildings/anyuanPhoto.webp'))
image.pack()
layers = {}
for layer, name in (
    ('near', 'Glazed tiles, rafters and stone details'),
    ('shared', 'Pudu Hall and courtyard buildings'),
    ('far', 'Glazed roofs at distance'),
):
    layers[layer] = bpy.data.collections.new(name)
    scene.collection.children.link(layers[layer])
materials, finishes = {}, {}
for name, kind, rgb, roughness, metal in (
    ('Photo black glazed tiles','anyuanPhoto',0xf7faf5,.48,0),
    ('Photo green glazed tiles','anyuanPhoto',0xf6fff4,.44,0),
    ('Photo lattice','anyuanPhoto',0xffffff,.77,0),
    ('Photo painted scrollwork','anyuanPhoto',0xffffff,.74,0),
    ('Photo stone blocks','anyuanPhoto',0xf2e8dc,.88,0),
    ('Photo cinnabar plaster','anyuanPhoto',0xfff6ee,.91,0),
    ('Photo chisel relief','anyuanPhoto',0xfcf5e5,.91,0),
    ('Photo ochre gable lattice','anyuanPhoto',0xfff4df,.79,0),
    ('Photo raised plaque','anyuanPhoto',0xffffff,.74,0),
    ('Photo paved terrace','anyuanPhoto',0xfff6e9,.89,0),
    ('Pale-grey stone foundation','dressedFoundation',0xb5ac99,.91,0),
    ('Stone railing and sill','stoneCoping',0xb6aa90,.89,0),
    ('Faded vermilion masonry','paintedBracket',0x995244,.89,0),
    ('Timber frame and sash','paintedBracket',0x855047,.75,0),
    ('Vermilion lacquered post','paintedPost',0x9a5446,.63,0),
    ('Recess shadowed wood','nanmu',0x372921,.86,0),
    ('Blue eave timber','paintedBracket',0x365567,.76,0),
    ('Green eave timber','paintedBracket',0x435d52,.77,0),
    ('Charcoal underside','nanmu',0x454035,.86,0),
    ('Green glaze ridge and edge','paintedBracket',0x577547,.49,0),
    ('Glazed gold trim','stoneCoping',0xb18751,.57,0),
):
    material = bpy.data.materials.new(name)
    material.diffuse_color = tuple((((rgb >> shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = material.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    if kind=='anyuanPhoto':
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




stone='Pale-grey stone foundation'
cap='Stone railing and sill'
red='Timber frame and sash'
wall='Faded vermilion masonry'
post='Vermilion lacquered post'
dark='Recess shadowed wood'
blue='Blue eave timber'
green='Green eave timber'
roof_black='Photo black glazed tiles'
roof_green='Photo green glazed tiles'
hyp='Green glaze ridge and edge'
paint='Photo painted scrollwork'
lattice='Photo lattice'
rng=random.Random(1764)
origin_x,origin_z=1072,-2551
rotation=math.radians(-56.7)
cosine,sine=math.cos(rotation),math.sin(rotation)
terrain=array('h',(ROOT/'assets/graded.bin').read_bytes())
if sys.byteorder!='little':
    terrain.byteswap()


def elevation(x,z):
    u=x/16+384
    v=z/16+384
    i,j=int(u),int(v)
    dx,dz=u-i,v-j
    k=i+j*769
    if dx+dz<=1:
        return .1*(terrain[k]*(1-dx-dz)+terrain[k+1]*dx+terrain[k+769]*dz)
    return .1*(terrain[k+770]*(dx+dz-1)+terrain[k+769]*(1-dx)+terrain[k+1]*(1-dz))


site_ground=elevation(origin_x,origin_z)


def ground_at(x,z):
    return elevation(origin_x+x*cosine+z*sine,origin_z-x*sine+z*cosine)-site_ground


def roof(x,z,y,w,d,top_w,top_d,rise,*,green_all=False,detailed=True,gable=False):
    """Hipped roof with a glazed green perimeter and separate black barrel rolls."""
    for side in range(4):
        angle=side*math.pi*.5
        half,depth=(w,d) if side%2==0 else (d,w)
        ridge,inner=(top_w,top_d) if side%2==0 else (top_d,top_w)
        def point(u,t,lift=0):
            progress=min(1,t/.41) if gable and side%2 else t
            if gable and not side%2:
                bend=min(t/.41,1)
                span=half+(ridge-half)*bend
            else:
                span=half+(ridge-half)*t
            inset=u*span
            section_y=y+rise*(.39*t+.61*t*t)+min(.77,w*.14)*u**8*(1-t)**2
            section_depth=depth+(inner-depth)*progress
            xx,yy,zz=frame_point(angle,inset,section_y+lift,section_depth)
            return xx+x,yy,zz+z

        end=.41 if gable and side%2 else 1
        bands=((0,end,'green'),) if green_all else ((0,.16,'green'),(.16,end,'black'))
        for lower,upper,key in bands:
            material=roof_green if key=='green' else roof_black
            rows=3 if upper<1 else 9
            cols=24 if detailed else 16
            vertices,coords,faces=[],[],[]
            for j in range(rows+1):
                for i in range(cols+1):
                    u,t=i/cols*2-1,lower+(upper-lower)*j/rows
                    vertices.append(point(u,t))
                    coords.append(atlas_point(key,.10+.8*i/cols,.09+.82*j/rows))
            for j in range(rows):
                for i in range(cols):
                    k=j*(cols+1)+i
                    faces.append((k,k+1,k+cols+2,k+cols+1))
            mesh('Continuous glazed roof surface',vertices,faces,material,uv=coords)
        under=[point(i/9-1,t,h) for t,h in ((0,-.14),(.39,-.29)) for i in range(19)]
        mesh('Dark lining under the eaves',under,[(i+19,i+20,i+1,i) for i in range(18)],'Charcoal underside')
        edge=[point(i/11-1,0,h) for h in (-.23,-.02) for i in range(23)]
        mesh('Green drip edge at the eaves',edge,[(i,i+1,i+24,i+23) for i in range(22)],hyp)
        count=round(2*half/.35)
        if detailed:
            for lo,hi,key in bands:
                material=roof_green if key=='green' else roof_black
                steps=max(2,round(math.hypot(depth-inner,rise)*(hi-lo)/.71))
                vertices,uv,faces=[],[],[]
                for j in range(count):
                    u=(j+.5)*2/count-1
                    shade=rng.uniform(.15,.84)
                    for k in range(steps):
                        a=len(vertices)
                        for t,lip in ((lo+(hi-lo)*k/steps,1.14),(lo+(hi-lo)*(k+1)/steps,.85)):
                            for q,lift in ((-.52,.034),(0,.105),(.52,.034)):
                                vertices.append(point(u+q/count,t,lip*lift))
                                uv.append(atlas_point(key,shade+q*.049,.24+.49*t))
                        faces.extend(((a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)))
                mesh('Glazed barrel rolls in overlapping courses',vertices,faces,material,uv=uv,layer='near')
        for j in range(count if detailed else count//2):
            n=count if detailed else count//2
            u=(j+.50)*2/n-1
            xx,yy,zz=point(u,0)
            box('Amber-brown tile end above the green eave',xx,yy-.13,zz,.143,.166,.126,'Glazed gold trim',angle=angle,bevel=.036,layer='near')
            xx,yy,zz=point(u,.09)
            box('Short exposed rafter',xx,yy-.29,zz,.098,.115,.56,green if j%2 else blue,
                angle=angle,layer='near')
        if gable and side%2:
            front_y=y+rise*(.39*end+.61*end**2)
            edge=(half+(ridge-half)*end)
            verts=[(x+X,Y,z+Z) for X,Y,Z in (frame_point(angle,u,h,inner+.028)
                   for u,h in ((-edge,front_y+.038),(edge,front_y+.038),(0,y+rise-.043)))]
            mesh('Patterned ochre triangular gable',verts,[(0,1,2)],'Photo ochre gable lattice',
                 uv=[atlas_point('gable',a,b) for a,b in ((.06,.1),(.92,.1),(.52,.93))])
            for sign in (-1,1):
                for j in range(12):
                    t=j/11
                    xx,yy,zz=frame_point(angle,(half+(ridge-half)*end)*(1-t)*sign,
                        front_y+(rise+y-front_y)*t,inner)
                    box('Ochre moulding along the gable bargeboard',x+xx,yy+.04,z+zz,.28,.23,.30,
                        'Glazed gold trim',angle=angle,layer='near',bevel=.029)
        if side%2==0:
            for sign in (-1,1):
                for j in range(11):
                    xx,yy,zz=point(sign,j/11,.095)
                    box('Hip-ridge glazed section',xx,yy,zz,.26,.194,.26,hyp,bevel=.04,
                        layer='near',angle=angle)
                xx,yy,zz=point(sign,0)
                ring('Glazed ridge animal crest',hyp,[(yy+.04,.119),(yy+.15,.156),(yy+.25,.108),
                     (yy+.37,.061)],x=xx,z=zz,sectors=9,cap=True)
    box('Raised green ridge line',x,y+rise-.02,z,2*top_w+.42,.21,2*top_d+.28,hyp,bevel=.066)
    for sign in (-1,1):
        ring('Curled terminal on the ridge',hyp,[(y+rise+.035,.235),(y+rise+.16,.224),
             (y+rise+.35,.152),(y+rise+.50,.067)],x=x+sign*(top_w+.04),z=z,sectors=14,cap=True)


def paving(x,z,y,w,d,key='paving'):
    points=[(x+a*w/2,z+b*d/2) for a,b in ((-1,1),(1,1),(1,-1),(-1,-1))]
    vertices=[(u,ground_at(u,v)+y,v) for u,v in points]
    mesh('Photographed court paving',vertices,[(0,1,2,3)],'Photo paved terrace',
         uv=[atlas_point(key,u,v) for u,v in ((0,0),(1,0),(1,1),(0,1))],layer='near')


def steps(x,z,y0,y1,w,length):
    number=max(4,round((y1-y0)/.175))
    tread=length/number
    for j in range(number):
        y=y0+(y1-y0)*(j+1)/number
        d=z-j*tread
        box('Stone tread',x,y0-.29,d,w,y-y0+.29,tread+.043,cap,bevel=.027)
        for sx in (-1,1):
            box('Stone stair side',x+sx*(w/2+.11),y0-.29,d,.25,y-y0+.43,tread+.041,stone,bevel=.023)

# The hall is grounded on its own low terrace. The south arches are open
# through the entire thickness of the front wall, with dark inner thresholds.
base=1.04
wall_half,wall_depth=13.1,11.25
belt=7.03
spring=base+1.77
arches=((-3.56,1.04),(0,1.17),(3.56,1.04))
box('Chamfered lowest plinth just above the garden',0,-2.42,0,27.78,3.15,23.97,stone,bevel=.14)
box('Sandstone edge at the top of the platform',0,.70,0,27.36,.31,23.55,cap,bevel=.057)
for x,r in arches:
    steps(x,14.17,-.09,base,2*r+.43,2.53)
# Full wall above the arches and on the other facades.
box('Solid upper volume behind the stone waist',0,belt+.99,0,25.71,3.21,22.04,wall,bevel=.12)
box('Unbroken rear and flanks of the lower red masonry',0,base,-1.78,25.98,belt-base+.97,
    18.92,wall,bevel=.13)
wall_inside=7.88
slices=[(-wall_half,arches[0][0]-arches[0][1])]
for (x,r),(X,R) in zip(arches,arches[1:]):
    slices.append((x+r,X-R))
slices.append((arches[-1][0]+arches[-1][1],wall_half))


def stone_band(angle,start,end,depth,lo,hi,key,material,cells):
    for j in range(cells):
        a=start+(end-start)*j/cells
        b=start+(end-start)*(j+1)/cells
        photograph('Hand-placed photo masonry band',angle,a,b,lo,hi,depth,key,material)


def front_wall(start,end,lo,hi):
    box('Solid wall between the deep entrance openings',(start+end)/2,lo,(wall_depth+wall_inside)/2,
        end-start,hi-lo,wall_depth-wall_inside,wall)
    stone_band(0,start,end,wall_depth+.008,lo,hi,'red','Photo cinnabar plaster',max(1,round((end-start)/4.65)))


for lo,hi in slices:
    front_wall(lo,hi,base,belt+.99)
front_wall(-wall_half,wall_half,base+3.0,belt+.99)
for x,r in arches:
    for j in range(20):
        a,b=(math.pi*k/20 for k in (j,j+1))
        profile=[(x+r*math.cos(t),spring+r*math.sin(t)) for t in (a,b)]
        (X,Y),(Z,W)=profile
        vertices=[(u,v,d) for d in (wall_inside,wall_depth) for u,v in ((X,Y),(Z,W),(Z,base+3.04),(X,base+3.04))]
        mesh('Deep masonry vault above actual arched entry',vertices,
             [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],wall,solid=True)
        red_points=[(u,v,wall_depth+.014) for u,v in ((X,Y),(Z,W),(Z,base+3.04),(X,base+3.04))]
        mesh('Red plaster continuing through the arch spandrel',red_points,[(3,2,1,0)],'Photo cinnabar plaster',
             uv=[atlas_point('red',u,v) for u,v in ((.32,.22),(.59,.22),(.59,.79),(.32,.79))])
        rs=r+.35
        points=[(x+d*math.cos(t),spring+d*math.sin(t),wall_depth+.047)
                for d,t in ((r,a),(r,b),(rs,b),(rs,a))]
        mesh('Photographed relief on carved stone voussoirs',points,[(3,2,1,0)],'Photo chisel relief',
             uv=[atlas_point('relief',u,v) for u,v in ((j/20,.05),((j+1)/20,.05),((j+1)/20,.94),(j/20,.94))])
        for q in (.24,.82):
            t=a+(b-a)*q
            X,Y=x+(r+.30)*math.cos(t),spring+(r+.30)*math.sin(t)
            box('Subtle rounded chiselwork on the arch',X,Y-.05,wall_depth+.046,.054,.10,.071,cap,
                layer='near',bevel=.019)
    for sx in (-1,1):
        box('Individual dressed arch jamb',x+sx*(r+.174),base,wall_depth+.014,.348,spring-base,.20,stone,
            bevel=.033)
        box('Recessed inner jamb stone',x+sx*(r+.09),base,wall_depth-.65,.171,spring-base,1.10,cap,
            bevel=.027)
    box('Paved dark threshold below the vault',x,base-.020,9.39,2*r,.044,3.81,cap,bevel=.012)
    box('Opaque back wall at depth behind the arch',x,base,7.75,2*r+1,3.03,.17,dark)

# Horizontal sandstone bands, red panels and small lattice windows.
for side in range(4):
    angle=side*math.pi/2
    width,depth=(wall_half,wall_depth) if not side%2 else (wall_depth,wall_half)
    stone_band(angle,-width+.02,width-.02,depth+.025,belt,belt+.962,'ashlar','Photo stone blocks',5)
    panel_box('Weathered projecting sill below the stone belt',angle,0,belt-.17,depth+.050,2*width+.14,.176,.285,cap,
              bevel=.040)
    if side:
        stone_band(angle,-width+.018,width-.018,depth+.033,base+.05,belt-.19,'red','Photo cinnabar plaster',5)
    stone_band(angle,-width+.10,width-.10,depth+.017,belt+.962,11.08,'red','Photo cinnabar plaster',5)
    for lo,hi in ([(base+.39,base+1.06)] if side else [])+[(belt+1.43,belt+2.55)]:
        n=9 if not side%2 else 7
        for j in range(n):
            u=((j+.5)/n*2-1)*width*.937
            panel_box('Fine timber surround of red-wall window',angle,u,lo-.054,depth+.04,.58,hi-lo+.108,.127,red,
                      bevel=.022)
            photograph('Small ornamental lattice in red wall',angle,u-.223,u+.223,lo,hi,depth+.113,
                       'lattice',lattice)
    if side:
        stone_band(angle,-width+.052,width-.052,depth+.063,base-.17,base+.51,'ashlar','Photo stone blocks',6)
    else:
        for lo,hi in slices:
            stone_band(0,lo,hi,depth+.075,base-.15,base+.71,'ashlar','Photo stone blocks',1)
    for j in range(7):
        u=-width+(j+.5)*width*2/7
        panel_box('Girdling blue and green beam below first eave',angle,u,11.12,depth+.018,width*2/7,.48,.418,blue,
                  bevel=.018)
        photograph('Raked polychrome beam above the base wall',angle,u-width*.13,u+width*.13,
                   11.15,11.58,depth+.240,'beam',paint)

roof(0,0,12.43,15.12,13.18,10.52,8.34,2.15)


def window_level(y,h,w,d,bays):
    box('Opaque red timber frame behind the upper windows',0,y,0,w-.20,h,d-.22,wall,bevel=.09)
    for side in range(4):
        angle=side*math.pi*.5
        half,depth=(w*.5,d*.5) if side%2==0 else (d*.5,w*.5)
        count=bays if not side%2 else bays-2
        span=2*half/count
        for j in range(count):
            u=-half+(j+.5)*span
            for f in (-.47,.47):
                panel_box('Tall red pilaster in the continuous window band',angle,u+f*span,y,depth+.014,
                          .141,h-.34,.186,red,bevel=.022)
            for k in range(3):
                x=u+(k-1)*span*.266
                photograph('Gold-edged original lattice insert',angle,x-span*.124,x+span*.124,
                           y+.50,y+h-.74,depth+.049,'lattice',lattice)
                panel_box('Lattice frame upright at the edge',angle,x-span*.128,y+.40,depth+.085,
                          .051,h-1.04,.068,'Glazed gold trim',bevel=.011,layer='near')
            for f in (.39,h-.76):
                panel_box('Painted sill or lintel over upper lattice',angle,u,y+f,depth+.062,
                          span*.88,.078,.113,red,bevel=.015)
            panel_box('Green and blue beam substrate below each eave',angle,u,y+h-.50,depth+.027,
                      span+.03,.44,.24,blue,bevel=.021)
            photograph('Real polychrome architrave framed by beams',angle,u-span*.47,u+span*.47,
                       y+h-.467,y+h-.118,depth+.155,'beam',paint)
            for k in (-1,0,1):
                for i in range(3):
                    panel_box('Successive projecting shoulders of dougong',angle,u+k*span*.315,
                              y+h-.14+i*.104,depth+.134+i*.115,.12+i*.051,.122,.36+i*.12,
                              blue if i%2 else green,bevel=.018,layer='near')
    box('Opaque ceiling to avoid lit tile backs under the eave',0,y+h-.079,0,w+.48,.19,d+.45,
        'Charcoal underside',bevel=.027)


window_level(14.00,3.91,23.08,19.71,9)
roof(0,0,18.02,13.11,11.69,9.22,7.82,1.89)
window_level(19.18,2.99,20.11,17.16,9)
box('Deep timber tablet mount',0,20.17,8.77,1.20,1.49,.242,red,bevel=.050)
photograph('Original blue and gold Pudu Hall tablet',0,-.542,.542,20.21,21.61,8.916,
           'plaque','Photo raised plaque')
roof(0,0,22.31,11.53,10.15,5.73,.15,5.19,gable=True)
ring('Stacked dark glazed ornament at the middle of the crest',hyp,[(27.46,.36),(27.59,.36),
     (27.77,.25),(27.88,.28),(28.03,.17),(28.14,.23),(28.31,.091),(28.44,.045)],
     sectors=16,cap=True)
for obj in scene.objects:
    obj.location.z=.47

# A low walk closes all four sides of the inner court. Its front opening
# continues the large outer entry axis. Paving is set around the hall and gate.
yard_y=.43
yard_center=8.8
yard_half_x,yard_half_z=23.9,26.65
for i in range(-1,2):
    for j in range(-8,9):
        z=yard_center+j*3.11
        x=i*1.89
        if abs(z)<12.15:
            continue
        paving(x,z,.058,1.86,3.08)
for side in (-1,1):
    for j in range(-8,9):
        paving(side*19.26,yard_center+j*3.11,.058,2.08,3.08)
    for j in range(11):
        paving(side*(3.4+j*1.76),15.85,.061,1.73,2.17)
    box('Low continuous enclosing red wall under the cloister',side*(yard_half_x-.85),yard_y-1.47,yard_center,
        1.70,4.17,2*yard_half_z-.35,wall,bevel=.067)
    roof(side*(yard_half_x-.85),yard_center,yard_y+2.68,1.21,yard_half_z,.08,yard_half_z-.83,.72,
         detailed=False)
    for k in range(13):
        z=yard_center+(k-6)*3.93
        ring('Vermilion columns inside the side enclosure',post,[(yard_y+.16,.120),(yard_y+2.47,.104)],
             x=side*(yard_half_x-2.15),z=z,sectors=12,cap=True)
    middle=(yard_half_x+3.62)*.5
    width=yard_half_x-3.62
    box('Low outer wall to each side of the entrance',side*middle,yard_y-.83,35.03,width,3.52,1.66,
        wall,bevel=.053)
    roof(side*middle,35.03,yard_y+2.63,width*.5+.11,1.15,width*.5-.41,.057,.68,detailed=False)
box('Low continuous wall across the back of the inner court',0,yard_y-1.83,-17.60,2*yard_half_x,4.53,1.76,
    wall,bevel=.063)
roof(0,-17.60,yard_y+2.64,yard_half_x,.99,yard_half_x-.57,.08,.68,detailed=False)


def gateway(z,ground,width=13.25):
    radius=.84
    spring=ground+1.91
    y=ground+.18
    depth=2.51
    width_half=width*.5
    for a,b in ((-width_half,-3.13-radius),(-3.13+radius,-radius),(radius,3.13-radius),
                (3.13+radius,width_half)):
        box('Solid red pillar of the low triple arch gate',(a+b)/2,y,z,b-a,2.90,depth,wall,bevel=.044)
    box('Solid horizontal entrance beam above the three arches',0,spring+radius,z,width,4.17-(spring+radius-ground),
        depth,wall,bevel=.035)
    for x in (-3.13,0,3.13):
        for j in range(16):
            a,b=(math.pi*i/16 for i in (j,j+1))
            outline=[(x+r*math.cos(t),spring+r*math.sin(t)) for r,t in
                     ((radius,a),(radius,b),(radius+.23,b),(radius+.23,a))]
            vertices=[(xx,yy,zz) for zz in (z-depth*.5,z+depth*.5+.055) for xx,yy in outline]
            mesh('Dressed stone arch of an open gateway',vertices,[(0,1,2,3),(4,5,6,7),(0,4,5,1),
                 (1,5,6,2),(2,6,7,3),(3,7,4,0)],cap,solid=True)
        for side in (-1,1):
            box('Pale stone arch nib and jamb',x+side*(radius+.105),y,z+.06,.25,spring-y,depth+.08,stone,bevel=.021)
    box('Grey threshold through the gateway',0,ground,z,width+.21,.18,depth+1.65,cap,bevel=.045)
    roof(0,z,ground+4.12,width_half+.62,2.06,width_half-.62,.075,1.55,detailed=False)


gateway(35.06,ground_at(0,35.06)-.10,13.2)
gateway(61.1,ground_at(0,61.1)-.06,15.45)
for j in range(8):
    z=37.3+j*3.19
    paving(0,z,.057,3.85,3.15)

for obj in scene.objects:
    obj.rotation_euler.z=rotation
encode_runtime(args.runtime,Path(__file__).name,layers,finishes,position_scale=470)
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
            view.region_3d.view_location=(-12,-5,11)
            view.region_3d.view_rotation=Vector((.91,.41,-.35)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=104
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'安远庙_普度殿与内院.blend'))
export_glb(scene,args.output/'安远庙_普度殿与内院.glb',export_extras=True)
