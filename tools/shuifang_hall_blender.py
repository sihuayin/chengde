"""Build Shui Fang Yan Xiu from the Ruyi Isle field photographs."""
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
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-shuifang')
parser.add_argument('--runtime',type=Path,default=ROOT/'src/buildings/models/shuifangHallMesh.js')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
regions=json.loads((ROOT/'src/buildings/shuifangPhotoRegions.json').read_text())
provenance=json.loads((ROOT/'docs/v448/shuifang-photo-provenance.json').read_text())
sources=provenance['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Photo credits']='\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    provenance['atlasLicense']+' · '+provenance['atlasLicenseUrl'],
])
photo=bpy.data.images.load(str(ROOT/'src/buildings/shuifangPhoto.webp'))
photo.pack()

layers={}
for key,name in (
    ('near','Near details · barrel tiles, lattice and bracket arms'),
    ('shared','Shared geometry · Leshou Hall, front and rear galleries'),
    ('far','Simplified gray tile ridges'),
):
    layers[key]=bpy.data.collections.new(name)
    scene.collection.children.link(layers[key])

materials,finishes={},{}
for name,kind,color,roughness in (
    ('Weathered gray clay','shuifangPhoto',0xffffff,.79),
    ('Photo gray brick','shuifangPhoto',0xe1dfd1,.91),
    ('Layered stone face','shuifangPhoto',0xece6d9,.92),
    ('Gray courtyard paving','shuifangPhoto',0xe2e0d6,.92),
    ('Reproduced gilded lower panels','shuifangPhoto',0xffffff,.72),
    ('Roof beam with photographed paint','shuifangPhoto',0xe5ecd9,.74),
    ('Bracket grain from another resort porch','shuifangPhoto',0xfff5d7,.78),
    ('Red ends of the photographed rafters','shuifangPhoto',0xffffff,.75),
    ('Replica blue name tablet','shuifangPhoto',0xffffff,.76),
    ('Replica pale hall inscription','shuifangPhoto',0xffffff,.81),
    ('Redrawing of the imperial longevity piece','shuifangPhoto',0xffffff,.80),
    ('Gilt medallion in a painted ceiling square','shuifangPhoto',0xffffff,.78),
    ('Natural old red painted wood','shuifangPhoto',0xece7db,.76),
    ('Gray foundation and mortar','dressedFoundation',0x928678,.94),
    ('Light dressed stair edges','stoneCoping',0xaca28f,.89),
    ('Cool gray ridge caps','stoneCoping',0x73786f,.83),
    ('Vermilion painted timber posts','paintedPost',0x94503f,.69),
    ('Deep red border rails','paintedBracket',0x8a4639,.74),
    ('Dark bottle-green painted brackets','paintedBracket',0x4b6656,.76),
    ('Dark oak in the shadowed rear bays','nanmu',0x362d24,.89),
    ('Timber chamber frames','chamberWood',0x80513a,.82),
    ('Dark green hardwood lattice','paintedBracket',0x455b45,.79),
    ('Smoked paper backing','nanmu',0x677362,.78),
    ('Afternoon light through carved window','nanmu',0x8f9680,.80),
    ('Patinated yellow brass edging','stoneCoping',0xb88a42,.66),
    ('Carved lacquered ceremonial timber','chamberWood',0x955c2a,.70),
    ('Dark red carpet and dais','paintedBracket',0x78392f,.93),
    ('Brocade gold cushion','paintedBracket',0xc6a64c,.92),
    ('Indigo ribbon at the edge of the table cloth','paintedBracket',0x283a74,.86),
    ('Satin feather fan on a brass pole','paintedBracket',0x59715b,.86),
    ('Aged incense bronze','stoneCoping',0x756247,.68),
):
    material=bpy.data.materials.new(name)
    tint=tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    material.diffuse_color=tint
    material.use_nodes=True
    node=material.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=tint
    node.inputs['Roughness'].default_value=roughness
    if kind=='shuifangPhoto':
        tex=material.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image=photo
        material.node_tree.links.new(tex.outputs['Color'],node.inputs['Base Color'])
        material.node_tree.nodes.active=tex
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



layout=json.loads((ROOT/'src/buildings/shuifangLayout.json').read_text())
heading=math.radians(layout['heading'])
width=layout['width']
depth=layout['depth']
front=layout['frontDepth']
rear=layout['rearEnd']
rear_w=layout['rearWidth']
rng=random.Random(1708)
roof_tile='Weathered gray clay'
ridge='Cool gray ridge caps'
brick='Photo gray brick'
stone='Light dressed stair edges'
foundation='Gray foundation and mortar'
timber='Dark oak in the shadowed rear bays'
red='Deep red border rails'
green='Dark bottle-green painted brackets'
gold='Patinated yellow brass edging'
pave='Gray courtyard paving'

