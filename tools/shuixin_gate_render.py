"""Independent Cycles study. Run on the exported Shuixin bridge .blend."""
from pathlib import Path
from math import sin,cos
import hashlib,json,subprocess,sys
import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
ridge='--ridge' in sys.argv
rosette='--rosette' in sys.argv or ridge
eavetile='--eavetile' in sys.argv or rosette
timber='--timber' in sys.argv
silk='--silk' in sys.argv
casement='--casement' in sys.argv
finial='--finial' in sys.argv
gilt='--gilt' in sys.argv or timber or silk or casement or finial
corbel='--corbel' in sys.argv or gilt
foot='--foot' in sys.argv
lattice='--lattice' in sys.argv
lacquer='--lacquer' in sys.argv or foot or lattice
benches='--benches' in sys.argv or lacquer
treads='--treads' in sys.argv or benches or corbel or eavetile
hip='--hip' in sys.argv
oak='--oak' in sys.argv
waterline='--waterline' in sys.argv or oak
closeup=(waterline or hip or gilt) and '--channel' in sys.argv
sluice='--sluice' in sys.argv or waterline
towers='--towers' in sys.argv or hip or sluice or treads
out=root/('build/blender-finial' if finial else 'build/blender-casement' if casement else 'build/blender-silk' if silk else 'build/blender-lacquer2' if timber else 'build/blender-gilt' if gilt else 'build/blender-hip' if hip else 'build/blender-oak' if oak else 'build/blender-waterline' if waterline else 'build/blender-lattice' if lattice else 'build/blender-lacquer' if lacquer else 'build/blender-rosette' if rosette else 'build/blender-eavetile' if eavetile else ('build/blender-corbel' if corbel else 'build/blender-benches' if benches else 'build/blender-treads' if treads else 'build/blender-sluice' if sluice else 'build/blender-sange' if towers else 'build/blender-paifang'))
out.mkdir(parents=True,exist_ok=True)
draft='--draft' in sys.argv
scene=bpy.context.scene
layout=json.loads(subprocess.check_output(['node','--no-warnings','tools/shuixin_alignment.mjs'],cwd=root))
gate=layout['gates'][0]
X,Y,Z=layout['origin']
c,s=cos(gate['angle']),sin(gate['angle'])
if towers:
    # Look obliquely across the water towards the west square pavilion.
    gate=layout['halls'][1 if ridge or (casement and closeup) else 0]
def at(u,y,d):
    if towers:
        return Vector((gate['x']-X-u,-gate['z']+Z+d,gate['y']-Y+y))
    return Vector((gate['x']-X-u*s-d*c,-gate['z']+Z-u*c+d*s,gate['y']-Y+y))

def aim(obj,position,target):
    obj.location=at(*position)
    obj.rotation_euler=(at(*target)-obj.location).to_track_quat('-Z','Y').to_euler()

def light(name,kind,power,color,position,target,size):
    lamp=bpy.data.lights.new(name,kind)
    lamp.color=color
    lamp.energy=power
    obj=bpy.data.objects.new(name,lamp)
    scene.collection.objects.link(obj)
    if kind=='SUN':
        lamp.angle=size
    else:
        lamp.shape='DISK'
        lamp.size=size
    aim(obj,position,target)

cam=bpy.data.cameras.new('Bridge approach')
scene.camera=bpy.data.objects.new('Bridge approach',cam)
scene.collection.objects.link(scene.camera)
target=(.06,3.35,0)
aim(scene.camera,(-1.1,1.64,9.87),target)
cam.lens=26.8
if towers:
    target=(-3.8,3.03,0)
    aim(scene.camera,(9.61,4.05,15.02),target)
    cam.lens=30.5
if sluice:
    target=(-14.26,1.09,.0)
    aim(scene.camera,(6.9,-.31,34.8),target)
    cam.lens=30.4
