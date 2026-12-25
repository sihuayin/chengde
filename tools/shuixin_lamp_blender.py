"""Artistic lanterns sharing the original scene light and distant silhouette."""
from math import cos, sin, tau


def panels(k,x,y,z):
    # Include the ends beneath the cap. Split the UV seam at each bamboo rib.
    u,v,w,h=k.REGIONS['lanternSilk']
    steps,span=18,6
    profile=[]
    for i in range(steps+1):
        t=(i/steps-.5)*2.18
        profile.append((.83+.367*sin(t),.331*cos(t)))
    pts,faces,uv=[],[],[]
    for panel in range(12):
        for i,(height,radius) in enumerate(profile):
            for j in range(span+1):
                f=j/span
                a=tau*(panel+f)/12
                r=radius*(1-.018*(2*f-1)**2)
                p=len(pts)
                pts.append((x+r*cos(a),y+height,z+r*sin(a)))
                uv.append((u+w*i/steps,v+h*f))
                if i and j:
                    faces.append((p-span-2,p-1,p,p-span-1))
    obj=k.mesh('Ribbed silk shade',pts,faces,'Lantern brocade',uv=uv,closed=False,layer='near')
    for face in obj.data.polygons:
        face.use_smooth=True
    return profile


def fringe(k,x,y,z,top,length,width,count):
    # Tapered silk bundles gather under the binding and part at the hem.
    for i in range(count):
        a=tau*i/count
        drop=length*(1+.035*sin(7*a+.32)+.02*cos(3*a))
        rings=[]
        for t,r in ((0,.49),(.46,.73),(1.,1.)):
            curl=.09*sin(5*a)*t*t
            radius=width*(r+curl)
            b=a+.13*t
            thick=width*(.64+.36*t)*3.14/count
            rings.append([(x+radius*cos(b)+thick*cos(q),y+top-t*drop,
                           z+radius*sin(b)+thick*sin(q)) for q in (b+j*tau/5 for j in range(5))])
        k.loft('Split silk fringe',rings,'Carmine thread' if i%3 else 'Amber thread',layer='near')


def lantern(k,location):
    x,y,z=location
    gold='Burnished brass'
    frame='Lamp frame'
    def turned(name,section,finish,n=16,layer='near'):
        k.cylinder(name,x,z,[(y+h,r) for h,r in section],finish,n,smooth=True,layer=layer)

    distant=[(.495,.144),(.543,.218),(.625,.287),(.753,.326),(.83,.331),
             (.908,.326),(1.035,.287),(1.117,.218),(1.165,.144)]
    turned('Distant silk shade',distant,'Oxide silk',24,'far')
    profile=panels(k,x,y,z)
    turned('Hanging staff',[(1.27,.014),(1.68,.014)],frame,10,'shared')
    turned('Under beam mount',[(1.459,.037),(1.477,.064),(1.505,.064)],gold,12)
    k.block('Pendant mounting shoe',x,y+1.503,z,.158,.036,.132,frame,bevel=.006,layer='near')
    for sign in (-1,1):
        turned('Lacquer lantern cap',[(.83+sign*h,r) for h,r in
               [(.306,.186),(.331,.19),(.35,.136),(.427,.136),(.439,.164),(.458,.143)]],frame,16,'shared')
        for h,r in ((.321,.194),(.427,.162)):
            turned('Spun gold trim',[(.83+sign*(h+b),r+e) for b,e in
                   ((-.010,-.005),(-.005,0),(.005,0),(.010,-.005))],gold,24)
        # Recess the lower metal spindle inside the jade sleeve.
        turn=.067 if sign>0 else .041
        turned('Bronze finial',[(.83+sign*h,r) for h,r in
                [(.455,.104),(.498,.05),(.528,turn),(.57,.023)]],gold)
    turned('Silk knot',[(.216,.012),(.24,.052),(.275,.033)],'Carved gilt edge',12,'shared')
    turned('Distant tassel',[(.005,.052),(.154,.037),(.219,.021)],'Red lacquer',12,'far')
    turned('Brush tassel',[(.016,.048),(.113,.036),(.209,.021)],'Carmine thread',16)
    turned('Knot bead',[(.271,.039),(.28,.056),(.304,.064),(.326,.056),(.335,.046)],'Jade bead',20)
    turned('Fringe binding',[(.188,.034),(.199,.037),(.213,.032),(.222,.023)],gold)
    turned('Knot bead wire',[(.298,.065),(.302,.067),(.306,.067),(.310,.065)],gold,24)
    fringe(k,x,y,z,.203,.196,.057,36)
    for i in range(12):
        a=tau*i/12
        def point(angle,height,r):
            return x+r*cos(angle),y+height,z+r*sin(angle)
        for name,finish,wide,lo,hi in (('Shade rib',frame,.006,-.010,.004),
                                      ('Gilt rib spine',gold,.0018,.003,.006)):
            rings=[[point(a+s*wide/r,h,r+d) for s,d in ((-1,lo),(1,lo),(1,hi),(-1,hi))]
                   for h,r in profile]
            k.loft(name,rings,finish,layer='near')
        for sign in (-1,1):
            # Raised ogee arcades on the dark lacquer collars.
            rings=[]
            for j in range(9):
                t=j/8
                mid=.364+.046*sin(t*tau/2)**.65
                rings.append([point(a+t*tau/12,.83+sign*(mid+b),r)
                              for b,r in ((-.004,.131),(.004,.131),(.004,.145),(-.004,.145))])
            k.loft('Gilt arch',rings,gold,layer='near')
            u,b,v=point(a+tau/24,.83+sign*.377,.138)
            k.cylinder('Jade cabochon',u,v,[(b-.016,.006),(b-.009,.014),(b,.017),(b+.009,.014),(b+.016,.006)],'Jade bead',8,smooth=True,layer='near')
        if i%3==0:
            u,v=x+.119*cos(a),z+.119*sin(a)
            k.cylinder('Pendant tassel',u,v,[(y+.111,.019),(y+.235,.009),(y+.397,.009)],'Red lacquer',8,layer='near')
            k.cylinder('Pendant bead',u,v,[(y+.25,.014),(y+.257,.022),(y+.27,.026),(y+.285,.021),(y+.291,.012)],'Jade bead',12,smooth=True,layer='near')
            k.cylinder('Pendant binding',u,v,[(y+.237,.022),(y+.252,.022)],gold,10,layer='near')
            fringe(k,u,y,v,.245,.143,.025,16)
