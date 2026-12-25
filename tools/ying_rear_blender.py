"""Hushan courtyard pair of side wings and four returns. Dimensions in metres."""
import math
from ying_gallery_blender import bay, ceiling, tiles, stone_walk
from ying_roof_blender import covers, mouths
from ying_xiang_blender import architrave, jamb, lattice, panel, rafter_row
from ying_screens_blender import door_pair, gilding, pendant, spandrel

SIDES=(-1,1)


def rear_fret(k,x,y,z,w,h):
    # Light rear mesh as seen through the two rows of openings.
    pts,faces=[],[]
    def bar(u,v,width,height):
        n=len(pts)
        for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            pts.append((x+u+a*width/2,y+v+b*height/2,z))
        faces.append((n,n+1,n+2,n+3))
    pitch=w/6
    for j in range(-2,3):
        bar(j*pitch,h*.5,.019,h)
    for j in (.056,.278,.68,.944):
        bar(0,h*j,w,.022)
    k.mesh('Rear window muntins',pts,faces,'Rear lattice',layer='near')


def facade(k,axes,y,z,front):
    h=2.602
    for i,(a,b) in enumerate(zip(axes,axes[1:])):
        door=front and i==2
        n=6 if i==2 else 4
        c=(a+b)/2
        span=b-a-.202
        pitch=span/n
        sill=0 if door else .782
        low=1.065
        if sill:
            k.box('Grey brick dado',c,y,z,span,sill,.235,'Brickwork')
            for sign in SIDES:
                k.face('brick',c+sign*span*.25,y+.012,z+.124,span*.5-.004,sill-.084,
                       layer='far' if front else 'shared')
            if front:
                jamb(k,c,y,z,span)
            k.box('Weathered sill',c,y+sill-.081,z,span,.082,.269,k.wood)
        k.box('Distant pane',c,y+low,z,span,h-low-.16,.04,'Glazing',layer='far')
        for j in range(n):
            x=c+pitch*(j+.5-n/2)
            k.box('Lower rail and apron',x,y+sill,z,pitch-.006,low-sill,.116,k.wood)
            k.box('Upper rail',x,y+h-.16,z,pitch-.007,.16,.121,k.wood)
            for s in SIDES:
                k.box('Door stile',x+s*(pitch*.5-.033),y+low,z,.063,h-low-.16,.135,k.wood)
            if front:
                lattice(k,x,y+low,z+.024,pitch-.12,h-low-.16,door)
            else:
                rear_fret(k,x,y+low,z+.024,pitch-.12,h-low-.16)
            if door:
                panel(k,x,y,z,pitch,j)
                for s in SIDES:
                    k.box('Apron moulding',x+s*(pitch*.5-.038),y+.082,z+.061,.046,.865,.021,k.red,layer='near')
                gilding(k,x,y,z+.083,pitch,[.079,.974])
                for v in [.079,.974]:
                    k.box('Inset lock rail',x,y+v-.059,z+.064,pitch-.095,.118,.033,k.wood,layer='near')
            if front:
                k.face('vine',x,y+h-.144,z+.069,pitch-.103,.123,layer='near')
        if door:
            door_pair(k,c,y,z,h)
        k.box('Window lintel',c,y+h,z,span,.091,.184,k.red)
        k.grille(c,y+h+.086,z+.038,span,.303,max(n,6),k.green)
        k.box('Spandrel backing',c,y+h+.382,z,span,.41,.155,k.wood)
        if front:
            for s in SIDES:
                spandrel(k,c-s*(span/2-.01),y+h,z+.11,s)
    for u in axes:
        k.box('Lacquered jamb',u,y,z,.208,3.29,.23,k.wood)


