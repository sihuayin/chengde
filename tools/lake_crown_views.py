"""Project the four editable lake trees into eight views from the Yanyu .blend.
Use raw RGB (tone, coverage, winter wood) to avoid alpha premultiplication."""
from pathlib import Path
from math import sin,cos,tau
import bpy
import numpy as np

n=192
out=np.zeros((8*n,4*n,4),'f')
out[:,:,3]=1
for i,name in enumerate(['Old pine','Lake willow','Pagoda tree','Lake birch']):
    wood=bpy.data.objects[name+' wood']
    x,y,z=wood['crown_base']
    w,d,angle,_=wood['crown_profile']
    samples=[]
    for layer,o in enumerate([wood]+[a for a in bpy.context.scene.objects if a.name.startswith(name+' foliage')]):
        m=o.data
        v=np.empty((len(m.vertices),3),'f')
        m.vertices.foreach_get('co',v.ravel())
        coords=(v[:,[0,2,1]]*[1,1,-1]-[x,y,z])/wood['crown_height']
        u,h,s=coords.T
        pts=np.stack([(u*cos(angle)+s*sin(angle))/w,h,(s*cos(angle)-u*sin(angle))/d],axis=1)
        if layer:
            # Preserve the tone grouping on the actual folded leaf meshes.
            samples.append((pts,.41+.17*layer))
        else:
            edges=np.empty((len(m.edges),2),'i')
            m.edges.foreach_get('vertices',edges.ravel())
            a,b=pts[edges[:,0]],pts[edges[:,1]]
            samples.append((np.concatenate([a+(b-a)*k/13 for k in range(14)]),0.))
    assert len(samples)==4
    for j in range(8):
        rot=tau*j/8
        mask=np.zeros((2*n,2*n,3),'f')
        for v,tone in samples:
            a,b,c=v.T
            col=((.5+.86*(a*cos(rot)-c*sin(rot)))*2*n).astype(int)
            row=((.03125+.86*b)*2*n).astype(int)
            idx=(col>=6)&(col<2*n-6)&(row>=6)&(row<2*n-6)
            u,l=col[idx],row[idx]
            if tone:
                np.add.at(mask[:,:,0],(l,u),tone)
                np.add.at(mask[:,:,1],(l,u),1)
            else:
                np.add.at(mask[:,:,2],(l,u),1)
        for axis in (0,1):
            mask=(np.roll(mask,1,axis=axis)+np.roll(mask,-1,axis=axis)+2*mask)*.25
        pix=mask.reshape(n,2,n,2,3).sum((1,3))
        coverage=1-np.exp(-pix[:,:,1]*(.26 if i==0 else .17))
        pix[:,:,0]=pix[:,:,0]/np.maximum(.001,pix[:,:,1])*coverage
        pix[:,:,1]=coverage
        pix[:,:,2]=1-np.exp(-pix[:,:,2]*.44)
        r,c=divmod(8*i+j,4)
        out[r*n:(r+1)*n,c*n:(c+1)*n,:3]=pix
    print(name,len(samples[0][0]),coverage.sum(),flush=True)
img=bpy.data.images.new('Blender grove octants',width=4*n,height=8*n,alpha=False)
img.colorspace_settings.name='Non-Color'
img.pixels.foreach_set(out.ravel())
img.filepath_raw=str(Path(__file__).resolve().parents[1]/'src/environment/lakeCrownViews.png')
img.file_format='PNG'
img.save()
