"""Front and back courses of moulded drip tips. Units in local metres."""
from math import sin,cos,tau


def drips(mesh, point, count, axis, sign, finish, depth, scale=1., *, solid=False, metal=False):
    # Recessed face and projecting rim on a tapered, droplet-shaped plate.
    pts,faces=[],[]
    n=10
    for i in range(1,count):
        x,y,z=point(2*i/count-1,0)
        start=len(pts)
        for reach,width in ((-.053,.92),(.008,1.),(.025,.79),(.014,.57)):
            for j in range(n):
                a=tau*j/n
                across=sin(a)*(.098 if metal else .087)*width*(1+.34*cos(a))*scale
                h=y+(-.074+width*(.082*cos(a)-.044*max(0,-cos(a))**5))*scale
                out=sign*(depth+reach*scale)
                pts.append((x+out,h,z+across) if axis else (x+across,h,z+out))
        for k in range(3):
            for j in range(n):
                a=start+k*n+j
                b=start+k*n+(j+1)%n
                faces.append((a,b,b+n,a+n))
        faces.extend([tuple(range(start+n-1,start-1,-1)),tuple(range(start+3*n,start+4*n))])
    return mesh('Recessed copper drops' if metal else 'Scalloped pan drips',pts,faces,finish,
                layer='near',**({'solid':True} if solid else {}))
