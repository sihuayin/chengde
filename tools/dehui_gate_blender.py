"""Model Dehui Gate from the resort's front and rear photographs."""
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
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-dehui')
parser.add_argument('--runtime',type=Path,default=ROOT/'src/buildings/models/dehuiGateMesh.js')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
regions=json.loads((ROOT/'src/buildings/dehuiPhotoRegions.json').read_text())
provenance=json.loads((ROOT/'docs/v448/dehui-photo-provenance.json').read_text())
sources=provenance['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Photo credits']='\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    provenance['atlasLicense']+' · '+provenance['atlasLicenseUrl'],
])
photo=bpy.data.images.load(str(ROOT/'src/buildings/dehuiPhoto.webp'))
photo.pack()

layers={}
for key,name in (
    ('near','Near geometry · tiles, masonry, door studs and window grids'),
    ('shared','Gatehouse, three openings and east and west approaches'),
    ('far','Simplified gray tile ridges'),
):
    layers[key]=bpy.data.collections.new(name)
    scene.collection.children.link(layers[key])

materials,finishes={},{}
for name,kind,color,roughness in (
    ('Grey photograph roof tile','dehuiPhoto',0xffffff,.76),
    ('Photo dressed grey bricks','dehuiPhoto',0xe6e9e2,.9),
    ('Photo weathered limestone','dehuiPhoto',0xeeeae2,.88),
    ('Photo grey flagstone','dehuiPhoto',0xdedbd1,.91),
    ('Photo beam field','dehuiPhoto',0xffffff,.77),
    ('Photo small enamel panels','dehuiPhoto',0xffffff,.75),
    ('Photo painted cloud bracket','dehuiPhoto',0xffffff,.77),
    ('Recreated stone inscription','dehuiPhoto',0xffffff,.84),
    ('Photo marks in old red lacquer','dehuiPhoto',0xffffff,.66),
    ('Photo red door wood','dehuiPhoto',0xffffff,.67),
    ('Grey mortar','grayBrick',0x858779,.91),
    ('Layered stone wing wall','bankMasonry',0x9e9280,.94),
    ('Cut limestone edging','stoneCoping',0x9f9888,.87),
    ('Dark continuous timber','beamX',0x48362e,.81),
    ('Deep lacquer red','paintedBracket',0x743a2f,.72),
    ('Rust red door frame','paintedBracket',0x854437,.71),
    ('Vermilion tapered column','paintedPost',0x954c40,.60),
    ('Dark navy under rafters','paintedBracket',0x324d65,.77),
    ('Lacquer green dougong','paintedBracket',0x467165,.74),
    ('Warm painted molding','paintedBracket',0x957446,.78),
    ('Green window grid','paintedBracket',0x4d6657,.73),
    ('Dark shutter backing','nanmu',0x35463e,.83),
    ('Light gray roof ridge','stoneCoping',0x858d86,.83),
    ('Dark grey tile ends','stoneCoping',0x6b706a,.81),
    ('Patina on old door fittings','stoneCoping',0xa38d54,.60),
    ('Warm inset lamp','architecturalLight',0xab7e45,.65),
):
    mat=bpy.data.materials.new(name)
    tint=tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    mat.diffuse_color=tint
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=tint
    shader.inputs['Roughness'].default_value=roughness
    if kind=='dehuiPhoto':
        tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image=photo
        base=tex.outputs['Color']
        if color!=0xffffff:
            tint_node=mat.node_tree.nodes.new('ShaderNodeMixRGB')
            tint_node.blend_type='MULTIPLY'
            tint_node.inputs[0].default_value=1
            tint_node.inputs[2].default_value=tint
            mat.node_tree.links.new(base,tint_node.inputs[1])
            base=tint_node.outputs['Color']
        mat.node_tree.links.new(base,shader.inputs['Base Color'])
        mat.node_tree.nodes.active=tex
    materials[name]=mat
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