def roof(k):
    # Sweep both eaves continuously. Each end disc is aligned with its own tile.
    half,depth=9.314,3.93
    count=71
    for s in SIDES:
        def at(u,t,lift=0):
            return (s*u*half,4.12+1.49*(.46*t+.54*t*t)+.334*u**8*(1-t)**2+lift,s*depth*(1-t))
        pts,uv,faces=[],[],[]
        for j in range(11):
            for i in range(33):
                u=i/16-1
                pts.append(at(u,j/10))
                uv.append(k.atlas('tile',.5+.46*u,.1+j*.079))
                if j and i:
                    a=len(pts)-35
                    faces.append((a,a+1,a+34,a+33))
        k.mesh('Swept wing tiles',pts,faces,'Rear tile',uv=uv)
        side=0 if s>0 else 1
        covers(k,at,count,1,depth,side,finish='Wing clay')
        mouths(k,at,count,side)
        if s>0:
            rafter_row(k,at,count)
        for j in range(32):
            k.edge('Eave board',at(j/16-1,0,-.038),at((j+1)/16-1,0,-.038),.17,.19,k.red)
        for key,w,h,dy,depth_offset in [('disc',.091,.091,.011,.125),
                                         ('drip',.125,.078,-.067,.116),
                                         ('keyEnd',.061,.054,-.182,.108)]:
            pts,faces,uv=[],[],[]
            ring=[(math.cos(j*math.pi/6),math.sin(j*math.pi/6)) for j in range(12)]
            if key=='drip':ring=[(-1,1),(-.76,-.24),(0,-1),(.76,-.24),(1,1)]
            if key=='keyEnd':ring=[(-1,-1),(1,-1),(1,1),(-1,1)]
            for i in range(count):
                p=(2*i+(key!='drip'))/count-1
                x,y,z=at(p,0)
                n=len(pts)
                for u,v in ring:
                    pts.append((x+s*w*u,y+dy+h*v,z+s*depth_offset))
                    uv.append(k.atlas(key,.5+.48*u,.5+.48*v))
                faces.append(tuple(range(n,n+len(ring))))
                if s<0 and key=='keyEnd' and i%2==0:
                    k.edge('Rafter',at(p,0,-.15),at(p,.24,-.29),.123,.112,k.green,layer='near')
            k.mesh('Wing '+key,pts,faces,key,uv=uv,layer='near')
        for j in range(10):
            for side in SIDES:
                p,q=at(side,j/10,.087),at(side,(j+1)/10,.087)
                k.edge('Wing verge',p,q,.168,.184,k.ash)
                k.mesh('Gable closure',[p,q,(q[0],3.904,q[2]),(p[0],3.904,p[2])],
                       [(0,1,2,3) if side<0 else (3,2,1,0)],k.wood)
    k.box('Cap ridge',0,5.56,0,half*2+.11,.166,.235,k.ash)
    k.box('Rafter backing',0,3.848,0,18.52,.242,7.75,k.dark)


def wing(k,layout,steps,local_frame):
    y=layout['floor']
    axes=layout['bays']
    half,depth=layout['half'],layout['depth']
    k.box('Wing footing',0,-.28,0,half*2-.16,y+.18,depth*2-.151,k.base)
    k.box('Projecting sill',0,y-.132,0,half*2,.127,depth*2,k.stone,bevel=.019)
    for i in range(16):
        x=(i-7.5)*half/8
        for s in SIDES:
            for row in range(2):
                start=.014+row*.241
                u=.054+.09*((row+i)%5)
                k.picture('Base ashlar',0 if s>0 else math.pi,x-half/16+.006,x+half/16-.006,
                          start,start+.233,depth-.068,'course','course',
                          uv=[(u,.1),(u+.48,.1),(u+.48,.91),(u,.91)])
        for j in range(8):
            k.flag('Wing portico flag',x,(j-3.5)*depth/4,y,half/8-.008,depth/4-.009,
                   'paving','paving',variation=(i+j)%4)
    facade(k,axes,y,1.86,True)
    local_frame(0,-2.814,math.pi,lambda:facade(k,axes,y,0,False))
    for s in SIDES:
        k.box('Wing end wall',s*8.27,y,-.477,.172,3.25,4.674,'Brickwork')
        for i in range(4):
            u=s*.477+(i-1.5)*1.164
            k.picture('Blue grey return',s*math.pi/2,u-.582,u+.582,y+.009,3.8,8.36,'brick','brick')
        for x in (1.013,3.69):
            pendant(k,x*s,.285,4.477)
    # The pendant cords terminate on the central beam.
    k.box('Interior ceiling tie',0,3.749,.285,16.52,.132,.193,k.wood,layer='near')
    for x in axes:
        k.shaft(x,3.182,y,3.51,r=.16)
        k.box('Deep cross beam',x,3.422,2.47,.212,.426,1.73,k.wood)
        k.box('Pier block',x,3.173,3.182,.456,.633,.406,k.green)
        k.face('neck',x,3.187,3.395,.437,.613)
        k.box('Rear post',x,y,-2.94,.23,3.24,.263,k.wood)
    for i,(a,b) in enumerate(zip(axes,axes[1:])):
        x=(a+b)/2
        w=b-a-.428
        k.box('Wing architrave',x,3.306,3.182,w,.544,.328,'Ink green')
        architrave(k,x,w,i==2)
        k.picture('Wing lintel',0,x-w/2,x+w/2,3.537,3.817,3.353,'blueLintel','Wing blue')
        for s in SIDES:
            k.face('wave',x+s*w*.25,3.318,3.356,w*.5,.193)
            # Recessed carved corbels under each beam end.
            outline=[(0,0),(.46,0),(.414,.061),(.326,.075),(.219,.148),(.164,.151),(.114,.213),(0,.223)]
            pts=[(x+s*(w*.5-u),3.307-v,3.342) for u,v in outline]
            k.mesh('Cloud corbel',pts,[tuple(range(8)) if s>0 else tuple(reversed(range(8)))],
                   'bracket',uv=[k.atlas('bracket',.04+1.89*u,.96-4*v) for u,v in outline],layer='near')
        k.box('Lower fillet',x,3.509,3.36,w,.02,.015,k.gold,layer='near')
        k.box('Rear lintel',x,3.331,-2.974,b-a,.53,.207,k.wood)
        k.picture('Painted rear beam',math.pi,-x-w/2,-x+w/2,3.433,3.743,3.089,'cranes','cranes')
    steps(depth-.059,y,0,3.24,2,.172)
    roof(k)


