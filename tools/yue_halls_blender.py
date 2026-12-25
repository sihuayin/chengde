"""Build the island gate and study from photo references and estimated roof extents."""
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
from blender_building_export import encode_runtime, export_glb

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
mode=parser.add_mutually_exclusive_group()
mode.add_argument('--pavilion',action='store_true',help='Build Lengxiang Pavilion and its link to the west gallery')
mode.add_argument('--north',action='store_true',help='Build Yingxin Hall and the northern court')
parser.add_argument('--output',type=Path)
parser.add_argument('--runtime',type=Path)
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
site='leng' if args.pavilion else 'ying' if args.north else 'yue'
args.output=args.output or ROOT/f'build/blender-{site}'
args.runtime=args.runtime or ROOT/f'src/buildings/models/{site}HallsMesh.js'
args.output.mkdir(parents=True,exist_ok=True)
regions=json.loads((ROOT/'src/buildings/yuePhotoRegions.json').read_text())
provenance=json.loads((ROOT/'docs/v448/yue-photo-provenance.json').read_text())
sources=provenance['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Photo credits']='\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    provenance['inscriptions'],
    provenance['atlasLicense']+' · '+provenance['atlasLicenseUrl'],
])
photo=bpy.data.images.load(str(ROOT/'src/buildings/yuePhoto.webp'))
photo.pack()

layers={}
for key,name in (
    ('near','Near details · barrel tiles, lattice and bracket arms'),
    ('shared','Shared geometry · Moon gate, study, galleries and garden'),
    ('far','Simplified gray tile ridges'),
):
    layers[key]=bpy.data.collections.new(name)
    scene.collection.children.link(layers[key])