layout=json.loads((ROOT/'src/buildings/dehuiLayout.json').read_text())
theta=math.radians(layout['heading'])
site_x,site_z=layout['x'],layout['z']
deck=layout['deck']
depth=layout['halfDepth']
piers=layout['piers']
half=piers[-1][1]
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

def ground(x,z):
    u,_,v=frame(theta,x,0,z)
    return elevation(site_x+u,site_z+v)-site_y

rng=random.Random(1754)
wall='Grey mortar'
brick='Photo dressed grey bricks'
rough='Layered stone wing wall'
stone='Cut limestone edging'
lime='Photo weathered limestone'
paver='Photo grey flagstone'
tile='Grey photograph roof tile'
ridge='Light gray roof ridge'
ends='Dark grey tile ends'
blue='Dark navy under rafters'
green='Lacquer green dougong'
red='Rust red door frame'
dark='Dark continuous timber'
gilt='Warm painted molding'

def brick_panels(angle,start,end,low,high,front):
    """Rectified brick course texture, interrupted only at real masonry seams."""
    count=max(1,math.ceil((end-start)/2.18))
    for j in range(count):
        u=start+(end-start)*j/count
        v=start+(end-start)*(j+1)/count
        if high-low<.12:
            continue
        picture('Thin weathered brick bed',angle,u,v,low,high,front,'brick',brick)

def masonry():
    heads=(3.16,3.57,3.16)
    for a,b in piers:
        box('Whole grey pier between the through openings',(a+b)/2,-4.15,0,b-a,deck+4.15,depth*2,
            wall,bevel=.032)
    for j,((_,a),(b,_)) in enumerate(zip(piers,piers[1:])):
        y=heads[j]
        box('Lintel above an actual clear portal',(a+b)/2,y,0,b-a+.024,deck-y,depth*2,wall,bevel=.026)
        for side in (-1,1):
            direction=0 if side>0 else math.pi
            lo,hi=sorted((a*side,b*side))
            brick_panels(direction,lo,hi,y+.245,deck-.15,depth+.032)
            panel('Dressed continuous square lintel',direction,(lo+hi)/2,y,depth+.040,hi-lo+.14,.255,.26,stone,bevel=.021)
            for u in (lo,hi):
                panel('Narrow stone jamb edge',direction,u-.11 if u==lo else u+.11,-3.40,depth+.016,
                      .229,y+3.44,.23,stone,bevel=.018)
        for i in range(10):
            v=depth+.33-i*.98
            u=(a+b)/2
            span=(b-a-.11)*.5
            pts=[(x,ground(x,z)+.105,z) for x,z in ((u-span,v+.480),(u+span,v+.480),
                                                      (u+span,v-.480),(u-span,v-.480))]
            mesh('Walkway laid through the portal',pts,[(0,1,2,3)],paver,
                 uv=[atlas('paving',x,z) for x,z in ((0,0),(1,0),(1,1),(0,1))])
        for side in (-1,1):
            q=a if side<0 else b
            face_angle=math.pi/2*side
            # Recessed brick return stops darkening the entrance at the face.
            brick_panels(face_angle,-depth+.24,depth-.24,-2.20,y-.06,side*q-.013)
    for side in (-1,1):
        angle=0 if side>0 else math.pi
        box('Continuous terrace coping',0,deck-.204,side*(depth-.005),2*half+.19,.204,.53,stone,bevel=.032)
        for a,b in piers:
            a,b=sorted((a*side,b*side))
            low=min(ground(side*a,side*depth),ground(side*b,side*depth))-.65
            base=low+1.16
            brick_panels(angle,a+.018,b-.017,base,deck-.189,depth+.036)
            for j in range(max(1,math.ceil((b-a)/.88))):
                count=max(1,math.ceil((b-a)/.88))
                u=a+(b-a)*j/count
                v=a+(b-a)*(j+1)/count
                picture('Varied stone facing at the foot of the gate',angle,u+.008,v-.008,low,base,depth+.042,
                        'limestone',lime)
            panel('Stone band just above the foot of the wall',angle,(a+b)*.5,base-.077,depth+.02,b-a,.152,.154,stone,
                  bevel=.013)
        for i in range(30):
            u=(i-14.5)*.775
            panel('Stone merlon of the crenellated terrace',angle,u,deck-.018,depth-.055,.499,
                  .415+(i%3==0)*.031,.441,wall,bevel=.017)
            panel('Cut top of the merlon',angle,u,deck+.385,depth-.056,.520,.088,.468,stone,bevel=.015,layer='near')
            picture('Photo grain on merlon bricks',angle,u-.246,u+.246,deck+.03,deck+.38,depth+.167,'brick',brick,
                    layer='near')
        for i in range(11):
            z=(i-5)*.79
            box('Dressed stair side terrace merlon',side*(half-.21),deck,z,.433,.437,.483,wall,bevel=.024)
    box('Pale lintel stone under the imperial inscription',0,3.79,depth+.082,2.80,.70,.152,stone,bevel=.041)
    picture('Reconstructed Dehui lintel writing',0,-1.351,1.351,3.838,4.451,depth+.166,'inscription',
            'Recreated stone inscription')
    for i in range(8):
        for j in range(4):
            flag('Stone flags on the upper deck',(i-3.5)*2.87,(j-1.5)*2.15,deck+.014,2.843,2.121,
                 'paving',paver,variation=(i+2*j)%4)