if treads:
    target=(2.9,2.09,.17)
    aim(scene.camera,(10.82,1.48,.96),target)
    cam.lens=25.1
if benches:
    target=(-1.36,1.58,2.37)
    aim(scene.camera,(2.59,1.31,1.61),target)
    cam.lens=25.4
if corbel:
    target=(3.32,3.18,.49)
    aim(scene.camera,(6.78,2.63,1.91),target)
    cam.lens=32
    light('Warm return from the walk','AREA',76,(1.,.84,.63),(5.36,1.1,1.21),target,3.4)
if eavetile:
    target=(4.33,3.985,.55)
    aim(scene.camera,(6.42,4.31,2.74),target)
    cam.lens=46
    light('Lake return under the tiles','AREA',72,(1.,.88,.74),(5.47,2.26,1.9),target,3.1)
if rosette:
    target=(4.37,3.969,-.16)
    aim(scene.camera,(5.81,3.784,1.03),target)
    cam.lens=47
if ridge:
    # The long hall follows a different section of the curved bridge.
    normal=(1+gate['slope']**2)**-.5
    target=(2.74*normal,8.31,2.74*gate['slope']*normal)
    aim(scene.camera,(5.24,8.76,2.34),target)
    cam.lens=51
if lacquer:
    target=(.11,1.49,3.19)
    aim(scene.camera,(2.79,1.29,1.87),target)
    cam.lens=32
    if foot:
        target=(1.06,.83,3.18)
        aim(scene.camera,(2.47,1.31,2.29),target)
        cam.lens=39
    light('Bounce from the flags','AREA',48,(1.,.79,.61),(1.44,1.7,.86),target,2.3)
if lattice:
    # Aim across the return at the square pavilion's central stretch.
    target=(.57,.844,3.204)
    aim(scene.camera,(2.064,1.076,1.30),target)
    cam.lens=37
    if foot:
        target=(1.16,.618,3.13)
        aim(scene.camera,(2.324,.941,2.244),target)
        cam.lens=44
    light('Reflected light under the seat','AREA',14,(.82,.94,1.),(.19,.95,2.24),target,2.45)
if waterline:
    target=(-15.96,.61,-2.01)
    aim(scene.camera,(-2.35,-1.89,22.9),target)
    cam.lens=31
    if closeup:
        target=(-16.99,-2.82,.07)
        aim(scene.camera,(-14.68,-2.56,3.91),target)
        cam.lens=41
    light('Stone return','AREA',124,(1.,.87,.67),(-18,-1.86,4.27),target,5.6)
if oak:
    target=(.1,1.08,2.89)
    aim(scene.camera,(10.02,-2.02,14.92),target)
    cam.lens=25
    light('Stone leg fill','AREA',103,(1.,.86,.66),(4.24,-1.74,6.13),target,4.2)
    if closeup:
        target=(12.43,-3.016,-.86)
        aim(scene.camera,(11.57,-2.38,1.31),target)
        cam.lens=49
        light('Lateral light on forged heads','AREA',23,(1.,.79,.54),(10.83,-2.28,.12),target,1.2)
        light('Lake fill','AREA',15,(.78,.88,1.),(12.86,-2.61,.25),target,1.13)
if hip:
    target=(1.44,5.34,2.6)
    aim(scene.camera,(7.2,7.82,10.96),target)
    cam.lens=31
    if closeup:
        target=(4.31,4.12,1.52)
        aim(scene.camera,(5.79,4.71,2.74),target)
        cam.lens=48
    light('Sky along the hip','AREA',65,(.75,.86,1.),(5.82,6.89,5.94),target,3.8)
if gilt:
    target=(3.49,3.62,-1.53)
    aim(scene.camera,(5.09,3.19,.55),target)
    cam.lens=43
    if closeup:
        target=(3.24,3.18,-1.28)
        aim(scene.camera,(4.34,3.07,-.78),target)
        cam.lens=44
    light('Raking sun off the gallery','AREA',24,(1.,.78,.53),(4.69,3.89,-2.86),target,1.12)
    light('Cool return from the water','AREA',16,(.63,.84,1.),(4.28,2.07,-.48),target,1.9)
