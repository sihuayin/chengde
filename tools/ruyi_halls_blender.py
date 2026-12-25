"""Model the first two axial buildings of Ruyi Isle in Blender."""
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
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-ruyi')
parser.add_argument('--runtime',type=Path,default=ROOT/'src/buildings/models/ruyiHallsMesh.js')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
regions=json.loads((ROOT/'src/buildings/ruyiPhotoRegions.json').read_text())
provenance=json.loads((ROOT/'docs/v448/ruyi-photo-provenance.json').read_text())
sources=provenance['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Photo credits']='\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    provenance['atlasLicense']+' · '+provenance['atlasLicenseUrl'],
])
photo=bpy.data.images.load(str(ROOT/'src/buildings/ruyiPhoto.webp'))
photo.pack()

layers={}
for key,name in (
    ('near','Near details · barrel tiles, lattice and bracket arms'),
    ('shared','Shared geometry · Wushu Qingliang entrance and Yanxun Mountain Hall'),
    ('far','Simplified gray tile ridges'),
):
    layers[key]=bpy.data.collections.new(name)
    scene.collection.children.link(layers[key])

materials,finishes={},{}
for name,kind,color,roughness in (
    ('Grey photograph roof tile','ruyiPhoto',0xffffff,.76),
    ('Photo dressed grey bricks','ruyiPhoto',0xe6e9e2,.9),
    ('Photo weathered limestone','ruyiPhoto',0xeeeae2,.88),
    ('Photo grey flagstone','ruyiPhoto',0xdedbd1,.91),
    ('Photo beam field','ruyiPhoto',0xffffff,.77),
    ('Photo small enamel panels','ruyiPhoto',0x566a60,.75),
    ('Photo painted cloud bracket','ruyiPhoto',0xffffff,.77),
    ('Recreated blue gate plaque','ruyiPhoto',0xffffff,.74),
    ('Recreated dark hall plaque','ruyiPhoto',0xffffff,.77),
    ('Photo worn chestnut joinery','ruyiPhoto',0xffffff,.80),
    ('Red framing','paintedBracket',0x8d4434,.72),
    ('Faded green-gray wood','paintedBracket',0x50665a,.81),
    ('Iron gray tile hips','stoneCoping',0x74766a,.86),
    ('Mortise beneath painted eaves','nanmu',0x342e28,.87),
    ('Pale stair and column shoes','stoneCoping',0xb1a28b,.90),
    ('Shutter oak lining','beamX',0x695345,.81),
    ('Weathered red shutters','paintedBracket',0x8a4435,.76),
    ('Warm yellow gold line','paintedBracket',0xb89151,.74),
    ('Paving foundation','dressedFoundation',0x9f947f,.92),
    ('Dark grid screen','paintedBracket',0x4d5345,.85),
    ('Leaved window backing','nanmu',0x435345,.85),
    ('Dark gilded seat in the hall','paintedBracket',0x927444,.82),
    ('Burgundy covering on the hall platform','paintedBracket',0x714034,.88),
    ('Photo marks in old red lacquer','ruyiPhoto',0xffffff,.66),
    ('Photographed red door wood','ruyiPhoto',0xffffff,.68),
    ('Grey mortar','grayBrick',0x888479,.93),
    ('Strong blue painted fascia','paintedBracket',0x28546b,.77),
    ('Stained red lacquered column','paintedPost',0x945142,.68),
    ('Pale limestone plinth','stoneCoping',0xa39986,.88),
    ('Muted wood window frame','beamX',0x69473b,.82),
):
    mat=bpy.data.materials.new(name)
    tint=tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    mat.diffuse_color=tint
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=tint
    shader.inputs['Roughness'].default_value=roughness
    if kind=='ruyiPhoto':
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



layout=json.loads((ROOT/'src/buildings/ruyiLayout.json').read_text())
heading=math.radians(layout['heading'])
gate_z=layout['gateDepth']
hall_w=layout['hallWidth']
hall_d=layout['hallDepth']
gate_w=layout['gateWidth']
gate_d=layout['gateHalfDepth']*2
rng=random.Random(1704)
roof_tile='Grey photograph roof tile'
ridge='Iron gray tile hips'
brick='Photo dressed grey bricks'
lime='Photo weathered limestone'
paving='Photo grey flagstone'
red='Red framing'
muted='Muted wood window frame'
green='Faded green-gray wood'
blue='Strong blue painted fascia'
gold='Warm yellow gold line'
timber='Mortise beneath painted eaves'
stone='Pale stair and column shoes'
foundation='Paving foundation'