def leaf(x,y,z,w,h,a):
    # Each panel turns around its hinge, revealing its square recess and edge.
    u,v=math.cos(a),-math.sin(a)
    cx,cz=x+u*w*.5,z+v*w*.5
    box('Solid cedar door leaf',cx,y,cz,w,h,.19,'Deep lacquer red',angle=a,bevel=.016)
    for face in (-1,1):
        angle=a+(math.pi if face<0 else 0)
        across=cx*math.cos(angle)-cz*math.sin(angle)
        front=cx*math.sin(angle)+cz*math.cos(angle)+.096
        picture('Dark photographed red wood on the door',angle,across-w*.5+.002,across+w*.5-.002,
                y+.012,y+h-.012,front,'door','Photo red door wood')
        for row in range(8):
            for col in range(3):
                X,Y,Z=frame(angle,across+(col-1)*w*.277,y+.24+(h-.46)*row/7,front+.014)
                round_post('Round aged bronze stud',X,Z,[(Y-.038,.026),(Y,.046),(Y+.038,.025)],
                           'Patina on old door fittings',sectors=7,layer='near')
        X,Y,Z=frame(angle,across+w*.28,y+h*.43,front+.024)
        box('Square brass escutcheon',X,Y-.085,Z,.133,.172,.052,'Patina on old door fittings',
            angle=angle,bevel=.018)
        round_post('Small iron ring at the entrance',X,Z,[(Y-.079,.059),(Y-.030,.068),(Y+.026,.066)],
                   'Patina on old door fittings',sectors=11,layer='near')

def doors():
    for j,((_,a),(b,_)) in enumerate(zip(piers,piers[1:])):
        z=depth-.88
        w=(b-a)*.49
        closed=j!=1
        h=(3.15 if closed else 3.53)
        for x,sign in ((a,1),(b,-1)):
            u=x+.047*sign
            y=ground(u,z)+.091
            height=h-y
            if closed:
                angle=0 if sign>0 else math.pi
            else:
                angle=(1.48 if sign>0 else 1.66)
            leaf(u,y,z,w,height,angle)
        if j==1:
            for q in (1.1,-1.1):
                box('Low warm light recessed into the pass ceiling',q,3.475,-.06,.24,.072,.30,'Warm inset lamp',
                    bevel=.026)