if timber:
    target=(3.29,3.26,-1.52)
    aim(scene.camera,(4.65,3.08,-.93),target)
    cam.lens=44
    if closeup:
        target=(3.92,3.78,-1.19)
        aim(scene.camera,(5.05,3.20,.26),target)
        cam.lens=41
    light('Sky on the shaft','AREA',12,(.77,.90,1.),(4.54,2.62,-2.63),target,1.6)
if silk:
    lx,ly,lz=layout['lanterns'][0]
    centre=(gate['x']-lx,ly-gate['y'],gate['z']-lz)
    target=(centre[0]-.17,centre[1]-.03,centre[2])
    aim(scene.camera,(.33,2.54,-1.02),target)
    cam.lens=30
    if closeup:
        target=(centre[0],centre[1]-.48,centre[2]+.08)
        aim(scene.camera,(-1.22,2.26,-2.14),target)
        cam.lens=38
    light('Brass edge','AREA',8,(1.,.60,.27),(-1.19,2.19,-2.53),centre,.69)
    light('Cool skylight','AREA',12,(.47,.76,1.),(.45,2.88,-3.8),centre,.94)
    lamp=bpy.data.materials['Lantern brocade'].node_tree.nodes.get('Principled BSDF')
    lamp.inputs['Emission Strength'].default_value=1.82
if casement:
    elevation=gate['eave']+1.278
    target=(.09,elevation-.033,1.86)
    aim(scene.camera,(1.82,elevation+.09,5.1),target)
    cam.lens=40
    if closeup:
        target=(-.25,elevation-.075,1.67)
        aim(scene.camera,(-.1,elevation+.21,5.26),target)
        cam.lens=42
    light('Grazing light through the eaves','AREA',19 if closeup else 42,
          (1.,.54,.23) if closeup else (1.,.81,.59),(2.5,elevation+.31,2.9),target,1.21)
    light('Return off the lower roof','AREA',6 if closeup else 11,(.56,.76,1.),
          (-1.44,elevation-.29,2.52),target,1.65)
    paper=bpy.data.materials['Window paper'].node_tree.nodes.get('Principled BSDF')
    paper.inputs['Emission Strength'].default_value=2.1 if closeup else .14
    if closeup:
        nt=paper.id_data
        tint=nt.nodes.new('ShaderNodeMixRGB')
        tint.blend_type='MULTIPLY'
        tint.inputs[0].default_value=1.
        tint.inputs[2].default_value=(1.,.49,.15,1.)
        nt.links.new(paper.inputs['Base Color'].links[0].from_socket,tint.inputs[1])
        nt.links.new(tint.outputs[0],paper.inputs['Emission Color'])
if finial:
    base=gate['eave']+3.52
    target=(.04,base+.43,0)
    aim(scene.camera,(1.37,base+.79,3.30),target)
    cam.lens=48
    if closeup:
        target=(.0,base+.376,.135)
        aim(scene.camera,(-.32,base+.37,1.91),target)
        cam.lens=45
    light('Evening return from the tiles','AREA',7,(1.,.64,.36),(1.15,base+.15,1.3),target,1.42)
    light('Cool light on stone arrises','AREA',12,(.52,.76,1.),(-1.5,base+1.12,-.4),target,1.4)
