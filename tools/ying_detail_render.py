"""Light an independent close-up of the north court. Run on its exported .blend."""
from pathlib import Path
import math
import random
import json
import sys
import bpy
from mathutils import Matrix, Vector

root=Path(__file__).resolve().parents[1]
screens='--screens' in sys.argv
wing=screens or '--wing' in sys.argv
approach='--approach' in sys.argv
gallery='--gallery' in sys.argv
roof='--roof' in sys.argv
lake=roof or '--lake' in sys.argv
out=root/('build/blender-xiang' if screens else 'build/blender-zhuan' if gallery else 'build/blender-wadang' if roof else 'build/blender-hushan' if lake else 'build/blender-yingmen' if approach else 'build/blender-beilang' if wing else 'build/blender-huachuang')
out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
draft='--draft' in sys.argv
layout=json.loads((root/'src/buildings/yingLayout.json').read_text())
heading=layout['heading']
rot=Matrix.Rotation(math.radians(heading),3,'Z')
def point(x,y,z):
    if gallery:
        x+=layout['wings']['turn']
        z+=layout['wings']['returns'][1][0]
    if lake:z+=layout["rear"]
    if wing:
        x,z=layout['wings']['x']-z,layout['wings']['z']+x
    return rot @ Vector((x,-z,y))

def aim(obj,location,target):
    obj.location=point(*location)
    obj.rotation_euler=(point(*target)-obj.location).to_track_quat('-Z','Y').to_euler()

def light(name,kind,location,target,color,power,size):
    data=bpy.data.lights.new(name,kind)
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    data.energy=power
    data.color=color
    if kind=='SUN':
        data.angle=size
    else:
        data.shape='DISK'
        data.size=size
    aim(ob,location,target)

cam=bpy.data.cameras.new('Porch portrait')
scene.camera=bpy.data.objects.new('Porch portrait',cam)
scene.collection.objects.link(scene.camera)
target=(-.36,3.05,3.47)
if wing:
    target=(.13,2.57,2.74)
    aim(scene.camera,(-3.39,1.63,10.59),target)
else:
    aim(scene.camera,(-3.86,2.62,10.91),target)
cam.lens=35
if approach or lake:
    target=(.11,2.75,3.12) if lake else (-.07,3.08,4.18)
    aim(scene.camera,(-2.01,2.21,8.97) if lake else (2.96,2.43,10.67),target)
    cam.lens=27 if lake else 28
    for ob in scene.objects:
        if ob.name.startswith('Tapered lacquer column'):
            for polygon in ob.data.polygons:
                polygon.use_smooth=True
    light('Raking amber light','AREA',(-2,3.05,6.81),target,(1.,.71,.41),59,2.4)
if roof:
    target=(10.54,5.75,4.38)
    aim(scene.camera,(13.33,6.67,9.85),target)
    cam.lens=39
if gallery:
    target=(.02,1.846,.15)
    aim(scene.camera,(-3.89,1.55,-.26),target)
    cam.lens=24
    light('Silk shade bounce','AREA',(0,2.48,0),(0,.7,0),(1.,.46,.145),16,.44)
    light('Low sun on carved beams','AREA',(-2.23,2.12,2.79),(.14,2.39,-.86),(1.,.77,.50),182,2.2)
    light('Lake reflection','AREA',(2.74,1.56,-2.6),target,(.71,.91,1.),81,3)
    for ob in scene.objects:
        if ob.name.startswith('Gallery post'):
            for poly in ob.data.polygons:
                poly.use_smooth=len(poly.vertices)==4
if screens:
    target=(.14,1.87,1.91)
    aim(scene.camera,(-1.59,1.57,5.89),target)
    cam.lens=31
    light('Light reflected by stone','AREA',(-1.85,1.47,3.68),target,(1.,.78,.51),36,2.5)
    for ob in scene.objects:
        if ob.name.startswith(('Tapered lacquer column','Brass drop handle')):
            for poly in ob.data.polygons:
                poly.use_smooth=len(poly.vertices)==4
cam.dof.use_dof=True
cam.dof.focus_distance=(point(*target)-scene.camera.location).length
cam.dof.aperture_fstop=3.6
world=scene.world=bpy.data.worlds.new('Blue sky fill')
world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.65,.79,1.,1.)
bg.inputs['Strength'].default_value=.59
light('Low warm sun','SUN',(8.12,8.48,10.12) if roof else (7.21,5.55,11.1),target,(1.,.786,.54),4.2 if lake else 5.3,.023)
light('Courtyard bounce','AREA',(-3,2.3,8),target,(1.,.84,.69),185,6)
light('North sky','AREA',(0,2.2,-6.4),(0,2,0),(.68,.83,1.),380,5)
# A shadow-only foliage screen simulates dappled light from courtyard pines.
rng=random.Random(73)
points,faces=[],[]
for X,Y in [(-4.4,4.1),(-3,3),(-2.6,4.87),(-1.4,1.1),(.24,1.67),
            (3.05,3.72),(4.48,4.5),(4.2,1.1),(1.1,5.47)]:
    for i in range(122):
        x=X+rng.gauss(0,.8)
        y=Y+rng.gauss(0,.57)
        angle=rng.uniform(-1.3,1.3)
        for j in range(7):
            a=angle+rng.uniform(-.9,.9)
            dx,dy=math.cos(a),math.sin(a)
            t=rng.random()*.39
            length=rng.uniform(.06,.25)
            width=rng.uniform(.028,.095)
            index=len(points)
            for u,v in [(0,0),(.31,-1),(1,0),(.31,1)]:
                points.append(point(x+4.52+math.cos(angle)*t+u*dx*length+v*dy*width,
                                    y+1.66+math.sin(angle)*t+u*dy*length-v*dx*width,8.02))
            faces.append(tuple(range(index,index+4)))
