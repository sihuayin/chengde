"""Model the nine-storey Yongyou pagoda in Blender.

blender -b -t 4 --python-exit-code 1 --python tools/yongyou_pagoda_blender.py
"""
import argparse
import json
import math
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from blender_building_export import encode_runtime, export_glb

ROOT = Path(__file__).resolve().parents[1]
BUILDINGS = ROOT/'src/buildings'
REGIONS = json.loads((BUILDINGS/'yongyouPhotoRegions.json').read_text())
parser = argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=ROOT/'build/blender-yongyou')
parser.add_argument('--runtime',type=Path,default=BUILDINGS/'models/yongyouPagodaMesh.js')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args.output.mkdir(parents=True,exist_ok=True)
args.runtime.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
layers = {}
for key,title in (
    ('near','Close detail · bricks, ridges and tile ends'),
    ('shared','Nine octagonal masonry levels and finial'),
    ('far','Simplified eave shells'),
):
    layers[key] = bpy.data.collections.new(title)
    scene.collection.children.link(layers[key])
materials, surface = {}, {}
image = bpy.data.images.load(str(BUILDINGS/'yongyouPhoto.webp'))
image.pack()
for name,kind,rgb,roughness in (
    ('Historic photo texture','yongyouPhoto',0xffffff,.85),
    ('Muted edge texture','yongyouPhoto',0xe8dac8,.79),
    ('Recessed pale brick','grayBrick',0x967e66,.92),
    ('Arch limestone','cutStone',0xad9478,.85),
    ('Shadowed brick','dressedFoundation',0x786456,.91),
    ('Arch interior','dressedFoundation',0x504233,.97),
    ('Dark timber grille','beamZ',0x584837,.82),
    ('Worn pink masonry','dressedFoundation',0x9b8270,.88),
    ('Pale stone coping','stoneCoping',0xa59883,.87),
    ('Darker stone coping','stoneCoping',0x91836e,.89),
    ('Green-grey clay bedding','stoneCoping',0x626960,.77),
    ('Muted clay ends','stoneCoping',0x6d7568,.78),
    ('Oxidised clay ends','stoneCoping',0x827b64,.85),
    ('Brown top roof ribs','stoneCoping',0x8a7154,.80),
    ('Patinated dark metal','stoneCoping',0x494943,.70),
):
    m = bpy.data.materials.new(name)
    m.diffuse_color = tuple((((rgb>>bit)&255)/255)**2.2 for bit in (16,8,0))+(1,)
    m.use_nodes = True
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = m.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    if kind=='yongyouPhoto':
        node = m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = image
        m.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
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


