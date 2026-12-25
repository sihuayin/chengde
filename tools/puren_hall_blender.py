"""Build Chengde Puren Temple's main hall and gate in Blender."""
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
parser.add_argument('--output', type=Path, default=ROOT/'build/blender-puren')
parser.add_argument('--runtime', type=Path, default=ROOT/'src/buildings/models/purenHallMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True, exist_ok=True)
regions = json.loads((ROOT/'src/buildings/purenPhotoRegions.json').read_text())
provenance = json.loads((ROOT/'docs/v448/puren-photo-provenance.json').read_text())
sources=provenance['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['Photo credits'] = '\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    provenance['atlasLicense']+' · '+provenance['atlasLicenseUrl'],
])
image = bpy.data.images.load(str(ROOT/'src/buildings/purenPhoto.webp'))
image.pack()
layers = {}
for layer, name in (
    ('near', 'Glazed tiles, rafters and stone details'),
    ('shared', 'Daxiong Hall and the axial courtyards'),
    ('far', 'Glazed roofs at distance'),
):
    layers[layer] = bpy.data.collections.new(name)
    scene.collection.children.link(layers[layer])
materials, finishes = {}, {}
for name, kind, rgb, roughness in (
    ('Glazed roof tile from photograph','purenPhoto',0xeee6cc,.51),
    ('Photographed beam colour','purenPhoto',0xffffff,.74),
    ('Original stone plaque','purenPhoto',0xffffff,.8),
    ('Carved stone from the front gate','purenPhoto',0xffffff,.9),
    ('Golden scrollwork on gable','purenPhoto',0xfff3e3,.71),
    ('Weathered photo grey tile','purenPhoto',0xe6ddd0,.81),
    ('Local lattice finish','purenPhoto',0xfff5eb,.8),
    ('Dressed photographed stone','purenPhoto',0xf5eee2,.91),
    ('Weathered brick of the court','purenPhoto',0xf7f3e8,.89),
    ('Real plaster grain','purenPhoto',0xfbf2ea,.92),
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
):
    material = bpy.data.materials.new(name)
    material.diffuse_color = tuple((((rgb >> shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = material.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    if kind=='purenPhoto':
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
rng=random.Random(1774)


def roof(cx,cz,eave,w,d,ridge,rise,*,detail=True,grey=False):
    """Build a continuous shell, with individual glaze rolls inside the near draw range."""
    top=.38
    crest='Grey brick backing' if grey else gilt
    for side in range(4):
        angle=side*math.pi/2
        end_type=bool(side%2)
        def point(u,t,lift=0):
            # The front/back roof meets the triangular gable above the short side hip.
            s=min(1,t/top)
            shortened=w+(ridge-w)*s
            narrow=d*(1-t)
            if end_type:
                x,z=shortened,narrow*u
            else:
                x,z=shortened*u,narrow
            y=eave+rise*(.37*t+.63*t*t)+min(w*.10,.66)*u**8*(1-t)**3*(1-s*.61)+lift
            if end_type:
                return cx+x*(1 if side==1 else -1),y,cz+z*(-1 if side==1 else 1)
            return cx+x*(1 if side==0 else -1),y,cz+z*(1 if side==0 else -1)
        extent=top if end_type else 1
        bands=((0,extent,'grey' if grey else 'tile'),)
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
            finish={'tile':'Glazed roof tile from photograph','grey':'Weathered photo grey tile'}[key]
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
        mesh('Glazed front lip under barrel tiles',vertices,[(i,i+1,i+22,i+21) for i in range(20)],crest)
        cuts=round(2*(d if end_type else w)/(.42 if detail else .74))
        for i in range(cuts):
            u=(i+.50)*2/cuts-1
            x,y,z=point(u,0)
            box('Rounded tile end and drip edge',x,y-.109,z,.185,.155,.135,crest,
                angle=angle,bevel=.028,layer='near')
            x,y,z=point(u,.08)
            box('Short dark rafter exposed below tiles',x,y-.27,z,.109,.132,.56,green if i%2 else blue,
                angle=angle,layer='near')
        if end_type:
            sx=1 if side==1 else -1
            y0=eave+rise*(.37*top+.63*top*top)+.075
            y1=eave+rise-.06
            verts=[(cx+sx*ridge,y,cz+z) for z,y in ((-d*(1-top),y0),(d*(1-top),y0),(0,y1))]
            mesh('Recessed grey hipped-gable wall',verts,[(0,1,2) if sx>0 else (2,1,0)],'Grey brick backing' if grey else 'Golden scrollwork on gable',
                 uv=None if grey else [atlas_point('gable',a,b) for a,b in ((.07,.08),(.94,.08),(.49,.91))])
            for sign in (-1,1):
                for j in range(14):
                    q=j/13
                    box('Pale raked trim at hipped gable',cx+sx*ridge,y0+(y1-y0)*q-.055,
                        cz+sign*d*(1-top)*(1-q),.16,.165,.36,stone if grey else gilt,
                        bevel=.023,layer='near')
        if not end_type:
            for sign in (-1,1):
                count=11
                for j in range(count):
                    x,y,z=point(sign,j/count,.108)
                    box('Weathered ridge tile on the corner hip',x,y,z,.223,.191,.249,crest,bevel=.02,layer='near')
                x,y,z=point(sign,0)
                ring('Terminal figure on the upturned roof',crest,[(y-.02,.085),(y+.075,.126),(y+.24,.085),
                     (y+.37,.028)],x=x,z=z,sectors=10,cap=True)
    box('Moulded long ridge following the building axis',cx,eave+rise-.025,cz,2*ridge+.34,.26,.36,crest,
        bevel=.048)
    for side in (-1,1):
        ring('Weathered zoomorphic ridge end',crest,[(eave+rise,.145),(eave+rise+.19,.168),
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



site_x,site_z=917,-1219
axis=math.radians(6.47)
c,s=math.cos(axis),math.sin(axis)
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


def terrain_paving(x,z,w,d):
    points=[(x+u*w/2,z+v*d/2) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))]
    mesh('Dressed paving laid against the terrain',[(u,ground(u,v)+.081,v) for u,v in points],[(0,1,2,3)],
         'Weathered brick of the court',uv=[atlas_point('paving',u,v) for u,v in ((0,0),(1,0),(1,1),(0,1))])


def main_plinth(cx,cz,floor,w,d):
    box('Dressed stone mass below timber feet',cx,floor-2.73,cz,w,2.52,d,stone,bevel=.088)
    box('Square edge to the plinth',cx,floor-.24,cz,w+.16,.24,d+.14,coping,bevel=.049)
    for side in range(4):
        r=side*math.pi/2
        half,depth=(w/2,d/2) if not side%2 else (d/2,w/2)
        across=cx*math.cos(r)-cz*math.sin(r)
        z=cx*math.sin(r)+cz*math.cos(r)+depth
        count=math.ceil(half*.6)
        for j in range(count):
            lo=across+(2*j/count-1)*half
            hi=lo+2*half/count
            photograph('Pale aged sandstone on the exposed plinth',r,lo+.019,hi-.02,floor-1.42,
                       floor-.26,z+.016,'stone','Dressed photographed stone')


def hall(cx,cz,floor,w,d,bays,*,main=False):
    main_plinth(cx,cz,floor,w+2.26,d+2.18)
    h=5.75 if main else 3.55
    eaves=floor+h
    for side in range(4):
        r=side*math.pi/2
        half,depth=(w/2,d/2) if not side%2 else (d/2,w/2)
        across=cx*math.cos(r)-cz*math.sin(r)
        center_depth=cx*math.sin(r)+cz*math.cos(r)
        n=bays if not side%2 else 3
        pitch=2*half/n
        facade=center_depth+depth-.71
        for i in range(n+1):
            u=across-half+i*pitch
            X,_,Z=frame_point(r,u,floor,center_depth+depth+.26)
            ring('Stone shoe under a polychrome column',coping,[(floor,.282),(floor+.08,.295),
                 (floor+.21,.219)],x=X,z=Z,sectors=14,cap=True)
            ring('Tapered vermilion timber post',post,[(floor+.185,.192),(floor+.38,.204),
                 (eaves-.57,.171)],x=X,z=Z,sectors=18,cap=True)
            if i==n:
                continue
            u+=pitch*.5
            le=eaves-.97
            if main and side==0 and i==n//2:
                for s in (-1,1):
                    panel_box('Timber jamb of the central doorway',r,u+s*pitch*.37,floor,facade,
                              pitch*.263,h-.86,.57,red,bevel=.024)
                panel_box('Red transom above the recessed entrance',r,u,floor+3.51,facade,pitch,
                          h-4.48,.57,red)
                panel_box('Near-black rear of the central entrance',r,u,floor,facade-2.58,pitch,
                          3.57,.26,dark)
            else:
                panel_box('Supporting opaque wall behind the shutter openings',r,u,floor,facade-.16,pitch+.041,
                          h-.94,.44,wall,bevel=.028)
                photograph('Dull vermilion baseboard below the timber grid',r,u-pitch*.48,u+pitch*.48,
                           floor+.09,floor+.76,facade+.074,'plaster','Real plaster grain')
                if side==0:
                    for k in (-1,0,1):
                        v=u+k*pitch*.24
                        photograph('Inset lattice shaded by the front portico',r,v-pitch*.11,v+pitch*.11,
                                   floor+.77,le-.36,facade+.077,'lattice','Local lattice finish')
                        panel_box('Slender sash of the door grid',r,v-pitch*.12,floor+.68,facade+.11,
                                  .068,le-floor-.94,.128,red,bevel=.013,layer='near')
                    for level in (floor+.70,le-.34):
                        panel_box('Projecting top or bottom wooden rail',r,u,level,facade+.11,pitch*.77,
                                  .124,.18,red,bevel=.022)
                else:
                    photograph('Real site plaster on the side wall',r,u-pitch*.47,u+pitch*.47,
                               floor+.78,le,facade+.074,'plaster','Real plaster grain')
            panel_box('Blue-green beam above the paired doors',r,u,eaves-.929,center_depth+depth+.278,
                      pitch+.046,.59,.295,blue,bevel=.022)
            photograph('Original temple polychrome cropped to the beam',r,u-pitch*.479,u+pitch*.479,
                       eaves-.902,eaves-.375,center_depth+depth+.436,'beam',paint)
            for k in (-1,0,1):
                for j in range(3):
                    panel_box('Tier of a shaped dougong bracket',r,u+k*pitch*.33,eaves-.58+j*.133,
                          center_depth+depth+.31+j*.129,.23+j*.067,.128,.31+j*.105,
                          green if j%2 else blue,bevel=.018,layer='near')
    box('Continuous soffit below the roof body',cx,eaves-.35,cz,w+1.01,.28,d+1.14,
        'Dark soffit boards',bevel=.028)
    roof(cx,cz,eaves,w*.5+1.82,d*.5+1.43,w*.31,4.24 if main else 2.55,grey=not main,detail=main)
    low=ground(cx,cz+d*.5+3.84)+.055
    if low<floor-.14:
        stairs(cx,cz+d*.5+4.0,low,floor,w*.33,2.92,count=9 if main else 5)


hall(0,0,1.67,24.45,16.25,5,main=True)
for wx,wz,w,d,n in ((919,-1168,21.0,10.8,5),(913,-1265,22.30,12.2,5)):
    x,z=local(wx,wz)
    hall(x,z,ground(x,z)+.91,w,d,n)

# Introductory central gate with a full-depth arch and two shallower blind bays.
gx,gz=local(922,-1125)
base=ground(gx,gz)+.41
gw,gd=7.19,2.69
top=base+4.14
gatefront=gz+gd
box('Shallow wide masonry podium of the entrance gate',gx,base-1.15,gz,14.59,1.13,5.48,stone,bevel=.112)
arches=((-4.10,.83,base+1.32),(0,1.14,base+1.73),(4.10,.83,base+1.32))
edges=[-gw]
for x,r,_ in arches:
    edges.extend((x-r,x+r))
edges.append(gw)
for a,b in zip(edges[::2],edges[1::2]):
    x=gx+(a+b)*.5
    box('Continuous pier between the curved stone openings',x,base,gz,b-a,top-base,gd*2,wall,bevel=.039)
    photograph('Original red plaster on the gate pier',0,gx+a+.018,gx+b-.018,base+.66,top-.048,gatefront+.015,
               'plaster','Real plaster grain')
    photograph('Weathered stone at the foot of the walls',0,gx+a+.018,gx+b-.018,base+.023,base+.65,gatefront+.029,
               'stone','Dressed photographed stone')
for x,r,spring in arches:
    full=x==0
    back=gz-gd if full else gatefront-.73
    x+=gx
    for j in range(24):
        a,b=(math.pi*k/24 for k in (j,j+1))
        (X,Y),(U,V)=[(x+r*math.cos(t),spring+r*math.sin(t)) for t in (a,b)]
        points=[(u,v,z) for z in (back,gatefront) for u,v in ((X,Y),(U,V),(U,top),(X,top))]
        mesh('Solid plaster enclosing the west and east stone vaults',points,[(0,3,2,1),(4,5,6,7),(0,1,5,4),
             (1,2,6,5),(2,3,7,6),(3,0,4,7)],wall,solid=True)
        points=[(x+q*math.cos(t),spring+q*math.sin(t),gatefront+.051)
                for q,t in ((r,a),(r,b),(r+.30,b),(r+.30,a))]
        u,v=j/24,(j+1)/24
        mesh('Photo-mapped carved stone on the flat arch face',points,[(3,2,1,0)],'Carved stone from the front gate',
             uv=[atlas_point('relief',k,l) for k,l in ((u,.13),(v,.13),(v,.88),(u,.88))])
    for s in (-1,1):
        box('Carved stone reveals under the spring of the arch',x+s*(r+.154),base,gatefront-.028,.309,
            spring-base,.267,coping,bevel=.022)
    if full:
        box('Recessed paired lacquer door behind the central arch',x,base,gatefront-1.42,2*r-.046,
            spring+r-base-.05,.18,red,bevel=.019)
        box('Vertical seam between the two original door leaves',x,base,gatefront-1.315,.046,
            spring+r-base-.10,.024,dark)
        for s in (-1,1):
            ring('Dark metal door ring on square hardware',gilt,[(base+1.15,.051),(base+1.27,.061)],
                 x=x+s*.11,z=gatefront-1.29,sectors=12,cap=True)
    else:
        box('Blind red inset in side niche',x,base-0.04,back-.12,2*r+.24,spring+r-base+.19,.25,dark,
            bevel=.018)
box('Stone tablet set in the masonry over the central gate',gx,base+3.15,gatefront+.061,
    2.93,.773,.142,coping,bevel=.050)
photograph('Inscribed historic stone plaque from the Puren Temple gate',0,gx-1.385,gx+1.385,base+3.199,base+3.879,
           gatefront+.143,'plaque','Original stone plaque')
box('Deep painted lintel under the gate roof',gx,top-.04,gz,14.79,.57,5.62,blue,bevel=.034)
for j in range(4):
    u=gx+(j-1.5)*3.52
    photograph('Restored and faded blue and green painted gate architrave',0,u-1.749,u+1.749,top+.018,top+.484,
               gz+2.831,'beam',paint)
roof(gx,gz,top+.61,8.10,4.10,5.52,2.82,grey=True)
stairs(gx,gz+3.96,ground(gx,gz+4.05)-.04,base,2.92,1.16,count=3)

# A low red wall encloses the temple grounds without covering the marked historical buildings.
for side in (-1,1):
    x=gx+side*24.2
    for i in range(22):
        z=gz-3.55-i*7.36
        y=ground(x,z)
        box('Red courtyard enclosure section',x,y-.38,z,.68,2.55,7.40,wall,bevel=.046)
        box('Dark wall coping with a weathered edge',x,y+2.12,z,.97,.148,7.43,'Grey brick backing',bevel=.026)
    for j in range(4):
        X=gx+side*(9.99+j*4.21)
        y=ground(X,gz)
        box('Low wall extending out from the gate',X,y-.39,gz,4.23,2.51,.69,wall,bevel=.045)
        box('Weathered grey coping by the gate',X,y+2.085,gz,4.23,.16,.98,'Grey brick backing',bevel=.026)
for j in range(12):
    x=gx+(j-5.5)*4.02
    z=-73.8
    if abs(x)<2.65:
        continue
    y=ground(x,z)
    box('Extant sections of northern boundary masonry',x,y-.37,z,4.07,2.32,.71,wall,bevel=.045)
    box('Grey cap on the remnant rear wall',x,y+1.93,z,4.11,.18,.89,'Grey brick backing',bevel=.029)

# The temple's secondary buildings and low path stay below the principal ridge.
for wx,wz in ((897,-1155),(940,-1157),(894,-1193),(938,-1191)):
    x,z=local(wx,wz)
    floor=ground(x,z)+.51
    box('Rubble foot of a side hall',x,floor-.75,z,9.1,.75,12.62,stone,bevel=.06)
    box('Red walls of an inward-facing side hall',x,floor,z,8.73,2.54,12.14,wall,bevel=.052)
    face=math.pi*.5*(1 if x<0 else -1)
    d=x*math.sin(face)+z*math.cos(face)+4.37
    u=x*math.cos(face)-z*math.sin(face)
    for i in (-1,0,1):
        photograph('Inset timber panels of a courtyard side hall',face,u+i*3.69-.77,u+i*3.69+.77,
                   floor+.48,floor+2.35,d+.016,'lattice','Local lattice finish')
    # A roof with the ridge parallel to the longer dimension, built in local space.
    roof(x,z,floor+2.48,5.07,6.47,2.78,2.21,grey=True,detail=False)

for start,end in ((-38.4,-11.0),(11.66,44.14),(58.88,gz-4.12)):
    n=math.ceil((end-start)/2.55)
    step=(end-start)/n
    for j in range(n):
        z=start+(j+.5)*step
        for x in (-.99,.99):
            terrain_paving(x,z,1.96,step-.027)
for v in (23.2,74.2):
    for i in range(-7,8):
        terrain_paving(i*2.32,v,2.298,2.22)

for obj in scene.objects:
    obj.rotation_euler.z=axis
encode_runtime(args.runtime,Path(__file__).name,layers,finishes,position_scale=320)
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
            view.region_3d.view_location=(0,-19,3)
            view.region_3d.view_rotation=Vector((.35,-.92,-.41)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=139
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'溥仁寺_大雄宝殿与山门.blend'))
export_glb(scene,args.output/'溥仁寺_大雄宝殿与山门.glb',export_extras=True)
