"""Southwest shore of Yanyu Tower. Offsets are positive towards the lawn."""
from bisect import bisect_right
from math import sin, cos, pi, tau, hypot
from random import Random


def build_shore(context, swatches, mesh, loft):
    ox,oy,oz = context['origin']
    rows = context['shore']
    marks = [row['s'] for row in rows]
    length = marks[-1]
    rng = Random(1783)
    rand = rng.uniform

    def sample(s):
        i = max(0,min(len(rows)-2,bisect_right(marks,s)-1))
        t = (s-marks[i])/(marks[i+1]-marks[i])
        a,b = rows[i:i+2]
        return [a[k]+(b[k]-a[k])*t for k in ('x','z','dx','dz','top','ground','width')]

    def point(s,offset,h):
        x,z,dx,dz,_,_,_ = sample(s)
        z += dz*offset
        return (x+dx*offset-ox,3.12-.00265*z+h-oy,z-oz)

    def crest(s):
        # Return to the original section at both splices.
        t = min(1.,s*.8,(length-s)*.8)
        return sample(s)[4]*(1.-t)+t*(.155+.045*sin(1.8*s)+.052*cos(.68*s))

    # Continuous backing closes the gap between water mesh and graded ground.
    def slope(s,t):
        *_,ground,width = sample(s)
        x,y,z = point(s,.74+(width-.74)*t,crest(s)+.01)
        taper = min(1.,s*.55,(length-s)*.55)
        ease = t+(t*t*(3.-2.*t)-t)*taper
        rough = .056*sin(pi*t)*sin(2.2*s+5.*t)*taper
        return x,y+ease*(ground-.05-oy-y)+rough,z

    sections = []
    for s in marks:
        c = crest(s)
        sections.append([point(s,-.70,-.65),point(s,-.51,c-.25),point(s,-.18,c),
                         *(slope(s,t/6) for t in range(7))])
    for j in range(len(sections[0])-1):
        points = [p for row in sections for p in row[j:j+2]]
        faces = [(i,i+1,i+3,i+2) for i in range(0,len(points)-2,2)]
        mesh('Shore bedding',points,faces,'Bank soil',closed=False)

    # The cap and the exposed wet face use separate regions of the photo
    # atlas. A single loop of vertices follows each chipped shoulder.
    def stone(s,o,span,depth,top,bed,main):
        n = 10 if main else 8
        outline = []
        for i in range(n):
            a = tau*(i+rand(-.18,.18))/n
            u,v = cos(a),sin(a)
            power = .56 if main else .82
            outline.append((u*abs(u)**(power-1)*rand(.88,1.09),
                            v*abs(v)**(power-1)*rand(.90,1.08)))
        tilt = rand(-.085,.085)*min(1.,(top-bed)*2.5)
        rings = []
        for level,size in ((0,.88),(.44,1.),(.86,.95),(1.,.74)):
            ring = []
            for u,v in outline:
                r = size*rand(.94,1.05)
                h = bed+(top-bed)*level+level*(tilt*u+(.045*v+rand(-.032,.032))*min(1.,(top-bed)*2.5))
                ring.append(point(s+u*span*r,o+v*depth*r,h))
            rings.append(ring)
        # Duplicate the lip for a planar crown, leaving the side wrap intact.
        key = rng.choice(('tide','quay','course0','course2'))
        u,v,w,h = swatches[key]
        uv = [(u+w*(.03+.94*abs(2*i/n-1)),v+h*t)
              for t in (.018,.30,.83,.98) for i in range(n)]
        faces = [(k+i,k+n+i,k+n+(i+1)%n,k+(i+1)%n)
                 for k in range(0,n*3,n) for i in range(n)]
        mesh('Shore wet face',[p for row in rings for p in row],faces,key,
             uv=uv,closed=False,layer='near')
        key = rng.choice(('course0','course1','course2','course3'))
        u,v,w,h = swatches[key]
        uv = [(u+w*(.5+.42*a),v+h*(.5+.42*b)) for a,b in outline]
        mesh('Shore broken crown',rings[-1],[tuple(reversed(range(n)))],key,
             uv=uv,closed=False,layer='near')
        if main or top>.34:
            loft('Distant shore stones',[r[::2] for r in rings[::2]+rings[-1:]],
                 'Grey gable frame',layer='far')

    s = 0
    while s<length-.1:
        end = min(length,s+rand(.76,1.52))
        if length-end<.54:
            end = length
        mid = .5*(s+end)
        stone(mid,rand(-.16,.04),(end-s)*.57,rand(.54,.73),crest(mid)+rand(.14,.31),-.41,True)
        s = end

    # Short tongues of rock alternate with open patches for reflections.
    for s in (1.8,4.25,9.5,13.8,16.1,20.85,23.2,26.45):
        for i in range(6):
            span = rand(.21,.59)
            stone(s+rand(-.89,.89),rand(-1.23,-.44),span,span*rand(.59,1.07),
                  rand(.055,.26)+(.31 if i==0 else 0),-.27,False)
        for i in range(4):
            u = s+rand(-.82,.82)
            stone(u,rand(.65,1.29),rand(.31,.65),rand(.33,.56),
                  crest(u)+rand(-.16,.15),-.71,False)

    def reeds(s,o,base,size):
        x,y,z = point(s,o,base)
        points,faces = [],[]
        for i in range(rng.randint(9,15)):
            angle = i*2.4+rand(-.18,.18)
            a,b = cos(angle),sin(angle)
            width = rand(.008,.023)*size
            reach = rand(.09,.53)*size
            height = rand(.49,1.21)*size
            ix = len(points)
            for r,t,k in ((.075,0,1),(.29,.59,.83),(.60,.91,.47)):
                for side in (-1,1):
                    points.append((x+a*reach*r-side*b*width*k,y+height*t,z+b*reach*r+side*a*width*k))
            points.append((x+a*reach,y+height*rand(.51,1.13),z+b*reach))
            faces.extend([(j,j+1,j+3,j+2) for j in (ix,ix+2)])
            faces.append((ix+4,ix+5,ix+6))
        mesh('Shore iris leaves',points,faces,rng.choice(('Reed green','Sage','Olive tips')),
             layer='near',closed=False)

    for centre in (2.3,6.7,10.4,14.9,19.7,22.,25.7):
        for i in range(7):
            reeds(centre+rand(-.79,.79),rand(-1.33,-.82),-.085,rand(.54,1.23))
    for i in range(106):
        s = rand(.17,length-1.75)
        t = rand(.03,.92)
        o = .74+(sample(s)[6]-.74)*t
        base = slope(s,t)[1]-point(s,o,0)[1]
        reeds(s,o,base-.086,rand(.31,.87))

    # Each leaf has an open sinus, cupped rim and radial UV coordinates.
    def pad(x,z,r):
        phase = rand(0,tau)
        angle = rand(.08,.29)
        y = 3.12-.00265*(z+oz)-oy+rand(.012,.026)
        pts,uv,faces = [(x,y,z)],[(0,0)],[]
        n = 16
        for i in range(n+1):
            a = angle+(tau-2*angle)*i/n
            v = r*rand(.94,1.05)*(.86 if i in (0,n) else 1.)
            dx,dz = cos(a+phase)*v,sin(a+phase)*v*.91
            pts.append((x+dx,y-.00265*dz+v*(.059+.043*sin(3*a+phase)+.024*cos(5*a)),z+dz))
            uv.append((cos(a),sin(a)))
            if i:
                faces.append((0,i+1,i))
        mesh('Floating leaf',pts,faces,rng.choice(('Pond jade','Pond olive','Pond lime')),
             uv=uv,layer='near',closed=False)

    def bloom(x,z):
        y = 3.12-.00265*(z+oz)-oy+.022
        for j,(count,r,h,color) in enumerate(((11,.139,.057,'Outer petal'),(9,.108,.091,'Ivory petal'),
                                               (7,.071,.095,'Ivory petal'),(8,.038,.074,'Anthers'))):
            pts,faces = [],[]
            for k in range(count):
                angle = tau*k/count+j*2.4
                a,b = cos(angle),sin(angle)
                height = h*rand(.88,1.12)
                start = len(pts)
                for t,w,v in ((.06,.044,0),(.57,.21,.38),(.84,.16,.74),(1.,.012,1)):
                    for side in (-1,0,1):
                        pts.append((x+r*(a*t-side*b*w),y+height*v+abs(side)*w*.033,z+r*(b*t+side*a*w)))
                for i in (0,1,3,4,6,7):
                    m = start+i
                    faces.append((m,m+1,m+4,m+3))
            mesh('Water lily whorl',pts,faces,color,layer='near',closed=False)

    used = []
    for j,(s,o) in enumerate(((4.7,-2.1),(8.,-1.54),(11.8,-2.08),(15.8,-1.97),
                               (18.1,-1.72),(19.4,-2.27),(23.8,-1.74))):
        x,_,z = point(s,o,0)
        if j in (0,2,4,6):
            bloom(x,z)
            used.append((x,z,.14))
        for i in range(52):
            a,_,b = point(s+rand(-1.25,1.25),o+rand(-.61,.55),0)
            r = rand(.097,.255)
            if any(hypot(a-u,b-v)<(radius+r)*.97 for u,v,radius in used):
                continue
            pad(a,b,r)
            used.append((a,b,r))


    # Low chips follow the rounded, landward slope. Vary the centres
    # independently of the large front stones and flower clusters.
    for centre in (1.51,5.78,8.63,12.1,16.6,18.06,22.28,25.4):
        for i in range(7):
            s = centre+rand(-.97,.97)
            t = rand(.24,.93)
            o = .74+(sample(s)[6]-.74)*t
            base = slope(s,t)[1]-point(s,o,0)[1]
            size = rand(.092,.31)
            stone(s,o,size*1.12,size*.78,base+size*.68,max(-.72,base-size),False)
        for i in range(12):
            s = centre+rand(-1.22,1.22)
            t = rand(.33,.99)
            o = .74+(sample(s)[6]-.74)*t
            base = slope(s,t)[1]-point(s,o,0)[1]
            reeds(s,o,base-.081,rand(.19,.54))

    # Low secondary rubble breaks up the even front of the planted rock bed.
    # The three planting groups stay clear of the water lilies and the terrace.
    for centre in (3.1,11.6,18.4):
        for j in range(9):
            radius = rand(.085,.255)
            stone(centre+rand(-.93,.93),rand(-1.49,-.73),radius,radius*rand(.61,1.2),
                  rand(.023,.134),-.165,False)
        for j in range(5):
            reeds(centre+rand(-.96,.96),rand(-1.21,-.73),-.079,rand(.25,.64))

    # Four variations of a split, weathered ledge. Each stone straddles the
    # waterline, with a recessed seam and a separate UV island on the crown.
    from yanyu_rockery import weathered
    for i,(s,offset,radius) in enumerate([
        (3.54,-.61,.67),(4.16,-.84,.43),(5.01,-.59,.53),
        (7.3,-.44,.61),(8.18,-.53,.77),(8.79,-.84,.39),
        (11.44,-.35,.74),(12.22,-.49,.48),(14.08,-.78,.6),
        (17.8,-.59,.79),(18.41,-.77,.47),(19.01,-.58,.53),
        (21.33,-.41,.81),(21.97,-.76,.54),(24.69,-.63,.6),(25.3,-.56,.43)
    ]):
        x,y,z = point(s,offset,0)
        d,h = radius*rand(.56,.83),radius*rand(.55,.96)
        phase = i*2.4
        shape = [(cos(j*tau/12+phase),sin(j*tau/12+phase),rand(.87,1.11)) for j in range(12)]
        rings = []
        for t,scale in [(-.29,.88),(.07,1.),(.31,.96),(.38,.76),(.47,.93),(.81,.82),(.95,.66),(1,.34)]:
            ring = []
            for u,v,r in shape:
                a = scale*r*(1+.084*cos(4*phase+u*4))*rand(.95,1.04)
                lift = .13*u+.11*v+.04*cos(4*v+phase)
                ring.append((x+radius*(a*u+.09*t),y+h*(t+lift),z+d*a*v))
            rings.append(ring)
        weathered(mesh,rings,x,y,z,radius,d,h,280+i,False,name='Lakeside ledge')
        loft('Distant shore ledge',[rings[k][::2] for k in (0,4,6)],'Grey gable frame',layer='far')

    # Broken shelves projecting out of the shallow sloping bed. Keep a
    # rippled gap in front of the lilies and submerge the back of each fan.
    for j,(s,offset,span) in enumerate([(2.17,-1.28,.80),(6.48,-1.30,1.04),
                                       (10.13,-1.14,.77),(14.57,-1.15,1.22),
                                       (20.86,-1.38,.94),(25.52,-1.1,.83)]):
        for k in range(4):
            at=s+span*(k*.31-.49)
            o=offset+rand(-.28,.25)
            x,y,z=point(at,o,-.082)
            w=span*rand(.23,.51)
            d,h=w*rand(.58,1.13),w*rand(.41,.79)
            if any(hypot(x-u,z-v)<r+w for u,v,r in used):
                continue
            rim=[(tau*(i+rand(-.21,.21))/11,rand(.83,1.16)) for i in range(11)]
            rings=[]
            for t,f in [(-1.,.7),(.12,1.),(.53,.97),(.63,.79),(.71,.90),(.91,.64),(1.,.32)]:
                rings.append([(x+w*(cos(a)*r*f+.18*t),y+h*(t+.16*cos(2*a)*f),
                               z+d*sin(a)*r*f) for a,r in rim])
            weathered(mesh,rings,x,y,z,w,d,h,330+4*j+k,False,name='Shore immersed shelf')
