"""Southern courtyard timberwork. Export from yue_halls_blender.py."""
import math
from mathutils import Matrix
from ying_wings_blender import gallery_roof
from yue_walk_blender import beam_and_seat, ceiling, pendant


def study_leaf(k,x,z,y,w,h,door,index):
    # The centre and adjacent bays have six leaves apiece. Solid wood stops at
    # the waist rail; the two layers of open fretwork give real parallax.
    low=1.367 if door else .403
    upper=h-.306
    k.box('Apron board',x,y,z,w-.011,low,.118,k.wood)
    k.box('Lock rail',x,y+upper,z,w-.011,h-upper,.138,k.wood)
    k.box('Distant pane',x,y+low,z,w-.019,upper-low,.046,'Glazing',layer='far')
    for sign in (-1,1):
        k.box('Mortised upright',x+sign*(w/2-.043),y+low-.016,z,.083,upper-low+.021,.136,k.wood)
    if door:
        k.face('pendant',x,y+.052,z+.063,w-.092,low-.093)
        for j in [.224,1.165]:
            k.box('Beaded panel',x,y+j,z+.065,w-.053,.034,.028,k.red,layer='near')
        for side in (-1,1):
            k.box('Recessed panel stile',x+side*(w/2-.034),y+.014,z+.069,.051,low-.027,.032,
                  k.wood,layer='near',bevel=.007)
        if index in (2,3):
            side=1 if index==2 else -1
            u=x+side*(w/2-.048)
            for a in [.08,h-.314]:
                k.box('Edge guard',u,y+a,z+.075,.061,.243,.025,k.gold,layer='near',bevel=.009)
                k.box('Folded return',u-side*.069,y+a+.023,z+.078,.191,.031,.023,k.gold,layer='near')
            k.box('Lock plate',u,y+1.49,z+.081,.06,.265,.021,k.gold,layer='near',bevel=.01)
            k.round_post('Hanging brass handle',u,z+.128,
                         [(y+1.482,.014),(y+1.517,.032),(y+1.553,.018),(y+1.699,.016),(y+1.727,.03)],k.gold,
                         sectors=10,layer='near')
            k.box('Latch pin',u,y+1.641,z+.093,.033,.038,.071,k.gold,layer='near')
    for off in ([upper+.139] if door else [.219,upper+.139]):
        k.face('floral',x,y+off-.048,z+.073,w*.741,.093,layer='near')

    # Two recurring key-pattern cells per window. Make each strip solid, but
    # batch all strips into one object so edits in Blender stay manageable.
    pts,faces=[],[]
    pitch=w-.164
    def rail(u,v,b,d):
        i=len(pts)
        for level in [-.024,.021]:
            for a,c in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                pts.append((x+u+a*b/2,y+low+v+c*d/2,z+level))
        faces.extend(tuple(i+j for j in f) for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),
                                                      (1,2,6,5),(2,3,7,6),(3,0,4,7)])
    height=upper-low
    for side in [-1,1]:
        rail(side*(pitch/2-.015),height/2,.03,height)
        rail(side*pitch*.238,height/2,.026,height)
    for row in range(2):
        def bar(a,b,c,d):
            rail(a*pitch,(b+row)*height/2,c,d)
        for v in [.023,.495,.977]:
            bar(0,v,pitch,.029)
        for side in [-1,1]:
            bar(side*.368,.284,pitch*.221,.023)
            bar(side*.368,.712,pitch*.221,.023)
        for v in [.15,.37,.62,.85]:
            bar(0,v,pitch*.468,.024)
        for v in [.088,.438,.563,.919]:
            bar(0,v,.022,height*.065)
    k.mesh('Twin linked openwork',pts,faces,'Study lattice',layer='near')


def study_room(k):
    hall,y=k.hall,k.hf
    # Hollow first room, tiled ends and a timber soffit. The garden remains
    # visible through the opposite screens. No historical furnishings inferred.
    for side in (-1,1):
        k.box('Study end wall',11.126*side,y,hall-.657,.258,4.62,7.51,'Brickwork')
        for j in range(5):
            a=math.pi*side/2
            u=-(hall-.657)*side+(j-2)*1.49
            k.picture('End brick face',a,u-.745,u+.745,y+.011,y+4.354,11.261,'brick','brick')
        for x in (8.91,-8.91):
            v=hall+(3.026 if side==1 else -4.344)
            k.box('Window dado',x,y,v,4.47,.905,.128,'Brickwork')
            if side==-1:
                k.picture('Rear blue brick',math.pi,x-2.224,x+2.224,y+.014,y+.85,-v+.079,'brick','brick')
        v=hall+(3.04 if side==1 else -4.358)
        k.box('Eave frieze backing',0,y+3.936,v,22.42,.564,.205,k.wood)
        for x in k.layout['hallBays']:
            k.box('Inner jamb',x,y,v,.269,4.31,.136,k.wood)
        for x in [2.99,5.677]:
            u=x*side
            k.round_post('Shade mount',u,hall+.997,[(y+2.675,.021),(y+4.59,.021)],k.wood,sectors=8,layer='near')
            k.round_post('Warm paper lantern',u,hall+.997,[(y+2.19,.14),(y+2.272,.212),(y+2.65,.212),
                         (y+2.747,.14)],'Warm paper',sectors=8,layer='near')
            for h in [2.154,2.728]:
                k.round_post('Rim',u,hall+.997,[(y+h,.151),(y+h+.047,.151)],k.wood,sectors=8,layer='near')
    for j in range(-4,5):
        k.box('Study ceiling batten',j*2.42,y+4.254,hall-.65,.137,.318,7.52,k.wood,layer='near')


