"""Garden plaque in Yanyu 3. Local coordinates are metres, outward is +Z."""
import json
import math
from pathlib import Path

from mathutils import Vector
from mathutils.geometry import tessellate_polygon


def inscription(mesh,uv_region):
    # Register the bevelled letters over the same image used for distant views.
    # The contours come from tools/yanyu_tablet_trace.py. They include the
    # openings inside the ink, in reverse winding from the outer contour.
    paths = json.loads(Path(__file__).with_name('yanyu_tablet_paths.json').read_text())
    u,v,du,dv = uv_region
    for name,rings in paths.items():
        points,uv,faces,base,cap = [],[],[],[],[]
        for path in rings:
            loop = [Vector(((x/619-.5)*3.66, (1-y/169)*1.11+9.30)) for x,y in path]
            first = len(points)
            length = len(loop)
            crown = []
            for i,p in enumerate(loop):
                prev,nxt = loop[i-1],loop[(i+1)%length]
                # Right hand side points into the ink on both windings.
                tangent = ((p-prev).normalized()+(nxt-p).normalized()).normalized()
                inward = Vector((tangent.y,-tangent.x))
                cut = min(.007,.32*(p-prev).length,.32*(nxt-p).length)
                crown.append(p+inward*cut)
                for xy,z in [(p,7.056),(p,7.094),(crown[-1],7.101)]:
                    x,y = xy
                    points.append((x,y,z))
                    uv.append((u+du*(x/3.66+.5),v+dv*(y-9.30)/1.11))
                j,k = first+i*3,first+((i+1)%length)*3
                for t in (0,1):
                    faces.append((j+t,k+t,k+1+t,j+1+t))
            base.append(loop)
            cap.append(crown)
        # Triangulate holes together with the outer loop. The back closes
        # inside the board so the edge stays grounded from either direction.
        for t,contours in [(0,base),(2,cap)]:
            triangles = tessellate_polygon(contours)
            assert len(triangles)==len(points)//3+2*len(rings)-4
            faces.extend(tuple(3*j+t for j in tri) for tri in triangles)
        mesh('Tablet inscription '+name,points,faces,'yanyuTablet',uv=uv,layer='near')


def tablet_fittings(mesh,loft,block,painted_face):
    # The red seal is visible above 雨. Lift its photographed face without
    # inventing any characters inside it.
    x,y = (277/619-.5)*3.66,9.30+(1-22/169)*1.11
    block('Tablet seal',(x,y,7.067),(.124,.119,.023),'Deep red lacquer',layer='near',bevel=.005)
    painted_face('Photographed vermilion mark','yanyuTablet',
                 [(x+i*.054,y+j*.050,7.080) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))],
                 [((277+i*9)/619,1-(22-j*7.6)/169) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))])
    # Gilded edging is stepped at the mitres, leaving the image unobscured.
    for face in (-1,1):
        block('Vertical inner bead',(face*1.826,9.856,7.135),(.018,1.112,.021),
              'Brass fittings',bevel=.004,layer='near')
        block('Horizontal inner bead',(0,9.856+face*.554,7.145),(3.673,.017,.017),
              'Brass fittings',bevel=.004,layer='near')
        cx,cy = face*1.16,9.212
        block('Cleat field',(cx,cy,7.152),(.17,.123,.014),'Deep red lacquer',layer='near')
        rim = []
        for a,b,z in [(.09,.066,7.155),(.087,.063,7.168),(.078,.054,7.171),
                      (.073,.049,7.164),(.073,.049,7.155)]:
            rim.append([(cx+i*a,cy+j*b,z) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))])
        points = sum(rim,[])
        faces = [(i*4+k,i*4+(k+1)%4,(i+1)*4+(k+1)%4,(i+1)*4+k)
                 for i in range(4) for k in range(4)]
        mesh('Tablet moulded cleat',points,faces,'Brass fittings',layer='near',closed=False)
        # A low, chased scroll following the paired gilt mount in the photo.
        for dx in (-1,1):
            path = [(0,-.033),(.018,-.018),(.044,-.014),(.058,0),(.056,.02),
                    (.041,.032),(.022,.03),(.014,.017),(.02,.006),(.031,.008)]
            rings = []
            for i,(a,b) in enumerate(path):
                p,q = path[max(0,i-1)],path[min(len(path)-1,i+1)]
                angle = math.atan2(q[1]-p[1],q[0]-p[0])
                rings.append([(cx+dx*(a-t*math.sin(angle)),cy+b+t*math.cos(angle),7.158+z)
                              for t,z in [(-.006,-.002),(-.006,.004),(0,.01),(.006,.004),(.006,-.002)]])
            loft('Cleat gilt tendril',rings,'Brass fittings',layer='near')