data=bpy.data.meshes.new('Pine shadows')
data.from_pydata(points,[],faces)
leaves=bpy.data.objects.new('Pine shadows',data)
scene.collection.objects.link(leaves)
leaves.visible_camera=False
leaves.visible_glossy=False
leaves.visible_diffuse=False
leaves.hide_set(True)
if gallery or roof or wing:
    # A separate exhibition backdrop, not geolocated scenery in the web model.
    import hashlib
    backdrop=root/'build/blender-huachuang/reference/避暑山庄水心榭_3.jpg'
    assert hashlib.sha256(backdrop.read_bytes()).hexdigest()=='b0f8afe3f3626eaefdc2dce52b0a94b0b9adde077a48855f6b9bb84cf7cc3d71'
    img=bpy.data.images.load(str(backdrop))
    img.pack()
    scene['Backdrop']='H2v5o68z / CC0 1.0 / https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_3.jpg'
    photo=bpy.data.materials.new('Mountain study')
    photo.use_nodes=True
    nt=photo.node_tree
    tex=nt.nodes.new('ShaderNodeTexImage')
    tex.image=img
    emission=nt.nodes.new('ShaderNodeEmission')
    emission.inputs['Strength'].default_value=1.54
    nt.links.new(tex.outputs[0],emission.inputs[0])
    nt.links.new(emission.outputs[0],nt.nodes.get('Material Output').inputs['Surface'])
    data=bpy.data.meshes.new('Soft scenic backdrop')
    if gallery:
        data.from_pydata([point(11,y,z) for z,y in [(-15,-10),(15,-10),(15,12),(-15,12)]],[],[(0,1,2,3)])
    elif roof:
        data.from_pydata([point(10+u*.75,y,4-u*.66) + (point(-18,0,-20)-point(0,0,0))
                          for u,y in [(-32,-22),(32,-22),(32,26),(-32,26)]],[],[(0,1,2,3)])
    else:
        data.from_pydata([point(x,y,-11) for x,y in [(-5,-5),(29,-5),(29,23),(-5,23)]],[],[(0,1,2,3)])
    uv=data.uv_layers.new().data
    corners=[(.005,.195),(.525,.195),(.525,.715),(.005,.715)] if roof else [(0,.353),(.44,.353),(.44,.875),(0,.875)]
    if gallery:
        corners=[(.016,.029),(.843,.029),(.843,.834),(.016,.834)]
    for i,pair in enumerate(corners):
        uv[i].uv=pair
    ob=bpy.data.objects.new('Soft scenic backdrop',data)
    scene.collection.objects.link(ob)
    data.materials.append(photo)
    ob.visible_shadow=False
    ob.visible_diffuse=False
    ob.visible_glossy=False
if wing or gallery:
    data=bpy.data.meshes.new('Studio ground')
    extent=1.24 if gallery else 10
    data.from_pydata([point(x,.0,z) for x,z in [(-10,14),(extent,14),(extent,-8),(-10,-8)]],[],[(0,1,2,3)])
    ob=bpy.data.objects.new('Studio ground',data)
    scene.collection.objects.link(ob)
    mat=bpy.data.materials.new('Grass ground')
    mat.use_nodes=True
    mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.078,.11,.026,1)
    data.materials.append(mat)
    # A few clumps of tapering blades soften the edge of the paving.
    pts,faces=[],[]
    for i in range(380):
        x=rng.choice((-1,1))*rng.uniform(1.89,6.3)
        z=rng.uniform(3.6,7.6)
        for n in range(17):
            u,v=x+rng.gauss(0,.083),z+rng.gauss(0,.071)
            a=rng.random()*math.tau
            h=rng.uniform(.07,.31)
            base=len(pts)
            for t,w in [(0,-.012),(0,.012),(.59,.008),(1.,0),(.59,-.008)]:
                pts.append(point(u+w*math.cos(a)+.55*h*t*t*math.sin(a),
                                 t*h,v+w*math.sin(a)-.55*h*t*t*math.cos(a)))
            faces.append(tuple(range(base,base+5)))
    data=bpy.data.meshes.new('Grass beside path')
    data.from_pydata(pts,[],faces)
    ob=bpy.data.objects.new('Grass beside path',data)
    scene.collection.objects.link(ob)
    grass=mat.copy()
    grass.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.117,.185,.029,1)
    data.materials.append(grass)
