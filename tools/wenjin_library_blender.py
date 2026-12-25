"""Model Wenjin Ge's library, porch, approach gate and pond in Blender."""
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
from resort_eaves import drips
from blender_building_export import encode_runtime, export_glb

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-wenjin')
parser.add_argument('--runtime',type=Path,default=ROOT/'src/buildings/models/wenjinLibraryMesh.js')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
regions=json.loads((ROOT/'src/buildings/wenjinPhotoRegions.json').read_text())
provenance=json.loads((ROOT/'docs/v448/wenjin-photo-provenance.json').read_text())
sources=provenance['sources']

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Photo credits']='\n'.join([
    'Photograph details were cropped, rectified and colour adjusted.',
    *(f"{s['author']} / {s['license']} / {s['url']}" for s in sources.values()),
    provenance['atlasLicense']+' · '+provenance['atlasLicenseUrl'],
])
photo=bpy.data.images.load(str(ROOT/'src/buildings/wenjinPhoto.webp'))
photo.pack()

layers={}
for key,name in (
    ('near','Near geometry · rolls, lattice, brackets and stone courses'),
    ('shared','Library, front hall, stele pavilion and garden'),
    ('far','Roof grain and lattice seen from a distance'),
):
    layers[key]=bpy.data.collections.new(name)
    scene.collection.children.link(layers[key])

materials,finishes={},{}
for name,kind,color,roughness in (
    ('Black glazed tiles','wenjinPhoto',0xffffff,.58),
    ('Grey entrance tiles','wenjinPhoto',0xffffff,.79),
    ('Entrance rafters and beam','wenjinPhoto',0xffffff,.75),
    ('Gold edged polychrome on bracket','wenjinPhoto',0xffffff,.76),
    ('Library lattice from exterior','wenjinPhoto',0x949587,.80),
    ('Inscription and paired couplets','wenjinPhoto',0xffffff,.75),
    ('Green and gold library plaque','wenjinPhoto',0xffffff,.75),
    ('Cream plaster from enclosure','wenjinPhoto',0xebece0,.92),
    ('Grey brick photographed','wenjinPhoto',0xece9df,.93),
    ('Stained masonry at base','wenjinPhoto',0xf3eee2,.94),
    ('Shallow dressed stone','wenjinPhoto',0xeee9e0,.89),
    ('Real laid stone','wenjinPhoto',0xe7dfd0,.91),
    ('Weathered red lacquer from entrance','wenjinPhoto',0xf2e5e0,.72),
    ('Near-black wet glazed ridge','paintedBracket',0x414949,.54),
    ('Weathered grey ridge','stoneCoping',0x696961,.79),
    ('Old terracotta glaze','paintedBracket',0xb1853e,.58),
    ('Timber red frame','beamX',0x773b31,.79),
    ('Red lacquered round column','roundLacquerPost',0x8c4a43,.72),
    ('Pine-green lacquered round column','roundLacquerPost',0x3e5449,.72),
    ('Under-eave blue wood','paintedBracket',0x345557,.77),
    ('Under-eave green wood','paintedBracket',0x456053,.78),
    ('Shaded underside and interior','nanmu',0x352e27,.88),
    ('Dark lattice bars','paintedBracket',0x514638,.74),
    ('Quiet window recess','nanmu',0x302d28,.84),
    ('Pale rendered spandrel','dressedFoundation',0xbdb9ad,.90),
    ('Dark panel border','beamX',0x5b4639,.75),
    ('Oxidized brass','stoneCoping',0x9b7e46,.66),
    ('Worn stone nosing','stoneCoping',0xa2947d,.87),
    ('Split grey foundation','dressedFoundation',0x958877,.94),
    ('Pitted garden limestone','dressedFoundation',0x9f9077,.96),
    ('Sunlit garden limestone','dressedFoundation',0xb5a58a,.96),
    ('Shaded garden limestone','dressedFoundation',0x796f5c,.96),
    ('Dark green pond','wenjinWater',0x355852,.27),
    ('Lotus leaves','paintedBracket',0x617546,.84),
    ('Dark lotus leaves','paintedBracket',0x4c603b,.85),
):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=tuple((((color>>shift)&255)/255)**2.2 for shift in (16,8,0))+(1,)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=mat.diffuse_color
    shader.inputs['Roughness'].default_value=roughness
    if kind=='wenjinPhoto':
        tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image=photo
        mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
        mat.node_tree.nodes.active=tex
    if kind=='wenjinWater':
        noise=mat.node_tree.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=4.2
        bump=mat.node_tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.20
        bump.inputs['Distance'].default_value=.07
        mat.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        mat.node_tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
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

