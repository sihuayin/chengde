"""Build Shui Liu Yun Zai from its modern photos and surveyed imagery."""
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

sys.path.insert(0,str(Path(__file__).resolve().parent))
from blender_building_export import encode_runtime, export_glb

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-shuiliu')
parser.add_argument('--runtime',type=Path,default=ROOT/'src/buildings/models/shuiliuPavilionMesh.js')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
regions=json.loads((ROOT/'src/buildings/shuiliuPhotoRegions.json').read_text())
provenance=json.loads((ROOT/'docs/v448/shuiliu-photo-provenance.json').read_text())
sources=provenance['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Photo credits']='\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    provenance['atlasLicense']+' · '+provenance['atlasLicenseUrl'],
])
photo=bpy.data.images.load(str(ROOT/'src/buildings/shuiliuPhoto.webp'))
photo.pack()

layers={}
for key,name in (
    ('near','Near details · barrel tiles, lattice and bracket arms'),
    ('shared','Shared geometry · Open pavilion, stepped wings and entrance approach'),
    ('far','Simplified gray tile ridges'),
):
    layers[key]=bpy.data.collections.new(name)
    scene.collection.children.link(layers[key])

materials,finishes={},{}
for name,kind,color,roughness in (
    ('Weathered photographed grey tile','shuiliuPhoto',0xeeeae0,.78),
    ('Circular tile lips from the real pavilion','shuiliuPhoto',0xf1e9da,.78),
    ('Photo of the original blue and gilt inscription','shuiliuPhoto',0xffffff,.76),
    ('Original three-panel lattice pattern','shuiliuPhoto',0xf2e9cd,.80),
    ('Weathered timber crop from the columns','shuiliuPhoto',0xe6e9df,.80),
    ('Gray brick crop from the side panel','shuiliuPhoto',0xebe9dc,.91),
    ('Faded stone grain from entrance steps','shuiliuPhoto',0xe2ded2,.91),
    ('Small pebble surface at the forecourt','shuiliuPhoto',0xe7e1d4,.94),
    ('Pale flagstone field','shuiliuPhoto',0xeeeade,.90),
    ('Weathered beam from the front frame','shuiliuPhoto',0xe8eddd,.80),
    ('Dark brown gray column','paintedPost',0x776858,.78),
    ('Shade under the early Qing eaves','nanmu',0x37362b,.90),
    ('Gray blue side panel base','grayBrick',0x827f71,.91),
    ('Worn graphite ridge mouldings','stoneCoping',0x807c6d,.83),
    ('Stone base under pavilion','dressedFoundation',0x8f8371,.93),
    ('Pale stone column shoe','stoneCoping',0xa59a83,.89),
    ('Dark faded cinnabar fascia','paintedBracket',0x8d4739,.78),
    ('Slate blue fascia panel','paintedBracket',0x3a5961,.76),
    ('Aged herbal green bracket','paintedBracket',0x4e705b,.77),
    ('Muted ochre detail on timber ends','beamX',0x9f8258,.80),
    ('Dark lattice opening','nanmu',0x34372a,.89),
    ('Weathered pale bamboo edging','beamX',0xa5926e,.90),
):
    material=bpy.data.materials.new(name)
    tint=tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    material.diffuse_color=tint
    material.use_nodes=True
    shader=material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=tint
    shader.inputs['Roughness'].default_value=roughness
    if kind=='shuiliuPhoto':
        node=material.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=photo
        material.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
        material.node_tree.nodes.active=node
    materials[name]=material
    finishes[name]=kind,color

def mesh(name,points,faces,finish,*,layer='shared',uv=None,bevel=0,solid=False):
    data=bpy.data.meshes.new(name)
    data.from_pydata([(x,-z,y) for x,y,z in points],[],faces)
    if solid:
        bm=bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
    data.update()
    obj=bpy.data.objects.new(name,data)
    layers[layer].objects.link(obj)
    data.materials.append(materials[finish])
    if uv is not None:
        coords=data.uv_layers.new().data
        for loop in data.loops:
            coords[loop.index].uv=uv[loop.vertex_index]
    if bevel:
        m=obj.modifiers.new('Worn edges','BEVEL')
        m.width,m.segments=bevel,1
    return obj