def build_arcades(k):
    # Local X runs along the arcade. The platform leaves the two returns and
    # a central garden crossing free of seats. Dimensions are shared with JS.
    layout=k.layout['arcade']
    center=layout['center']
    first,last=layout['ends']
    mid=(first+last)*.5
    length=last-first
    floor=layout['floor']
    ink='Ink green'

    def segment(x,z,angle,run,main):
        start=set(k.scene.objects)
        half=run/2
        k.box('Course bed',0,-.4,0,run,floor+.328,2.47,k.base)
        k.box('Stone edge',0,floor-.098,0,run,.095,2.535,k.stone)
        n=round(run/.856)
        for j in range(n):
            for i in [-1,0,1]:
                k.flag('Covered walk paving',run*((j+.5)/n-.5),i*.816,floor,run/n-.01,.803,
                       'path','path',variation=(i+j)%4)
        gallery_roof(k,half,'Arcade tile')
        # Close the curved gable at each end. The end boards are recessed
        # under the tile bed, and follow its four segments on each slope.
        for sign in (-1,1):
            for slope in (-1,1):
                pts=[]
                for j in range(5):
                    t=j/4
                    h=3.063+.663*(.55*t+.45*t*t)
                    for y in (2.968,h):
                        pts.append((sign*(half-.029),y,slope*1.516*(1-t)))
                    if j and main:
                        k.edge('Gable rake',pts[-3],pts[-1],.1,.105,k.red,layer='near')
                faces=[(i,i+1,i+3,i+2) for i in range(0,8,2)]
                k.mesh('Gable board',pts,faces if sign*slope<0 else [f[::-1] for f in faces],ink)
            if main:
                k.box('Gable tie',sign*(half-.039),2.924,0,.123,.137,2.95,k.red)
                k.picture('Gable flowers',sign*math.pi/2,-.81,.81,3.093,3.284,half-.021,'floral','floral')
        bays=layout['posts'] if main else [-half+.242,0,half-.254]
        positions=[v-mid if main else v for v in bays]
        for s in (-1,1):
            a=0 if s==1 else math.pi
            for u in positions:
                k.round_post('Green arcade column',u,s,[(floor+.064,.12),(2.662,.102),(2.964,.119)],ink,sectors=12)
                k.round_post('Stone pad',u,s,[(floor,.173),(floor+.064,.173),(floor+.122,.139)],
                             k.stone,sectors=12,layer='near')
                k.box('Column head',u,2.619,s,.25,.332,.259,k.green)
                k.picture('Post capital',a,s*u-.119,s*u+.119,2.638,2.942,1.134,'neck','neck',layer='near')
                if s==1:k.box('Ceiling tie',u,2.828,0,.143,.158,2.258,k.wood,layer='near')
            for j,(p,q) in enumerate(zip(positions,positions[1:])):
                u=(p+q)/2
                width=q-p-.206
                beam_and_seat(k,u,s,width,floor,main and j in layout['gaps'])
        ceiling(k,positions,floor)
        if main:
            for j in layout['lampPosts']:
                pendant(k,positions[j],math.copysign(layout['lampOffset'],x))
        transform=Matrix.Translation((x,-z,0)) @ Matrix.Rotation(angle,4,'Z')
        for ob in set(k.scene.objects)-start:
            ob.data.transform(transform)

    for s in (-1,1):
        segment(s*center,mid,-math.pi/2,length,True)
        for v,limit in [(k.gate,9.49),(k.hall+1.52,12.172)]:
            far=center-1.27
            segment(s*(limit+far)/2,v,0,far-limit,False)
        if s<0:
            k.box('Pavilion threshold',-17.535,.115,k.gate,.129,.195,2.189,k.stone,bevel=.009)
        # Steps bridge the difference between the pavilion and study terraces.
        for i in range(2):
            h=floor+(k.gf-floor)*(2-i)/3
            k.flag('Side threshold',s*(9.67+i*.359),k.gate,h+.003,.344,1.642,'slate','slate',variation=i,layer='near')
            k.box('Gate side step',s*(9.67+i*.359),-.15,k.gate,.368,h+.15,1.68,k.stone,bevel=.012)
        for i in range(5):
            h=floor+(k.hf-floor)*(5-i)/6
            k.flag('Study stair',s*(12.34+i*.361),k.hall+1.52,h+.003,.348,1.688,'slate','slate',variation=i%4,layer='near')
            k.picture('Study stair riser',s*math.pi/2,-s*(k.hall+1.52)-.831,-s*(k.hall+1.52)+.831,
                      h-.152,h-.018,12.529+i*.361,'riser','riser',layer='near')
            k.box('Study side step',s*(12.34+i*.361),-.15,k.hall+1.52,.372,h+.15,1.71,k.stone,bevel=.012)
        k.box('Meadow threshold',s*(center-1.444),-.08,mid,.368,.273,1.919,k.stone,bevel=.009)