rng=random.Random(1774)
stone='Worn stone nosing'
base_stone='Split grey foundation'
roof_black='Black glazed tiles'
roof_grey='Grey entrance tiles'
roof_yellow='Old terracotta glaze'
ridge_black='Near-black wet glazed ridge'
ridge_grey='Weathered grey ridge'
lacquer='Timber red frame'
green='Under-eave green wood'
blue='Under-eave blue wood'
dark='Shaded underside and interior'
brick='Grey brick photographed'
plaster='Pale rendered spandrel'
wood_lattice='Dark lattice bars'
floor_y=1.17
angle=math.radians(2.6)
site_x,site_z=-510,-1398.5
c,s=math.cos(angle),math.sin(angle)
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
    return elevation(site_x+x*c+z*s,site_z-x*s+z*c)-site_y

def roof(name,cx,cz,w,z_run,eave,rise,finish,crest,*,side=1,rolled=False):
    """The library is a straight, grey gabled roof. Each canopy is a lean-to."""
    def point(u,t,lift=0):
        x=cx+w*u
        z=cz+z_run*(1-t)*side
        profile=.44*t+.56*t*t
        if rolled and t>.80:
            f=(t-.80)/.20
            profile=.7104+.2672*f+.3344*f*f-.312*f*f*f
        y=eave+rise*profile+.25*abs(u)**10*(1-t)**3+lift
        return x,y,z

    tile='blackTile' if finish==roof_black else 'tile'

    def shell(layer,offset,columns,rows):
        vertices=[point(2*i/columns-1,j/rows,offset) for j in range(rows+1) for i in range(columns+1)]
        coords=[atlas(tile,.065+.87*i/columns,.11+.79*j/rows)
                for j in range(rows+1) for i in range(columns+1)]
        faces=[]
        for j in range(rows):
            for i in range(columns):
                k=j*(columns+1)+i
                faces.append((k,k+1,k+columns+2,k+columns+1))
        mesh(name+' tile bed',vertices,faces,finish,layer=layer,uv=coords)

    shell('shared',0,30,12)
    n=max(12,round(2*w/.31))
    drips(mesh,point,n,0,side,crest,.121,.91,solid=True)
    sections=max(4,round(z_run/.60))
    vertices,coords,faces=[],[],[]
    for i in range(n):
        u=(i+.5)*2/n-1
        shade=rng.uniform(.09,.88)
        for row in range(sections):
            root=len(vertices)
            for k,lip in ((row,1.08),(row+1,.89)):
                t=k/sections
                for offset,lift in ((-.66,.018),(-.39,.084),(0,.105),(.39,.084),(.66,.018)):
                    vertices.append(point(u+offset/n,t,lip*lift))
                    coords.append(atlas(tile,shade+.013*offset,.30+.40*t))
            faces.extend((root+i,root+i+1,root+i+6,root+i+5) for i in range(4))
        x,y,z=point(u,0,.063)
        panel(name+' circular tiles and drip tips',0,x,y-.139,z,.176,.177,.149,crest,bevel=.040,layer='near')
        box('Exposed rafter end',x,y-.295,z-side*.06,.102,.136,.40,lacquer,layer='near')
    mesh(name+' individual barrel tiles',vertices,faces,finish,layer='near',uv=coords)
    vertices,coords,faces=[],[],[]
    for i in range(n):
        u=(i+.5)*2/n-1
        start=len(vertices)
        shade=rng.uniform(.14,.84)
        for j in range(7):
            for du,lift in ((-.55,.016),(0,.079),(.55,.016)):
                vertices.append(point(u+du/n,j/6,lift))
                coords.append(atlas(tile,shade+du*.04,.19+.63*j/6))
        for j in range(6):
            faces.extend((start+3*j+k,start+3*j+k+1,start+3*j+k+4,start+3*j+k+3) for k in range(2))
    mesh(name+' simplified barrel tiles',vertices,faces,finish,layer='far',uv=coords)
    for i in range(24):
        a,b=(point(2*k/24-1,0,-.071) for k in (i,i+1))
        edge(name+' eave fascia',a,b,.22,.21,crest)
    for sign in (-1,1):
        for i in range(12):
            a,b=(point(sign,k/12,.084) for k in (i,i+1))
            edge(name+' end tiles',a,b,.235,.215,crest)
        if rolled and side==1:
            x,y,z=point(sign,1)
            round_post('Black glazed ridge end',x,z,[(y,.11),(y+.10,.16),(y+.22,.15),(y+.36,.07)],crest,sectors=10)
    if rolled and side==1:
        box('Rounded glazed cap at the rolled apex',cx,eave+rise-.024,cz,2*w+.02,.095,.21,crest,bevel=.031)