def return_arm(k,length,inside,first,deck):
    """Local X runs away from the elbow. The two arms meet at a 45° mitre."""
    ink='Ink green'
    half=1.188
    def slab(name,width,bottom,top,finish):
        pts=[(x,y,z) for y in (bottom,top) for z in (-width,width) for x in (inside*z,length)]
        k.mesh(name,pts,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],finish,solid=True)
    slab('Gallery base',half-.039,-.28,deck-.063,k.base)
    slab('Mitred corner',half,deck-.082,deck-.008,k.stone)
    slab('Closed soffit',1.461,2.937,3.026,k.wood)
    ceiling(k,length,inside,first)
    stone_walk(k,length,inside,deck)
    k.box('Roof roll',length/2,3.607,0,length,.186,.204,k.ash)
    for sign in SIDES:
        s=sign*inside
        # Fan out the cover tiles smoothly over the hip and valley.
        def at(t,f,lift=0):
            z=1.49*sign*(1-f)
            return (inside*z+t*(length-inside*z),3.065+.641*(.51*f+.49*f*f)+lift,z)
        count=round((length-s*1.49)/.269)
        tiles(k,at,count,sign)
        if first:
            for j in range(5):
                k.edge('Diagonal hip tile',at(0,j/5,.117),at(0,(j+1)/5,.117),.192,.14,k.ash)
        k.edge('Gallery fascia',at(0,0,-.052),at(1,0,-.052),.118,.115,k.red)
        k.edge('Gallery clay bedding',at(0,0,.003),at(1,0,.003),.137,.067,k.ash,layer='near')
        k.box('Teal beam',(length+s)/2,2.636,sign,length-s,.312,.205,ink)
        n=math.ceil((length-s-.16)/2.65)
        posts=[s+(length-s-.164)*i/n for i in range(n+1)]
        for x in posts if first else posts[1:]:
            k.round_post('Gallery post',x,sign,[(deck+.038,.11),(2.938,.097)],ink,sectors=12)
            k.round_post('Column pad',x,sign,[(deck,.159),(deck+.077,.159),(deck+.131,.12)],k.stone,sectors=10,layer='near')
            k.box('Post head',x,2.59,sign,.246,.35,.257,k.green)
            for level in (2.626,2.89):
                k.box('Post band',x,level,sign,.258,.018,.271,'Ochre',layer='near')
        for i,(a,b) in enumerate(zip(posts,posts[1:])):
            bay(k,a,b,sign,deck,i==(n-1)//2)
            x=(a+b)/2
            width=b-a-.212
            k.picture('Turn course',0 if sign>0 else math.pi,sign*x-width/2,sign*x+width/2,
                      .052,.294,1.155,'course','course')


def build_rear(k,layout,steps,local_frame):
    p=layout['wings']
    center=p['turn']
    for side in SIDES:
        local_frame(side*p['x'],p['z'],-side*math.pi/2,lambda:wing(k,p,steps,local_frame))
        for v,u,top in p['returns']:
            direction=1 if v<p['z'] else -1
            run=abs(v-p['z'])-p['half']
            inside=direction*side
            local_frame(side*center,v,math.pi if side>0 else 0,
                        lambda:return_arm(k,center-u,-inside,True,p['deck']))
            local_frame(side*center,v,-direction*math.pi/2,
                        lambda:return_arm(k,run,inside,False,p['deck']))
            for j in (1,2):
                h=top-(top-p['deck'])*j/3
                k.box('Return tread',side*(u+(j-.5)*.346),-.1,v,.352,h+.1,1.608,k.stone,bevel=.008)
            k.box('Wing side step',side*center,-.09,v+direction*(run-.173),
                  1.61,.09+(p['deck']+p['floor'])/2,.352,k.stone,bevel=.008)