for mat in bpy.data.materials:
    if not mat.node_tree:continue
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    bs=nodes.get('Principled BSDF')
    if not bs:continue
    if (screens or gallery) and mat.name in ('Ink green','Jade','Rosewood','Rear lattice'):
        bs.inputs['Roughness'].default_value=.49
        bs.inputs['Coat Weight'].default_value=.17
    if gallery and mat.name=='Warm paper':
        bs.inputs['Emission Color'].default_value=(1.,.49,.14,1)
        bs.inputs['Emission Strength'].default_value=2.6
    if mat.name=='Silk':
        bs.inputs['Emission Color'].default_value=(1.,.30,.068,1)
        bs.inputs['Emission Strength'].default_value=.38 if wing else 1.52
    if wing and mat.name=='Wing blue':
        # Lower the brightness of the photographic band under a shaded eave.
        color=bs.inputs['Base Color'].links[0].from_socket
        scale=nodes.new('ShaderNodeVectorMath')
        scale.operation='SCALE'
        scale.inputs['Scale'].default_value=.52
        links.new(color,scale.inputs[0])
        links.new(scale.outputs[0],bs.inputs['Base Color'])
    if mat.name=='Gold':
        bs.inputs['Metallic'].default_value=.7
        bs.inputs['Roughness'].default_value=.31
    if mat.name in ('Rosewood','Vermilion','post','Rear lattice','Lacquer grille','Gold','Sill','Base'):
        tex=nodes.new('ShaderNodeTexCoord')
        noise=nodes.new('ShaderNodeTexNoise')
        mapping=nodes.new('ShaderNodeVectorMath')
        mapping.operation='MULTIPLY'
        mapping.inputs[1].default_value=(1,1,1 if mat.name in ('Sill','Base','Gold') else .18)
        noise.inputs['Scale'].default_value=125
        noise.inputs['Detail'].default_value=2.8
        links.new(tex.outputs['Object'],mapping.inputs[0])
        links.new(mapping.outputs[0],noise.inputs['Vector'])
        bump=nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.18
        bump.inputs['Distance'].default_value=.0014
        links.new(noise.outputs['Fac'],bump.inputs['Height'])
        links.new(bump.outputs['Normal'],bs.inputs['Normal'])
        tex.location=(-950,-240)
        mapping.location=(-750,-240)
        noise.location=(-540,-240)
        bump.location=(-290,-240)
    if (screens and mat.name in ('pine','rosette','spray','tendril','giltPanel')) or (gallery and mat.name in ('bamboo','barge','tendril','vine','wave','cloudEnd','floral','lampBand')) or (roof and mat.name in ('Field clay','Hip clay','Ridge clay','disc','drip','barge')) or (wing and mat.name in ('wave','vine','course','Rear tile')) or (
            (approach or lake) and mat.name in ('landscape','hushan','wave','cranes','tendril','rosette','spray','phoenix','vine','chasedRim','ying',
                                      'west','east','apron','slate','riser','post','neck')):
        # Recover shallow relief from local luminance of the rectified carving.
        color=bs.inputs['Base Color'].links[0].from_socket
        bump=nodes.new('ShaderNodeBump')
        bump.location=(-280,-370)
        bump.inputs['Strength'].default_value=.31
        bump.inputs['Distance'].default_value=.012 if mat.name=='pine' else .008 if mat.name in ('wave','vine') else .003
        links.new(color,bump.inputs['Height'])
        links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    if mat.name in ('landscape','hushan','tendril','giltPanel','apron','west','east','ying','keyEnd','chasedRim','rosette','phoenix'):
        color=bs.inputs['Base Color'].links[0].from_socket
        mask=nodes.new('ShaderNodeValToRGB')
        mask.location=(-240,-430)
        mask.color_ramp.elements[0].position=.13
        mask.color_ramp.elements[1].position=.52
        mask.color_ramp.elements[1].color=(.48,.48,.48,1)
        links.new(color,mask.inputs['Fac'])
        links.new(mask.outputs['Color'],bs.inputs['Metallic'])
        bs.inputs['Roughness'].default_value=.49
scene.render.engine='CYCLES'
scene.cycles.samples=4 if draft else 22 if approach or lake else 28
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.042
scene.render.resolution_percentage=100
scene.render.resolution_x=850 if draft else 2304
scene.render.resolution_y=(478 if draft else 1296) if approach or lake or gallery or screens else (510 if draft else 1382)
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=-.18
scene.render.filepath=str(out/('preview.png' if draft else 'porch.png'))
if not draft:
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.overlay.show_overlays=False
    bpy.ops.wm.save_as_mainfile(filepath=str(out/('北院厢房_棂间秋色.blend' if screens else '北院游廊_曲廊秋光.blend' if gallery else '北院卷棚_檐角斜晖.blend' if roof else '湖山罨画_檐下松影.blend' if lake else '莹心堂_朱柱映金.blend' if approach else '湖山罨画_东厢斜照.blend' if wing else '莹心堂_檐下光影.blend')),compress=True)
bpy.ops.render.render(write_still=True)