materials,finishes={},{}
for name,kind,color,roughness in (
    ('pine','yuePhoto',0xfff6e6,.52),('Wing clay','yuePhoto',0xe7e8e5,.78),
    ('bamboo','yuePhoto',0xfffaee,.59),('cloudEnd','yuePhoto',0xfff4e3,.64),
    ('Gallery clay','yuePhoto',0xebeae8,.79),
    ('Field clay','yuePhoto',0xf0f1ef,.77),('Hip clay','yuePhoto',0xe8eae8,.8),
    ('Kiln shadow','yuePhoto',0xbabcc2,.87),('Ridge clay','yuePhoto',0xd6d7d6,.78),
    ('barge','yuePhoto',0xfff3e7,.64),
    ('tile','yuePhoto',0xebece7,.73),('disc','yuePhoto',0xffffff,.75),
    ('drip','yuePhoto',0xf3f2eb,.76),('post','yuePhoto',0xfbf3ea,.62),
    ('stone','yuePhoto',0xfff6ea,.93),('paving','yuePhoto',0xf7f3ec,.90),
    ('path','yuePhoto',0xffffff,.91),('brick','yuePhoto',0xe8ede8,.88),
    ('neck','yuePhoto',0xffffff,.68),('bracket','yuePhoto',0xffffff,.68),
    ('beam','yuePhoto',0xf2fff9,.69),('fascia','yuePhoto',0xb1e7e2,.71),
    ('spray','yuePhoto',0xfff7ea,.66),('gate','yuePhoto',0xffffff,.70),('hall','yuePhoto',0xffffff,.70),
    ('apron','yuePhoto',0xffffff,.73),('scroll','yuePhoto',0xfff3de,.71),
    ('east','yuePhoto',0xffffff,.63),('west','yuePhoto',0xffffff,.63),
    ('ying','yuePhoto',0xffffff,.63),('hushan','yuePhoto',0xffffff,.63),
    ('leng','yuePhoto',0xffffff,.62),('honeycomb','yuePhoto',0xfff5e1,.69),
    ('roundel','yuePhoto',0xffffff,.63),('course','yuePhoto',0xfff9ed,.91),
    ('cranes','yuePhoto',0xfff7ef,.69),('Ink green','paintedBracket',0x1d544b,.67),
    ('Warm paper','architecturalLight',0xcd9961,.77),
    ('pendant','yuePhoto',0xffffff,.62),('floral','yuePhoto',0xfff6ec,.65),
    ('landscape','yuePhoto',0xfff8e6,.51),
    ('rosette','yuePhoto',0xfffaec,.57),
    ('blueLintel','yuePhoto',0xffffff,.71),('Wing blue','yuePhoto',0xbfc6cd,.71),('Arcade tile','yuePhoto',0xeeeae3,.75),
    ('giltPanel','yuePhoto',0xffffff,.60),('vine','yuePhoto',0xfdfaf0,.69),('wave','yuePhoto',0xffeed5,.71),
    ('Rear tile','yuePhoto',0xe1e0da,.76),('Rear lattice','paintedBracket',0x326658,.65),
    ('phoenix','yuePhoto',0xfffaf4,.69),('riser','yuePhoto',0xfff8ee,.92),
    ('bouquet','yuePhoto',0xffedd0,.62),('indigo','yuePhoto',0xffffff,.58),
    ('dragonRail','yuePhoto',0xfff4e2,.58),('chasedRim','yuePhoto',0xffefd5,.56),
    ('Chestnut','paintedBracket',0x965332,.62),('Cobalt','paintedBracket',0x193e88,.57),
    ('Ochre','paintedBracket',0xd69631,.72),
    ('Mortar grey','stoneCoping',0x625d55,.96),
    ('tendril','yuePhoto',0xfff4de,.66),('slate','yuePhoto',0xf9f7f2,.9),
    ('Slate shadow','yuePhoto',0xdeddd8,.91),('Slate sun','yuePhoto',0xfffcf4,.88),
    ('lampBand','yuePhoto',0xffffff,.62),('keyEnd','yuePhoto',0xffffff,.59),
    ('Lacquer grille','paintedBracket',0x316254,.62),('Inner grille','paintedBracket',0x345849,.69),
    ('Study lattice','paintedBracket',0x225650,.66),
    ('Vermilion','paintedBracket',0xa04333,.71),('Rosewood','paintedBracket',0x702f26,.77),
    ('Gold','paintedBracket',0xd4a955,.54),('Jade','paintedBracket',0x337b71,.68),
    ('Lapis','paintedBracket',0x294965,.70),('Eave shadow','nanmu',0x392623,.86),
    ('Glazing','gardenPane',0x273a36,.34),('Ash clay','stoneCoping',0x787874,.84),
    ('Sill','stoneCoping',0xb5a995,.87),('Base','dressedFoundation',0x8b8277,.9),
    ('Brickwork','grayBrick',0x696964,.91),('Silk','architecturalLight',0xcf3723,.68),
):
    material=bpy.data.materials.new(name)
    tint=tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    material.diffuse_color=tint
    material.use_nodes=True
    shader=material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=tint
    shader.inputs['Roughness'].default_value=roughness
    if kind=='yuePhoto':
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



layout=json.loads((ROOT/'src/buildings/yueLayout.json').read_text())
gate,hall=layout['gate'],layout['hall']
gf,hf=layout['gateFloor'],layout['hallFloor']
angle=math.radians(layout['heading'])
red,wood,gold,green,blue,dark='Vermilion','Rosewood','Gold','Jade','Lapis','Eave shadow'
ash,stone,base='Ash clay','Sill','Base'
rng=random.Random(1704)
sides=(-1,1)

def face(key,x,y,z,w,h,**kwargs):
    return picture(key,0,x-w/2,x+w/2,y,y+h,z,key,key,**kwargs)