def roof(cx,cz,eave,w,d,rise,*,detail=True,angle=0):
    """Curved hip-and-gable roof with continuous tile bed and separate near rolls."""
    hip=.42
    r=w*.77
    def plot(x,y,z):
        X,Y,Z=frame(angle,x,y,z)
        return cx+X,Y,cz+Z

    for side in range(4):
        end=side%2==1
        heading=side*math.pi/2
        extent=hip if end else 1
        def p(u,t,lift=0):
            w0=w+(r-w)*min(t/hip,1)
            depth0=d*(1-t)
            height=eave+rise*(.354*t+.646*t*t)+.48*abs(u)**9*(1-t)**3+lift
            if end:
                return plot(w0*(1 if side==1 else -1),height,-depth0*u*(1 if side==1 else -1))
            sign=1 if side==0 else -1
            return plot(w0*u*sign,height,depth0*sign)

        def make_bed():
            cols,rows=32,16
            points=[p(2*i/cols-1,extent*j/rows) for j in range(rows+1) for i in range(cols+1)]
            faces=[(k,k+1,k+cols+2,k+cols+1) for j in range(rows) for i in range(cols) for k in [j*(cols+1)+i]]
            coords=[atlas('tile',.10+.80*i/cols,.15+.69*j/rows) for j in range(rows+1) for i in range(cols+1)]
            mesh('Grey clay roof bed beneath the rolls',points,faces,tile,uv=coords)
        make_bed()
        n=round(2*(d if end else w)/(.32 if detail else .40))
        # Use a low tessellation for distant barrel tiles while keeping the
        # spacing and long eave silhouette common to both viewing ranges.
        for layer,rows,strips in (('near',12,5),('far',5,3)):
            if not detail and layer=='near':
                continue
            target=layer if detail else 'shared'
            pts,uv,faces=[],[],[]
            for i in range(n):
                u=2*(i+.5)/n-1
                shade=rng.uniform(.13,.81)
                root=len(pts)
                for j in range(rows+1):
                    k=j/rows
                    for q in range(strips):
                        offset=2*q/(strips-1)-1
                        pts.append(p(u+offset*.58/n,k*extent,(.018+.087*math.sqrt(max(0,1-offset*offset)))))
                        uv.append(atlas('tile',shade+offset*.022,.38+.34*k))
                for j in range(rows):
                    for q in range(strips-1):
                        a=root+j*strips+q
                        faces.append((a,a+1,a+strips+1,a+strips))
            mesh('Individual rounded barrel tiles' if layer=='near' else 'Simplified rounded roof courses',
                 pts,faces,tile,layer=target,uv=uv)
        for i in range(22):
            a,b=[p(2*j/22-1,0,-.05) for j in (i,i+1)]
            edge('Blue and red continuous fascia at the curved eave',a,b,.29,.22,red)
            edge('Dark trailing edge of the projecting soffit',p(2*i/22-1,.065,-.21),
                 p(2*(i+1)/22-1,.065,-.21),.35,.14,blue)
        if detail:
            for i in range(n):
                u=2*(i+.5)/n-1
                x,y,z=p(u,0,.029)
                box('Rounded gray tile drip head',x,y-.096,z,.185,.142,.155,ends,angle=heading+angle,
                    bevel=.032,layer='near')
                x,y,z=p(u,.024,-.19)
                box('Gold capped red rafter tip',x,y-.059,z,.107,.139,.21,gilt if i%2 else green,
                    angle=heading+angle,bevel=.013,layer='near')
        if end:
            sign=1 if side==1 else -1
            base=p(0,hip)[1]-.06
            x=sign*r
            coords=[atlas('brick',u,v) for u,v in ((.09,.09),(.91,.09),(.51,.90))]
            mesh('Recessed grey triangular gable',[
                plot(x,base,-d*(1-hip)),plot(x,base,d*(1-hip)),plot(x,eave+rise-.104,0)],[(0,1,2)],
                 brick,uv=coords)
            for sign_z in (-1,1):
                for j in range(12):
                    t=j/12
                    a,b=[plot(x,eave+rise*(.354*k+.646*k*k)+.075,sign_z*d*(1-k))
                         for k in (hip+(1-hip)*t,hip+(1-hip)*(j+1)/12)]
                    edge('Curved rake tiles lining the gable',a,b,.21,.23,ridge)
        else:
            for sign in (-1,1):
                for j in range(11):
                    a,b=[p(sign,hip*k/11,.101) for k in (j,j+1)]
                    edge('Raised rib on the hip',a,b,.238,.176,ridge)
                x,y,z=p(sign,0,.08)
                round_post('Small ceramic end ornament',x,z,[(y,.10),(y+.13,.122),(y+.29,.055)],
                           ridge,sectors=9)
    for j in range(30):
        a,b=[plot(r*(2*i/30-1),eave+rise+.12+.19*abs(2*i/30-1)**8,0) for i in (j,j+1)]
        edge('Moulded ridge cap',a,b,.29,.231,ridge)
    for side in (-1,1):
        x,y,z=plot(r*side,eave+rise+.32,0)
        round_post('Rounded zoomorphic apex end',x,z,[(y-.21,.12),(y+.005,.19),(y+.18,.15),(y+.33,.061)],
                   ridge,sectors=13)