def roof(cx,cz,y,w,d,rise,*,hip=0.42):
    """A concave tile bed and layered barrel tiles; short lower hips reveal the upper gable."""
    ridge_x=w*.73
    for side in range(4):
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

def plinth(z,w,d,y,step_w,*,split=False):
    box('Grey coursed foundation below the veranda',0,-.93,z,w,y+.78,d,foundation,bevel=.047)
    box('Pale overhanging dressing on the low stone base',0,y-.153,z,w+.09,.153,d+.11,stone,bevel=.038)
    for angle in (0,math.pi):
        v=z*math.cos(angle)+d*.5+.015
        for i in range(math.ceil(w/1.55)):
            n=math.ceil(w/1.55)
            u=(i/n-.5)*w
            picture('Grey stone face to the plinth',angle,u+.017,u+w/n-.018,.031,y-.166,v,'limestone',lime)
        n=3 if split else 2
        run=.430 if split else .39
        for i in range(n):
            top=y-i*y/(n+.26)-.018
            p=v+.12+i*run
            panel('Broad stair descended in shallow stone treads',angle,0,-.117,p,step_w,top+.117,run+.022,stone,
                  bevel=.027)
            for s in (-1,1):
                panel('Shallow stone cheek beside stair',angle,s*(step_w*.5+.16),-.115,p,.335,top+.147,run+.029,
                      foundation,bevel=.021)
        if split:
            for s in (-1,1):
                x=s*4.53
                edge('Unbroken sloped cheek in the three-part stone stair',
                     frame(angle,x,y+.016,v-.084),frame(angle,x,.052,v+.12+run*(n-.54)),.48,.143,stone,
                     bevel=.026)

def shutter(angle,u,y,v,w,h,*,bright=False):
    outer=red if bright else muted
    panel('Framed dark backing in recessed wooden shutter',angle,u,y,v-.08,w-.027,h,.129,'Leaved window backing',
          bevel=.014)
    for s in (-1,1):
        panel('Deep-set stile of a gridded shutter',angle,u+s*(w*.5-.048),y,v+.036,.081,h,.103,outer,
              bevel=.014)
    for y0 in (0,.66,1.31,h-.079):
        panel('Bronzed horizontal stile of the old shutter',angle,u,y+y0,v+.064,w-.061,.073,.126,outer,
              bevel=.015)
    for i in range(2):
        lo=y+.084+i*.66
        picture('Age marks from photographed wood door',angle,u-w*.5+.087,u+w*.5-.087,lo,lo+.535,v+.019,
                'redGrain' if bright else 'timber','Photographed red door wood' if bright else 'Photo worn chestnut joinery')
    for k in range(6):
        X=u+(k-2.5)*(w-.218)/5
        panel('Slim vertical grille in upper window',angle,X,y+1.36,v+.028,.031,h-1.44,.044,'Dark grid screen',
              layer='near')
    for k in range(7):
        Y=y+1.39+(h-1.53)*k/6
        panel('Horizontal lattice with small square openings',angle,u,Y,v+.042,w-.15,.029,.041,green,layer='near')
    if bright or w>.92:
        for s in (-1,1):
            panel('Fine key pattern at the base of the gate shutter',angle,u+s*w*.24,y+.146,v+.045,.036,.375,.029,
                  gold,layer='near')

def column(x,z,y,h,*,bright=False):
    round_post('Rounded stone column foot',x,z,[(y,.242),(y+.073,.265),(y+.15,.222)],stone,sectors=15)
    round_post('Tapered lacquered column',x,z,[(y+.142,.193),(y+.32,.203),(h,.162)],
               'Stained red lacquered column' if bright else 'Weathered red shutters',sectors=20)
    for iy in (y+.33,h-.28):
        round_post('Faded red edge on projecting timber collar',x,z,[(iy,.187),(iy+.045,.201),(iy+.098,.192)],
                   red,sectors=12,layer='near')

    # Add a stepped stone seat with a recessed neck beneath each column.
    round_post('Worn drum moulding',x,z,[(y+.035,.253),(y+.061,.28),(y+.097,.277),
               (y+.124,.246),(y+.15,.235),(y+.177,.214)],stone,sectors=18,layer='near')
    round_post('Dark lacquer foot ring',x,z,[(y+.165,.207),(y+.188,.219),(y+.219,.206)],
               muted,sectors=18,layer='near')