def frame(angle,u,y,v):
    c,s=math.cos(angle),math.sin(angle)
    return u*c+v*s,y,v*c-u*s

def box(name,x,y,z,w,h,d,finish,*,angle=0,**options):
    points=[]
    for j in (0,1):
        for v in (-1,1):
            for u in (-1,1):
                X,Y,Z=frame(angle,u*w/2,j*h,v*d/2)
                points.append((x+X,y+Y,z+Z))
    return mesh(name,points,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],
                finish,solid=True,**options)

def panel(name,angle,u,y,v,w,h,d,finish,**options):
    x,y,z=frame(angle,u,y,v)
    return box(name,x,y,z,w,h,d,finish,angle=angle,**options)

def round_post(name,x,z,rings,finish,*,sectors=14,layer='shared'):
    vertices=[(x+r*math.cos(j*math.tau/sectors),y,z+r*math.sin(j*math.tau/sectors))
              for y,r in rings for j in range(sectors)]
    faces=[]
    for i in range(len(rings)-1):
        for j in range(sectors):
            k=(j+1)%sectors
            faces.append((i*sectors+j,i*sectors+k,(i+1)*sectors+k,(i+1)*sectors+j))
    faces.extend((tuple(reversed(range(sectors))),tuple(range(len(vertices)-sectors,len(vertices)))))
    return mesh(name,vertices,faces,finish,solid=True,layer=layer)

def atlas(key,u,v):
    x,y,w,h=regions[key]
    return x+w*u,y+h*v

def picture(name,angle,u0,u1,y0,y1,depth,key,finish,*,uv=None,layer='shared'):
    points=[frame(angle,u,y,depth) for u,y in ((u0,y0),(u1,y0),(u1,y1),(u0,y1))]
    quad=uv or ((0,0),(1,0),(1,1),(0,1))
    return mesh(name,points,[(0,1,2,3)],finish,uv=[atlas(key,u,v) for u,v in quad],layer=layer)

def flag(name,x,z,y,w,d,key,finish,*,layer='shared',variation=0):
    points=[(x+u*w/2,y,z+v*d/2) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))]
    corners=[(0,0),(1,0),(1,1),(0,1)]
    corners=corners[variation:]+corners[:variation]
    return mesh(name,points,[(0,1,2,3)],finish,layer=layer,uv=[atlas(key,u,v) for u,v in corners])

def edge(name,a,b,width,depth,finish,**options):
    dx,dz=b[0]-a[0],b[2]-a[2]
    length=math.hypot(dx,dz)
    ux,uz=dz/length*width/2,-dx/length*width/2
    points=[(x+u*ux,y+v,z+u*uz) for v in (-depth,0) for x,y,z in (a,b) for u in (-1,1)]
    return mesh(name,points,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],
                finish,solid=True,**options)



layout=json.loads((ROOT/'src/buildings/shuiliuLayout.json').read_text())
heading=math.radians(layout['heading'])
floor=layout['floor']
rng=random.Random(1703)
tile='Weathered photographed grey tile'
lip='Circular tile lips from the real pavilion'
ridge='Worn graphite ridge mouldings'
dark='Shade under the early Qing eaves'
red='Dark faded cinnabar fascia'
blue='Slate blue fascia panel'
green='Aged herbal green bracket'
gold='Muted ochre detail on timber ends'
brick='Gray brick crop from the side panel'
post='Dark brown gray column'
wood='Weathered timber crop from the columns'
foot='Pale stone column shoe'
base='Stone base under pavilion'
stone='Faded stone grain from entrance steps'
slab='Pale flagstone field'
pebble='Small pebble surface at the forecourt'