def roof(cx,cz,y,w,d,rise,*,hip=0.42,lower=False):
    """A concave tile bed and layered barrel tiles; short lower hips reveal the upper gable."""
    ridge_x=w*.73
    for side in (0,) if lower else range(4):
        end=side>=2
        sign=1 if side%2==0 else -1
        extent=hip if end else 1

        def point(u,t,lift=0):
            x=w+(ridge_x-w)*min(1,t/hip)
            z=d*(1-t)
            height=y+rise*(.36*t+.64*t*t)+.48*abs(u)**9*(1-t)**3+lift
            if end:
                return (cx+sign*x,height,cz-sign*z*u)
            return (cx+sign*x*u,height,cz+sign*z)

        cols,rows=36,12
        pts=[point(2*i/cols-1,extent*j/rows) for j in range(rows+1) for i in range(cols+1)]
        uv=[atlas('tile',.12+.75*i/cols,.16+.66*j/rows) for j in range(rows+1) for i in range(cols+1)]
        faces=[(k,k+1,k+cols+2,k+cols+1) for j in range(rows) for i in range(cols) for k in (j*(cols+1)+i,)]
        mesh('Continuous charcoal clay roof beneath tile rows',pts,faces,roof_tile,uv=uv)
        n=round((d if end else w)*2/.32)
        for layer,rows,width in (('near',11,4),('far',4,3)):
            points,uv,faces=[],[],[]
            for i in range(n):
                u=2*(i+.5)/n-1
                offset=len(points)
                shade=rng.uniform(.16,.84)
                for j in range(rows+1):
                    t=extent*j/rows
                    for k in range(width):
                        v=2*k/(width-1)-1
                        lift=.012+.087*math.sqrt(max(0,1-v*v))
                        points.append(point(u+.60*v/n,t,lift))
                        uv.append(atlas('tile',shade+.017*v,.37+.35*t))
                for j in range(rows):
                    for k in range(width-1):
                        a=offset+j*width+k
                        faces.append((a,a+1,a+width+1,a+width))
            mesh('Tiered grey barrel courses',points,faces,roof_tile,layer=layer,uv=uv)
        for i in range(n):
            x,Y,z=point(2*(i+.5)/n-1,0,.082)
            a=sign*math.pi/2 if end else (0 if sign>0 else math.pi)
            box('Inscribed clay drip cap at the individual tile',x,Y-.135,z,.192,.143,.169,ridge,angle=a,
                bevel=.035,layer='near')
            for j in range(2):
                x,Y,z=point(2*(i+.5)/n-1,.046+j*.029,-.205-j*.11)
                box('Rafter end under curved tile',x,Y-.072,z,.103,.135,.27,red if i%3==0 else timber,angle=a,
                    bevel=.012,layer='near')
        for j in range(28):
            u,v=[2*q/28-1 for q in (j,j+1)]
            edge('Continuous dark red fascia',point(u,0,-.054),point(v,0,-.054),.238,.195,red)
            edge('Inboard dark roof lining',point(u,.045,-.235),point(v,.045,-.235),.51,.15,timber)
        if end:
            coords=[atlas('brick',u,v) for u,v in ((.10,.13),(.91,.13),(.50,.92))]
            mesh('Pale recessed triangular gable panel',[
                (cx+sign*ridge_x,point(0,hip)[1]-.035,cz-d*(1-hip)),
                (cx+sign*ridge_x,point(0,hip)[1]-.035,cz+d*(1-hip)),
                (cx+sign*ridge_x,y+rise-.061,cz)],[(0,1,2)],brick,uv=coords)
        else:
            for s in (-1,1):
                for j in range(16):
                    lo,hi=[q/16 for q in (j,j+1)]
                    edge('Angular raised end ridge',point(s,lo,.075),point(s,hi,.075),.228,.205,ridge)
                x,Y,z=point(s,0,.019)
                round_post('Little grey lip finish at the tile hip',x,z,[(Y,.084),(Y+.143,.116),(Y+.289,.044)],
                           ridge,sectors=10)
    for j in range(24):
        u,v=[2*i/24-1 for i in (j,j+1)]
        a,b=[(cx+u*ridge_x,y+rise+.1+.15*abs(u)**10,cz) for u in (u,v)]
        edge('Dark iron-gray main ridge',a,b,.295,.255,ridge)
    for sign in (-1,1):
        round_post('Silhouette of zoomorphic clay ridge end',cx+sign*ridge_x,cz,
                   [(y+rise+.034,.138),(y+rise+.197,.171),(y+rise+.36,.087),(y+rise+.435,.035)],
                   ridge,sectors=15)

