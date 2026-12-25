"""Stone legs, weathered stop boards and their estimated forged fittings."""
from math import cos, sin, tau
from random import Random

WALL='Photographed wall stone'
IRON='Wrought iron'
OAK='Wet oak'


def dressed(k,name,rings,material,key,seed,*,layer='shared',strip=False,vertical=False):
    """Box-project each side into one photo patch, including the cut ends."""
    obj=k.loft(name,rings,material,layer=layer)
    data=obj.data
    uv=data.uv_layers.new(name='Dressed faces').data
    lo=[min(v.co[i] for v in data.vertices) for i in range(3)]
    extent=[max(v.co[i] for v in data.vertices)-lo[i] for i in range(3)]
    rng=Random(seed)
    u,v,w,h=k.REGIONS[key]
    # In Blender Z is up. A little independent cropping on each axis
    # avoids mirrored fronts, and leaves the wet band at lake height.
    layouts={}
    for p in data.polygons:
        axis=max(range(3),key=lambda i:abs(p.normal[i]))
        face=axis,p.normal[axis]>0
        if face not in layouts:
            width=rng.uniform(.67,.98) if key!='tide' else rng.uniform(.21,.37)
            height=.24 if strip else 1 if key=='tide' else rng.uniform(.63,.98)
            layouts[face]=(rng.random()*(1-width),rng.random()*(1-height),width,height)
        left,bottom,wide,high=layouts[face]
        i,j=((1,2),(0,2),(0,1))[axis]
        if vertical:i,j=j,i
        for idx in p.loop_indices:
            co=data.vertices[data.loops[idx].vertex_index].co
            s=(co[i]-lo[i])/extent[i]
            t=(co[j]-lo[j])/extent[j]
            uv[idx].uv=(u+w*(left+wide*s),v+h*(bottom+high*t))
    # The runtime encoder stores one UV per vertex. Only split the evaluated
    # mesh at projection changes, leaving an editable solid in the source.
    split=obj.modifiers.new('Photo seams','EDGE_SPLIT')
    split.use_edge_angle=False
    ids={tuple(sorted(e.vertices)):e for e in data.edges}
    axes={}
    for p in data.polygons:
        axis=max(range(3),key=lambda i:abs(p.normal[i]))
        for edge in p.edge_keys:
            if axes.setdefault(edge,axis)!=axis:ids[edge].use_edge_sharp=True
    return obj


def leg(k,move,level,u,v,seed):
    # Follow the pavilion frame and its cambered underside, not world axes.
    z=move(u,0,v)[2]
    lake=3.12-.00265*(z+k.OZ)-k.OY
    base=2.18-k.OY
    def block(name,low,high,w,d,cut,key,idx,top=False):
        rings=[]
        bevel=min(.024,(high-low)*.16)
        for y,r in ((low,bevel),(low+bevel,0),(high-bevel,0),(high,bevel)):
            a,b=w-r,d-r
            outline=[(-a+cut,-b),(a-cut,-b),(a,-b+cut),(a,b-cut),
                     (a-cut,b),(-a+cut,b),(-a,b-cut),(-a,-b+cut)]
            ring=[]
            for x,t in outline:
                xx,_,zz=move(u+x,0,v+t)
                tilt=level(u+x,v+t)-level(u,v) if top and y>=high-bevel else 0
                ring.append((xx,y+tilt,zz))
            rings.append(ring)
        dressed(k,name,rings,WALL,key,seed+idx)
    head=move(u,level(u,v)-1.015,v)[1]
    block('Submerged spread footing',base,lake-.354,.463,.466,.062,'quay',0)
    block('Pier water shoe',lake-.36,lake+.28,.39,.404,.044,'tide',1)
    start=lake+.276
    for i in range(3):
        h=(head-start)/3
        block('Outer stone pier',start+i*h,start+(i+1)*h+.004,
              .33-i*.009,.344-i*.009,.031,'course'+str((seed+i)%4),2+i)
    block('Pier neck',head,head+.083,.363,.374,.036,'chisel',5)
    # Upper rings of the cap use levels relative to the hall's local zero.
    origin=move(u,0,v)[1]
    block('Outer pier cap',head+.077,origin+level(u,v)-.708,.423,.435,.038,'nosing',6,top=True)


def shutter(k,at,xs,top,seed):
    rng=Random(seed)
    rings=[]
    for x in xs:
        h=top(x)
        wear=rng.uniform(.008,.018)
        rings.append([at(x,z,h+y) for z,y in
                      ((-.075,-.182),(.075,-.182),(.087,-.17),(.087,-wear),
                       (.087-wear,0),(-.087+wear,0),(-.087,-wear),(-.087,-.17))])
    dressed(k,'Oak stop plank',rings,OAK,'stopBoard',seed,strip=True)
    for side in (-1,1):
        for x in (xs[0]+.242,xs[-1]-.242):
            y=top(x)-.091
            # The strap beds slightly into the wood. Faceted corners and
            # a domed rivet give a much narrower highlight than a square peg.
            rings=[]
            for z,a,b in ((.081,.049,.085),(.104,.049,.085),(.111,.042,.078)):
                rings.append([at(x+i,side*z,y+j) for i,j in
                              ((-a+.012,-b),(a-.012,-b),(a,-b+.012),(a,b-.012),
                               (a-.012,b),(-a+.012,b),(-a,b-.012),(-a,-b+.012))])
            dressed(k,'Dark iron clamp',rings,IRON,'ironBand',rng.randrange(9999),layer='near')
            rings=[[at(x+r*cos(i*tau/8),side*z,y+r*sin(i*tau/8)) for i in range(8)]
                   for z,r in ((.108,.025),(.119,.025),(.131,.016),(.134,.008))]
            dressed(k,'Forged peg',rings,IRON,'ironBand',rng.randrange(9999),layer='near')
