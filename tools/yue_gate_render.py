"""Light an independent close-up of the Moon Island entrance, west gallery or study. Run on its exported .blend."""
from pathlib import Path
import random
import math
import hashlib
import json
import sys
import bpy
from mathutils import Matrix, Vector

root=Path(__file__).resolve().parents[1]
walk='--walk' in sys.argv
study='--study' in sys.argv
out=root/('build/blender-jingji' if study else 'build/blender-tingyuan' if walk else 'build/blender-yuemen')
out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
draft='--draft' in sys.argv
layout=json.loads((root/'src/buildings/yueLayout.json').read_text())
heading=layout['heading']
rot=Matrix.Rotation(math.radians(heading),3,'Z')
def point(x,y,z):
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
    elif kind=='POINT':
        data.shadow_soft_size=size
    else:
        data.shape='DISK'
        data.size=size
    aim(ob,location,target)

v=layout['hall'] if study else layout['gate']
cam=bpy.data.cameras.new('Moon gate portrait')
scene.camera=bpy.data.objects.new(cam.name,cam)
scene.collection.objects.link(scene.camera)
target=(.88,3.21,v+.13)
aim(scene.camera,(-1.669,2.24,v+4.215),target)
cam.lens=26
if walk:
    target=(-15.91,1.783,3.75)
    aim(scene.camera,(-16.746,1.518,10.894),target)
    cam.lens=20
    cam.name='West gallery, looking north'
if study:
    target=(.34,3.58,v+4.24)
    aim(scene.camera,(-3.765,2.571,v+12.215),target)
    cam.lens=25
    scene.camera.name=cam.name='Jingji Shanfang'
cam.dof.use_dof=True
cam.dof.focus_distance=(point(*target)-scene.camera.location).length
cam.dof.aperture_fstop=1.8
world=scene.world=bpy.data.worlds.new('Evening sky')
world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.43,.61,1.,1.)
bg.inputs['Strength'].default_value=.56
if walk:
    light('Evening sun','SUN',(-2.2,6.91,8.35),target,(1.,.72,.43),5.23,.04)
    light('Sky bounce','AREA',(-18,2.18,6),target,(.54,.7,1.),86,5.)
    light('Court bounce','AREA',(-13.2,1.56,6),(-16.,2.77,7.),(1.,.77,.52),89,5.)
    gallery=layout['arcade']
    for i in gallery['lampPosts']:
        light('Lantern','POINT',(-gallery['center']+gallery['lampOffset'],2.379,gallery['posts'][i]),
              target,(1.,.48,.16),12,.154)
elif study:
    light('Afternoon sun','SUN',(-6.5,8.45,v+15.6),target,(1.,.795,.54),4.16,.047)
    light('Sky at portico','AREA',(-.56,3.54,v+8.7),target,(.73,.83,1.),247,6.)
    light('Reflected paving','AREA',(1.96,1.65,v+6.1),(0.,5.03,v+4.5),(1.,.74,.51),149,3.)
    for side in (-1,1):
        for x in (2.99,5.677):
            light('Study lantern','POINT',(side*x,3.47,v+.997),target,(1.,.49,.19),26,.19)
else:
    light('Sunlight','SUN',(-6,6.54,v+10.6),target,(1.,.73,.42),4.4,.026)
if not study:
    light('Reflected sky','AREA',(2.22,2.12,v+4.79),target,(.68,.86,1.),186,5.5)
    light('Threshold bounce','AREA',(-1.64,1.01,v+1.83),target,(1.,.73,.44),91,2.4)
    for side in (-1,1):
        for x in (3.02,4.67):
            light('Lamp spill','POINT',(side*x,3.14,v-.32),target,(1.,.38,.071),17,.22)