def roof(cz,w,d,y,rise,*,compact=False,detailed=False):
    # Two matched eaves with a rolled crest, short hipped ends and recessed tympana.
    if detailed:
        import ying_roof_blender as detail
        kit=sys.modules[__name__]
    hip=.46
    def level(t):
        return y+rise*(.46*t+.54*t*t-.105*t**15)
    for side in range(4):
        end=side>=2
        sign=1 if side%2==0 else -1
        def at(u,t,h=0):
            sx=w-d*min(t,hip)
            sz=d*(1-t)
            x,z=(sign*sx,-sign*sz*u) if end else (sign*sx*u,sign*sz)
            return x,level(t)+.60*abs(u)**8*(1-t)**3+h,cz+z
        n=round(2*(d if end else w)/.254)
        run=hip if end else 1
        # Keep just the continuous bed and a few broad courses in distant shots.
        levels=[('shared',32,14),('near',5,12 if end else 18),('far',3,4 if end else 7)]
        if compact:
            levels=[('shared',24,10),('near',4,8 if end else 14),('far',3,3 if end else 5)]
        for layer,cols,rows in levels:
            if detailed and layer=='near':
                detail.covers(kit,at,n,run,d,side)
                # Keep the random sequence of the other roofs unchanged.
                for _ in range(n):rng.random()
                continue
            bed=layer=='shared'
            if detailed and bed:cols,rows=29,10 if end else 13
            points,faces,uv=[],[],[]
            for i in range(1 if bed else n):
                l=rng.uniform(.13,.79)
                for j in range(rows+1):
                    t=run*j/rows
                    for k in range(cols):
                        r=2*k/(cols-1)-1
                        u=r if bed else (2*i+1+.67*r)/n-1
                        h=0 if bed else .008+.093*math.sqrt(max(0,1-r*r))
                        if not bed and layer=='near' and j%2==1:
                            h+=.014
                        points.append(at(u,t,h))
                        uv.append(atlas('tile',.5+.48*u if bed else l+.021*r,.06+.87*t))
                        if j and k:
                            a=len(points)-cols-2
                            faces.append((a,a+1,a+cols+1,a+cols))
            mesh('Swept grey roof' if bed else 'Convex cover tiles',points,faces,'tile',uv=uv,layer=layer)
        for j in range(24):
            a,b=[2*k/24-1 for k in (j,j+1)]
            edge('Cinnabar fascia',at(a,0,-.045),at(b,0,-.045),.15,.18,red)
            if not detailed:
                edge('Eave soffit',at(a,.105,-.12),at(b,.105,-.12),d*.198,.20,dark)
        if detailed:
            detail.soffit(kit,at)
        # Profiled drip edges and the circular rosette face of every cover tile.
        for key in ['disc','drip','fascia']:
            pts,faces,uv=[],[],[]
            for i in range(n):
                u=(2*i+(key!='drip'))/n-1
                x,Y,z=at(u,0)
                if key=='disc':
                    ring=[(math.cos(j*math.tau/12),math.sin(j*math.tau/12)) for j in range(12)]
                    a,b,delta,dist=.091,.091,.011,.125
                elif key=='drip':
                    ring=[(-1,1),(-.76,-.24),(0,-1),(.76,-.24),(1,1)]
                    a,b,delta,dist=.125,.078,-.067,.116
                else:
                    if i%3:continue
                    ring=[(-1,-1),(1,-1),(1,1),(-1,1)]
                    x,Y,z=at(min(1,u+2/n),0)
                    a,b,delta,dist=.378,.09,-.216,.101
                off=len(pts)
                for U,V in ring:
                    A,B=(dist,-a*U) if end else (a*U,dist)
                    pts.append((x+sign*A,Y+delta+b*V,z+sign*B))
                    uv.append(atlas(key,.5+.48*U,.5+.48*V))
                faces.append(tuple(range(off,len(pts))))
            mesh('Photographic '+key,pts,faces,key,uv=uv,layer='near')
        if detailed:
            detail.mouths(kit,at,n,side)
        if end:
            if detailed:
                detail.gable(kit,sign,w-d*hip,cz,d,hip,level)
            X=sign*(w-d*hip)
            # Curved gable profile follows the rolled roof right to the crown.
            for sideZ in sides:
                for j in range(10):
                    t=hip+(1-hip)*j/10
                    t1=hip+(1-hip)*(j+1)/10
                    p,q=[(X,level(r)+.60*(1-r)**3,cz+sideZ*d*(1-r)) for r in (t,t1)]
                    edge('Gable verge',p,q,.2,.18,ash)
                    mesh('Recessed gable',[(X,level(hip)-.16,p[2]),(X,level(hip)-.16,q[2]),q,p],
                         [(0,1,2,3)],wood)
        else:
            for s in sides:
                if detailed:
                    detail.ridge(kit,at,s,hip)
                for j in range(10):
                    edge('Upturned hip roll',at(s,j*hip/10,.107),at(s,(j+1)*hip/10,.107),.236,.185,ash,layer='far' if detailed else 'shared')
        for i in range(0,n,2):
            u=(2*i+1)/n-1
            edge('Exposed rafter',at(u,.02,-.255),at(u,.32,-.28),.137,.115,green,layer='near')
    box('Recessed ceiling',0,y-.49,cz,w*2-1.3,.46,d*2-1.33,dark)
    box('Dark core below gables',0,y-.11,cz,2*(w-d*hip),level(hip)-y+.13,d*1.04,dark)