def roof(cx,cz,y,w,d,rise,*,angle=0,hip=.50,ridge_ratio=.39,ridge_cap=True,sections=11,
         spread=.52,sides=(0,1,2,3)):
    """Swept gray tile courses. Local roof coordinates can also describe each stepped wing."""
    ridge_x=w*ridge_ratio
    for side in sides:
        is_end=side>=2
        sign=1 if side%2==0 else -1
        run=hip if is_end else 1

        def plot(u,t,lift=0):
            X=w+(ridge_x-w)*min(t/hip,1)
            Z=d*(1-t)
            a,b=(sign*X,-sign*Z*u) if is_end else (sign*X*u,sign*Z)
            h=y+rise*(.39*t+.61*t*t)+spread*abs(u)**8*(1-t)**3+lift
            x,_,z=frame(angle,a,0,b)
            return cx+x,h,cz+z

        n=max(10,round((d if is_end else w)*2/.282))
        cols,rows=24,12
        pts=[plot(2*i/cols-1,run*j/rows) for j in range(rows+1) for i in range(cols+1)]
        uv=[atlas('tile',.12+.74*i/cols,.12+.76*j/rows) for j in range(rows+1) for i in range(cols+1)]
        faces=[]
        for j in range(rows):
            for i in range(cols):
                k=j*(cols+1)+i
                faces.append((k,k+1,k+cols+2,k+cols+1))
        mesh('Swept clay roof bed between the barrel tiles',pts,faces,tile,uv=uv)
        for layer,rows,cols in (('near',sections,4),('far',4,3)):
            points,uv,faces=[],[],[]
            for i in range(n):
                u=(i+.5)*2/n-1
                shade=rng.uniform(.24,.75)
                root=len(points)
                for j in range(rows+1):
                    t=run*j/rows
                    for k in range(cols):
                        q=2*k/(cols-1)-1
                        points.append(plot(u+.64*q/n,t,.014+.119*math.sqrt(max(0,1-q*q))))
                        uv.append(atlas('tile',shade+.013*q,.32+.47*t))
                for j in range(rows):
                    for k in range(cols-1):
                        a=root+j*cols+k
                        faces.append((a,a+1,a+cols+1,a+cols))
            mesh('Photographic clay grain over barrel tile relief',points,faces,tile,layer=layer,uv=uv)
        facing=angle+(sign*math.pi/2 if is_end else (0 if sign>0 else math.pi))
        for i in range(n):
            u=(i+.5)*2/n-1
            x,Y,z=plot(u,0,.073)
            box('Rounded molded drip tile',x,Y-.149,z,.184,.164,.149,ridge,angle=facing,bevel=.031,layer='near')
            pt=[(x+a*math.cos(facing)+b*math.sin(facing),Y-.075+v,z-a*math.sin(facing)+b*math.cos(facing))
                for a,v,b in ((-.077,-.058,.079),(.077,-.058,.079),(.077,.066,.079),(-.077,.066,.079))]
            crop=rng.uniform(.12,.82)
            mesh('Photographed gray glaze on the small drip edge',pt,[(0,1,2,3)],lip,layer='near',
                 uv=[atlas('tileLip',crop+a,v) for a,v in ((-.026,.19),(.026,.19),(.026,.79),(-.026,.79))])
            x,Y,z=plot(u,.052,-.185)
            box('Closely spaced dark painted rafter ends',x,Y-.06,z,.113,.123,.337,
                green if i%2 else blue,angle=facing,layer='near')
        for i in range(20):
            a,b=[2*j/20-1 for j in (i,i+1)]
            edge('Narrow muted red roof fascia',plot(a,0,-.06),plot(b,0,-.06),.248,.182,red)
            edge('Deep shadow beneath the outer rafters',plot(a,.039,-.245),plot(b,.039,-.245),.42,.16,dark)
        if is_end:
            u=sign*ridge_x
            zEnd=d*(1-hip)
            verts=[]
            for v,Y in ((-zEnd,plot(0,hip)[1]-.045),(zEnd,plot(0,hip)[1]-.045),(0,y+rise-.065)):
                x,_,z=frame(angle,u,0,v)
                verts.append((cx+x,Y,cz+z))
            mesh('Small gray triangular face at the raised end',verts,[(0,1,2)],brick,
                 uv=[atlas('brick',u,v) for u,v in ((.08,.12),(.91,.12),(.49,.89))])
        else:
            for q in (-1,1):
                for j in range(11):
                    a,b=(plot(q,k/11,.093) for k in (j,j+1))
                    edge('Gray roll moulding rising from the wing corner',a,b,.190,.207,ridge)
    if ridge_cap:
        for j in range(17):
            points=[]
            for k in (j,j+1):
                u=2*k/17-1
                x,Y,z=frame(angle,u*ridge_x,y+rise+.111+abs(u)**7*.17,0)
                points.append((cx+x,Y,cz+z))
            edge('Low rounded gray cap along the ridge',*points,.26,.21,ridge)