cam.dof.use_dof=True
cam.dof.aperture_fstop=4. if finial else 5.6 if casement else 2.8 if silk else 5.6 if timber else 3.5 if gilt else 7. if hip else 6.3 if waterline else 7.1 if lattice else 5.6 if lacquer else 4.2 if rosette else 2.7 if eavetile else 4.0 if treads else 1.6
cam.dof.focus_distance=(at(*target)-scene.camera.location).length
world=scene.world=bpy.data.worlds.new('Late summer sky')
world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.54,.70,1.,1.)
bg.inputs['Strength'].default_value=.43 if finial else .12 if casement and closeup else .18 if silk else .69
light('Sun through the lakeside trees','SUN',.28 if casement and closeup else .55 if silk else 3.7 if hip else 3.75 if eavetile else 4.15,(1.,.754,.475),(9.8,7.6,3.6) if finial else (6.2,8.44,-10.8) if hip else (7.8,10.7,-6.9) if eavetile else (9.5,5.8,7.7),(0,2.7,0),.024)
light('Soft reflection off the lake','AREA',164,(.94,.84,.69),(-4,2,6),(0,4,0),5)
light('Raking light on the gilding','AREA',36,(1.,.76,.48),(3.3,4,2),(0,4.4,0),2.6)

def surface(name,points,mat,uv=None):
    data=bpy.data.meshes.new(name)
    data.from_pydata([at(*v) for v in points],[],[(0,1,2,3)])
    ob=bpy.data.objects.new(name,data)
    data.materials.append(mat)
    scene.collection.objects.link(ob)
    if uv:
        layer=data.uv_layers.new().data
        for i,pair in enumerate(uv):
            layer[i].uv=pair
    return ob

def material(name):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    return m

# Use the western, building-free part of the shore. The background is a
# lighting and composition aid and is never exported as part of the bridge.
src=root/'build/blender-bridge/reference/shui3.jpg'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='a0419ca2c59fc8c4fd7e4ac92f7d17236b7c85abc3e3dfcbbf7466e833aa3060'
photo=bpy.data.images.load(str(src))
photo.pack()
scene['Scenery']='H2v5o68z / CC0 1.0 / https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_3.jpg'
shore=material('Distant mountains')
nt=shore.node_tree
node=nt.nodes.new('ShaderNodeTexImage')
node.image=photo
em=nt.nodes.new('ShaderNodeEmission')
em.inputs['Strength'].default_value=.26 if silk else 1.18
nt.links.new(node.outputs['Color'],em.inputs['Color'])
nt.links.new(em.outputs[0],nt.nodes.get('Material Output').inputs['Surface'])
if finial:
    horizon=[(-164,-39,-113),(120,-39,-113),(120,98,-113),(-164,98,-113)]
elif silk:
    # Keep both edges of the photographic plate outside the lens.
    offset=76 if closeup else -78
    horizon=[(u+offset,height,-122) for u,height in
             ((-177,-28),(177,-28),(177,145),(-177,145))]
elif eavetile:
    horizon=[(-151,-45,9),(12,-45,-125),(12,83,-125),(-151,83,9)]
elif (timber and closeup) or (gilt and not timber and not closeup):
    horizon=[(-155,-19,-12),(31,-19,-144),(31,111,-144),(-155,111,-12)]
elif corbel:
    horizon=[(-85,-21,82),(-85,-21,-150),(-85,109,-150),(-85,109,82)]
elif lattice:
    horizon=[(-6,-19,148),(-138,-19,-68),(-138,110,-68),(-6,110,148)]
elif lacquer:
    horizon=[(-29,-19,133),(-138,-19,-68),(-138,110,-68),(-29,110,133)]
elif benches:
    horizon=[(-51,-19,100),(-106,-19,-87),(-106,110,-87),(-51,110,100)]
elif treads:
    horizon=[(-148,-24,131),(-74,-24,-139),(-74,113,-139),(-148,113,131)]
elif sluice:
    horizon=[(-192,-24,-16),(79,-24,-166),(79,130,-166),(-192,130,-16)]
elif towers:
    # Turn the sky card to face the diagonal camera, extending both sides
    # past the edge of the field of view.
    horizon=[(-177,-21,0),(66,-21,-175),(66,110,-175),(-177,110,0)]
