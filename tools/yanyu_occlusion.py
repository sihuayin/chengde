"""Bake upward ambient visibility on the terrain and two horizontal gallery receivers.
blender -b <tower.blend> --python-exit-code 1 --python tools/yanyu_occlusion.py
"""
import math
from pathlib import Path
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
grid = np.fromfile(root/'assets/graded.bin',dtype='<i2').reshape((-1,769))
vertices,faces = [],[]
for obj in bpy.context.scene.objects:
    if obj.type!='MESH' or not obj.visible_get() or 'foliage' in obj.name:
        continue
    mesh = obj.data
    offset = len(vertices)
    vertices.extend(obj.matrix_world @ v.co for v in mesh.vertices)
    faces.extend(tuple(i+offset for i in f.vertices) for f in mesh.polygons)
tree = BVHTree.FromPolygons(vertices,faces)
print('Baking from',len(faces),'faces',flush=True)
del faces,vertices
size = 384
# World x [-287,-223], z [-831,-767]. Blender Y points north.
out = np.zeros((size,size,4),np.float32)
out[:,:,3] = 1
samples = 24
rays = []
for i in range(samples):
    angle = i*2.399963
    r = math.sqrt((i+.5)/samples)
    rays.append(Vector((math.cos(angle)*r,math.sin(angle)*r,math.sqrt(1-r*r))))


def visibility(x,z,h):
    origin = Vector((x,-z,h+.054))
    occlusion = 0
    for ray in rays:
        d = tree.ray_cast(origin,ray,7.)[3]
        if d is not None:
            occlusion += (1-d/7.)**2
    return occlusion/samples


def ground(x,z):
    u,v = (x-263)/16+384,(z-807)/16+384
    i,j = math.floor(u),math.floor(v)
    a,b = u-i,v-j
    g = grid[j:j+2,i:i+2]
    if a+b<=1:
        return .1*(g[0,0]*(1-a-b)+g[0,1]*a+g[1,0]*b)-7.7
    return .1*(g[1,1]*(a+b-1)+g[1,0]*(1-a)+g[0,1]*(1-b))-7.7


for j in range(size):
    z = 40-(j+.5)*64/size
    for i in range(size):
        x = (i+.5)*64/size-24
        if -21<x<35 and -14<z<36:
            out[j,i,0] = visibility(x,z,ground(x,z))
        if abs(x)<17.7 and abs(z)<10.9:
            out[j,i,1] = visibility(x,z,.022)
            out[j,i,2] = visibility(x,z,5.53)
# Compact 3-tap tent to remove individual ray noise at the receiver.
for axis in [0,1]:
    out = (2*out+np.roll(out,1,axis)+np.roll(out,-1,axis))*.25
img = bpy.data.images.new('Garden AO',width=size,height=size,alpha=False)
img.colorspace_settings.name = 'Non-Color'
img.pixels.foreach_set(out.ravel())
img.filepath_raw = str(root/'src/environment/yanyuAO.png')
img.file_format = 'PNG'
img.save()
print('Saved',img.filepath_raw,out.max(axis=(0,1)))