floor=.59
eaves=4.87
bay=width/7


def stone_base(z,span,d,show_paint=True):
    box('Packed stone terrace core',0,-.62,z,span,floor+.44,d,foundation,bevel=.041)
    box('Dressed nosing on the gray stone terrace',0,floor-.184,z,span+.09,.184,d+.09,stone,bevel=.028)
    if not show_paint:
        return
    for a in (0,math.pi):
        for j in range(math.ceil(span/1.78)):
            count=math.ceil(span/1.78)
            x0=span*(j/count-.5)
            picture('Quiet photographed limestone joints',a,x0+.008,x0+span/count-.008,.044,
                    floor-.169,d*.5+z*math.cos(a)+.025,'plinth','Layered stone face')


def stairs(z,a,w):
    for t in range(3):
        top=floor-.155*(t+1)
        p=z+.19+.38*t
        panel('Three shallow stone treads',a,0,-.14,p,w,top+.14,.405,stone,bevel=.022)
    for s in (-1,1):
        for offset in (4.5,w*.49):
            u=s*offset
            edge('Slightly ramped monolithic stone dividing strip',frame(a,u,floor-.039,z-.065),
                 frame(a,u,.078,z+1.154),.304,.157,stone,bevel=.023)


def column(x,z,y=floor):
    round_post('Limestone shoe under lacquered column',x,z,[(y,.245),(y+.083,.270),(y+.169,.219)],stone,sectors=16)
    round_post('Vermilion taper on a visible roof-bearing column',x,z,
               [(y+.155,.194),(y+.343,.198),(eaves-.34,.164)],'Vermilion painted timber posts',sectors=20)
    y=eaves-.87
    round_post('Painted bands at the front of the mortise',x,z,[(y,.174),(y+.044,.177),(y+.212,.172)],green,
               sectors=16,layer='near')


def lattice(name,x,y,z,w,h,angle=0,luminous=False):
    panel(name+' shaded green backing',angle,x,y,z-.058,w,h,.073,
          'Afternoon light through carved window' if luminous else 'Smoked paper backing')
    panel(name+' upper and lower sash',angle,x,y,z,w,.055,.072,red,bevel=.007)
    panel(name+' upper and lower sash',angle,x,y+h-.053,z,w,.055,.072,red,bevel=.007)
    for s in (-1,1):
        panel(name+' continuous vertical sash',angle,x+s*(w/2-.033),y,z,.065,h,.071,red,bevel=.009)
    for i in range(6):
        u=x+(i-2.5)*(w-.14)/5
        panel(name+' slender continuous long grille',angle,u,y+.062,z+.007,.021,h-.119,.027,
              'Dark green hardwood lattice',layer='near')
    for i in range(8):
        Y=y+.12+i*(h-.24)/7
        panel(name+' repeated square lattice rails',angle,x,Y,z+.015,w-.12,.021,.027,
              'Dark green hardwood lattice',layer='near')
        for k in (-.25,.25):
            panel(name+' short return inside the fret',angle,x+k*(w-.10),Y+.039,z+.024,.021,.057,.029,
                  'Dark green hardwood lattice',layer='near')


def shutter(angle,x,y,z,w,h,raised=False):
    panel('Recessed old red shutter back',angle,x,y,z-.12,w,h,.11,red,bevel=.011)
    bottom=.37 if raised else 1.19
    lattice('Fine upright green door lattice',x,y+bottom,z,w,h-bottom-.039,angle)
    picture('Gilt flowering patterns on red lacquer',angle,x-w/2+.042,x+w/2-.042,y+.032,y+bottom-.008,z+.026,
            'panel','Reproduced gilded lower panels')
    for s in (-1,1):
        panel('Moulded vertical rim of a red screen',angle,x+s*(w/2-.019),y,z+.017,.039,h,.083,red,bevel=.008)
    for yy in (y+.012,y+bottom-.014,y+h-.016):
        panel('Shallow painted rail around the shutter',angle,x,yy,z+.026,w,.043,.081,red,bevel=.01)