# Only the portrait needs a lawn and a sky. Do not bake lighting into the GLB.
mesh=bpy.data.meshes.new('Garden')
shore=-19.24 if walk else -85
mesh.from_pydata([point(x,-.013,z) for x,z in [(shore,56),(85,56),(85,-70),(shore,-70)]],[],[(0,1,2,3)])
garden=bpy.data.objects.new('Garden',mesh)
scene.collection.objects.link(garden)
grass=bpy.data.materials.new('Meadow')
grass.use_nodes=True
grass.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.095,.149,.032,1)
mesh.materials.append(grass)
# The tree canopy is used as a photographic backdrop for the portrait only.
# Limit UVs to the upper section of the photograph, above the visitor path.
data=bpy.data.meshes.new('Sky and willows')
if walk:
    # Keep the landscape on a camera-facing plane so its horizon stays level.
    file=root/'build/blender-huachuang/reference/避暑山庄水心榭_3.jpg'
    if hashlib.sha256(file.read_bytes()).hexdigest()!='b0f8afe3f3626eaefdc2dce52b0a94b0b9adde077a48855f6b9bb84cf7cc3d71':
        raise ValueError('Expected the 3840px CC0 Shuixin 3 working image')
    scene['Backdrop']='H2v5o68z, CC0 1.0, https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_3.jpg'
else:
    file=root/'build/blender-beilang/reference/避暑山庄烟雨楼_4.jpg'
    if hashlib.sha256(file.read_bytes()).hexdigest()!='8114bb79fc7c90c4253563dcbc40abc694722e058d6f7d8ed667cecdf9a90337':
        raise ValueError('Expected the 3840px CC0 Yanyu 4 working image')
    scene['Backdrop']='H2v5o68z, CC0 1.0, https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_4.jpg'
    if not study:
        data.from_pydata([point(x,h,-39) for x,h in [(-48,-4),(87,-4),(87,56),(-48,56)]],[],[(0,1,2,3)])
if study:
    for obj in scene.objects:
        if obj.name.startswith('Tapered lacquer column'):
            for face in obj.data.polygons:
                face.use_smooth=True
if study or walk:
    depth=54.
    half=depth*cam.sensor_width/(2*cam.lens)
    basis=scene.camera.rotation_euler.to_matrix()
    data.from_pydata([scene.camera.location+basis@Vector((u*half,h*half*9/16,-depth))
                      for u,h in [(-1,-1),(1,-1),(1,1),(-1,1)]],[],[(0,1,2,3)])
uv=data.uv_layers.new().data
corners=[(.12,.475),(.585,.475),(.585,.789),(.12,.789)]
if study:
    corners=[(.04,.49),(.615,.49),(.615,.92),(.04,.92)]
if walk:
    corners=[(.013,.09),(.986,.09),(.986,.82),(.013,.82)]
for i,c in enumerate(corners):
    uv[i].uv=c