def flag_quad(name,points,region,finish,layer='shared'):
    return mesh(name,points,[(0,1,2,3)],finish,
                uv=[atlas(region,u,v) for u,v in ((0,0),(1,0),(1,1),(0,1))],layer=layer)


def pier(x,z,y,top,r=.164):
    round_post('Shallow pale stone shoe to the pier',x,z,[(y,.212),(y+.058,.238),(y+.126,.193)],foot,sectors=14)
    round_post('Open pavilion post in weathered smoky timber',x,z,[(y+.117,r*.96),(y+.26,r),
               (top,r*.83)],post,sectors=19)
    for q in range(10):
        a,b=(j*math.tau/10 for j in (q,q+1))
        y1=top-.40
        pts=[(x+r*.975*math.cos(t),Y,z+r*.975*math.sin(t)) for t,Y in
             ((a,y+.28),(b,y+.28),(b,y1),(a,y1))]
        flag_quad('Photo weathering in the face of a post',pts,'wood',wood,layer='near')


def squared(x,z,w,d,y,mt):
    box('Covered core ceiling boards',x,y,z,w,.13,d,mt,bevel=.023)


def transom(angle,x,v,bottom,w,*,photo=False):
    h=.425
    panel('Deep framed upper border of carved woodwork',angle,x,bottom+h,v,w,.052,.09,gold)
    panel('Deep framed lower border of carved woodwork',angle,x,bottom-.065,v,w,.052,.09,gold)
    for s in (-1,1):
        panel('Side of the hollow transom',angle,x+s*(w/2-.03),bottom-.011,v,.06,h+.03,.086,gold)
    if photo:
        picture('Rectified three-panel transom from the pavilion photograph',angle,x-w/2+.052,x+w/2-.052,
                bottom+.004,bottom+h-.009,v-.025,'lattice','Original three-panel lattice pattern')
    for j in range(1,12):
        u=x+w*(j/12-.5)
        panel('Visible vertical wooden fret',angle,u,bottom,v+.034,.027,h,.032,gold,layer='near')
    for j in range(1,4):
        panel('Cross rails in the transom',angle,x,bottom+j*h*.25,v+.041,w-.096,.025,.037,
              gold,layer='near')