def architrave(angle,z,w,bays,level=eaves):
    panel('Blue green mass of the continuous architrave',angle,0,level-.69,z,w,.62,.54,green,bevel=.032)
    pitch=w/bays
    for i in range(bays):
        x=pitch*(i+.5-bays/2)
        picture('Muted painted field in the upper beam',angle,x-pitch*.48,x+pitch*.48,level-.60,level-.15,z+.276,
                'beam','Roof beam with photographed paint')
        picture('Photographed small painted rafter ends under the roof',angle,x-pitch*.49,x+pitch*.49,level-.154,level-.032,z+.281,
                'rafters','Red ends of the photographed rafters')
    for i in range(bays+1):
        u=pitch*(i-bays/2)
        for h in range(3):
            panel('Three stepped timber bracket tiers',angle,u,level-.775+h*.114,z+.10+h*.080,
                  .32+h*.12,.109,.39+h*.12,green,bevel=.018,layer='near')
        for s in (-1,1):
            lo,hi=sorted((u+s*.035,u+s*.52))
            picture('Weathered shoulder with gold edge',angle,lo,hi,level-.789,level-.55,z+.306,
                    'bracket','Bracket grain from another resort porch')


def front_joinery():
    z=front
    for j in range(8):
        x=(j-3.5)*bay
        column(x,z if 1<=j<=6 else depth*.5)
    for i in range(7):
        x=(i-3)*bay
        outer=i in (0,6)
        v=depth/2-.025 if outer else z-.019
        f=floor+(.685 if outer else 0)
        if outer:
            box('Raised gray-brick sill of the retired side windows',x,floor,v-.19,bay-.08,.685,.44,foundation)
            picture('Old bricks lining the raised outer window sill',0,x-bay/2+.035,x+bay/2-.035,
                    floor+.019,floor+.667,v+.045,'brick',brick)
        for k in range(5):
            b=x+(k-2)*(bay-.12)/5
            w=(bay-.17)/5
            if i==3 and k in (1,2,3):
                if k!=2:
                    continue
                for side in (-1,1):
                    # The center remains open, with the individual folded leaf edges visible.
                    column_x=side*w*1.54
                    box('Folded open center casement leaf',column_x,floor,z-.32,.081,3.23,.65,red,bevel=.016)
                continue
            shutter(0,b,f,v,w,eaves-.83-f,outer)
        box('Solid top beam of a framed opening',x,eaves-.879,v,bay-.14,.159,.243,red,bevel=.024)
    architrave(0,front,5*bay,5)
    for side in (-1,1):
        center=side*3*bay
        box('Continuous timber wing between main and recessed front line',center,eaves-.731,depth/2,bay+.11,.62,.41,
            green,bevel=.028)
        picture('Painted recessed beam at the edge of the facade',0,center-bay*.48,center+bay*.48,
                eaves-.679,eaves-.244,depth/2+.214,'beam','Roof beam with photographed paint')
    plaque(0,eaves-.572,front+.322,2.73,.61,'frontSign','Replica blue name tablet')


def plaque(a,y,z,w,h,key,finish):
    panel('Bevelled timber support behind inscription',a,0,y-.041,z,w+.105,h+.094,.13,timber,bevel=.029)
    picture('Painted inscription in traditional right to left order',a,-w*.5,w*.5,y,y+h,z+.071,key,finish)


def shell():
    # Side walls, a three-bay rear outshot and the separately modelled south porch.
    for s in (-1,1):
        side=s*math.pi/2
        panel('Solid gray brick flank of the main hall',side,0,floor,width*.5-.12,depth-.08,4.12,.25,
              foundation,bevel=.031)
        for j in range(6):
            step=depth/6
            u=step*(j-3)
            picture('Dark gray brick under the hip',side,u+.008,u+step-.008,floor+.032,eaves-.17,width*.5+.014,
                    'brick',brick)
        panel('End wall of the north three-bay outshot',side,-s*(rear-depth/2)/2,floor,rear_w*.5-.059,
              abs(rear+depth/2)+.13,3.88,.23,foundation,bevel=.023)
        for v in (-2.5,2.5):
            x=s*9.144
            box('Interior framing stays behind the outdoor face',x,floor,v,11.91,4.1,.20,timber)
    panel('High rear nave beam',math.pi,0,eaves-.59,-rear,rear_w, .68,.42,green)
    architrave(math.pi,-rear-.05,rear_w,3,eaves-.17)
    for s in (-1,1):
        x=s*(rear_w*.5+width*.5)/2
        box('Grey rear wall alongside the projecting north wing',x,floor,-depth/2,
            (width-rear_w)/2,4.18,.31,foundation,bevel=.029)
        for j in range(3):
            u=-x+(j-1)*(width-rear_w)/6
            picture('Weathered north-facing wall material',math.pi,u-1.27,u+1.27,floor+.055,eaves-.112,
                    depth/2+.165,'brick',brick)
    for i in range(3):
        for j in range(4):
            p=rear_w/3
            u=(i-1)*p+(j-1.5)*p/4
            shutter(math.pi,u,floor+.16,-rear+.007,p/4-.045,3.61)
    for u in (-rear_w/2,-rear_w/6,rear_w/6,rear_w/2):
        column(u,rear+.10)