def shaft(x,z,bottom,top,lean=0,r=.19):
    round_post('Stone bearing',x,z,[(bottom,.252),(bottom+.066,.252),(bottom+.12,.216)],stone,sectors=12)
    pts,faces,uv=[],[],[]
    for j in range(3):
        y=[bottom+.085,bottom+.29,top][j]
        R=r*[.97,1,.91][j]
        for i in range(17):
            t=i*math.tau/16
            pts.append((x+lean*(y-bottom)/(top-bottom)+R*math.cos(t),y,z+R*math.sin(t)))
            uv.append(atlas('post',i/16,[0,.061,1][j]))
            if i and j:
                a=len(pts)-19
                faces.append((a,a+17,a+18,a+1))
    mesh('Tapered lacquer column',pts,faces,'post',uv=uv)

def painted_beam(bays,z,top,lean=0):
    box('Blue architrave',0,top-.61,z,2*bays[-1]+.42,.64,.43,blue)
    for a,b in zip(bays,bays[1:]):
        face('beam',(a+b)/2,top-.608,z+.222,b-a,.603)
    for i,h in enumerate([-.625,-.52,-.079]):
        box('Polychrome string course',0,top+h,z+.218,2*bays[-1]+.51,.04,.046,[green,gold,red][i])
    for x in bays:
        X=x-lean*x/bays[-1]
        box('Shoulder block',X,top-.677,z,.70,.71,.49,green)
        face('neck',X,top-.66,z+.253,.705,.72)
        for side in sides:
            # The outline trims the photographed cloud arm to a curved lower edge.
            poly=[(0,0),(1,0),(.85,.57),(.64,.53),(.53,.73),(.33,.71),(.24,1),(0,1)]
            pts=[(X+side*(.146+u*.69),top-.62-v*.302,z+.16) for u,v in poly]
            uv=[atlas('bracket',1-u,1-v) for u,v in poly]
            mesh('Carved cloud spandrel',pts,[tuple(range(8)) if side<0 else tuple(reversed(range(8)))],
                 'bracket',uv=uv)
            box('Crossbeam heel',X+side*.37,top-.768,z,.437,.22,.28,green)

def grille(x,y,z,w,h,count,finish):
    # Repeating linked rectangular fretwork, drawn as a single batch of thin rails.
    pts,faces=[],[]
    def bar(a,b,c,d):
        i=len(pts)
        pts.extend([(x+u,y+v,z) for u,v in [(a,b),(c,b),(c,d),(a,d)]])
        faces.append((i,i+1,i+2,i+3))
    pitch=w/count
    for j in range(count):
        u=j*pitch-w/2
        for s in sides:
            U=u+pitch*(.5+.29*s)
            bar(U-.013,0,U+.013,h)
        for frac in [.16,.5,.84]:
            v=frac*h
            bar(u,v-.014,u+pitch,v+.014)
        for frac in [.33,.67]:
            v=frac*h
            bar(u+pitch*.20,v-.013,u+pitch*.8,v+.013)
            bar(u+pitch*.48,v-.16*h,u+pitch*.52,v+.16*h)
    mesh('Linked key fret',pts,faces,finish,layer='near')

def plaque(name,z,y,w,h):
    box('Gilt frame',0,y-.023,z,w+.074,h+.046,.126,gold,bevel=.018)
    face(name,0,y,z+.068,w,h)

