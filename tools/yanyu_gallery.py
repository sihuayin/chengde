"""Open central bay and garden-facing screens, after Yanyu 3."""
import math


def upper_gallery(room,bays,mesh,block,loft):
    door = room['door']
    floor,top = room['floor'],room['ceiling']
    back,half = room['back'],room['half']
    near = dict(layer='near')

    def timber(name,x,y,z,w,h,d,finish='Deep red lacquer',**opts):
        block(name,(x,y,z),(w,h,d),finish,**opts)

    # Two rows of open rings sit on either side of the middle horizontal bar.
    # Keep all the strokes of a leaf in one mesh, as on the ground floor.
    def grille(x,w,hand):
        pitch = w*.131
        points,faces = [],[]
        for j in range(-3,3):
            for row in (-1,1):
                n = len(points)
                for i in range(10):
                    t = math.tau*i/10
                    for r in (.495,.373):
                        points.append((x+pitch*(j+.5+r*math.cos(t)),
                                       7.79+pitch*(row*.535+r*math.sin(t)),5.349))
                    k,l = n+2*i,n+2*((i+1)%10)
                    faces.append((k,l,l+1,k+1))
        mesh('Gallery paired rings',points,faces,'Pale green trim',closed=False,**near)
        for y in (6.906,7.654,7.79,7.926,8.896):
            timber('Gallery crossbar',x,y,5.337,.81*w,.021,.038,'Window wood',
                   layer='shared' if y==7.79 else 'near')
        # A brass drop with a shaped crown and a short bowed grip.
        cx = x+hand*.44*w
        outline = [(0,-.207),(.024,-.174),(.019,-.135),(.031,-.115),(.025,-.071),
                   (.019,-.054),(.019,.054),(.028,.093),(.025,.154),(0,.206)]
        outline += [(-a,b) for a,b in outline[-2:0:-1]]
        loft('Gallery escutcheon',[[(cx+a*s,7.298+b*s,z) for a,b in outline]
             for z,s in [(5.399,1),(5.418,1),(5.424,.86)]],'Brass fittings',**near)
        # Cast end studs catch light above and below the bowed handle.
        angles = [math.tau*i/6 for i in range(6)]
        for sign in (-1,1):
            y = 7.298+sign*.139
            loft('Gallery stud',[[(cx+r*math.cos(t),y+r*math.sin(t),z) for t in angles]
                 for r,z in [(.014,5.423),(.013,5.43),(.005,5.438)]],'Brass fittings',**near)
        arc = [(-.076,5.418,.011),(-.075,5.454,.011),(-.064,5.468,.009),
               (-.047,5.471,.011),(0,5.474,.009),(.047,5.471,.011),
               (.064,5.468,.009),(.075,5.454,.011),(.076,5.418,.011)]
        grip = []
        for i,(h,z,r) in enumerate(arc):
            prev,nxt = arc[max(0,i-1)],arc[min(i+1,len(arc)-1)]
            angle = math.atan2(nxt[1]-prev[1],nxt[0]-prev[0])
            grip.append([(cx+r*math.cos(t),7.298+h-r*math.sin(t)*math.sin(angle),
                          z+r*math.sin(t)*math.cos(angle)) for t in angles])
        loft('Gallery grip',grip,'Brass fittings',**near)

    for a,b in zip(bays,bays[1:]):
        w = (b-a)/6
        for j in range(6):
            if a<0<b and j in (2,3):
                continue
            x = a+(j+.5)*w
            grille(x,w,1 if j%2==0 else -1)
            # Raised skirt behind the blue balusters, below the glazing.
            timber('Gallery skirt',x,6.125,5.247,w*.955,1.155,.098)
            for s in (-1,1):
                timber('Gallery lower stile',x+s*.44*w,6.13,5.325,.07,1.173,.157,'Red lacquer')
                timber('Skirt rail',x,6.12+s*.436,5.322,w*.81,.068,.08,'Rail lacquer',**near)
        timber('Gallery header',(a+b)/2,9.13,5.206,b-a,.078,.29,bevel=.009)
    for x in bays:
        timber('Gallery casing',x,7.494,5.191,.193,3.953,.38,'Red lacquer',bevel=.014)

    # Close off only the transom above the entrance. Its jambs and gold
    # fillets are outside the clear opening, behind the existing railing.
    timber('Gallery threshold',0,floor+.082,5.184,2*door,.164,.47,bevel=.019)
    timber('Transom shadow',0,8.783,5.145,2*door,.68,.135,'Dark soffit')
    for sign in (-1,1):
        x = sign*door
        timber('Gallery portal',x,7.351,5.19,.13,3.632,.482,'Deep red lacquer',bevel=.012)
        timber('Portal beading',x-sign*.036,7.383,5.433,.016,3.54,.012,'Ochre trim',**near)
    for y in (8.428,9.105):
        timber('Transom surround',0,y,5.313,2*door,.094,.219,'Deep red lacquer',bevel=.009)
        timber('Transom gilt line',0,y-.017,5.429,2*door-.06,.015,.025,'Ochre trim',**near)
    for i in range(1,6):
        timber('Transom shutter',0,8.438+.109*i,5.26,2*door-.09,.027,.079,'Window wood',**near)
    for x in (-.534,.534):
        timber('Transom divider',x,8.762,5.267,.034,.626,.087,'Green paint',**near)

    # Recessed room shell. The existing solid core is split around this pocket.
    # Open leaves swing inward so they do not cut across the gallery.
    for sign in (-1,1):
        timber('Portal return',sign*(door+half)/2,7.438,5.048,half-door,3.82,.125,'Recess timber')
        angle = math.radians(11)
        def leaf(name,t,y,v,w,h,d,finish,layer='near'):
            obj = block(name,(0,0,0),(w,h,d),finish,layer=layer)
            obj.rotation_euler.z = -sign*(math.pi/2+angle)
            obj.location = (sign*(door+t*math.sin(angle)+v*math.cos(angle)),
                            -5.048+t*math.cos(angle)-v*math.sin(angle),y)
        leaf('Open gallery leaf',.429,6.154,0,.855,1.16,.084,'Deep red lacquer','shared')
        for t in (.04,.82):
            leaf('Folded stile',t,7.026,0,.078,2.838,.112,'Red lacquer','shared')
        for y in (5.828,6.48,6.735,7.79,8.358):
            leaf('Folded rail',.43,y,0,.786,.067,.104,'Rail lacquer')
        for k in range(1,6):
            leaf('Folded mullion',.078+k*.117,7.548,0,.024,1.62,.042,'Window wood')
        timber('Recess side beam',sign*(half-.089),7.412,3.15,.168,3.755,.208,'Screen fret')
    timber('Room ceiling',0,top-.053,3.42,2*half,.1,3.72,'Recess timber')
    for z in (2.08,3.50,4.92):
        timber('Room tie',0,9.185,z,2*half,.257,.183,'Screen fret',**near)
    for i in range(-10,11):
        timber('Recess floorboard',i*.25,floor+.016,3.268,.247,.032,3.448,'Recess floor',**near)

    # Screens catch the light behind the opening. Their panes are supplied
    # by the same scene layout as the closed upper windows.
    pitch = room['screenPitch']
    lo,hi = room['screenBottom'],room['screenTop']
    for i in (-1,0,1):
        x = i*pitch
        for sign in (-1,1):
            timber('Gallery paper frame',x+sign*.48*pitch,(hi+lo)/2,back+.078,
                   .068,hi-lo+.126,.132,'Screen fret')
        for y in (lo,hi):
            timber('Screen cap',x,y,back+.086,pitch,.089,.124,'Screen fret')
        for j in range(-3,4):
            timber('Screen lattice',x+j*.136,(hi+lo)/2,back+.08,.022,hi-lo,.045,'Screen fret',**near)
        for j in range(1,12):
            timber('Screen tie',x,lo+(hi-lo)*j/12,back+.081,pitch-.08,.019,.049,'Screen fret',**near)
        timber('Screen apron',x,(floor+lo)/2,back+.061,pitch,lo-floor,.109,'Recess timber')