else:
    horizon=[(-122,-17,-91),(125,-17,-91),(125,115,-91),(-122,115,-91)]
ob=surface('Photographic horizon',horizon,shore,
           [(.003,.308),(.44,.308),(.44,.986),(.003,.986)])
ob.visible_diffuse=False
ob.visible_shadow=False
lake=material('Soft lake reflection')
nt=lake.node_tree
bs=nt.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value=(.039,.136,.145,1.)
bs.inputs['Roughness'].default_value=.064 if waterline else .079 if sluice else .118 if benches else .177
bs.inputs['IOR'].default_value=1.333
bs.inputs['Metallic'].default_value=.45 if sluice else .28
noise=nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=3.6
noise.inputs['Detail'].default_value=3.1
mapping=nt.nodes.new('ShaderNodeVectorMath')
mapping.operation='MULTIPLY'
mapping.inputs[1].default_value=(1.2,.27,1)
nt.links.new(nt.nodes.new('ShaderNodeTexCoord').outputs['Object'],mapping.inputs[0])
nt.links.new(mapping.outputs[0],noise.inputs[0])
bump=nt.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value=.26
bump.inputs['Distance'].default_value=.028 if waterline else .044 if sluice else .025
nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
water_y=5.24-gate['y'] if sluice else -1.35 if towers else -2.6
north=176 if benches or corbel else 30
surface('Lake study',[(-180,water_y,north),(180,water_y,north),(180,water_y,-176),(-180,water_y,-176)],lake)
for m in bpy.data.materials:
    if not m.node_tree or m in (shore,lake):continue
    nt=m.node_tree
    bs=nt.nodes.get('Principled BSDF')
    if not bs:continue
    # These surfaces already have calibrated tangent normals and roughness.
    if m.name in ('Finial stone','Window paper','Bronze lattice','Painted inlay','Lantern brocade','Shaded rafter','Amber rafter','Jade and gilt collar','Polychrome bracket','Shaded pans','Kiln shadows','Pressed clay','Hip ceramic','Scroll clay','Drip clay','Crown clay','Porch clay','Wet oak','Wrought iron','Hewn sandstone','Photographed wall stone','Dressed limestone','Grey paving','Sage lattice','Burnished bench','Aged vermilion','Lacquered tie') and bs.inputs['Normal'].is_linked:
        continue
    if m.name=='Carved gilt edge':
        bs.inputs['Metallic'].default_value=.63
    if m.name=='Oxide silk':
        bs.inputs['Emission Color'].default_value=(1,.122,.015,1)
        bs.inputs['Emission Strength'].default_value=.23
    paint=m.name=='Photographed decorative paint'
    stone=m.name in ('Photographed wall stone','Photographed stone')
    rubbed=m.name in ('Aged vermilion','Burnished bench')
    clay=m.name in ('Pressed clay','Drip clay','Porch clay','Crown clay')
    if stone or rubbed or clay:
        tex=bs.inputs['Base Color'].links[0].from_socket
    elif paint:
        tex=bs.inputs['Base Color'].links[0].from_socket
        ramp=nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position=.23
        ramp.color_ramp.elements[1].position=.53
        ramp.color_ramp.elements[1].color=(.30,.30,.30,1)
        nt.links.new(tex,ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'],bs.inputs['Metallic'])
        bs.inputs['Roughness'].default_value=.54
        # Limit glare on the warm ground while keeping gilded strokes legible.
        rgb=nt.nodes.new('ShaderNodeBrightContrast')
        rgb.inputs['Contrast'].default_value=.065
        nt.links.new(tex,rgb.inputs['Color'])
        nt.links.new(rgb.outputs[0],bs.inputs['Base Color'])
    else:
        noise=nt.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=73
        noise.inputs['Detail'].default_value=3
        vec=nt.nodes.new('ShaderNodeVectorMath')
        vec.operation='MULTIPLY'
        vec.inputs[1].default_value=(1,1,.13 if m.name=='Red lacquer' else 1)
        nt.links.new(nt.nodes.new('ShaderNodeTexCoord').outputs['Object'],vec.inputs[0])
        nt.links.new(vec.outputs[0],noise.inputs[0])
        tex=noise.outputs['Fac']
        if ridge and m.name in ('Ridge terracotta','Grey clay','Fired clay variation'):
            # Keep the same pore size across cap joints, fillets and petals.
            ash=nt.nodes.new('ShaderNodeTexNoise')
            ash.inputs['Scale'].default_value=9.6
            ash.inputs['Detail'].default_value=5
            ash.inputs['Roughness'].default_value=.72
            nt.links.new(vec.outputs[0],ash.inputs['Vector'])
            pigment=nt.nodes.new('ShaderNodeValToRGB')
            for key,pos,gain in zip(pigment.color_ramp.elements,(.27,.71),(.52,1.31)):
                key.position=pos
                key.color=tuple(gain*v for v in m.diffuse_color[:3])+(1.,)
            nt.links.new(ash.outputs['Fac'],pigment.inputs['Fac'])
            nt.links.new(pigment.outputs['Color'],bs.inputs['Base Color'])
            noise.inputs['Scale'].default_value=184
    bump=nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.38 if stone else .34 if paint else .23 if clay else .17
    bump.inputs['Distance'].default_value=.016 if stone else .009 if paint else .007 if clay else .003 if rubbed else .002
    nt.links.new(tex,bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
scene.render.engine='CYCLES'
scene.cycles.max_bounces=5
scene.cycles.samples=4 if draft else 36
scene.cycles.use_denoising=True
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.036
scene.render.resolution_percentage=100
scene.render.resolution_x=896 if draft else 2400
scene.render.resolution_y=560 if draft else 1500
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.file_format='PNG'
frame=('foot-draft.png' if draft else 'foot.png') if closeup else ('foot-draft.png' if draft else 'foot.png') if foot else ('ridge-draft.png' if draft else 'ridge.png') if ridge else ('draft.png' if draft else 'bridge.png')
scene.render.filepath=str(out/frame)
if not draft:
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.overlay.show_overlays=False
    bpy.ops.wm.save_as_mainfile(filepath=str(out/('水心榭_石座凝光.blend' if finial and closeup else '水心榭_宝顶映霞.blend' if finial else '水心榭_长榭灯影.blend' if casement and closeup else '水心榭_花窗含晖.blend' if casement else '水心榭_穗影流金.blend' if silk and closeup else '水心榭_宫灯映水.blend' if silk else '水心榭_飞椽暖照.blend' if timber and closeup else '水心榭_朱柱缠枝.blend' if timber else '水心榭_雀替描金.blend' if gilt and closeup else '水心榭_斗拱承檐.blend' if gilt else '水心榭_瓦当凝光.blend' if hip and closeup else '水心榭_翼角含晖.blend' if hip else '水心榭_木闸锈影.blend' if oak and closeup else '水心榭_石柱枕波.blend' if oak else '水心榭_苔岸水影.blend' if closeup else '水心榭_石闸浮光.blend' if waterline else '水心榭_石础斜晖.blend' if lattice and foot else '水心榭_青格临波.blend' if lattice else '水心榭_朱柱临水.blend' if foot else '水心榭_漆木流光.blend' if lacquer else '水心榭_长榭脊花.blend' if ridge else '水心榭_檐花照水.blend' if rosette else '水心榭_灰瓦映晴.blend' if eavetile else '水心榭_檐下流彩.blend' if corbel else '水心榭_凭栏听水.blend' if benches else '水心榭_拾级入榭.blend' if treads else '水心榭_石闸映霞.blend' if sluice else '水心榭_重檐叠翠.blend' if towers else '水心榭_晴虹映水.blend')),compress=True)
bpy.ops.render.render(write_still=True)