def fretwork(angle,u,y,v,sign):
    # Short returned timber braces with an open triangular recess. The
    # lower horizontal member stops just short of the next vertical support.
    def pt(dx,dy):
        return frame(angle,u+sign*dx,y+dy,v)
    edge('Chamfered diagonal under eave',pt(.12,-.79),pt(.83,-.175),.125,.111,red,
         layer='near',bevel=.014)
    edge('Lower painted bracket return',pt(.12,-.72),pt(.40,-.72),.134,.083,green,
         layer='near',bevel=.012)
    for j in range(3):
        t=.29+.155*j
        panel('Pierced bracket rib',angle,u+sign*t,y-.599+.132*j,v,.048,
              .338-.092*j,.083,green,layer='near')
    panel('Gilded bracket terminal',angle,u+sign*.398,y-.805,v,.071,.094,.155,gold,
          layer='near',bevel=.012)


def beamwork(z,y,w,spacing,*,bright=False):
    horizon=2.88 if bright else 6.52
    name='gateSign' if bright else 'hallSign'
    finish='Recreated blue gate plaque' if bright else 'Recreated dark hall plaque'
    for side in (-1,1):
        a=0 if side>0 else math.pi
        front=z*side+horizon
        y0=y-.63
        panel('Continuous beam deep below the rafters',a,0,y0,front,w+.66,.631,.38,blue if bright else timber,
              bevel=.033)
        panel('Long lacquer border band below visible painted face',a,0,y0+.03,front+.193,w+.71,.071,.048,
              red,bevel=.011)
        for i in range(len(spacing)-1):
            lo,hi=spacing[i],spacing[i+1]
            u=(lo+hi)*.5
            picture('Rectified painted architrave appearance',a,lo+.13,hi-.13,y0+.144,y0+.514,front+.198,
                    'beam' if bright else 'beamEnds','Photo beam field' if bright else 'Photo small enamel panels')
            panel('Gold trim on enclosure of transom woodwork',a,u,y0+.087,front+.203,hi-lo-.14,.023,.038,gold,
                  layer='near')
        for i,u in enumerate(spacing):
            if bright or side>0:
                for sign in (-1,1):
                    if 0<=i+sign<len(spacing):
                        fretwork(a,u,y0,front+.045,sign)
            for j in range(3):
                panel('Stack of sculpted Qing bracket arms',a,u,y0-.20+j*.149,front-.01+j*.094,.35+.18*j,.144,
                      .38+.14*j,green if j!=1 else blue,bevel=.021,layer='near')
            for sign in (-1,1):
                lo,hi=sorted((u+sign*.075,u+sign*.69))
                picture('Carved and painted bracket lip',a,lo,hi,y0-.29,y0-.104,front+.231,'bracket','Photo painted cloud bracket',
                        uv=None if sign>0 else ((1,0),(0,0),(0,1),(1,1)))
        if side>0:
            p=front+.241 if bright else front-.21
            v=y0+.10 if bright else y0-.99
            sw=3.06 if bright else 2.68
            panel('Dark bordered support of the horizontal name plaque',0,0,v-.029,p,sw+.09,.72,.13,muted,
                  bevel=.032)
            picture('Restruck gold calligraphy on the recreated plaque',0,-sw/2,sw/2,v,v+.652,p+.072,name,finish)