def gable_end(x,z,width,base,rise,finish):
    ys=[(z+width*u,base+rise*(1-abs(u))**1.38-.115)
        for u in (-1,-.8,-.6,-.4,-.2,0,.2,.4,.6,.8,1)]
    verts=[(x,y,v) for v,y in ys]+[(x,base-.12,v) for v,_ in ys]
    uv=[atlas('brick',(i%11)/10,.98 if i<11 else .03) for i in range(22)]
    faces=[(j,j+1,j+12,j+11) for j in range(10)]
    mesh('Masonry under end gable',verts,faces,finish,uv=uv)

def molding(x,z,y,w,d):
    box('Dressed masonry base',x,y-.73,z,w,.73,d,base_stone,bevel=.034)
    box('Low stone plinth coping',x,y,z,w+.14,.148,d+.16,stone,bevel=.025)

def brick_side(angle,center,width,y,h,depth,key='brick',material=brick):
    sections=max(1,math.ceil(width/2.2))
    for j in range(sections):
        u=center+width*(j/sections-.5)
        picture('Photo mapped masonry course',angle,u,u+width/sections,y,y+h,depth,key,material)

def library():
    w=24.44
    half_depth=6.38
    front=half_depth-.87
    floor=floor_y
    lower_sill=floor+.77
    canopy=floor+3.94
    middle=floor+4.89
    upper_sill=middle+.83
    top=floor+9.25
    molding(0,.35,floor-.13,w+1.26,14.6)
    box('Setback dark interior volumes',0,floor,-.72,w-.66,8.93,9.43,dark)
    for side in (-1,1):
        a=side*math.pi/2
        panel('Solid grey masonry end wall',a,0,floor,w/2-.155,12.76,9.15,.33,base_stone)
        brick_side(a,0,12.69,floor,9.17,w/2+.018)
        gable_end(side*w/2,0,6.43,top,3.40,brick)
    for side in (-1,1):
        a=0 if side>0 else math.pi
        for u,y,h,v,d in ((0,floor,.77,front,.26),(0,middle,.83,front-.73,.28)):
            panel('Pale rendered wall below lattice',a,u,y,v,w-.44,h,d,plaster,bevel=.029)
            for i in (-2.5,-1.5,-.5,.5,1.5,2.5):
                step=(w-.52)/6
                picture('Weathered pale panels in library spandrel',a,i*step-step*.495,i*step+step*.495,y+.035,
                        y+h-.026,v+d/2+.008,'plaster','Cream plaster from enclosure')
            panel('Shadowed join between plaster and lintel',a,0,y+h-.034,v+.14,w-.34,.091,.101,wood_lattice)
        for i in range(7):
            x=(i/6-.5)*(w-.40)
            panel('Red load-bearing upper mullion',a,x,middle,front-.65,.212,4.25,.28,lacquer,bevel=.015)
            panel('Red load-bearing lower mullion',a,x,floor,front,.217,3.70,.29,lacquer,bevel=.014)
        for i in range(6):
            pitch=(w-.40)/6
            center=(i+.5-3)*pitch
            for y,v,high in ((lower_sill,front,2.28),(upper_sill,front-.65,2.66)):
                panel('Dark backing behind glazed lattice panels',a,center,y,v-.21,pitch-.10,high+.11,.13,'Quiet window recess')
                for j in range(4):
                    width=(pitch-.18)/4
                    u=center+(j-1.5)*width
                    panel('Red removable lattice sash',a,u-width*.5,y,v+.03,.078,high,.12,lacquer,bevel=.012)
                    for h in (0,.21,high-.36,high):
                        panel('Wooden glazing rail',a,u,y+h-.046,v+.05,width,.083,.15,lacquer,bevel=.011)
                    picture('Original window pattern in the far view',a,u-width*.444,u+width*.444,y+.25,y+high-.41,
                            v-.111,'lattice','Library lattice from exterior')
                    for k in (-2,-1,0,1,2):
                        panel('Fine vertical timber lattice',a,u+k*width*.163,y+.23,v+.002,.034,high-.59,.039,
                              wood_lattice,layer='near')
                    for k in (.31,.64):
                        panel('Horizontal lattice tier',a,u,y+.21+(high-.59)*k,v+.011,width*.91,.032,.037,
                              wood_lattice,layer='near')
                        for j2 in (-1,1):
                            panel('Short angular lattice return',a,u+j2*width*.21,y+.27+(high-.59)*k,v+.014,
                                  .025,.148,.038,wood_lattice,layer='near')
        panel('Upper muted fascia above the lattice',a,0,upper_sill+2.62,front-.65,
              w-.42,top-upper_sill-2.63,.27,green,bevel=.023)
        for Y,v in ((canopy-.40,6.13),(top-.43,6.14)):
            panel('Deep muted painted beam',a,0,Y,v,w+.46,.41,.53,blue,bevel=.032)
            for i in range(10):
                u=(i-4.5)*(w+.20)/10
                picture('Faded painted timber pattern',a,u-1.15,u+1.15,Y+.022,Y+.337,v+.273,'bracket',
                        'Gold edged polychrome on bracket',uv=((.14,.24),(.89,.24),(.89,.79),(.14,.79)))
        if side==1:
            panel('Gold edge of the imperial library plaque',a,0,top-1.17,6.055,3.67,.74,.104,'Oxidized brass',bevel=.034)
            picture('Green and gold Wenjin Ge inscription',a,-1.79,1.79,top-1.13,top-.46,6.114,
                    'libraryPlaque','Green and gold library plaque')
        for i in range(7):
            u=(i-3)*(w-.50)/6
            x,_,z=frame(a,u,0,7.02)
            round_post('Stone drum of gallery column',x,z,[(floor-.02,.236),(floor+.06,.266),
                       (floor+.15,.252),(floor+.23,.173)],stone)
            round_post('Green lacquer on veranda column',x,z,[(floor+.21,.158),(floor+.34,.171),
                       (canopy-.32,.145)],'Pine-green lacquered round column')
            for j in range(3):
                panel('Stepped timber bearing under lower eave',a,u,canopy-.58+j*.127,7.18+j*.07,
                      .32+j*.18,.12,.43+j*.16,green if j!=1 else blue,bevel=.018,layer='near')
        roof('Lower projecting gallery eave',0,front-.18,w/2+.72,2.49,canopy,1.28,roof_black,ridge_black,side=side)
        roof('Library black-glazed gable',0,0,w/2+.76,7.23,top,3.40,roof_black,ridge_black,side=side,rolled=True)
        panel('Lined veranda soffit',a,0,canopy-.22,6.92,w+.64,.15,1.90,dark)
    for i in range(9):
        x=(i-4)*2.68
        flag('Stone paving under the deep gallery',x,6.97,floor+.015,2.655,2.31,'paving',
             'Real laid stone',layer='near',variation=i%4)
    for i in range(4):
        y=floor-.158*(i+1)
        z=7.93+i*.33
        low=min(ground(-4.3,z),ground(4.3,z))-.19
        box('Continuous stone stair risers',0,low,z,8.71,y-low,.355,base_stone)
        box('Wide, shallow library threshold tread',0,y-.125,z,8.72,.125,.355,stone,bevel=.028)
        flag('Recorded surface of stone tread',0,7.93+i*.33,y+.013,8.69,.325,'stone',
             'Shallow dressed stone',layer='near',variation=i)