def terrace(cz,w,d,y,steps,foot):
    box('Dressed platform',0,-.53,cz,w*2,y+.4,d*2,base,bevel=.033)
    box('Projecting sill',0,y-.162,cz,w*2+.2,.16,d*2+.2,stone,bevel=.028)
    # The CC0 stone sample is a long single course. Offset successive joints
    # and crop the image to the actual length of each ashlar, including ends.
    rows=round((y-.08)/.31)
    rise=(y-.08)/rows
    for side in range(4):
        angle=side*math.pi/2
        span,depth=(w,d) if side%2==0 else (d,w)
        mid=-cz*round(math.sin(angle))
        depth+=cz*round(math.cos(angle))+.008
        count=round(span*2/1.64)
        pitch=span*2/count
        for row in range(rows):
            low=-.088+row*rise
            for i in range(count+row%2):
                p=(i-.5*(row%2))*pitch-span
                u0=max(-span,p)+.008
                u1=min(span,p+pitch)-.008
                length=(u1-u0)/(rise*10.7)
                a=.055+(.89-length)*((i*7+row*3+side)%11)/10
                b=a+length
                if (i+row)%2:a,b=b,a
                picture('Staggered stonework',angle,mid+u0,mid+u1,low,low+rise-.013,
                        depth,'course','course',uv=[(a,.1),(b,.1),(b,.92),(a,.92)])
    for i in range(16):
        x=w*((i+.5)/8-1)
        for j in range(8):
            flag('Stone flags',x,cz+d*((j+.5)/4-1),y+.004,w/8-.011,d/4-.009,
                 'paving','paving',variation=(i+j)%4)
    for i in range(steps):
        v=cz+d+.26+.36*i
        top=y-(y-foot)*(i+1)/(steps+1)
        box('Worn step',0,-.17,v,4.42,top+.17,.38,stone,bevel=.026)
        for j in range(-2,3):
            x=j*.879
            flag('Limestone tread',x,v,top+.004,.871,.345,'paving','paving',variation=(i+j)%4)
            face('riser',x,top-.149,v+.196,.87,.126)
            box('Chiselled nosing',x,top-.032,v+.165,.873,.029,.039,stone,layer='near',bevel=.006)
    for s in sides:
        edge('Sloping stair cheek',(s*2.38,y+.012,cz+d),(s*2.38,foot+.03,cz+d+.36*steps+.18),
             .37,.219,stone,bevel=.018)

def entrance():
    bays=layout['gateBays']
    terrace(gate,9.4,3.61,gf,3,.027)
    roof(gate,10.39,4.38,gf+4.16,1.89)
    for s in sides:
        z=gate+2.89*s
        for x in bays:
            shaft(x,z,gf,gf+3.85,-.136*x/bays[-1])
        if s==1:painted_beam(bays,z,gf+3.81,.136)
        else:
            box('North beam',0,gf+3.18,z,17.85,.65,.42,blue)
            for a,b in zip(bays,bays[1:]):
                picture('Court-facing flowers',math.pi,a,b,gf+3.205,gf+3.76,-z+.217,'beam','beam')
    for s in sides:
        for x in (2.10,5.43,8.72):
            box('Exposed ceiling bearer',s*x,gf+3.10,gate,.258,.62,6.23,wood)
        shaft(s*2.21,gate-.11,gf,gf+3.49,-.053*s)
    box('Recessed plaque bearer',0,gf+2.95,gate,10.77,.724,.34,wood)
    from yue_gate_blender import gate_details
    gate_details(sys.modules[__name__])
    # Leave the route open in place of the movable visitor barrier.
    for i in range(3):
        box('Court step',0,-.2,gate-3.85-i*.345,4.55,gf+.2-.138*(i+1),.369,stone,bevel=.018)