trees=bpy.data.objects.new('Sky and willows',data)
scene.collection.objects.link(trees)
trees.visible_shadow=False
trees.visible_diffuse=False
material=bpy.data.materials.new('Evening willow canopy')
material.use_nodes=True
nodes,links=material.node_tree.nodes,material.node_tree.links
tex=nodes.new('ShaderNodeTexImage')
tex.image=bpy.data.images.load(str(file))
tex.image.pack()
tex.location=(-630,0)
emission=nodes.new('ShaderNodeEmission')
emission.inputs['Strength'].default_value=1.12
links.new(tex.outputs['Color'],emission.inputs['Color'])
links.new(emission.outputs[0],nodes.get('Material Output').inputs['Surface'])
data.materials.append(material)
nodes,links=grass.node_tree.nodes,grass.node_tree.links
noise=nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=175.
noise.inputs['Detail'].default_value=5.
ramp=nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color=(.018,.038,.008,1)
ramp.color_ramp.elements[1].color=(.27,.348,.054,1)
links.new(noise.outputs['Fac'],ramp.inputs['Fac'])
links.new(ramp.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
if walk:
    rng=random.Random(8215)
    vertices,faces=[],[]
    for j in range(2100):
        x=rng.uniform(-19.3,-17.62) if j<1400 else rng.uniform(-14.86,-8.4)
        z=rng.uniform(-12,11)
        h=rng.uniform(.047,.34)*(1.34 if x<-18.4 else .71)
        for i in range(9):
            u,w=x+rng.gauss(0,.041),z+rng.gauss(0,.042)
            angle=rng.uniform(0,math.tau)
            v=h*rng.uniform(.71,1.24)
            a=len(vertices)
            for t,r in [(0,-.009),(.52,-.007),(1,0),(.52,.007),(0,.009)]:
                vertices.append(point(u+r*math.sin(angle)+v*t*t*.69*math.cos(angle),
                                      v*t-.019,w+r*math.cos(angle)+v*t*t*.69*math.sin(angle)))
            faces.append(tuple(range(a,a+5)))
    blades=bpy.data.meshes.new('Shore grass')
    blades.from_pydata(vertices,[],faces)
    blades.materials.append(grass)
    scene.collection.objects.link(bpy.data.objects.new('Shore grass',blades))
if study:
    # Off-camera garden foliage. Only its soft shadows reach the facade.
    # Keep the central plaque, stairs and the opening between the posts clear.
    rng=random.Random(1711)
    vertices,faces=[],[]
    for side in (-1,1):
        for j in range(73):
            x=side*rng.uniform(3.57,10.1)
            h=rng.uniform(.45,7.9)
            for i in range(44):
                u=x+rng.gauss(0,.39)
                y=h+rng.gauss(0,.28)
                depth=rng.uniform(7.4,9.2)
                size=rng.uniform(.053,.156)
                a=len(vertices)
                for k in range(5):
                    t=k*math.tau/5
                    vertices.append(point(u-depth*.602+size*math.cos(t),
                                          y+depth*.429+size*.66*math.sin(t),v+4.5+depth))
                faces.append(tuple(range(a,a+5)))
    canopy=bpy.data.meshes.new('Garden dapple')
    canopy.from_pydata(vertices,[],faces)
    shade=bpy.data.objects.new('Off-camera foliage shadows',canopy)
    scene.collection.objects.link(shade)
    shade.visible_camera=shade.visible_diffuse=shade.visible_glossy=False
    shade.visible_transmission=False
    shade.display_type='WIRE'
for mat in bpy.data.materials:
    if not mat.node_tree:continue
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    bs=nodes.get('Principled BSDF')
    if not bs:continue
    if (walk or study) and mat.name=='Warm paper':
        bs.inputs['Emission Color'].default_value=(1.,.43,.136,1)
        bs.inputs['Emission Strength'].default_value=1.67
    if mat.name=='Glazing':
        bs.inputs['Roughness'].default_value=.29
        bs.inputs['Coat Weight'].default_value=.26
        bs.inputs['Emission Color'].default_value=(1.,.43,.139,1)
        bs.inputs['Emission Strength'].default_value=.115
    if mat.name=='Silk':
        bs.inputs['Emission Color'].default_value=(1.,.103,.011,1)
        bs.inputs['Emission Strength'].default_value=.95
    if mat.name=='Gold':
        bs.inputs['Metallic'].default_value=.7
        bs.inputs['Roughness'].default_value=.31
    if mat.name in ('Rosewood','Vermilion','post','Jade','Lapis','Chestnut','Cobalt','Ink green','Lacquer grille','Gold','Sill','Base'):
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
    if mat.name in ('hall','pendant','spray','neck','phoenix','dragonRail','chasedRim','riser','gate','bracket','brick','course','tendril','slate','path','paving','floral'):
        # Recover shallow relief from local luminance of the rectified carving.
        color=bs.inputs['Base Color'].links[0].from_socket
        bump=nodes.new('ShaderNodeBump')
        bump.location=(-280,-370)
        bump.inputs['Strength'].default_value=.31
        bump.inputs['Distance'].default_value=.008 if mat.name in ('dragonRail','chasedRim') else .003
        links.new(color,bump.inputs['Height'])
        links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    if mat.name in ('hall','pendant','spray','phoenix','gate','chasedRim','dragonRail','keyEnd','tendril'):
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
scene.cycles.samples=4 if draft else 20 if study else 40
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.026
scene.render.resolution_percentage=100
scene.render.resolution_x=850 if draft else 2304
scene.render.resolution_y=478 if draft else 1296
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=-.18
scene.render.filepath=str(out/('preview.png' if draft else 'study.png' if study else 'walk.png' if walk else 'gate.png'))
if not draft:
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.overlay.show_overlays=False
    bpy.ops.wm.save_as_mainfile(filepath=str(out/('静寄山房_檐下斜阳.blend' if study else '月色江声_西廊晚照.blend' if walk else '月色江声_门殿斜照.blend')),compress=True)
bpy.ops.render.render(write_still=True)