def front_gate():
    x,z=7.20,42.27
    y=ground(x,z)+.60
    w,d=8.30,6.89
    eave=y+3.35
    front=z+d/2
    door=z+.68
    molding(x,z,y-.16,w+.14,d+.11)
    for side in (-1,1):
        at=x+side*(w/2-.265)
        box('Grey front hall side masonry',at,y,z,.53,3.54,d,base_stone,bevel=.039)
        brick_side(side*math.pi/2,-side*z,d,y,3.51,side*at+.278)
        brick_side(0,at,.54,y,3.46,front+.009)
        for offset in (1.39,3.58):
            u=x+side*offset
            round_post('Stone shoe before gate timber',u,front-.064,[(y,.15),(y+.07,.18),(y+.17,.123)],stone,sectors=12)
            round_post('Red lacquer porch timber',u,front-.064,[(y+.153,.115),(y+.30,.121),(eave-.28,.109)],
                       'Red lacquered round column',sectors=18)
            panel('Structural bracket spreading into the porch beam',0,u,eave-.71,front-.11,.55,.24,.60,green,
                  bevel=.044,layer='near')
            for n in (-1,1):
                a0=u-.63 if n<0 else u+.065
                a1=u-.065 if n<0 else u+.63
                uv=((0,0),(1,0),(1,1),(0,1)) if n>0 else ((1,0),(0,0),(0,1),(1,1))
                picture('Original gold-edged recessed bracket',0,a0,a1,eave-.71,eave-.42,front+.204,'bracket',
                        'Gold edged polychrome on bracket',uv=uv)
    box('Deep shaded entrance partition',x,y,door-.15,w-1.02,3.10,.25,dark)
    for side in (-1,1):
        v=x+side*2.55
        box('Brick flanking the paired entrance doors',v,y,door,2.36,2.93,.26,base_stone,bevel=.02)
        brick_side(0,v,2.35,y+.03,2.87,door+.139,'darkBrick','Stained masonry at base')
        b=x+side*.55
        box('Inset lacquer door leaf',b,y+.07,door+.26,1.084,2.06,.11,lacquer,bevel=.012)
        picture('Actual weathered red gate paint',0,b-.534,b+.534,y+.10,y+2.11,door+.319,
                'door','Weathered red lacquer from entrance')
        round_post('Circular brass door handle',x+side*.118,door+.353,[(y+1.03,.033),(y+1.08,.038),
                   (y+1.15,.023)],'Oxidized brass',sectors=12)
        u=x+side*1.22
        box('Solid timber grounds of the carved couplets',u,y+.25,door+.295,.269,1.89,.061,lacquer,bevel=.014)
        picture('Original blue and gilt vertical couplet',0,u-.117,u+.117,y+.27,y+2.105,door+.331,
                'left' if side<0 else 'right','Inscription and paired couplets')
    box('Shallow backing of the inscribed imperial plaque',x,y+2.19,door+.274,1.79,.51,.073,lacquer,bevel=.013)
    picture('Original Wenjin Ge plaque',0,x-.873,x+.873,y+2.213,y+2.674,door+.315,'plaque',
            'Inscription and paired couplets')
    box('Solid porch beam',x,eave-.48,front-.18,w-.29,.45,.44,blue,bevel=.026)
    for i in range(5):
        u=x+(i-2)*1.52
        picture('Photographed painted beam and rafter ends',0,u-.758,u+.758,eave-.455,eave-.060,front+.046,
                'eaves','Entrance rafters and beam')
    box('Dark boarded entrance ceiling',x,eave-.431,z+1.8,w-.56,.17,3.25,dark)
    for side in (-1,1):
        roof('Grey curved front hall roof',x,z,w/2+.30,d/2+.49,eave,1.55,roof_grey,ridge_grey,side=side,rolled=True)
        gable_end(x+side*(w/2-.025),z,d/2+.17,eave,1.55,brick)
    for i in range(3):
        top=y-.126-.158*(i+1)
        v=front+.22+i*.345
        base=min(ground(x-2.45,v),ground(x+2.45,v),top-.19)-.14
        box('Solid grey footing beneath the front hall stair',x,base,v,4.94,top-base,.397,base_stone)
        box('Time-worn front hall tread',x,top-.13,v,4.95,.13,.40,stone,bevel=.042)
        flag('Original stone grain across the tread',x,v,top+.011,4.92,.381,'stone','Shallow dressed stone',
             layer='near',variation=i)