def hall():
    floor=deck+.16
    sill=floor+.56
    lintel=floor+3.53
    roof_edge=floor+4.04
    half_width=8.84
    for i in range(10):
        for j in range(4):
            flag('Paved covered gallery floor',(i-4.5)*1.91,(j-1.5)*1.573,floor,1.89,1.55,'paving',paver,
                 variation=(i+j)%4)
    box('Timber gallery raised apron',0,deck,0,18.55,.149,6.35,stone,bevel=.026)
    box('Inaccessible upper hall interior',0,floor,0,17.07,3.45,3.64,dark,bevel=.051)
    for side in (-1,1):
        a=0 if side>0 else math.pi
        for u in (-8.68,-6.80,-2.83,2.83,6.80,8.68):
            x,y,z=frame(a,u,floor,3.00)
            round_post('Limestone foot on the raised gallery',x,z,[(y,.265),(y+.077,.282),(y+.162,.213)],
                       stone,sectors=14)
            round_post('Round tapered red gallery column',x,z,[(y+.151,.183),(y+.37,.191),
                       (lintel-.092,.153)],'Vermilion tapered column',sectors=20)
            # A narrow inset segment wraps the observed lacquer grain around each column.
            for j in range(8):
                points=[(x+.191*math.cos(q*math.tau/8),Y,z+.191*math.sin(q*math.tau/8))
                        for q,Y in ((j,y+.32),(j+1,y+.32),(j+1,y+.99),(j,y+.99))]
                mesh('Localized weathering on the red paint near the foot',points,[(0,1,2,3)],
                     'Photo marks in old red lacquer',layer='near',
                     uv=[atlas('red',u,v) for u,v in ((.19,.20),(.74,.20),(.74,.83),(.19,.83))])
            for j in range(3):
                panel('Interlocking bracket arms rising over a portico column',a,u,lintel-.234+j*.168,
                      3.09+j*.13,.53+.13*j,.165,.61+.15*j,green if j!=1 else blue,bevel=.029,layer='near')
            for sg in (-1,1):
                lo=u-.54 if sg<0 else u+.074
                hi=u-.074 if sg<0 else u+.54
                coords=((0,0),(1,0),(1,1),(0,1)) if sg>0 else ((1,0),(0,0),(0,1),(1,1))
                picture('Gold edge and cloud detail on timber shoulder',a,lo,hi,lintel-.48,lintel-.19,3.391,
                        'bracket','Photo painted cloud bracket',uv=coords)
        panel('Full width blue gallery lintel',a,0,lintel-.09,3.030,18.33,.64,.63,blue,bevel=.036)
        panel('Green member along the bottom of the painted beam',a,0,lintel-.13,3.341,18.23,.075,.12,green)
        for i,(u,w) in enumerate(((-7.70,1.71),(-4.82,3.82),(0,5.50),(4.82,3.82),(7.70,1.71))):
            picture('Weathered geometric beam-field photograph',a,u-w*.49,u+w*.49,lintel+.01,lintel+.453,3.352,
                    'beam','Photo beam field')
            panel('Thin painted border enclosing the beam field',a,u,lintel-.018,3.358,w*.981,.035,.038,gilt)
            for j in range(3):
                span=w/3
                x=u+(j-1)*span
                picture('Small individual painted soffit inlay',a,x-span*.491,x+span*.491,lintel+.476,lintel+.563,3.349,
                        'beamEnds','Photo small enamel panels')

        for begin,end in ((-8.52,-2.82),(-2.82,2.82),(2.82,8.52)):
            count=5
            pitch=(end-begin)/count
            for i in range(count):
                u=begin+(i+.5)*pitch
                v=2.083
                panel('Deep green shutters behind the portico',a,u,sill,v-.12,pitch-.062,2.48,.135,
                      'Dark shutter backing',bevel=.014)
                panel('Old green lower wood panel of the shutter',a,u,sill+.11,v-.019,pitch-.16,.83,.088,
                      'Green window grid',bevel=.017)
                for sign in (-1,1):
                    panel('Red outer stile of green lattice shutters',a,u+sign*(pitch*.5-.066),sill,v+.11,.096,2.54,
                          .115,red,bevel=.012)
                for h in (0,.23,1.02,1.12,2.45,2.56):
                    panel('Red edge rail of the divided shutters',a,u,sill+h,v+.117,pitch-.025,.065,.15,red,bevel=.011)
                for j in (-2,-1,0,1,2):
                    panel('Vertical green grille rib in upper shutter',a,u+j*(pitch-.235)/4.8,sill+1.16,v+.019,
                          .027,1.28,.031,'Green window grid',layer='near')
                for j in range(6):
                    panel('Fine horizontal grille rib',a,u,sill+1.19+j*.219,v+.026,pitch-.209,.023,.035,
                          'Green window grid',layer='near')
        panel('Warm ochre over the recessed shutters',a,0,sill+2.56,2.204,17.06,.085,.075,gilt)
        for i in range(16):
            u=(i-7.5)*1.155
            panel('Short visible purlin under eave',a,u,roof_edge-.285,3.594,.154,.164,.95,red,bevel=.017,
                  layer='near')
    for side in (-1,1):
        a=side*math.pi/2
        panel('Side wall behind covered gable approach',a,0,floor,half_width-.16,5.08,3.61,.20,wall,bevel=.026)
        for u in (-2.59,2.59):
            round_post('Gable side red column',side*8.94,side*u,[(floor,.168),(floor+.15,.181),(lintel,.149)],
                       'Vermilion tapered column',sectors=18)
        panel('Red double door in upper side wall',a,0,floor+.122,half_width-.031,1.64,2.75,.10,red,bevel=.021)
        for u in (-.43,.43):
            picture('Grain on the paired side door leaves',a,u-.37,u+.37,floor+.16,floor+2.80,half_width+.026,
                    'door','Photo red door wood')
        for u in (-.105,.105):
            x,y,z=frame(a,u,floor+1.19,half_width+.045)
            round_post('Brass handle of the side door',x,z,[(y,.031),(y+.114,.043),(y+.135,.027)],
                       'Patina on old door fittings',sectors=11,layer='near')
        panel('Blue upper beam of the gable end',a,0,lintel-.062,9.068,6.24,.50,.41,blue,bevel=.032)
        picture('Blue and gold painted panel at gable end',a,-2.90,2.90,lintel-.02,lintel+.39,9.278,
                'beam','Photo beam field')
    box('Continuous underside of the gatehouse roof',0,roof_edge-.283,0,18.91,.212,6.96,dark,bevel=.038)
    roof(0,0,roof_edge,10.26,3.78,2.27)