def portico(angle,v,width,top,bays,holes=False):
    y=top-.58
    panel('Full painted main architrave under a gray roof',angle,0,y,v,width+.24,.47,.388,blue,bevel=.025)
    panel('Narrow red line along the long architrave',angle,0,y+.41,v+.219,width+.27,.067,.05,red)
    pitch=width/bays
    for j in range(bays):
        u=pitch*(j+.5-bays*.5)
        picture('Original age marks on the wooden beam under the roof',angle,u-pitch*.47,u+pitch*.47,y+.06,y+.36,
                v+.201,'beam','Weathered beam from the front frame')
        transom(angle,u,v+.02,y-.61,pitch-.36,photo=holes and j==bays//2)
    for j in range(bays+1):
        u=(j-bays*.5)*pitch
        for k in range(3):
            panel('Stepped green and blue timber shoulder',angle,u,top-.26+k*.113,v+.08*k,.34+.13*k,.12,
                  .51+.135*k,green if k!=1 else blue,bevel=.022,layer='near')
    if holes:
        # The plaque sits in the reveal between the exposed transom and fascia.
        panel('Layered wood mount of the original plaque',angle,0,y-.194,v+.390,1.92,.445,.141,dark,bevel=.026)
        picture('Original photographed Shui Liu Yun Zai plaque',angle,-.915,.915,y-.162,y+.216,
                v+.467,'plaque','Photo of the original blue and gilt inscription')


def low_screen(angle,start,end,v):
    Y=floor+.72
    panel('Solid low gray brick between open bays',angle,(start+end)/2,floor,v,end-start,.69,.26,
          'Gray blue side panel base',bevel=.023)
    panel('Pale weathered coping over a low gray brick wall',angle,(start+end)/2,Y-.053,v,end-start+.05,.12,.31,
          foot,bevel=.026)
    for i in range(3):
        a=start+(end-start)*i/3
        b=start+(end-start)*(i+1)/3
        picture('The original masonry grain below a side opening',angle,a+.008,b-.009,floor+.039,Y-.075,
                v+.136,'brick',brick)
    for j in range(8):
        u=start+(end-start)*(j+.5)/8
        panel('Short narrow pane rail above the side wall',angle,u,Y+.076,v+.043,.036,.43,.029,
              green,layer='near')
    panel('Long side railing against the open jambs',angle,(start+end)*.5,Y+.47,v+.031,end-start-.08,.086,.13,
          dark,bevel=.013)


def pavilion():
    # Low platform is a stepped cross. The center axis stays open through the pavilion.
    box('Wide grey limestone platform',0,-.61,0,13.34,floor+.61,8.62,base,bevel=.055)
    box('Projecting center porch on the south',0,-.55,4.48,5.02,floor+.55,2.09,base,bevel=.043)
    box('North vestibule extension',0,-.55,-4.48,5.02,floor+.55,1.89,base,bevel=.043)
    for j in range(11):
        for i in range(9):
            x=(j-5)*1.19
            z=(i-4)*1.10
            if abs(z)>3.94 and abs(x)>2.64:
                continue
            flag('Pale individual terrace flags',x,z,floor+.012,1.175,1.085,'slab',slab,variation=(i+j)%4)
    for z in (-1,1):
        a=0 if z>0 else math.pi
        bottom=5.52 if z>0 else 5.44
        for i in range(3):
            h=floor-.175*(i+1)
            p=bottom+.16+i*.40
            panel('Three shallow footworn entrance stone treads',a,0,-.24,p,3.49,h+.24,.428,foot,bevel=.032)
            picture('Sun-worn photographic stone on the face of a tread',a,-1.70,1.70,h-.13,h-.014,
                    p+.222,'stone',stone)
        for u in (-1.95,1.95):
            edge('Continuous rectangular sloped cheek of the stairs',frame(a,u,floor+.01,bottom-.035),
                 frame(a,u,.070,bottom+1.21),.42,.186,foot,bevel=.033)
    for z in (-1,1):
        for x in (-1,1):
            pier(x*2.02,z*5.18,floor,3.97,.195)
            pier(x*2.22,z*2.24,floor,4.35,.172)
            pier(x*4.56,z*3.99,floor,3.42,.169)
            pier(x*6.48,z*3.99,floor,3.03,.154)
        a=0 if z>0 else math.pi
        portico(a,5.16,4.025,4.16,1,holes=z>0)
        for side in (-1,1):
            panel('Short lateral section of the staggered eave beam',a,side*3.28,3.15,4.00,2.23,.29,.285,blue,
                  bevel=.019)
            panel('Lower outer painted eave beam',a,side*5.72,2.83,4.01,2.02,.27,.25,green,bevel=.018)
            transom(a,side*3.42,4.02,2.78,1.79)
            transom(a,side*5.58,4.02,2.482,1.65)
            low_screen(a,*sorted((side*2.31,side*6.63)),3.96)
    for side in (-1,1):
        a=side*math.pi/2
        for z in (-1.95,1.95):
            pier(side*6.44,z,floor,3.19,.154)
        panel('Outboard timber along the side arcade',a,0,2.89,6.47,6.80,.31,.32,green,bevel=.026)
        for j in (-1,0,1):
            transom(a,j*1.98,6.47,2.494,1.71)
        low_screen(a,-3.87,3.87,6.41)
    squared(0,0,5.05,6.82,4.15,dark)
    squared(0,4.63,4.72,2.05,3.72,dark)
    squared(0,-4.63,4.72,2.05,3.72,dark)
    for side in (-1,1):
        squared(side*4.10,0,3.17,7.62,3.17,dark)
        squared(side*6.02,0,1.43,7.19,2.89,dark)
    box('Upper pavilion dark timber body below high roof',0,4.13,0,6.93,.915,5.67,dark,bevel=.037)
    for a in (0,math.pi,math.pi/2,-math.pi/2):
        portico(a,3.20 if a in (0,math.pi) else 3.63,5.73,5.17,3)
    roof(0,0,5.19,4.98,3.99,1.82,ridge_ratio=.26,hip=.52,spread=.68)
    # Staggered gray roof planes sit outside the high core. Each slope begins
    # under the high eave, reducing the silhouette in two steps at the shoulders.
    for z in (-1,1):
        a=0 if z>0 else math.pi
        roof(0,z*4.43,4.18,3.06,1.61,1.12,angle=a,hip=.57,ridge_ratio=.74,spread=.49,
             sides=(0,2,3),sections=8)
        for x in (-1,1):
            roof(x*3.74,z*2.84,3.43,2.30,2.06,1.04,angle=a,hip=.59,ridge_ratio=.55,spread=.48,
                 sides=(0,1,2,3),sections=7)
            roof(x*5.67,z*2.26,3.05,1.66,1.90,.92,angle=a,hip=.62,ridge_ratio=.56,spread=.36,
                 sides=(0,1,2,3),sections=7)
    box('Low square stone collar above the central roof',0,6.99,0,.568,.26,.525,ridge,bevel=.072)
    box('Smaller raised square central finial',0,7.22,0,.328,.241,.337,ridge,bevel=.055)


def garden_path():
    for j in range(14):
        z=6.94+j*.76
        for side in (-1,1):
            x=side*1.275
            flag('Gray rectangular slabs along the sides of the axial path',x,z,.056,1.02,.744,'slab',slab,
                 variation=(j+(side>0))%4)
        flag('Fine exposed pebble bedding along the central strip',0,z,.053,1.55,.756,'pebble',pebble,
             variation=j%4)
        if j!=13:
            pts=[(x,.065,z+v) for x,v in ((0,.459),(.536,0),(0,-.459),(-.536,0))]
            flag_quad('Single pale diamond flag in the central pebble run',pts,'slab',slab)
    for side in (-1,1):
        x=side*1.89
        for j in range(42):
            v=7.12+j*.234
            y=.11+rng.uniform(-.013,.017)
            height=.295+rng.uniform(-.031,.038)
            for direction in (-1,1):
                edge('Diagonal thin bamboo in the low garden edging',(x,y,v-.14*direction),
                     (x,y+height,v+.14*direction),.039,.042,'Weathered pale bamboo edging',layer='near')
        for j in range(10):
            v=7.3+j*.98
            round_post('Low small bamboo garden edging post',x,v,[(.06,.033),(.419,.023)],
                       'Weathered pale bamboo edging',sectors=7,layer='near')


pavilion()
garden_path()
for obj in scene.objects:
    obj.rotation_euler.z=heading
encode_runtime(args.runtime,Path(__file__).name,layers,finishes)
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
            view.region_3d.view_location=(0,-2,3.1)
            view.region_3d.view_rotation=Vector((-.30,.89,-.22)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=32
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'水流云在_叠檐亭.blend'))
export_glb(scene,args.output/'水流云在_叠檐亭.glb',export_extras=True)