def pavilion():
    x,z=18.45,2.20
    y=max(ground(x-2,z),ground(x+2,z))+.34
    w=2.78
    molding(x,z,y-.16,5.49,5.56)
    for a in (-1,1):
        for b in (-1,1):
            u,v=x+2.12*a,z+2.12*b
            round_post('Red timber of Wenjin Ge Record pavilion',u,v,[(y,.165),(y+.17,.173),(y+5.67,.134)],
                       'Red lacquered round column')
    box('Masonry footing under the imperial record',x,y,z,2.03,.40,1.41,base_stone,bevel=.049)
    box('Shallow rail moulding below engraved tablet',x,y+.42,z,1.61,.38,.93,stone,bevel=.038)
    box('Upright pale Wenjin Ge Record stele',x,y+.77,z,1.38,4.30,.58,plaster,bevel=.058)
    box('Rounded stone crest of the stele',x,y+4.91,z,1.38,.37,.57,stone,bevel=.108)
    for a in (0,math.pi/2,math.pi,3*math.pi/2):
        u=x*math.cos(a)-z*math.sin(a)
        front=x*math.sin(a)+z*math.cos(a)+2.15
        panel('Pale wall under an open arched window',a,u,y+.05,front,4.12,1.17,.22,plaster,bevel=.025)
        for sign in (-1,1):
            panel('Pale panel beside the stele opening',a,u+sign*1.49,y+1.14,front,1.14,2.47,.22,plaster,bevel=.025)
        for j in range(12):
            left,right=[-1.0+2.0*k/12 for k in (j,j+1)]
            arc=lambda u:y+2.43+.71*math.sqrt(max(0,1-u*u))
            points=[frame(a,u+q,h,front+.114) for q,h in ((left,arc(left)),(right,arc(right)),(right,y+3.66),(left,y+3.66))]
            mesh('Stone over the arched opening',points,[(0,1,2,3)],plaster)
        panel('Continuous pale upper wall above the opening',a,u,y+3.62,front,4.12,.51,.21,plaster)
        panel('Dark green cap at the pavilion wall',a,u,y+4.09,front,4.21,.155,.34,green,bevel=.026)
        panel('Dark roof fascia at the east stele pavilion',a,u,y+5.52,front,4.59,.43,.29,green,bevel=.035)
    h=y+5.95
    for a in (0,math.pi/2,math.pi,3*math.pi/2):
        def point(u,t):
            X,Y,Z=frame(a,u*w*(1-t),h+1.73*(.53*t+.47*t*t)+.31*(abs(u)**6)*(1-t)**3,w*(1-t))
            return x+X,Y,z+Z
        points=[point(2*i/14-1,j/12) for j in range(12) for i in range(15)]+[(x,h+1.74,z)]
        faces=[(15*j+i,15*j+i+1,15*(j+1)+i+1,15*(j+1)+i) for j in range(11) for i in range(14)]
        faces += [(165+i,166+i,180) for i in range(14)]
        mesh('Square hipped yellow-glazed pavilion roof',points,faces,roof_yellow)
        for j in range(14):
            edge('Golden drip line',point(2*j/14-1,0),point(2*(j+1)/14-1,0),.13,.21,roof_yellow)
        for j in range(8):
            edge('Pavilion raised hip ridge',point(1,j/8),point(1,(j+1)/8),.16,.15,roof_yellow,layer='near')
    round_post('Terracotta ridge finial',x,z,[(h+1.6,.285),(h+1.86,.224),(h+2.18,.146),(h+2.57,.033)],
               roof_yellow,sectors=16)

