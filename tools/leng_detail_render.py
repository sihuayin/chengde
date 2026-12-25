"""Light an independent close-up of the ceiling at Lengxiang Pavilion. Run on its exported .blend."""
from pathlib import Path
import math
import json
import sys
import bpy
from mathutils import Matrix, Vector

root=Path(__file__).resolve().parents[1]
out=root/'build/blender-lianzhen'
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
    if kind=='POINT':
        data.shadow_soft_size=size
    else:
        data.shape='DISK'
        data.size=size
    aim(ob,location,target)

cam=bpy.data.cameras.new('Lotus ceiling')
scene.camera=bpy.data.objects.new('Lotus ceiling',cam)
scene.collection.objects.link(scene.camera)
# Explicit roll keeps the beam square even at the zenith.
scene.camera.location=point(0,1.34,-.052)
scene.camera.rotation_euler=(rot @ Matrix.Rotation(math.pi,3,'X')).to_euler()
cam.lens=18.65
world=scene.world=bpy.data.worlds.new('Twilight')
world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.48,.68,1.,1.)
bg.inputs['Strength'].default_value=.27
light('Reflected sky','AREA',(-1.06,2.75,-1.8),(0,5.25,0),(.68,.86,1.),123,1.68)
light('Reflected sun','AREA',(2.44,3.21,.68),(0,5.25,0),(1.,.715,.41),147,1.15)
light('Stone bounce','AREA',(0,.91,.3),(0,5.2,0),(1.,.91,.74),66,3.1)
for side in (-1,1):
    light('Lamp spill','POINT',(side*1.52,3.95,1.477),(0,5.25,0),(1.,.45,.119),37,.31)
for mat in bpy.data.materials:
    if not mat.node_tree:continue
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    bs=nodes.get('Principled BSDF')
    if not bs:continue
    if mat.name=='Silk':
        bs.inputs['Emission Color'].default_value=(1.,.30,.068,1)
        bs.inputs['Emission Strength'].default_value=2.8
    if mat.name=='Gold':
        bs.inputs['Metallic'].default_value=.7
        bs.inputs['Roughness'].default_value=.31
    if mat.name in ('Rosewood','Vermilion','post','Jade','Lapis','Gold','Sill','Base'):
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
    if mat.name in ('wave','vine','honeycomb','bouquet','indigo','bracket'):
        # Recover shallow relief from local luminance of the rectified carving.
        color=bs.inputs['Base Color'].links[0].from_socket
        bump=nodes.new('ShaderNodeBump')
        bump.location=(-280,-370)
        bump.inputs['Strength'].default_value=.31
        bump.inputs['Distance'].default_value=.008 if mat.name in ('wave','vine') else .003
        links.new(color,bump.inputs['Height'])
        links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    if mat.name in ('indigo','wave','honeycomb','keyEnd'):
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
scene.cycles.samples=4 if draft else 40
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.026
scene.render.resolution_percentage=100
scene.render.resolution_x=850 if draft else 2304
scene.render.resolution_y=662 if draft else 1792
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=-.18
scene.render.filepath=str(out/('preview.png' if draft else 'ceiling.png'))
if not draft:
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.overlay.show_overlays=False
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'冷香亭_莲纹仰照.blend'),compress=True)
bpy.ops.render.render(write_still=True)