def photographed(name, points, label, *, dark=False, layer='shared', phase=0):
    x,y,w,h = REGIONS[label]
    uv = [(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
    if phase:
        uv = uv[2:]+uv[:2]
    return mesh(name,points,[(0,1,2,3)],'Muted edge texture' if dark else 'Historic photo texture',
                closed=False,uv=uv,layer=layer)


def octagon(name, heights, finish, **options):
    angles = [math.pi*(i+.5)/4 for i in range(8)]
    rings = [[(r*math.sin(a),y,r*math.cos(a)) for a in angles] for y,r in heights]
    return loft(name,rings,finish,**options)


ANGLES = tuple(i*math.pi/4 for i in range(8))
TAN = math.tan(math.pi/8)


def facade(side, across, y, radius):
    a = ANGLES[side]
    return (across*math.cos(a)+radius*math.sin(a),y,radius*math.cos(a)-across*math.sin(a))


def front_plate(name, side, a, b, low, high, radius, photo, **options):
    return photographed(name,[facade(side,x,y,radius) for x,y in ((a,low),(b,low),(b,high),(a,high))],
                        photo,**options)


octagon('Buried tower foundation',[(-3.3,10.55),(.26,10.55)],'Worn pink masonry')
octagon('Stepped exposed stone podium',[(.22,10.71),(.43,10.71),(.59,10.40),(.82,10.39),
          (.97,10.19),(1.09,10.14),(1.27,10.11)],'Pale stone coping')
octagon('Brick plinth between mouldings',[(1.23,9.55),(2.96,9.16),(3.13,9.16)],'Worn pink masonry')
octagon('Dressed podium upper coping',[(2.91,9.17),(3.07,9.46),(3.23,9.43),(3.35,9.17),(3.56,9.13)],
        'Pale stone coping')
cosine = math.cos(math.pi/8)
for side in range(8):
    for level in range(3):
        for i in range(10):
            low = 1.31+level*.508
            high = low+.485
            def plane(y):
                return (9.55-.39*(y-1.23)/(2.96-1.23))*cosine+.022
            left,right = (i/5-1),((i+1)/5-1)
            p = [facade(side,f*(r*TAN-.025),y,r) for f,y in ((left,low),(right,low),(right,high),(left,high))
                 for r in (plane(y),)]
            photographed('Varied hewn plinth ashlar',p,'plinth' if i%3 else 'stoneB',dark=i%4==2,layer='near')
    depth = 9.48*cosine+.014
    for k in range(9):
        if side==0 and abs(k-4)<2:
            continue
        x = (k-4)*.711
        front_plate('Pale block below podium rim',side,x-.327,x+.33,.73,1.09,depth,'stone',
                    layer='near',dark=k%3==0)
# The south steps are below the existing tower approach. Their treads stop
# at the plinth edge and leave the surrounding scene available for walking.
for i in range(10):
    h = .30+(i+1)*.30
    z = 13.15-i*.492
    block('South stone staircase tread',0,-.35,z,4.21,h+.35,.512,'Pale stone coping',bevel=.017)
    for j in range(4):
        x = (j-1.5)*1.045
        points = [(x-.512,h+.002,z+.22),(x+.512,h+.002,z+.22),
                  (x+.512,h+.002,z-.232),(x-.512,h+.002,z-.232)]
        photographed('Worn step surface',points,'stone' if (j+i)%2 else 'stoneB',layer='near')
for x in (-2.19,2.19):
    beam('Stone stair cheek',[(x,.38,13.30),(x,3.56,8.19)],.294,.244,'Pale stone coping',bevel=.022)


heights = (7.42,6.47,6.23,6.10,5.97,5.77,5.59,5.36,5.13)
BRICKS = ('brickA','brickB','brickC')


def stone_window(side, base, height, apothem, half_face, tier):
    lower = base+.162*height
    spring = base+.428*height
    radius = min(.86 if tier==0 else .71,half_face*.235,height*.133)
    if tier==0:
        lower = base+.025
        spring = base+2.61
    inside = apothem-.735
    upper = base+height-.99
    wall_low=base+.33
    def pt(x,y,depth=apothem):
        return facade(side,x,y,depth)
    label=BRICKS[(side+tier)%len(BRICKS)]

    # Partition the facade around the arched opening. The inner octagon
    # forms the recess at the actual opening depth.
    for direction in (-1,1):
        a,b=sorted((direction*radius,direction*half_face))
        if b-a>.01:
            front_plate('Continuous brick facet',side,a,b,wall_low,upper,apothem,label,phase=side%2)
    if lower>wall_low:
        front_plate('Brick below window',side,-radius,radius,wall_low,lower,apothem,label)
    arc=[(radius*math.cos(i*math.pi/12),spring+radius*math.sin(i*math.pi/12)) for i in range(13)]
    for (a,ya),(b,yb) in zip(arc,arc[1:]):
        p=[pt(b,yb),pt(a,ya),pt(a,upper),pt(b,upper)]
        photographed('Brick above voussoir',p,label,phase=side%2)
    paths=[(-radius,lower),(-radius,spring)]+list(reversed(arc[:-1]))+[(radius,lower)]
    for a,b in zip(paths,paths[1:]):
        mesh('Deep brick window return',[pt(*a),pt(*b),pt(*b,inside),pt(*a,inside)],
             [(0,1,2,3)],'Shadowed brick',closed=False)
    mesh('Recessed dark sill',[pt(-radius,lower),pt(radius,lower),pt(radius,lower,inside),pt(-radius,lower,inside)],
         [(0,1,2,3)],'Arch limestone',closed=False)
    rim=.123 if tier else .21
    for i in range(12):
        a,b=i*math.pi/12+.012,(i+1)*math.pi/12-.012
        def edge(theta,r,d):return pt(math.cos(theta)*r,spring+math.sin(theta)*r,d)
        rings=[[edge(a,radius,d),edge(b,radius,d),edge(b,radius+rim,d),edge(a,radius+rim,d)]
               for d in (apothem-.018,apothem+.069)]
        loft('Shallow chamfered arch voussoir',rings,'Arch limestone',layer='near')
    for direction in (-1,1):
        at=direction*(radius+rim*.5)
        a=pt(at,lower,apothem+.026)
        x,y,z=a
        angle=ANGLES[side]
        length=spring-lower
        r=rim*.55
        verts=[(x+s*r*math.cos(angle)+d*.054*math.sin(angle),y+k*length,
                z-s*r*math.sin(angle)+d*.054*math.cos(angle)) for d in (-1,1) for k in (0,1) for s in (-1,1)]
        mesh('Carved arch jamb',verts,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],
             'Arch limestone',bevel=.012)
    beam('Slightly projected stone window sill',[pt(-radius-.16,lower-.036,apothem+.045),
         pt(radius+.16,lower-.036,apothem+.045)],.269,.13,'Pale stone coping',bevel=.017)
    if (tier+side)%3==0 or tier==0:
        for f in (-.55,-.18,.18,.55):
            x,y,z=pt(f*radius,lower+.064,inside+.089)
            block('Tall muted timber lattice',x,y,z,.041,spring-lower-.02,.058,'Dark timber grille',layer='near')
        for y in (lower+.26,spring-.08):
            beam('Transverse window bar',[pt(-radius+.05,y,inside+.082),pt(radius-.05,y,inside+.082)],
                 .055,.052,'Dark timber grille',layer='near')


def eaves(base,height,outer,tier):
    # Projecting eight-sided glazed ledges. The near surface has raised,
    # uninterrupted ridges and real rolled ends.
    tip = outer+.83
    inner = outer-.11
    for side in range(8):
        def pt(u,t):
            r=tip+(inner-tip)*t
            return facade(side,u*r*TAN,base+height-.48+.72*t+.25*u**6*(1-t)**2,r)
        n=math.ceil(tip*TAN*2/.28)
        for detailed in (True,False):
            cols,rows=(n*4,4) if detailed else (12,3)
            vs,uv,fs=[],[],[]
            u0,v0,w,h=REGIONS['glaze']
            for j in range(rows+1):
                t=j/rows
                for i in range(cols+1):
                    q=i/cols
                    x,y,z=pt(q*2-1,t)
                    if detailed:
                        c=math.sin(math.pi*((q*n)%1))**1.6
                        y+=.069*c*min(1,2*n*min(q,1-q))
                    vs.append((x,y,z))
                    uv.append((u0+q*w,v0+t*h))
            for j in range(rows):
                for i in range(cols):
                    a=j*(cols+1)+i
                    fs.append((a,a+1,a+cols+2,a+cols+1))
            mesh('Short curved glazed eave',vs,fs,'Historic photo texture',closed=False,uv=uv,
                 layer='near' if detailed else 'far')
        edge=[pt(i-1,0) for i in range(3)]
        verts=[(x,y-.108,z) for x,y,z in edge]+[pt(i-1,.47) for i in range(3)]
        soffit = [(verts[j][0],base+height-.785,verts[j][2]) if j>=3 else verts[j] for j in range(len(verts))]
        mesh('Solid underside of clay cornice',soffit,[(0,3,4,1),(1,4,5,2)],'Green-grey clay bedding',closed=False)
        beam('Continuous glazed edge bead',[(x,y-.087,z) for x,y,z in edge],.21,.138,'Green-grey clay bedding',bevel=.017)
        for j in range(n):
            u=(j+.5)*2/n-1
            r=.077+.008*math.sin(j*4.1+tier)
            p=pt(u,0)
            xa,zr= u*tip*TAN,tip
            arc=[k*math.tau/8 for k in range(8)]
            rings=[[facade(side,xa+r*scale*math.cos(a),p[1]+r*scale*math.sin(a)-.025,zr+d) for a in arc]
                   for d,scale in ((-.041,.86),(.116,1),(.141,.68))]
            loft('Individual rolled glaze tile end',rings,'Oxidised clay ends' if j%8 in (0,4) else 'Muted clay ends',layer='near')
        tip_path=[pt(1,t) for t in (0,.25,.58,1)]
        beam('Ridge above each octagon corner',[(x,y+.14,z) for x,y,z in tip_path],.176,.148,'Green-grey clay bedding',bevel=.026)
        x,y,z=tip_path[0]
        cylinder('Small upturned corner terminal',x,z,[(y+.11,.098),(y+.22,.108),(y+.40,.047)],
                 'Muted clay ends',8,layer='near')
        if tier<8 and side%2==0:
            a=ANGLES[side]+math.pi/8
            x,z=(tip-.112)*math.sin(a)/cosine,(tip-.112)*math.cos(a)/cosine
            cylinder('Softly patinated hanging bell',x,z,[(y-.40,.117),(y-.32,.106),(y-.16,.065),(y-.09,.029)],
                     'Patinated dark metal',12,layer='near')


base = 3.49
for tier,height in enumerate(heights):
    radius = 7.36-tier*.228
    apothem = radius*cosine
    half = apothem*TAN
    octagon(f'Storey {tier+1} ledge and foot moulding',[(base,radius+.23),(base+.17,radius+.23),
             (base+.28,radius+.055),(base+.365,radius+.028)],'Pale stone coping')
    octagon('Continuous masonry core around niches',[(base, radius-1.02),(base+height+.05,radius-1.02)],'Arch interior')
    octagon('Brick eave support ring',[(base+height-1.05,radius),(base+height-.91,radius+.11),
            (base+height-.79,radius+.19),(base+height-.62,radius+.38)],'Shadowed brick')
    octagon('Projecting stone band below glazed eave',[(base+height-.82,radius+.17),(base+height-.71,radius+.36),
            (base+height-.61,radius+.41),(base+height-.52,radius+.41)],'Pale stone coping')
    for side in range(8):
        stone_window(side,base,height,apothem,half,tier)
        for j in (0,1,2,3,4,5,6,7,8,9):
            x = half*(j*.2-.9)
            p=facade(side,x,base+height-.882,apothem+.15)
            block('Small masonry dentil',p[0],p[1],p[2],.228,.19,.228,'Arch limestone',bevel=.013,layer='near')
        # A shallow pilaster interrupts the wall at each octagonal joint.
        x,y,z=facade(side,half-.023,base+.338,apothem-.051)
        cylinder('Chamfered corner pilaster',x,z,[(y,.156),(y+.113,.153),
                 (base+height-1.18,.128),(base+height-1.03,.151)],'Arch limestone',8)
    eaves(base,height,apothem,tier)
    base+=height

# A low octagonal cap has warm, weathered rib tiles; the finial remains dark.
cap_r = (7.36-8*.228)*cosine+.56
cap_base = base-.07
for side in range(8):
    def roof(u,t):
        r=cap_r+(1.02-cap_r)*t
        return facade(side,u*r*TAN,cap_base+3.59*(.39*t+.61*t*t)+.26*u**8*(1-t)**2,r)
    verts,faces,uv=[],[],[]
    cols,rows=44,12
    for j in range(rows+1):
        t=j/rows
        for i in range(cols+1):
            u=i/cols*2-1
            x,y,z=roof(u,t)
            y+=.063*math.sin(math.pi*((i/4)%1))*(1-t)*min(1,8*(1-abs(u)))
            verts.append((x,y,z));uv.append((i/4,13*t))
    for j in range(rows):
        for i in range(cols):
            a=j*(cols+1)+i
            faces.append((a,a+1,a+cols+2,a+cols+1))
    material=bpy.data.materials.get('Crown roof clay')
    if material is None:
        material=bpy.data.materials.new('Crown roof clay')
        material.diffuse_color=(.296,.223,.16,1)
        materials[material.name]=material
        surface[material.name]=('historicTile',0x9d836a)
    mesh('Warm crown tiles',verts,faces,material.name,uv=uv,closed=False)
    beam('Crown ridge ribs',[(x,y+.118,z) for x,y,z in (roof(1,j/13) for j in range(14))],
         .218,.189,'Brown top roof ribs',bevel=.029)
crown=cap_base+3.56
octagon('Lobed stone finial base',[(crown-.12,1.19),(crown+.24,1.22),(crown+.46,.92),(crown+.62,.779)],'Pale stone coping')
cylinder('Dark vase and spindle at tower top',0,0,[(crown+.57,.74),(crown+.85,.78),(crown+1.18,.53),
         (crown+1.45,.38),(crown+1.77,.59),(crown+2.01,.68),(crown+2.34,.61),
         (crown+2.60,.44),(crown+3.37,.38),(crown+3.96,.49),(crown+4.30,.55),
         (crown+4.48,.41),(crown+4.78,.37),(crown+4.97,.13)],'Patinated dark metal',32,smooth=True)
for j in range(7):
    h=crown+2.21+j*.291
    r=.53-.022*j
    cylinder('Fine moulded metal ring',0,0,[(h,r-.05),(h+.028,r),(h+.078,r),(h+.11,r-.044)],
             'Patinated dark metal',24)
cylinder('Dark pearl above the finial',0,0,[(crown+4.81,.16),(crown+4.95,.25),(crown+5.18,.27),
         (crown+5.40,.13),(crown+5.48,.034)],'Patinated dark metal',24,smooth=True)


def carved_stele(side, ground):
    # Positions are set off the centre approach and footings extend into
    # the existing slope. Each board keeps its own photographed stonework.
    x,z=side*10.9,19.8
    y=ground
    block('Buried base of stele',x,y-.39,z,3.9,.55,3.32,'Darker stone coping',bevel=.029)
    block('Chamfered paved stele base',x,y+.06,z,3.78,.32,3.17,'Pale stone coping',bevel=.047)
    rings=[]
    angles=[a*math.tau/20 for a in range(20)]
    for lift,sx,sz in ((.34,1.38,1.32),(.57,1.61,1.48),(.88,1.48,1.29),(1.11,1.16,.94),(1.20,.89,.58)):
        rings.append([(x+sx*math.cos(a)*(1+.055*math.cos(5*a)),y+lift,
                       z+sz*math.sin(a)*(1+.067*math.cos(3*a))) for a in angles])
    loft('Weathered stone tortoise shell base',rings,'Darker stone coping',bevel=.043)
    rings=[[(x+r*math.cos(a),y+h+r*.68*math.sin(a),z+d) for a in angles]
           for d,h,r in ((.78,.66,.49),(1.34,.66,.47),(1.72,.68,.37),(1.92,.66,.274))]
    loft('Worn low tortoise head',rings,'Pale stone coping',bevel=.028)
    block('Upright limestone stele',x,y+1.17,z,1.71,3.06,.74,'Pale stone coping',bevel=.053)
    block('Carved stele head transition',x,y+4.15,z,1.80,.198,.80,'Arch limestone',bevel=.028)
    photographed('Photographed inscription and figured border',[(x-.797,y+1.27,z+.376),
                 (x+.797,y+1.27,z+.376),(x+.797,y+4.154,z+.376),(x-.797,y+4.154,z+.376)],
                 'stele' if side<0 else 'steleRight')
    outline=[(-.94,4.32),(.94,4.32),(.968,4.82),(.87,5.16),(.64,5.342),
             (.31,5.425),(0,5.42),(-.32,5.39),(-.67,5.26),(-.895,5.04)]
    loft('Sculpted stele crown',[[(x+dx,y+h,z+d) for dx,h in outline] for d in (-.379,.362)],
         'Darker stone coping',bevel=.042)
    photographed('Rectified carved stele crown',[(x-.798,y+4.386,z+.365),(x+.798,y+4.386,z+.365),
                 (x+.798,y+5.126,z+.365),(x-.798,y+5.126,z+.365)],'crown' if side<0 else 'crownRight')


carved_stele(-1,-.83)
carved_stele(1,.76)

encode_runtime(args.runtime,Path(__file__).name,layers,surface,position_scale=450)
layers['far'].hide_render=True
layers['far'].hide_viewport=True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='MATERIAL'
            view.shading.show_cavity=True
            view.overlay.show_floor=False
            view.overlay.show_axis_x=False
            view.overlay.show_axis_y=False
            view.region_3d.view_location=(0,0,30)
            view.region_3d.view_rotation=Vector((.47,.84,-.26)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=116
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'永佑寺舍利塔_砖瓦精修.blend'))
export_glb(scene,args.output/'永佑寺舍利塔_砖瓦精修.glb')