def gate():
    z=gate_z
    floor=.39
    top=4.61
    w,d=gate_w,gate_d
    plinth(z,w+.86,d+1.18,floor,7.80)
    # The center remains open and frames the second court through both elevations.
    posts=[(i-2.5)*w/5 for i in range(6)]
    for side in (-1,1):
        angle=0 if side>0 else math.pi
        for u in posts:
            x,Y,v=frame(angle,u,floor,z*side+2.87)
            column(x,v,Y,top-.29,bright=True)
        if side>0:
            for i in (-2,-1,1,2):
                bay=i*w/5
                for j in (-1.5,-.5,.5,1.5):
                    span=w/5/4
                    shutter(angle,bay+j*span,floor+.04,z*side+.02,span,3.18,bright=True)
        y=top-.55
        for i in range(36):
            u=(i-17.5)*w/36
            panel('Open key-fret transom at the lower beam',angle,u,y-.31,z*side+2.76,.037,.254,.065,gold,
                  layer='near')
        for u in (-w*.3,w*.3):
            panel('Red architrave below patterned board',angle,u,y-.37,z*side+2.79,w*.395,.081,.193,red,bevel=.014)
    for s in (-1,1):
        x=s*w*.5
        a=math.pi*.5*s
        panel('Side partition under the roof of the gate',a,-s*z,floor,w*.5-.085,d-.37,3.55,.23,'Grey mortar',bevel=.028)
        for j in range(2):
            u=-s*z+(-.25+.5*j)*(d-.43)
            picture('Aged photographed gray brick on the side wall',a,u-(d-.43)/4,u+(d-.43)/4,
                    floor+.04,3.91,w*.5+.036,'brick',brick)
        panel('Masonry cap behind side wall of gate',a,-s*z,3.77,w*.5,d+.11,.164,.28,stone,bevel=.023)
    box('Shadowed roof lining of the through hall',0,top-.196,z,w+.34,.174,d+.58,timber)
    beamwork(z,top,w,posts,bright=True)
    roof(0,z,top,12.32,3.99,2.66)
    for i in range(7):
        for j in range(5):
            flag('Individual stone slab through the gate floor',(i-3)*2.58,z+(j-2)*1.275,floor+.013,2.559,1.25,
                 'paving',paving,variation=(i+j)%4)

def hall():
    floor=.82
    top=5.82
    w=hall_w
    d=hall_d
    plinth(.34,w+1.78,d+2.39,floor,21.45,split=True)
    pitch=w/7
    for sign in (-1,1):
        box('Shadow behind the recessed main hall joinery',sign*(w*.25+.63),floor,-.41,w*.50-1.45,4.71,
            d-2.02,timber,bevel=.038)
    box('Deep shadow at the rear of the central bay',0,floor,-2.89,3.24,4.75,.42,timber,bevel=.034)
    box('Dark red raised floor behind the hall barrier',0,floor+.006,.42,2.87,.13,4.88,
        'Burgundy covering on the hall platform',bevel=.024)
    box('Seat of the throne visible past the door leaves',0,floor+.52,.35,1.08,.23,.72,
        'Dark gilded seat in the hall',bevel=.083)
    box('Gilded centre back of the hall seat',0,floor+.66,.025,.83,1.12,.18,'Dark gilded seat in the hall',bevel=.16)
    for side in (-1,1):
        box('Dark carved wing of the seat',side*.52,floor+.17,.31,.12,.79,.69,muted,bevel=.037)
        box('Inboard dark return to the central gallery',side*1.27,floor+.14,1.41,.11,3.12,3.96,timber)

    for side in (-1,1):
        a=0 if side>0 else math.pi
        for i in range(8):
            u=(i-3.5)*pitch
            x,Y,z=frame(a,u,floor,4.53)
            column(x,z,Y,top-.36)
        for i in range(7):
            u=(i-3)*pitch
            for k in range(4):
                v=u+(k-1.5)*pitch/4
                if i==3 and k in (1,2) and side>0:
                    continue
                shutter(a,v,floor+.12,4.52,pitch/4,3.49)
        panel('Dark dado transom above the recessed front',a,0,floor+3.60,4.49,w-.48,.67,.37,muted,bevel=.028)
        for i in range(9):
            v=(i-4)*3.
            picture('Old matte painted upper panel',a,v-1.47,v+1.47,floor+3.66,floor+4.18,4.682,
                    'beamEnds','Photo small enamel panels')
    # Key-fret transom extends across the five-bay veranda.
    for j in range(5):
        u=(j-2)*pitch
        for y in (top-.97,top-.72):
            panel('Red framing above the portico opening',0,u,y,6.49,pitch-.18,.075,.153,red,bevel=.016)
        for v in (-1.32,-.86,-.34,.34,.86,1.32):
            panel('Deep green rectilinear grille under the painted beam',0,u+v,top-.89,6.51,.041,.211,.064,green,
                  layer='near')
    # Leave the center visually recessed and show the low red guard there.
    for i in range(8):
        x=(i-3.5)*.226
        box('Low narrow red bars in front of the main hall entrance',x,floor+.09,4.604,.066,.92,.061,red,bevel=.011)
    box('Horizontal rail in front of the main hall entrance',0,floor+.95,4.608,1.83,.075,.102,red,bevel=.019)
    posts=[(i-2.5)*pitch for i in range(6)]
    for x in posts:
        column(x,6.29,floor,top-.28)
    for i in range(9):
        for j in range(2):
            flag('Stone squares in the covered front corridor',(i-4)*3.07,5.16+j*1.038,floor+.016,
                 3.04,1.012,'paving',paving,variation=(i+j)%4)
    for s in (-1,1):
        a=math.pi*.5*s
        panel('Grey brick gable side beyond seven bays',a,0,floor,w*.5-.11,d-.13,4.79,.31,'Grey mortar',bevel=.04)
        for j in range(7):
            u=(j-3)*d/7
            picture('Shadowed grey side masonry',a,u-d/14+.008,u+d/14-.008,floor+.04,top-.17,w*.5+.057,
                    'brick',brick)
    box('Roof lining over the seven-bay main volume',0,top-.238,0,w+.22,.182,d+1.17,timber)
    box('Dark boards under the projecting front porch',0,top-.363,5.83,5*pitch+.71,.143,2.89,timber)
    beamwork(0,top-.15,5*pitch,posts)
    roof(0,-.20,top,15.97,7.15,3.48)