def study():
    bays=layout['hallBays']
    terrace(hall,12.06,5.15,hf,5,.263)
    roof(hall,13.09,6.04,hf+5.06,2.76)
    from jingji_blender import portico,bench,fieldstone
    from yue_arcades_blender import study_leaf,study_room
    kit=sys.modules[__name__]
    study_room(kit)
    fieldstone(kit)

    for s in sides:
        z=hall+s*4.51
        for x in bays:
            shaft(x,z,hf,hf+4.73,r=.223)
        if s==1:portico(kit,bays)
        else:box('Rear lintel',0,hf+4.06,z,22.85,.59,.41,wood)
        for x in bays:
            box('Deep porch beam',x,hf+3.92,hall+s*3.52,.32,.67,2.28,red)
    z=hall+3.04
    for i,(a,b) in enumerate(zip(bays,bays[1:])):
        x=(a+b)/2
        width=b-a-.26
        door=0<i<4
        Y=hf if door else hf+.905
        for j in range(6):
            study_leaf(kit,x+width*((j+.5)/6-.5),z,Y,width/6,hf+3.43-Y,door,j)
        box('Deep lintel',x,hf+3.44,z,width,.124,.28,red)
        grille(x,hf+3.57,z+.105,width,.39,10,gold)
        if not door:
            face('brick',x,hf+.018,z+.07,width,.88)
            bench(kit,x,width)
        face('floral',x,hf+3.951,z+.155,width,.232)
        box('Upper screen lintel',x,hf+3.925,z,width,.405,.295,wood)
        # The reverse elevation appears in the south-facing panorama of the north court.
        from mathutils import Matrix
        prior=set(scene.objects)
        for j in range(6):
            study_leaf(kit,-x+width*((j+.5)/6-.5),4.358,Y,width/6,hf+3.43-Y,door,j)
        box('Rear screen lintel',-x,hf+3.43,4.358,width,.13,.28,red)
        grille(-x,hf+3.56,4.405,width,.402,9,green)
        for ob in set(scene.objects)-prior:
            ob.data.transform(Matrix.Translation((0,-hall,0)) @ Matrix.Rotation(math.pi,4,'Z'))
    for j in range(5):
        y=hf-(hf-.32)*(j+1)/6
        v=hall-5.39-.369*j
        box('North entry tread',0,-.19,v,4.39,y+.19,.384,stone,bevel=.018)
        flag('North stone step',0,v,y+.006,4.32,.348,'paving','paving',variation=j%4)
    for s in sides:
        edge('North stair cheek',(s*2.34,hf+.012,hall-5.13),(s*2.34,.315,hall-7.14),.31,.159,stone)
    for x in bays:
        shaft(x,z,hf,hf+4.43,r=.177)

def courtyard():
    from yue_walk_blender import paving
    paving(sys.modules[__name__],hall+6.99,gate-4.69)
    a,b=gate+4.80,gate+11.56
    edge('Mortar under paving',(0,.052,a-.09),(0,.052,b+.09),3.25,.16,ash)
    for i in range(10):
        for j in range(-2,3):
            key='path' if abs(j)==2 else 'paving'
            flag('Approach paving',j*.65,a+(i+.5)*(b-a)/10,.072,.641,(b-a)/10-.011,
                 key,key,variation=(i+j)%4)
    box('Lake path bed',0,-.11,gate+12.344,37.42,.15,1.59,ash)
    for j in range(-19,20):
        for i in range(3):
            flag('Lakeside cross path',j*.96,gate+11.81+i*.534,.061,.951,.525,'path','path',variation=(i+j)%4)
    from yue_arcades_blender import build_arcades
    build_arcades(sys.modules[__name__])

if args.pavilion:
    from leng_pavilion_blender import build_pavilion
    layers['shared'].name='Shared · Lengxiang Pavilion and western arcade'
    build_pavilion(layout['pavilion'],sys.modules[__name__])
elif args.north:
    from ying_court_blender import build_north
    north=json.loads((ROOT/'src/buildings/yingLayout.json').read_text())
    angle=math.radians(north['heading'])
    layers['shared'].name='Shared · Yingxin Hall and Hushan Yanhua'
    build_north(north,sys.modules[__name__])
else:
    entrance()
    study()
    courtyard()
for obj in scene.objects:
    obj.rotation_euler.z=angle
source='leng_pavilion_blender.py' if args.pavilion else 'ying_court_blender.py' if args.north else Path(__file__).name
encode_runtime(args.runtime,source,
               layers,finishes,position_scale=800 if args.north else 1000)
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
            view.region_3d.view_location=(0,-1,3)
            view.region_3d.view_rotation=Vector((-.39,.84,-.48)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=17 if args.pavilion else 56
name='冷香亭_方亭与西廊' if args.pavilion else '莹心堂_湖山罨画与北院' if args.north else '月色江声_门殿与静寄山房'
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/(name+'.blend')),compress=True)
export_glb(scene,args.output/(name+'.glb'),export_extras=True)
