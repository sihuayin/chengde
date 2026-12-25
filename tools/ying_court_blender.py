"""North Moon Island model. Run yue_halls_blender.py --north to share the roof and woodwork library."""
import math
from ying_screens_blender import open_hall
from ying_rear_blender import build_rear
from ying_wings_blender import build_wing,curved_path,gallery


def build_north(layout, kit):
    box,edge,face,flag=kit.box,kit.edge,kit.face,kit.flag
    shaft,roof=kit.shaft,kit.roof
    wood,green=kit.wood,kit.green
    ash,stone,base=kit.ash,kit.stone,kit.base
    sides=(-1,1)
    rear,cross=layout['rear'],layout['cross']
    floor,rf=layout['floor'],layout['rearFloor']

    def orient(objects,x,z,angle):
        # Each local frame is drawn facing +Z. Bake its transform into Blender data
        # so the global island heading remains available to the shared exporter.
        from mathutils import Matrix
        transform=Matrix.Translation((x,-z,0)) @ Matrix.Rotation(angle,4,'Z')
        for ob in objects:
            ob.data.transform(transform)

    def local_frame(x,z,angle,builder):
        before=set(kit.scene.objects)
        builder()
        orient([ob for ob in kit.scene.objects if ob not in before],x,z,angle)

    def steps(z,y,x,w,n,foot):
        for j in range(n):
            v=z+.245+.369*j
            top=y-(y-foot)*(j+1)/(n+1)
            box('Chiselled stone step',x,-.28,v,w,top+.28,.385,stone,bevel=.017)
            for i in range(3):
                flag('Step tread',x+(i-1)*w/3,v,top+.004,w/3-.011,.353,
                     'paving','paving',variation=(i+j)%4)
                face('riser',x+(i-1)*w/3,top-.138,v+.196,w/3-.011,.123)
        for s in sides:
            X=x+s*(w*.5+.132)
            edge('Stair cheek',(X,y+.014,z+.04),(X,foot+.027,z+n*.369+.147),.266,.146,stone,bevel=.019)

    def main_hall(bays,cz,y,d,rise,sign):
        w=bays[-1]+.73
        top=y+(4.62 if sign=='ying' else 4.24)
        roof(cz,w+.94,d+.94,top,rise,compact=True,detailed=True)
        box('Dressed stone dais',0,-.49,cz,w*2,y+.372,d*2,base,bevel=.032)
        box('Stone coping',0,y-.128,cz,w*2+.16,.128,d*2+.16,stone,bevel=.02)
        for i in range(18):
            X=(i-8.5)*w/9
            for row in range(2):
                h=(y-.089)/2
                for side in sides:
                    kit.picture('Stone course',0 if side>0 else math.pi,X-w/18+.006,X+w/18-.006,
                                -.04+row*h,-.052+(row+1)*h,d+side*cz+.014,'course','course')
                flag('Rear portico flag',X,cz-d+.49+row*.98,y+.006,w/9-.013,.967,
                     'paving','paving',variation=(i-row)%4)
            for j in (0,1):
                flag('Portico flag',X,cz+d-.505-j*1.03,y+.006,w/9-.013,1.016,
                     'paving','paving',variation=(i+j)%4)
        open_hall(kit,bays,y,cz,d,top,sign,local_frame)
        z=cz+d-.48
        if sign=='ying':
            from ying_portico_blender import front,stairs
            front(kit,bays,y,z,top)
            stairs(kit,cz+d,y)
        else:
            from hushan_blender import portico,approach
            portico(kit,bays,y,cz,d,top)
            approach(kit,cz,d,y)
        for x in bays:
            shaft(x,z,y,top-.51,r=.221)
            box('Deep eave bearer',x,top-1.012,cz+d-1.255,.242,.613,1.98,wood)
            shaft(x,cz-d+.413,y,top-.43,r=.182)
        box('Rear eave tie',0,top-.99,cz-d+.413,w*2-.79,.61,.288,green)

    def path(a,b,y):
        n=round(math.dist(a,b)/.89)
        dx,dz=b[0]-a[0],b[1]-a[1]
        # Slightly extend the mortar below joints so quantized vertices do
        # not open a sliver of ground at the junction of two perpendicular paths.
        edge('Paving bed',(a[0]-.016*dx/n,y-.012,a[1]-.016*dz/n),
             (b[0]+.016*dx/n,y-.012,b[1]+.016*dz/n),3.2,.194,ash)
        for i in range(n):
            for j in range(-2,3):
                x=a[0]+dx*(i+.5)/n+(j*.64 if dz else 0)
                z=a[1]+dz*(i+.5)/n+(j*.64 if dx else 0)
                kind='path' if abs(j)==2 else 'paving'
                flag('Garden slabs',x,z,y,abs(dx)/n-.011 if dx else .629,
                     abs(dz)/n-.011 if dz else .629,kind,kind,variation=(i+j)%4)

    main_hall(layout['bays'],0,floor,4.67,2.51,'ying')
    main_hall(layout['rearBays'],rear,rf,3.93,2.13,'hushan')
    for side in sides:
        # Rooms on either side of Yingxin Hall.
        x=side*21.4
        local_frame(x,cross,-side*math.pi/2,lambda:build_wing(kit,steps,local_frame))
        for a,b in [((10.85,1.54),(20.45,1.54)),((20.45,1.54),(20.45,7.37)),
                    ((20.45,23.94),(20.45,17.4)),((12.23,23.94),(20.45,23.94))]:
            dx=side*(b[0]-a[0])
            dz=b[1]-a[1]
            local_frame(side*(a[0]+b[0])/2,(a[1]+b[1])/2,math.atan2(-dz,dx),
                        lambda:gallery(kit,math.hypot(dx,dz),dz==0))
    build_rear(kit,layout,steps,local_frame)
    from yue_walk_blender import paving
    paving(kit,5.86,19.25,height=.114,slope=0,half_width=1.6)
    curved_path(kit,layout)
    path((1.6,cross),(17.39,cross),.114)
    paving(kit,rear+5.48,-4.67,height=.172,slope=0,half_width=1.6)
    for s in sides:
        wing=layout['wings']
        path((s*1.6,wing['z']),(s*(wing['x']-wing['depth']-.732),wing['z']),.172)