def railing(a,b):
    length=math.hypot(b[0]-a[0],b[2]-a[2])
    count=max(2,round(length/.25))
    for j in range(count+1):
        f=j/count
        x,y,z=[p+(q-p)*f for p,q in zip(a,b)]
        pier=j%7==0 or j==count
        w=.134 if pier else .066
        box('Red upright on the rear approach rail',x,y,z,w,1.02 if pier else .86,w,red,bevel=.011,
            layer='shared' if pier else 'near')
        if pier:
            box('Capped red newel',x,y+1.02,z,.181,.129,.181,red,bevel=.035)
    for height in (.18,.87):
        edge('Continuous red handrail along the ascent',(a[0],a[1]+height,a[2]),(b[0],b[1]+height,b[2]),
             .112,.10,red)

def rear_wing():
    for side,w in ((-1,21.3),(1,22.9)):
        x=side*(half+.15)
        to=side*w
        high=deck-.21
        v=-.20
        # The wall drops along the existing slope, ending beside the detached roofs.
        for i in range(6):
            a,b=[x+(to-x)*j/6 for j in (i,i+1)]
            here=abs((a+b)*.5)
            y=high-(here-half)*(.12 if side<0 else .18)
            low=min(ground(a,v),ground(b,v))-1.12
            box('Stone masonry continuation of the palace wall',(a+b)*.5,low,v,abs(b-a)+.06,max(.82,y-low),
                1.36,rough,bevel=.042)
            box('Cut grey coping on the rough stone wall',(a+b)*.5,max(low+.82,y),v,abs(b-a)+.084,.20,1.63,stone,
                bevel=.024)
        # A low retaining stair returns along the rear side of the gate.
        front=-depth-.07
        length=7.8 if side>0 else 7.0
        u=side*(half-1.40)
        span=2.43
        bottom=ground(u,front-length)+.08
        count=math.ceil((deck-bottom)/.217)
        step=length/count
        for i in range(count):
            elevation=bottom+(deck-bottom)*(i+1)/count
            z=front-length+(i+.5)*step
            low=min(ground(u-span/2,z),ground(u+span/2,z),bottom)-.17
            box('Stone courses of the rear stair',u,low,z,span,elevation-low,step+.024,rough,bevel=.018)
            box('Dressed tread of the rear stair',u,elevation-.15,z,span+.034,.157,step+.031,stone,
                bevel=.020)
        exposed=u+side*span*.52
        railing((exposed,bottom,front-length),(exposed,deck,front))
    for j in range(7):
        z=-5.12-j*.81
        for i in range(8):
            x=(i-3.5)*1.30
            corners=[(u,ground(u,v)+.07,v) for u,v in ((x-.638,z+.394),(x+.638,z+.394),(x+.638,z-.394),(x-.638,z-.394))]
            coords=[atlas('paving',u,v) for u,v in ((0,0),(1,0),(1,1),(0,1))]
            mesh('Laid flagstone on the inner forecourt',corners,[(0,1,2,3)],paver,uv=coords,layer='near')