def chamber():
    # A view into the documented post-2019 display composition.
    box('Interior floor under the display dais',0,floor-.17,-1.9,8.58,.168,14.69,timber)
    for j in range(12):
        for i in range(7):
            flag('Old stone running through the chamber',(i-3)*1.19,-7.84+j*1.20,floor+.006,
                 1.172,1.184,'paving',pave,variation=(i+j)%4)
    for s in (-1,1):
        side=s*math.pi/2
        panel('Dark timber partition between the interior bays',side,0,floor,4.29,11.26,4.08,.21,timber)
        for j in range(6):
            z=(j-2.5)*1.56
            u=s*z
            panel('Recessed framed wall panel',side,u,floor+.31,-4.154,1.38,2.82,.09,
                  'Timber chamber frames',bevel=.027)
            picture('Darkened photographic timber within the recessed wall panels',side,u-.62,u+.62,
                    floor+.43,3.54,-4.101,'wood','Natural old red painted wood')
            for x in (-.64,.64):
                panel('Thin brass line on the chamber frame',side,u+x,floor+.42,-4.083,.022,2.62,.024,gold)
            if j in (1,2,3,4):
                lattice('Paper-backed inset inner grille',u,floor+1.29,-4.051,1.13,1.61,side,luminous=True)
    plaque(0,3.72,-4.67,2.46,.53,'innerSign','Replica pale hall inscription')
    for i in range(9):
        for j in range(12):
            x=(i-4)*.91
            z=-.36+(j-5.5)*.83
            flag('Hand-painted coffer in teal and old gold',x,z,eaves-.46,.89,.81,'coffer',
                 'Gilt medallion in a painted ceiling square')
        box('Dark red timber between painted coffers',x-.451,eaves-.56,-.36,.050,.124,10.03,red)
    for j in range(13):
        z=-.36+(j-6)*.83
        box('Short dark red rail between the painted coffers',0,eaves-.55,z,8.25,.11,.035,red)
    box('Ceiling skin above the painted square coffers',0,eaves-.393,-.36,8.28,.103,10.11,timber)
    # Low red-carpeted dais, central throne and paired fans.
    z=-2.93
    box('Low timber foundation of the red dais',0,floor,z,4.53,.255,2.53,'Carved lacquered ceremonial timber',bevel=.067)
    box('Burgundy carpeting taken up to the front of the dais',0,floor+.23,z,4.44,.084,2.48,'Dark red carpet and dais',bevel=.018)
    box('Gilt moulding at the front of the dais',0,floor+.056,z+1.247,4.44,.09,.087,gold,bevel=.025)
    box('Brocaded backdrop before the chamber wall',0,floor+.33,-4.55,2.12,2.63,.16,
        'Brocade gold cushion',bevel=.039)
    picture('Decorative longevity character behind the seat',0,-.89,.89,floor+1.36,3.55,-4.456,
            'longevity','Redrawing of the imperial longevity piece')
    box('Raised timber throne seat',0,floor+.66,z,1.68,.29,1.01,'Carved lacquered ceremonial timber',bevel=.089)
    box('Gold covered seat cushion',0,floor+.922,z+.006,1.42,.151,.79,'Brocade gold cushion',bevel=.070)
    box('Carved throne back',0,floor+.80,z-.45,1.51,1.29,.229,'Carved lacquered ceremonial timber',bevel=.11)
    outline=[(-.51,.84),(.51,.84),(.61,1.38),(.48,1.80),(.20,1.94),(0,2.08),(-.20,1.94),(-.48,1.80),(-.61,1.38)]
    mesh('Gilded curved back pad of the throne',[(x,floor+y,z-.328) for x,y in outline],
         [tuple(range(len(outline)))],'Brocade gold cushion')
    table_z=z+1.09
    for x in (-1.14,1.14):
        for side in (-1,1):
            box('Quiet timber feet under the ceremonial table',x,floor+.28,table_z+side*.368,.106,.73,.11,
                'Carved lacquered ceremonial timber',bevel=.020)
    box('Dark shallow rectangular tabletop and apron',0,floor+1.001,table_z,2.62,.132,.94,
        'Carved lacquered ceremonial timber',bevel=.042)
    for side in (-1,1):
        box('Gold silk cloth over the table apron',0,floor+.537,table_z+side*.474,2.49,.465,.044,
            'Brocade gold cushion',bevel=.018)
        for x in (-.97,.97):
            box('Blue ribbon breaking the cloth drape',x,floor+.505,table_z+side*.50,.092,.49,.031,
                'Indigo ribbon at the edge of the table cloth',bevel=.011)

    for s in (-1,1):
        box('Shaped throne arm',s*.80,floor+.82,z,.155,.421,.93,'Carved lacquered ceremonial timber',bevel=.054)
        for v in (-.34,.35):
            round_post('Foot below the lacquered throne',s*.64,z+v,[(floor+.25,.071),(floor+.48,.104),
                       (floor+.689,.065)],'Carved lacquered ceremonial timber',sectors=12)
        x=s*1.80
        round_post('Bronzed fan stand and narrow shaft',x,z-.42,[(floor+.30,.202),(floor+.39,.159),
            (floor+.44,.045),(floor+2.16,.037)],'Aged incense bronze',sectors=12)
        pt=[(x+.35*math.sin(a*math.tau/20),floor+2.337+.405*math.cos(a*math.tau/20),z-.42) for a in range(20)]
        mesh('Oval silhouette of an attendant feather fan',pt,[tuple(range(20))],
             'Satin feather fan on a brass pole')
        for j in range(6):
            u=(j-2.5)*.098
            box('Fan vane stem',x+u,floor+2.17,z-.411,.012,.37-abs(u)*.49,.031,gold,layer='near')
    round_post('Shallow round bronze incense censer',0,table_z,[(floor+1.131,.103),(floor+1.172,.143),(floor+1.230,.195),
        (floor+1.341,.202),(floor+1.397,.151),(floor+1.425,.106)],'Aged incense bronze',sectors=20)
    for s in (-1,1):
        box('Wood display barrier end',s*1.39,floor,1.26,.104,.79,.098,red,bevel=.018)
    box('Low display barrier at the doorway sightline',0,floor+.70,1.26,2.86,.086,.092,red,bevel=.01)
    box('Low continuous bar of the barrier',0,floor+.18,1.26,2.86,.05,.067,red)
    for j in range(6):
        x=(j-2.5)*.471
        for sign in (-1,1):
            box('Slender alternating return of the key-fret barrier',x+sign*.125,floor+.22,1.26,.039,.52,.046,
                red,layer='near')
        box('Inset horizontal step of the key-fret barrier',x,floor+.38+(j%2)*.12,1.26,.27,.046,.046,
            red,layer='near')


