"""Eroded Qingchui sandstone using the existing scene profile in metres."""
from pathlib import Path
from math import sin,cos,tau,exp,floor
import sys, argparse, random
import bpy, bmesh
from mathutils import Vector
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
from blender_building_export import encode_runtime,export_glb
from yanyu_rockery import tree_bark

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=root/'build/qingchui')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
args.output.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['source']='Cliff Side · Poly Haven CC0 1.0 · https://polyhaven.com/a/cliff_side'
layers={}
for key in ['near','shared','far']:
    layers[key]=bpy.data.collections.new(key)
    scene.collection.children.link(layers[key])
mat=bpy.data.materials.new('Bedded red sandstone')
tree_bark(mat,root/'src/environment','redCliff')
grid=np.fromfile(root/'assets/graded.bin',dtype='<i2').reshape((-1,769))


def ground(x,z):
    u=(2692+x)/16+384
    v=(-1907+z)/16+384
    i,j=floor(u),floor(v)
    a,b=u-i,v-j
    g=grid[j:j+2,i:i+2]
    return .1*(g[0,0]*(1-a-b)+g[0,1]*a+g[1,0]*b if a+b<=1 else
               g[1,1]*(a+b-1)+g[1,0]*(1-a)+g[0,1]*(1-b))


def loft(name,rows,level):
    n=len(rows[0])
    faces=[]
    for row in range(len(rows)-1):
        for i in range(n):
            a=row*n+i
            b=row*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    last=(len(rows)-1)*n
    faces.extend([tuple(reversed(range(n))),tuple(range(last,last+n))])
    data=bpy.data.meshes.new(name)
    data.from_pydata([(x,-z,y) for row in rows for x,y,z in row],[],faces)
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    assert bm.calc_volume(signed=True)>0 and min(f.calc_area() for f in bm.faces)>1e-8
    bm.to_mesh(data)
    bm.free()
    data.update()
    coords=data.uv_layers.new(name='Cliff face').data
    for face in data.polygons:
        for k in face.loop_indices:
            x,y,h=data.vertices[data.loops[k].vertex_index].co
            coords[k].uv=((x if abs(face.normal.y)>abs(face.normal.x) else -y)/9,
                          (h+.095*x+.04*y if abs(face.normal.z)<.78 else x-.36*y)/7.5)
    obj=bpy.data.objects.new(name,data)
    layers[level].objects.link(obj)
    data.materials.append(mat)


profile=[(-16,19),(-5,12),(-2,8.8),(0,6.7),(4,5.7),(9,5.46),(17,5.91),
         (25,7.22),(32,7.97),(34,7.53),(36,6.11),(37,4.57),(37.53,2.86),(37.6,.57)]
rng=random.Random(3629)
beds=[(rng.uniform(.2,1.1)+i*1.67,rng.uniform(.12,.46),rng.uniform(.075,.22)) for i in range(22)]
joints=[(rng.uniform(0,tau),rng.uniform(.23,.62),rng.uniform(.025,.081)) for _ in range(16)]


def shaft(a,h,r):
    bedding=h+.34*cos(2*a)+.18*sin(5*a+.084*h)+.071*sin(13*a)
    loss=sum(size*exp(-abs(bedding-k)/width) for k,size,width in beds if abs(h-k)<1.6)
    split=sum(size*exp(-abs(sin(.5*(a-q+.035*sin(h*.43+q))))/w)
              *(.56+.44*cos(.22*h+q)) for q,size,w in joints)
    grain=.054*sin(29*a+.59*h)+.031*cos(61*a+.77*h)+.043*sin(3.1*h+5*a)
    radius=r*(1+.052*sin(5*a+.047*h)+.036*cos(9*a)+.025*sin(2*a+h*.12))
    radius+=min(1,r/3)*(grain-loss-split-.22*exp(-abs(bedding-11.4)*2.2))
    tilt=min(1,max(0,(37.55-h)*.42))
    return (sin(a)*radius+.062*h,h+tilt*(.32*sin(3*a)+.151*cos(6*a)),
            .854*radius*cos(a)+.31*cos(.15*h))


for layer,n,step in [('near',112,.235),('far',44,1.35)]:
    rows=[]
    for (h,r),(h1,r1) in zip(profile,profile[1:]):
        count=max(1,round((h1-h)/(step if h>=-2 else 2.5)))
        for j in range(count):
            t=j/count
            rows.append([shaft(i*tau/n,h+t*(h1-h),r+t*(r1-r)) for i in range(n)])
    rows.append([shaft(i*tau/n,*profile[-1]) for i in range(n)])
    loft('Eroded sandstone shaft',rows,layer)
for i in range(83):
    a=i*2.4
    major=i<17
    span=rng.uniform(7.2,24.5)
    x,z=span*sin(a),span*.83*cos(a)
    y=ground(x,z)-ground(0,0)
    w=rng.uniform(2.36,6.9) if major else rng.uniform(.25,1.9)
    h=w*rng.uniform(.45,.93)
    d=w*rng.uniform(.58,1.34)
    ring=[(j*tau/10,rng.uniform(.76,1.15)) for j in range(10)]
    rows=[]
    for t,s in [(-.93,.73),(-.25,1),(.32,.89),(.41,.74),(.51,.82),(.73,.55),(.82,.24)]:
        rows.append([(x+w*(s*r*sin(b)-.14*t),y+h*(t+.128*sin(b+a)),z+d*s*r*cos(b))
                     for b,r in ring])
    loft('Fractured bed' if major else 'Fallen scree',rows,'shared' if major else 'near')

encode_runtime(root/'src/buildings/models/qingchuiMesh.js',Path(__file__).name,layers,
               {mat.name:('danxiaStone',0xb67753)},position_scale=760)
layers['far'].hide_viewport=True
layers['far'].hide_render=True
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.shading.color_type='TEXTURE'
        view.overlay.show_floor=False
        view.region_3d.view_location=(0,0,17)
        view.region_3d.view_distance=65
        view.region_3d.view_rotation=Vector((-.82,.52,-.31)).to_track_quat('-Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'磬锤峰_丹霞岩层.blend'))
export_glb(scene,args.output/'磬锤峰_丹霞岩层.glb')
