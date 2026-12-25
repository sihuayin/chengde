"""Assemble the three editable, already rotated Blender exports in one metric scene."""
import bpy
import json
import math
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
def layout(key):
    return json.loads((root/f'src/buildings/{key}Layout.json').read_text())

south,north=layout('yue'),layout('ying')
p=south['pavilion']
a=math.radians(south['heading'])
du=p['u']*math.cos(a)+p['v']*math.sin(a)
dv=-p['u']*math.sin(a)+p['v']*math.cos(a)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene['Model scope']='Exterior study from site photography. Estimated dimensions. Local origin at the south court.'
for key,name,x,z,h in [
    ('yue','月色江声_门殿与静寄山房',0,0,0),
    ('leng','冷香亭_方亭与西廊',du,dv,0),
    ('ying','莹心堂_湖山罨画与北院',north['x']-south['x'],north['z']-south['z'],.10)
]:
    path=root/f'build/blender-{key}/{name}.blend'
    with bpy.data.libraries.load(str(path),link=False) as (src,dst):
        dst.scenes=list(src.scenes)
    imported=dst.scenes[0]
    scene['Photo credits']=imported['Photo credits']
    parent=bpy.data.collections.new(name)
    scene.collection.children.link(parent)
    for child in imported.collection.children:
        parent.children.link(child)
    for ob in list(imported.objects):
        ob.location+=Vector((x,-z,h))
    bpy.data.scenes.remove(imported)
    print('Assembled',parent.name,len(parent.all_objects),flush=True)

# Keep a single packed bitmap for all halls in this standalone project.
# Load the current atlas explicitly. Older source files may still contain
# the previous bitmap when only the northern court required a UV update.
photo=bpy.data.images.load(str(root/'src/buildings/yuePhoto.webp'),check_existing=False)
photo.pack()
for image in list(bpy.data.images):
    if image!=photo and image.name.split('.webp')[0]=='yuePhoto':
        image.user_remap(photo)
        bpy.data.images.remove(image)
photo.name='yuePhoto.webp'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='TEXTURE'
            view.shading.show_cavity=True
            view.overlay.show_floor=False
            view.overlay.show_axis_x=False
            view.overlay.show_axis_y=False
            view.region_3d.view_location=(-3,21,4)
            view.region_3d.view_rotation=Vector((.61,.91,-.82)).to_track_quat('-Z','Y')
            view.region_3d.view_distance=108
bpy.ops.wm.save_as_mainfile(filepath=str(root/'build/blender-leng/月色江声_南北院与冷香亭.blend'),compress=True)