def apron_border():
    # Two staggered bands of edging on either side of the axial flagstones.
    for side in (-1,1):
        for i in range(29):
            z=8.55+i*.968
            x=side*2.438
            box('Dressed path curb',x,-.133,z+.483,.281,.185,.959,foundation,
                layer='shared',bevel=.013)
            flag('Varied stone edge cap',x,z+.483,.055,.265,.935,'limestone',lime,
                 layer='near',variation=(i+side)%4)
    # Timber sockets and tiny brass tips give a readable silhouette in
    # front of the dark porch without crossing the axial passage.
    for j in range(8):
        x=(j-3.5)*.226
        round_post('Barrier end cap',x,4.604,[(1.836,.051),(1.883,.068),
                   (1.924,.051),(1.946,.024)],gold,sectors=10,layer='near')


def court_paths():
    for z0,z1,w in ((44.12,49.7,4.85),(8.55,36.64,4.58),(-17.05,-7.81,3.54)):
        n=math.ceil((z1-z0)/.84)
        for i in range(n):
            dz=(z1-z0)/n
            for j in range(3):
                dw=w/3
                flag('Laid stone paving along the island axis',(j-1)*dw,z0+(i+.5)*dz,.044+(i%3)*.001,
                     dw-.021,dz-.017,'paving',paving,variation=(i+j)%4)
    box('Mortar under axial paving',0,-.087,22.595,4.61,.115,28.09,'Grey mortar')
    for side in (-1,1):
        box('Mortar beneath the transverse apron',side*6.88,-.092,9.71,8.55,.117,2.52,'Grey mortar')
        for j in range(3):
            for i in range(7):
                x=side*(2.60+(i+.5)*1.22)
                flag('Light gray stone in the front court',x,8.87+j*.84,.042,1.198,.817,
                     'paving',paving,variation=(i+j)%4)

gate()
hall()
court_paths()
apron_border()

for obj in scene.objects:
    obj.rotation_euler.z=heading
encode_runtime(args.runtime,Path(__file__).name,layers,finishes,position_scale=620)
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
            view.region_3d.view_location=(0,-17,2.4)
            view.region_3d.view_rotation=Vector((.41,.87,-.34)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=65
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'如意洲_无暑清凉与延薰山馆.blend'))
export_glb(scene,args.output/'如意洲_无暑清凉与延薰山馆.glb',export_extras=True)
