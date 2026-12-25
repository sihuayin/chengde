"""Rebuild the Great Red Terrace and Wanfaguiyi Hall in Blender.

blender -b -t 4 --python-exit-code 1 --python tools/putuo_terrace_blender.py
"""
import argparse
import json
import math
from pathlib import Path
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from resort_eaves import drips
from blender_building_export import encode_runtime, export_glb

ROOT = Path(__file__).resolve().parents[1]
REGIONS = json.loads((ROOT/'src/buildings/putuoPhotoRegions.json').read_text())
parser = argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-putuo')
parser.add_argument('--runtime',type=Path,default=ROOT/'src/buildings/models/putuoTerraceMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
provenance = json.loads((ROOT/'docs/v448/putuo-photo-provenance.json').read_text())
credits = [
    'Photo textures cropped, rectified and colour-adjusted from the sources below.',
    *(f"{item['author']} / {item['license']} / {item['url']}" for item in provenance['sources'].values()),
    'https://creativecommons.org/publicdomain/zero/1.0/',
    'https://creativecommons.org/licenses/by/2.0/',
]
scene['Photo credits'] = '\n'.join(credits)
layers = {}
for key,title in (
    ('near','Copper shingles, cut stone and latticework'),
    ('shared','Red Terrace, inner galleries and halls'),
    ('far','Simplified gilded roofs'),
):
    layers[key] = bpy.data.collections.new(title)
    scene.collection.children.link(layers[key])
materials, surface = {}, {}
image = bpy.data.images.load(str(ROOT/'src/buildings/putuoPhoto.webp'))
image.pack()
for name,kind,rgb,rough,metal in (
    ('Photo lacquer and artwork','putuoPhoto',0xffffff,.74,0),
    ('Photo red plaster','putuoPhoto',0xffffff,.88,0),
    ('Photo pale stone','putuoPhoto',0xf2eddf,.85,0),
    ('Photo gilt copper','putuoPhoto',0xfff0ce,.54,.56),
    ('Photo weathered copper','putuoPhoto',0xe8ddcd,.76,.24),
    ('Oxide-red lime plaster','paintedBracket',0x9e493d,.88,0),
    ('Deeper red parapet','paintedBracket',0x803e32,.88,0),
    ('Weathered stone','dressedFoundation',0xa99a85,.91,0),
    ('Pale blind panel','stoneCoping',0xe1d8c7,.87,0),
    ('Cream window surround','stoneCoping',0xc8baa5,.85,0),
    ('Shadowed window infill','nanmu',0x4f3634,.89,0),
    ('Red window trim','paintedPost',0x88473a,.76,0),
    ('Red-lacquer columns','paintedPost',0x9f5341,.59,0),
    ('Aged dark red lacquer','paintedBracket',0x6a382e,.73,0),
    ('Verdigris bracket paint','paintedBracket',0x3c665e,.73,0),
    ('Bluish moulding','paintedBracket',0x335f6e,.71,0),
    ('Recessed timber interior','nanmu',0x49352e,.83,0),
    ('Dark eave lining','beamX',0x634942,.82,0),
    ('Grey tiles on side pavilion','historicTile',0x696d65,.83,0),
    ('Gold ridge metal','stoneCoping',0xb18342,.61,.48),
    ('Dark goldwork','stoneCoping',0x936d3c,.67,.44),
    ('Yellow cap tiles','stoneCoping',0xc39252,.66,.34),
):
    m = bpy.data.materials.new(name)
    m.diffuse_color = tuple((((rgb>>bit)&255)/255)**2.2 for bit in (16,8,0))+(1,)
    m.use_nodes = True
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = m.diffuse_color
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    if kind=='putuoPhoto':
        tex = m.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = image
        m.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
        m.node_tree.nodes.active = tex
    materials[name] = m
    surface[name] = kind,rgb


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


def face(axis, side, across, y, depth):
    return (side*depth,y,across) if axis else (across,y,side*depth)


def face_box(name, axis, side, u, y, depth, w, h, d, finish, **options):
    x,y,z = face(axis,side,u,y,depth)
    return block(name,x,y,z,d if axis else w,h,w if axis else d,finish,**options)


def photo(name, points, label, finish, *, reverse=False, turn=False, **options):
    x,y,w,h = REGIONS[label]
    uv = [(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
    if turn:
        uv = uv[2:]+uv[:2]
    return mesh(name,points,[(3,2,1,0) if reverse else (0,1,2,3)],finish,uv=uv,closed=False,**options)


def photographed_face(name,axis,side,a,b,lo,hi,d,label,finish,**options):
    return photo(name,[face(axis,side,u,y,d) for u,y in ((a,lo),(b,lo),(b,hi),(a,hi))],
                 label,finish,reverse=side==(1 if axis else -1),**options)


# The existing centre and platform height are retained. The rim tapers
# toward the upper floor and encloses the stepped gallery courtyard.
def outside(axis, y):
    return (38.1 if axis==0 else 47.15) - .050*y


def bay_half(axis,y):
    return outside(1-axis,y)


for axis in (0,1):
    for side in (-1,1):
        for row in range(6):
            lo,hi = row*5.67,(row+1)*5.67
            count = 10 if not axis else 8
            for col in range(count):
                a,b = 2*col/count-1,2*(col+1)/count-1
                points = [face(axis,side,f*bay_half(axis,y),y,outside(axis,y)) for f,y in ((a,lo),(b,lo),(b,hi),(a,hi))]
                photo('Continuous sloping crimson elevation',points,'plaster','Photo red plaster',
                      reverse=side==(1 if axis else -1),turn=(row+col+axis)%2)
        span=bay_half(axis,24)*2
        inside=29.75 if axis else 23.60
        depth=(outside(axis,24)+inside)/2
        face_box('Massive masonry behind exterior',axis,side,0,-.21,depth,span,.51+24,
                 outside(axis,33)-inside,'Oxide-red lime plaster')
        face_box('Interior masonry backing',axis,-side,0,24,-inside,bay_half(axis,33)*2,12.69,.34,'Deeper red parapet')
        face_box('Grey ledge under terrace niches',axis,side,0,33.91,outside(axis,34),span-1.15,
                 .29,.61,'Cream window surround',bevel=.036)
        face_box('Temple red parapet',axis,side,0,34.12,outside(axis,34)-.18,span-1.32,2.28,.69,
                 'Deeper red parapet',bevel=.023)
        face_box('Coping along terrace edge',axis,side,0,36.4,outside(axis,34)-.18,span-1.05,.29,.91,
                 'Cream window surround',bevel=.051)
        for i in range(30 if axis==0 else 24):
            n=30 if axis==0 else 24
            u=(i+.5)/n*(span-2)-(span-2)/2
            d=outside(axis,34)+.208
            face_box('Small stone ledge beneath niche',axis,side,u,34.25,d,1.69,.198,.285,
                     'Cream window surround',bevel=.021)
            photographed_face('Original shallow arched glazed niche',axis,side,u-.66,u+.66,34.43,36.06,d-.017,
                              'niche','Photo lacquer and artwork')
            for y in (34.76,35.07,35.37):
                dy=(y-34.76)*.3
                face_box('Stepped niche reveal',axis,side,u-.72+dy,y,d+.021,.10,.34,.203,
                         'Yellow cap tiles',layer='near')
                face_box('Stepped niche reveal',axis,side,u+.72-dy,y,d+.021,.10,.34,.203,
                         'Yellow cap tiles',layer='near')
        for row in range(6):
            y=1.69+row*5.38
            count=17 if axis==0 else 13
            for j in range(count):
                if axis==0 and side==1 and j==count//2:
                    continue
                u=(j-(count-1)/2)*5.22
                d=outside(axis,y)
                blind=(j+row+(side>0))%2==0 or row<3
                if blind:
                    # The pale blind openings are trapezoidal, with no invented glazing.
                    verts=[face(axis,side,u+x,y+h,d+k) for k in (-.07,.063)
                           for x,h in ((-.81,0),(.81,0),(.61,1.47),(-.61,1.47))]
                    loft('Pale trapezoid blind opening',[verts[:4],verts[4:]],'Pale blind panel',bevel=.028)
                    face_box('Small sill shade',axis,side,u,y-.13,d+.044,1.82,.13,.28,'Cream window surround')
                else:
                    face_box('Dark closed timber recess',axis,side,u,y+.127,d+.024,1.014,1.16,.093,
                             'Shadowed window infill')
                    for f in (-1,1):
                        face_box('Splayed window jamb',axis,side,u+f*.555,y+.036,d+.082,.158,1.395,.163,
                                 'Red window trim',bevel=.023)
                    for h in (.024,1.357):
                        face_box('Recessed timber lintel',axis,side,u,y+h,d+.088,1.221,.133,.178,
                                 'Red window trim',bevel=.020)
                    for k in (-1,0,1):
                        face_box('Dark vertical grille',axis,side,u+k*.237,y+.225,d+.09,.030,.92,.070,
                                 'Dark eave lining',layer='near')

# Central decorative axis follows the stack of coloured glazed surrounds.
for level in range(6):
    y=1.6+level*5.40
    z=outside(0,y)+.11
    block('Set-back central relief ground',0,y,z,3.62,3.33,.31,'Aged dark red lacquer',bevel=.053)
    photographed_face('Photographed centre glazed ornament',0,1,-1.22,1.22,y+.30,y+2.93,z+.161,
                      'niche','Photo lacquer and artwork')
    for x in (-1.48,1.48):
        block('Teal surround pier',x,y+.18,z+.12,.32,2.84,.36,'Verdigris bracket paint',bevel=.041)
    block('Colour glazed relief sill',0,y+.12,z+.24,3.28,.24,.54,'Yellow cap tiles',bevel=.021)
    beam('Glazed cover lip above relief',[(-1.99,y+3.10,z),(0,y+2.97,z),(1.99,y+3.10,z)],.70,.27,
         'Verdigris bracket paint',bevel=.066)
    for k in range(-7,8):
        x=k*.244
        block('Glazed cover tile ends',x,y+2.98+.105*(abs(k)/7)**3,z+.33,
              .220,.18,.19,'Verdigris bracket paint',bevel=.037,layer='near')

# Courtyard floor and three storeys of open colonnaded galleries.
block('Court supporting terrace',0,23.62,0,59.8,.85,47.7,'Weathered stone',bevel=.032)
for i in range(-12,13):
    for j in range(-10,11):
        x,z=i*2.33,j*2.12
        points=[(x+a,24.491,z+b) for a,b in ((-1.148,1.048),(1.148,1.048),(1.148,-1.048),(-1.148,-1.048))]
        photo('Individual paved courtyard slab',points,'stone','Photo pale stone',turn=(i+j)%2,layer='near')
for level in (24.50,28.45,32.38):
    for axis in (0,1):
        half=28.8 if axis==0 else 23.48
        fore=19.50 if axis==0 else 26.25
        behind=23.85 if axis==0 else 29.78
        for side in (-1,1):
            face_box('Open gallery walkway',axis,side,0,level,(fore+behind)/2,half*2,.34,
                     behind-fore+.36,'Weathered stone',bevel=.037)
            face_box('Painted gallery frieze',axis,side,0,level+3.474,fore,half*2,.31,.64,
                     'Verdigris bracket paint',bevel=.018)
            face_box('Lacquer panel between galleries',axis,side,0,level+.021,fore,half*2,.24,.45,
                     'Aged dark red lacquer')
            posts = 12 if axis==0 else 10
            for j in range(posts+1):
                u=half*(j/posts*2-1)
                x,y,z=face(axis,side,u,level,fore)
                cylinder('Stone gallery column shoes',x,z,[(y+.18,.305),(y+.25,.308),(y+.34,.259)],'Cream window surround',12)
                cylinder('Open gallery red columns',x,z,[(y+.32,.223),(y+.42,.228),(y+3.54,.192)],
                         'Red-lacquer columns',16,smooth=True)
                if j==posts:
                    continue
                r=u+2*half/posts
                photographed_face('Photo border on inner gallery',axis,-side,u+.194,r-.194,level+3.464,level+3.791,
                                  -fore+.329,'frieze','Photo lacquer and artwork')
                if level>26:
                    face_box('Red balcony handrail',axis,side,(u+r)/2,level+1.206,fore-.086,r-u-.16,.12,.187,
                             'Red-lacquer columns',bevel=.021)
                    face_box('Low painted balcony apron',axis,side,(u+r)/2,level+.394,fore-.071,r-u-.2,.245,.113,
                             'Bluish moulding',bevel=.013)
                    for f in (.20,.40,.60,.80):
                        face_box('Stone gallery baluster',axis,side,u+(r-u)*f,level+.566,fore-.085,.10,.654,.119,
                                 'Pale blind panel',bevel=.015,layer='near')
for axis in (0,1):
    inner = 29.78 if axis else 23.85
    rim = 43.34 if axis else 34.70
    half = 23.87 if axis else 43.34
    for side in (-1,1):
        face_box('Upper terrace paving behind gallery',axis,side,0,36.05,(inner+rim)/2,2*half,.49,
                 rim-inner+.04,'Weathered stone',bevel=.024)
        face_box('Red dwarf wall along inner terrace',axis,side,0,36.45,inner-.33,2*half if axis else 59.12,
                 .55,.39,'Deeper red parapet',bevel=.024)
        face_box('Glazed crown along inner terrace',axis,side,0,36.98,inner-.33,2*half if axis else 59.12,
                 .15,.53,'Yellow cap tiles',bevel=.031)

rng = random.Random(450)


def roof(cx,cz,eave,w,d,inner_w,inner_d,rise,finish,patch,scales):
    # A concave corner rises off the straight eave. Both roof meshes
    # have identical boundaries. Near copper surfaces add lap geometry.
    def p(u,v,t):
        return (cx+u*(w+(inner_w-w)*t),eave+rise*(.32*t+.68*t*t)+.46*(u*v)**6*(1-t)**2,
                cz+v*(d+(inner_d-d)*t))
    for axis in (0,1):
        for side in (-1,1):
            point=lambda u,t:p(side,u,t) if axis else p(u,side,t)
            outward=(1 if axis else -1)==side
            course_count=max(5,round(math.dist(point(0,0),point(0,1))/.385))
            count=2*math.ceil((d if axis else w)/.49)
            pts,uv,faces=[],[],[]
            cols,rows=18,10
            if patch:
                u0,v0,uw,vh=REGIONS[patch]
            for j in range(rows+1):
                for i in range(cols+1):
                    q,t=i/cols,j/rows
                    pts.append(point(q*2-1,t))
                    uv.append((u0+uw*q,v0+vh*t) if patch else (q*count,t*course_count))
            for j in range(rows):
                for i in range(cols):
                    a=j*(cols+1)+i
                    f=(a,a+1,a+cols+2,a+cols+1)
                    faces.append(tuple(reversed(f)) if outward else f)
            mesh('Continuous roof shell',pts,faces,finish,uv=uv,closed=False,layer='shared')
            if scales:
                lap_u,lap_v,lap_w,lap_h=REGIONS[patch+'Lap']
                points,coords,faces=[],[],[]
                for row in range(course_count):
                    t0,t1=row/course_count,(row+1.16)/course_count
                    t1=min(1,t1)
                    for col in range(count+(row%2)):
                        a=max(-1,(col-.5*(row%2))*2/count-1)
                        b=min(1,(col+1-.5*(row%2))*2/count-1)
                        if b-a<.003:
                            continue
                        mid=(a+b)/2
                        outline=[(a,t0+.31/course_count),(a+.160*(b-a),t0+.073/course_count),
                                 (mid,t0),(b-.160*(b-a),t0+.073/course_count),
                                 (b,t0+.31/course_count),(b,t1),(a,t1)]
                        start=len(points)
                        patch_sample=rng.random()
                        tone_sample=rng.random()
                        for q,t in outline:
                            x,y,z=point(q,t)
                            slope=min(1,(t1-t)*course_count)
                            points.append((x,y+.068+.053*slope,z))
                            coords.append((lap_u+lap_w*(.18+.64*patch_sample+.013*(q-mid)),
                                           lap_v+lap_h*(.25+.47*tone_sample+.065*slope)))
                        order=tuple(range(start,start+len(outline)))
                        faces.append(tuple(reversed(order)) if outward else order)
                mesh('Overlapping scalloped copper shingles',points,faces,finish,uv=coords,layer='near',closed=False)
            rim=[point(j/10-1,0) for j in range(21)]
            beam('Dark fascia under gilded lip',[(x,y-.144,z) for x,y,z in rim],.241,.169,'Aged dark red lacquer',bevel=.015)
            if scales:
                drips(mesh,point,count,axis,side,'Gold ridge metal',.124,1.21,metal=True)
            beam('Copper drip rail',[(x,y-.018,z) for x,y,z in rim],.205,.108,'Gold ridge metal',bevel=.021)
            inset=[(x,y-.17,z) for x,y,z in (point(j/10-1,.25) for j in range(21))]
            bottom=[(x,y-.175,z) for x,y,z in rim]+inset
            fs=[(j,j+1,j+22,j+21) for j in range(20)]
            if not outward:
                fs=[tuple(reversed(f)) for f in fs]
            mesh('Continuous dark painted soffit',bottom,fs,'Dark eave lining',closed=False)
            for j in range(count):
                u=2*(j+.5)/count-1
                a,b=point(u,0),point(u,.24)
                beam('Sawn end of exposed rafter',[(a[0],a[1]-.215,a[2]),(b[0],b[1]-.256,b[2])],
                     .097,.126,'Verdigris bracket paint',layer='near')
                x,y,z=a
                if axis:
                    block('Small gilded drip pendant',x+side*.05,y-.127,z,.133,.175,.124,'Gold ridge metal',
                          bevel=.022,layer='near')
                else:
                    block('Small gilded drip pendant',x,y-.127,z+side*.05,.124,.175,.133,'Gold ridge metal',
                          bevel=.022,layer='near')
    for sx in (-1,1):
        for sz in (-1,1):
            ridge=[p(sx,sz,i/16) for i in range(17)]
            for lift,width,height in ((.072,.43,.235),(.194,.23,.183)):
                beam('Rounded copper hip rib',[(x,y+lift,z) for x,y,z in ridge],width,height,
                     'Dark goldwork' if lift<.1 else 'Gold ridge metal',bevel=.032)
            for j in range(5):
                x,y,z=p(sx,sz,.055+.055*j)
                cylinder('Small gilded ridge figure',x,z,[(y+.202,.125),(y+.294,.153),(y+.445,.109),
                         (y+.542,.053)],'Gold ridge metal',8,layer='near')
            x,y,z=p(sx,sz,0)
            cylinder('Bell below copper ridge',x,z,[(y-.555,.158),(y-.479,.133),(y-.327,.070),(y-.286,.03)],
                     'Dark goldwork',10,layer='near')


# The main hall has a grey, worn lower skirt and a steep gold upper roof.
base=24.50
block('Stone podium under Wanfaguiyi Hall',0,base-.044,0,34.8,.54,26.45,'Weathered stone',bevel=.073)
block('Central solid hall core',0,base+.49,0,28.8,10.00,19.4,'Recessed timber interior',bevel=.068)
block('Continuous painted ceiling behind exposed rafters',0,base+10.28,0,34.74,.21,27.76,
      'Dark eave lining',bevel=.027)
for axis in (0,1):
    for side in (-1,1):
        half=16.05 if not axis else 11.95
        depth=11.95 if not axis else 16.05
        windows=9 if not axis else 7
        for j in range(windows+1):
            u=half*(2*j/windows-1)
            x,y,z=face(axis,side,u,base,depth)
            cylinder('Column shoe on stone podium',x,z,[(y+.49,.41),(y+.55,.415),(y+.65,.36)],'Cream window surround')
            cylinder('Tall lacquered columns of gold hall',x,z,[(y+.64,.319),(y+.78,.325),(y+10.0,.271)],
                     'Red-lacquer columns',24,smooth=True)
            face_box('Stacked painted corbel block',axis,side,u,base+9.55,depth+.015,.845,.315,.60,
                     'Verdigris bracket paint',bevel=.038)
            if j==windows:
                continue
            r=u+2*half/windows
            for y in (base+9.85,base+10.24):
                photographed_face('Photo polychrome main beam',axis,side,u+.26,r-.26,y,y+.335,depth+.307,
                                  'paint','Photo lacquer and artwork')
            panel_width=(r-u-.35)/3
            face_box('Low stone skirt beneath screen',axis,side,(u+r)/2,base+.49,depth-1.48,r-u,.65,.23,
                     'Weathered stone',bevel=.021)
            face_box('Timber backing for screen doors',axis,side,(u+r)/2,base+1.14,depth-1.54,r-u,8.26,.17,
                     'Recessed timber interior')
            for k in range(3):
                edge=u+.18+k*panel_width
                photographed_face('Photo lattice between vertical screen stiles',axis,side,edge+.075,edge+panel_width-.06,
                                  base+2.37,base+8.54,depth-1.435,'lattice','Photo lacquer and artwork')
            for k in range(4):
                face_box('Carved hall screen stile',axis,side,u+.18+k*panel_width,base+1.14,depth-1.36,
                         .138,8.25,.14,'Aged dark red lacquer',bevel=.016,layer='near')
            for y in (base+1.26,base+2.27,base+8.51):
                face_box('Carved horizontal screen rail',axis,side,(u+r)/2,y,depth-1.35,r-u-.16,.15,.14,
                         'Red window trim',bevel=.014,layer='near')
        face_box('Transverse main hall beam',axis,side,0,base+9.39,depth,2*half+.74,1.2,.58,
                 'Aged dark red lacquer',bevel=.033)
        face_box('Short upper hall enclosure',axis,side,0,base+12.08,
                 8.75 if axis==0 else 11.17,2*(11.18 if not axis else 8.77),4.43,.30,'Recessed timber interior')
        for j in range(7):
            span=(22.36 if not axis else 17.54)/7
            u=(j-3)*span
            d=8.75 if axis==0 else 11.17
            for y,h,patch in ((base+15.28,.85,'paint'),(base+13.42,1.53,'lattice'),(base+12.77,.54,'frieze')):
                photographed_face('Recessed upper clerestory panel',axis,side,u-span*.44,u+span*.44,y,y+h,d+.181,
                                  patch,'Photo lacquer and artwork')
            face_box('Teal upper pilaster',axis,side,u-span*.48,base+12.72,d+.209,.253,3.54,.32,
                     'Verdigris bracket paint',bevel=.023)
for j in range(5):
    block('Front steps of main hall',0,base-.031,13.47+j*.42,8.23,.49-j*.094,.441,'Weathered stone',bevel=.023)
roof(0,0,base+10.95,19.25,15.16,11.13,8.76,2.52,'Photo weathered copper','weathered',True)
roof(0,0,base+16.74,14.46,11.91,.64,.58,7.23,'Photo gilt copper','gold',True)
peak=base+23.97
block('Square gilded apex mount',0,peak-.17,0,1.52,.52,1.46,'Dark goldwork',bevel=.118)
cylinder('Finial on high gilded roof',0,0,[(peak+.24,.57),(peak+.47,.61),(peak+.67,.45),(peak+.95,.54),
         (peak+1.07,.615),(peak+1.245,.38),(peak+1.62,.29),(peak+1.69,.32),(peak+1.89,.20),
         (peak+2.02,.26),(peak+2.27,.13),(peak+2.41,.076)],'Gold ridge metal',28,smooth=True)

# Two smaller roof pavilions frame the main hall from the retained red slope.
for side in (-1,1):
    cx,cz=side*31.2,24.4
    block('Stone plinth of terrace roof pavilion',cx,36.58,cz,12.18,.46,10.17,'Weathered stone',bevel=.05)
    block('Red timber upper pavilion',cx,37.02,cz,10.6,4.15,8.79,'Aged dark red lacquer',bevel=.055)
    block('Timber second tier',cx,43.0,cz,7.7,2.22,6.63,'Aged dark red lacquer',bevel=.041)
    for x in (-4.18,-2.08,0,2.08,4.18):
        cylinder('Roof pavilion columns',cx+x,cz+4.53,[(37.08,.17),(37.19,.18),(40.75,.145)],'Red-lacquer columns',12)
    for level,z in ((38.01,cz+4.42),(43.45,cz+3.33)):
        photo('Pavilion red lattice screen',[(cx-3.55,level,z),(cx+3.55,level,z),(cx+3.55,level+2.13,z),(cx-3.55,level+2.13,z)],
              'lattice','Photo lacquer and artwork')
    roof(cx,cz,41.21,6.82,5.95,3.82,3.30,2.29,'Grey tiles on side pavilion',None,False)
    roof(cx,cz,45.57,5.09,4.45,.34,.28,2.57,'Grey tiles on side pavilion',None,False)
    cylinder('Small roof pavilion finial',cx,cz,[(48.09,.37),(48.32,.39),(48.61,.25),(48.77,.31),(49.23,.068)],
             'Gold ridge metal',12)
# The grey edge of the upper walking rim continues around the plateau.
for axis in (0,1):
    for side in (-1,1):
        depth=34.9 if axis==0 else 43.53
        half=43.44 if axis==0 else 34.85
        face_box('Broad parapet walkway',axis,side,0,36.18,depth-.70,2*half,.45,3.28,
                 'Weathered stone',bevel=.032)
        for i in range(15 if axis else 19):
            n=15 if axis else 19
            u=-half+(i+.5)*2*half/n
            face_box('Aged cap tile along parapet',axis,side,u,36.60,depth+.71,2*half/n-.024,.135,.387,
                     'Yellow cap tiles',bevel=.021,layer='near')

encode_runtime(args.runtime,Path(__file__).name,layers,surface,position_scale=550)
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
            view.region_3d.view_location=(0,0,26)
            view.region_3d.view_rotation=Vector((.39,.87,-.38)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=153
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'普陀宗乘之庙_大红台与金殿.blend'))
export_glb(scene,args.output/'普陀宗乘之庙_大红台与金殿.glb',export_extras=True)
