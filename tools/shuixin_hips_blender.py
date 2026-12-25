"""Weathered hip ridges and curled end caps, after Shuixin photos 6 and 7."""
from math import hypot
from shuixin_supports_blender import dressed

NEAR=dict(layer='near')
GREY='Hip ceramic'


def build(k,move,surface,w,d,iw,iz,upper,square):
    length=hypot(w-iw,d-iz)
    a,b=(w-iw)/length,(d-iz)/length
    for sx in (-1,1):
        for sz in (-1,1):
            def sink(t):
                # Ease the last two square-pavilion hip covers under the
                # first stone bed instead of clipping the exposed neck.
                if not (upper and square):return 0.
                q=max(0.,min(1.,(t-.76)/.205))
                return .179*q*q*(3-2*q)
            def point(t,u,y):
                # Orthogonal sections in the local roof plane. The long
                # pavilion hips are steeper in plan than the square ones.
                x=w+(iw-w)*t
                z=d+(iz-d)*t
                height=surface(sx,sz,t)[1]-move(0,0,0)[1]
                return move(sx*(x+b*u),height+.096*(1-t)**10+y-sink(t),sz*(z-a*u))
            def piece(name,start,end,profile,key,seed,layer='near'):
                def section(t):
                    return [point(t,u,y) for u,y in profile]
                dressed(k,name,[section(start),section(end)],GREY,key,seed,layer=layer)
            # Keep the structural bed in both distance ranges. The small
            # cap stones overlap its top so slivers of sky cannot show.
            k.beam('Tiered hip coping',[point(j/16,0,.062) for j in range(17)],
                   .231,.175,'Ridge terracotta')
            for width,y,h in ((.258,.095,.036),(.216,.153,.033)):
                k.beam('Hip shoulder moulding',[point(j/24,0,y) for j in range(25)],
                       width,h,'Grey clay',**NEAR)
            count=max(8,round(length/.395))
            tile=((-.102,.147),(.102,.147),(.103,.205),(.084,.235),(.044,.25),
                  (-.044,.25),(-.084,.235),(-.103,.205))
            for j in range(count):
                seed=57*j+sx*11+sz*117+count
                piece('Convex hip cap',j/count+.002/length,(j+1)/count-.002/length,
                      tile,('stampedClay','ashClay','stampedClay','smokedClay')[seed%4],seed)
            # Three flaring layers under the return. Turn the final cover
            # down and around the bed instead of closing it with a flat box.
            for j,(lo,hi,r) in enumerate(((-.163,-.012,.115),(-.012,.043,.139),(.043,.136,.111))):
                profile=((-r+.012,lo),(r-.012,lo),(r,lo+.012),(r,hi-.012),
                         (r-.012,hi),(-r+.012,hi),(-r,hi-.012),(-r,lo+.012))
                piece('Hip terminal course',.12/length,-(.074+.017*j)/length,profile,
                      'ashClay' if j==1 else 'stampedClay',14+j+sx*3+sz)
            # The end treatment is small in the reference. Trace the
            # bent nose and its recessed mouth without inferring an animal.
            profile=[(-.112,.153),(-.156,.132),(-.144,.098),(-.086,.085),
                     (.035,.14),(.032,.233),(-.029,.244),(-.082,.222)]
            rings=[[point(t/length,u,y) for t,y in profile] for u in (-.11,.11)]
            dressed(k,'Rolled hip nose',rings,GREY,'smokedClay',16+sx+sz*14,**NEAR)
            for hand in (-1,1):
                # A low rounded bead along each cheek catches raking light.
                path=[(-.154,.125),(-.126,.162),(-.083,.182),(-.031,.198),(.062,.188)]
                k.beam('Hip cheek roll',[point(t/length,.11*hand,y) for t,y in path],
                       .023,.022,'Grey clay',**NEAR)
            if not upper:continue
            # Only the top tier has the fine, raised line visible on the
            # two site views. End the wire inside the crest or finial.
            stop=1-(.38 if square else .04)/length
            path=[point(-.26/length,0,.34),point(-.12/length,0,.318)]
            for j in range(6):
                t=.025+(stop-.025)*j/5
                x,y,z=point(t,0,.232)
                # Keep the return wire above the shoulder as the hip sinks.
                k.cylinder('Roof wire support',x,z,[(y,.009),(y+.112+sink(t),.009)],'Graphite iron',6,**NEAR)
                path.append(point(t,0,.338+sink(t)))
                if j<5:
                    mid=t+(stop-.025)/10
                    path.append(point(mid,0,.325+sink(mid)))
            if square:
                top=surface(sx,sz,1)[1]-move(0,0,0)[1]
                path.extend(move(sx*r,top+y,sz*r) for r,y in
                            ((.363,.177),(.354,.204),(.350,.223)))
            else:
                path.append(point(1,0,.298))
            k.beam('Ridge conductor',path,.011,.011,'Graphite iron',**NEAR)