def auxiliary(wx,wz,width,d,heading):
    x,_,z=frame(-theta,wx-site_x,0,wz-site_z)
    a=math.radians(heading)-theta
    # Fit the true footprint to the terrain instead of lifting the whole wing
    # to a single inherited facade level.
    def point(u,v):
        q,_,r=frame(a,u,0,v)
        return x+q,z+r
    points=[point(u,v) for u in (-width/2,width/2) for v in (-d/2,d/2)]
    base=max(ground(u,v) for u,v in points)+.19
    low=min(ground(u,v) for u,v in points)-.32
    cx=x*math.cos(a)-z*math.sin(a)
    cz=x*math.sin(a)+z*math.cos(a)
    box('Dressed low stone foundation of the detached side building',x,low,z,width+.06,base-low,d+.063,stone,angle=a,
        bevel=.019)
    box('Grey-brick single story auxiliary',x,base,z,width,2.64,d,wall,angle=a,bevel=.028)
    for angle,length in ((a,width),(a+math.pi,width),(a+math.pi/2,d),(a-math.pi/2,d)):
        u=x*math.cos(angle)-z*math.sin(angle)
        v=x*math.sin(angle)+z*math.cos(angle)+(d if length==width else width)/2
        brick_panels(angle,u-length*.499,u+length*.499,base+.03,base+2.62,v+.019)
    front=cz+d*.5+.037
    for i in range(3):
        u=cx+(i-1)*width*.274
        panel('Deep brown wood in auxiliary facade',a,u,base+.39,front,width*.231,1.94,.13,dark,bevel=.014)
        for j in range(5):
            panel('Brown door and window stile beneath the side-house eave',a,u+(j-2)*width*.047,
                  base+.44,front+.074,.058,1.83,.056,red,bevel=.010)
        for y in (.53,1.37,2.22):
            panel('Horizontal window muntin',a,u,base+y,front+.086,width*.225,.075,.061,red)
    # The photos show simple gray gables on the flank houses.
    eave=base+2.68
    span=d*.5+.37
    w=width*.5+.43
    rise=1.23
    for side in (-1,1):
        def pos(u,t,lift=0):
            X,Y,Z=frame(a,u,eave+rise*(.40*t+.60*t*t)+.11*abs(u/w)**8*(1-t)**2+lift,
                        side*span*(1-t))
            return x+X,Y,z+Z
        n=round(width/.37)
        for j in range(n):
            u=w*(2*j/n-1)
            v=w*(2*(j+1)/n-1)
            pts,uv,faces=[],[],[]
            sample=rng.uniform(.18,.82)
            for k in range(7):
                for i,X in enumerate((u,(u+v)*.5,v)):
                    pts.append(pos(X,k/6,.063 if i==1 else .012))
                    uv.append(atlas('tile',sample+.024*(i-1),.21+.52*k/6))
            for k in range(6):
                for i in range(2):
                    r=3*k+i
                    faces.append((r,r+1,r+4,r+3))
            mesh('Grey clay rolls above the low flank house',pts,faces,tile,uv=uv)
        pts=[pos(w*u,t) for u,t in ((-1,0),(1,0),(1,1),(-1,1))]
        mesh('Gray tile bed on the flank house',pts,[(0,1,2,3)],tile,
             uv=[atlas('tile',u,v) for u,v in ((.1,.1),(.9,.1),(.9,.9),(.1,.9))])
        edge('Dark fascia on an auxiliary house',pos(-w,0,-.09),pos(w,0,-.09),.19,.167,red)
        for sx in (-1,1):
            f=(-width/2 if sx<0 else width/2)
            points=[pos(f,0,-.052),pos(f,1,-.046)]
            q,_,v=frame(a,f,eave,0)
            vertices=[points[0],points[1],(x+q,eave-.17,z+v)]
            mesh('Small grey brick gable under the auxiliary roof',vertices,[(0,1,2)],brick,
                 uv=[atlas('brick',u,v) for u,v in ((.07,.08),(.92,.91),(.91,.08))])
    X,Y,Z=frame(a,0,eave+rise-.07,0)
    box('Plain gray ridge on the side building',x+X,Y,z+Z,2*w+.04,.17,.26,ridge,angle=a,bevel=.029)

masonry()
doors()
hall()
rear_wing()
auxiliary(-133.55,-99.1,8.91,5.40,-2.4)
auxiliary(-96.72,-105.15,13.20,5.81,11.4)
for obj in scene.objects:
    obj.rotation_euler.z=theta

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
            view.region_3d.view_location=(0,0,5.1)
            view.region_3d.view_rotation=Vector((-.36,.90,-.32)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=43
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'德汇门_城台与门楼.blend'))
export_glb(scene,args.output/'德汇门_城台与门楼.glb',export_extras=True)