stone_base(0,width+.91,depth+.42)
stone_base((front+depth/2)*.5,5*bay+.37,front-depth/2+.29,show_paint=False)
stone_base((rear-depth/2)*.5,rear_w+.39,-rear-depth/2+.37)
stairs(front+.16,0,5*bay+.29)
stairs(-rear+.13,math.pi,rear_w+.05)
front_joinery()
shell()
chamber()
roof(0,0,eaves,16.29,6.14,3.17)
roof(0,-8.86,eaves-.48,8.12,3.18,2.48)
# The south outshot's shallow lean-to emerges below the continuous main roof.
roof(0,5.01,eaves-.07,11.55,2.10,.77,lower=True)
for j in range(22):
    for i in range(3):
        flag('Individually dressed pavers along the courtyard axis',(i-1)*1.05,
             7.48+j*.725,.041,1.03,.700,'paving',pave,variation=(i+j)%4)
for j in range(3):
    for i in range(15):
        x=(i-7)*1.52
        if abs(x)>1.65:
            flag('Side court stone strips',x,7.84+j*.804,.039,1.491,.784,'paving',pave,variation=(i+2*j)%4)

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
            view.region_3d.view_location=(0,-1,2.8)
            view.region_3d.view_rotation=Vector((-.31,.88,-.33)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=45
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'水芳岩秀_乐寿堂.blend'))
export_glb(scene,args.output/'水芳岩秀_乐寿堂.glb',export_extras=True)