def garden():
    # The reference plan shows the rectangular pond tight to the front terrace.
    pond_cx,pond_cz=-.38,17.15
    width,depth=22.1,13.3
    outer=(
        (-11.05,-6.65),(11.05,-6.65),(11.05,3.9),(8.9,6.65),
        (-7.60,6.65),(-11.05,4.60),
    )
    # Terrain is a coarse continuous DEM. Raise a shallow basin above that
    # surface and let its coursed stone toe extend down through the sampled grade.
    water_y=max(ground(pond_cx+x,pond_cz+z) for x,z in outer)+.075
    lip=water_y+.37
    points=[(pond_cx+x,water_y,pond_cz+z) for x,z in outer]
    mesh('Actual water level in the small stone pond',points,[tuple(reversed(range(len(points))))],'Dark green pond')
    for i,p in enumerate(outer):
        q=outer[(i+1)%len(outer)]
        a=(pond_cx+p[0],lip,pond_cz+p[1])
        b=(pond_cx+q[0],lip,pond_cz+q[1])
        edge('Continuous watertight stone retaining wall',a,b,.48,1.26,base_stone)
        n=max(2,round(math.hypot(q[0]-p[0],q[1]-p[1])/1.42))
        for j in range(n):
            A,B=[tuple(u+(v-u)*t for u,v in zip(a,b)) for t in ((j+.012)/n,(j+.988)/n)]
            edge('Individual cut stone coping block',A,B,.58,.174,stone,bevel=.021,layer='near')
    for j in range(116):
        x=rng.gauss(-5.95,2.23) if j<72 else rng.gauss(6.6,1.55)
        z=rng.uniform(-.4,5.9)
        if abs(x)>9.8:
            continue
        a=rng.uniform(0,math.tau)
        radius=rng.uniform(.092,.30)
        y=water_y+rng.uniform(.009,.027)
        corners=[(pond_cx+x+radius*math.cos(a+i*.87),y,pond_cz+z+radius*.76*math.sin(a+i*.87)) for i in range(7)]
        mesh('Small floating lotus leaf',corners,[tuple(reversed(range(7)))],
             'Lotus leaves' if j%3 else 'Dark lotus leaves',layer='near')
    for i in range(7):
        for j in range(2):
            x=(i-3)*3.48
            z=9.66+j*.58
            y=max(lip+.01,ground(x,z)+.055)
            flag('Stone flags at the edge of the pond',x,z,y,3.44,.56,'paving','Real laid stone',
                 layer='shared',variation=(i+j)%4)
    # Brass-toned low rails at the straight terrace edge leave the stair approach clear.
    for side in (-1,1):
        for i in range(7):
            x=side*(1.62+i*1.48)
            z=10.35
            box('Slender railing post on pond edge',x,lip-.035,z,.052,.78,.055,'Dark panel border',bevel=.008,layer='near')
            if i<6:
                for h in (.29,.75):
                    edge('Horizontal terrace rail',(x,lip+h,z),(x+side*1.48,lip+h,z),.043,.052,
                         'Dark panel border',layer='near')

    # Layer irregular, edged rock masses around the grotto and pond's two shoulders.
    rocks=('Pitted garden limestone','Sunlit garden limestone','Shaded garden limestone')
    def boulder(x,z,y,w,d,h):
        k=11
        offset=rng.uniform(0,math.tau)
        shape=[rng.uniform(.78,1.19) for _ in range(k)]
        rings=[]
        for level,scale in ((0,.70),(.14,.94),(.36,.99),(.60,.88),(.80,.74),(1,.43)):
            tilt=rng.uniform(-.21,.21)
            for j in range(k):
                a=j*math.tau/k+offset
                reach=shape[j]*scale
                rings.append((x+w*(math.cos(a)*reach+tilt*level)*.5,y+h*(level+rng.uniform(-.065,.065)),
                              z+d*(math.sin(a)*reach-.17*level)*.5))
        faces=[(r+j,r+(j+1)%k,r+k+(j+1)%k,r+k+j) for r in range(0,k*5,k) for j in range(k)]
        faces.extend((tuple(reversed(range(k))),tuple(range(5*k,6*k))))
        mesh('Angular stratified limestone of the garden rockery',rings,faces,rng.choice(rocks),solid=True)
    for x,z,w,d,h in [(-11,27,5.5,5.2,3.15),(-5.7,27.5,5.3,5.1,2.82),(.5,30.9,5.2,6.0,2.75),
                      (8.9,29.4,4.7,5.3,3.4),(12.6,24.6,4.1,5.0,3.2),(-11.3,19.8,3.5,6.1,2.75),
                      (-13.4,14.6,3.4,4.1,2.6),(13.6,17.7,3.7,4.2,2.22),(-5.8,32.8,4.6,3.8,2.63),
                      (3.0,35.0,4.1,3.8,2.49)]:
        boulder(x,z,ground(x,z)-.24,w,d,h*1.12)
        for _ in range(6):
            a=x+rng.uniform(-.55,.55)*w
            b=z+rng.uniform(-.52,.52)*d
            base=ground(a,b)+rng.uniform(-.18,.12)
            boulder(a,b,base,w*rng.uniform(.23,.56),d*rng.uniform(.23,.55),h*rng.uniform(.18,.62))
    for i in range(34):
        z=34.7+i*.32
        x=7.2-.105*(i-17)**2/21
        for j in range(2):
            u=x+(j-.5)*.93
            flag('Entrance path in weathered stone',u,z,ground(u,z)+.046,.90,.308,'paving','Real laid stone',
                 layer='near',variation=(i+j)%4)

    # Low, stained plaster enclosure following the approach photograph.
    for line in (((-13.4,14),(-15.9,25),(-12.6,36),(-8.5,42.3),(2.94,42.3)),
                 ((11.47,42.3),(15.25,38.7),(19.9,29.9),(21.8,17.7))):
        for a,b in zip(line,line[1:]):
            length=math.dist(a,b)
            n=math.ceil(length/2.45)
            dx,dz=b[0]-a[0],b[1]-a[1]
            theta=math.atan2(-dz,dx)
            for j in range(n):
                A,B=[(a[0]+dx*t,a[1]+dz*t) for t in (j/n,(j+1)/n)]
                x,z=(A[0]+B[0])/2,(A[1]+B[1])/2
                mid=ground(x,z)
                box('Low enclosure with limewashed infill',x,mid-.53,z,length/n+.045,2.25,.36,
                    base_stone,angle=theta)
                box('Grey coping over the plaster enclosure',x,mid+1.67,z,length/n+.059,.142,.48,
                    ridge_grey,angle=theta,bevel=.022)
                for side in (-1,1):
                    r=theta+(math.pi if side<0 else 0)
                    c=math.cos(r)
                    s=math.sin(r)
                    u,v=x*c-z*s,x*s+z*c
                    picture('Real aged plaster on the entrance wall',r,u-length/n*.505,u+length/n*.505,mid+.37,
                            mid+1.67,v+.187,'plaster','Cream plaster from enclosure')
                    picture('Dark brick footing below limewash',r,u-length/n*.505,u+length/n*.505,mid-.21,
                            mid+.36,v+.190,'darkBrick','Stained masonry at base')

library()
front_gate()
pavilion()
garden()

for obj in scene.objects:
    obj.rotation_euler.z=angle

encode_runtime(args.runtime,Path(__file__).name,layers,finishes,position_scale=625)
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
            view.region_3d.view_location=(0,-16,3)
            view.region_3d.view_rotation=Vector((.34,-.88,-.37)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=75
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'文津阁_藏书楼与门殿.blend'))
export_glb(scene,args.output/'文津阁_藏书楼与门殿.glb',export_extras=True)
