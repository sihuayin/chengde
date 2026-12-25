"""Timber wings, interpretation panel and window aprons, estimated from Yanyu 3."""
import json
import math
import random
import bpy


def build_veranda(source,c,bays,windows,mesh,loft,block,materials,surface):
    atlas = bpy.data.images.load(str(source/'yanyuVeranda.webp'))
    atlas.pack()
    regions = json.loads((source/'yanyuVerandaRegions.json').read_text())
    for key in regions:
        mat = bpy.data.materials.new(key)
        mat.use_nodes = True
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = atlas
        tex.location = (-620,200)
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = {'Sill brick':.9,'Veranda tablet':.50}.get(key,.68)
        mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
        materials[key] = mat
        surface[key] = ('verandaFinish',0xffffff)

    # Tint the existing grain strips for the green bench. The multiply
    # node exports as a glTF baseColorFactor, sharing the same packed atlas.
    seat = materials['Deck 2'].copy()
    seat.name = 'Seat lacquer'
    shader = seat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .51
    tint = seat.node_tree.nodes.new('ShaderNodeMix')
    tint.data_type = 'RGBA'
    tint.blend_type = 'MULTIPLY'
    tint.inputs[0].default_value = 1
    tint.inputs[7].default_value = (.097,.60,.92,1.)
    tint.location = (-340,180)
    source_color = shader.inputs['Base Color'].links[0].from_socket
    seat.node_tree.links.new(source_color,tint.inputs[6])
    seat.node_tree.links.new(tint.outputs[2],shader.inputs['Base Color'])
    materials[seat.name] = seat
    surface[seat.name] = ('verandaFinish',0xffffff)

    def coord(key,s,t):
        u,v,w,h = regions[key]
        return (u+w*s,v+h*t)

    gallery_ceiling(bays,coord,mesh,block)
    garden_sills(bays,windows,coord,mesh,loft,block)
    rng = random.Random(9326)
    y = c['paving']-c['rise']
    front,back = c['landingEnd'],c['terraceEnd']
    inner,outer = c['stairHalf']+c['cheek'],c['landingHalf']
    # Continuous deck boards sit flush with the central flagstones. Preserve
    # their dark backing below the 5 mm joints and drop the pins at distance.
    rows = c['deckRows']
    pitch = (front-back)/rows
    for side in (-1,1):
        left,right = sorted((side*inner,side*outer))
        block('Distant timber wing',((left+right)/2,y-.012,(front+back)/2),
              (right-left,.022,front-back),'Warm decking',layer='far')
        for j in range(rows):
            z = back+pitch*(j+.5)
            key = 'Deck '+str((j*3+(1 if side<0 else 4)+j//7)%7)
            level = y+rng.uniform(-.001,.001)
            w = pitch*.5-.0025
            rings,uv = [],[]
            span = rng.uniform(.77,.99)
            offset = rng.uniform(.002,.999-span)
            for x,dx,hole in [(left+.003,0,.005),(left+.008,.006,0),
                              (right-.008,.994,0),(right-.003,1,.005)]:
                ring = []
                for dz,dy,t in [(-w,-.028,0),(-w,-.005,.024),(-w+.005,-hole,.06),
                                (w-.005,-hole,.94),(w,-.005,.976),(w,-.028,1)]:
                    ring.append((x,level+dy,z+dz))
                    uv.append(coord(key,offset+span*(dx if j%2 else 1-dx),t if j%3 else 1-t))
                rings.append(ring)
            loft('Porch plank',rings,key,uv=uv,layer='near')
            for x in (left+.071,right-.071):
                for dz in (-.039,.039):
                    ring = [(x+.0065*math.cos(i*math.pi/4),level+.0015,z+dz+.0065*math.sin(i*math.pi/4))
                            for i in range(8)]
                    mesh('Inset timber pin',ring,[tuple(reversed(range(8)))],'Dark pin',layer='near',closed=False)
        # Conceal the exposed stone backing behind a recessed end trim.
        block('Timber edge strip',((left+right)/2,y-.047,front+.014),
              (right-left,.063,.035),'Warm decking',bevel=.004,layer='near')

    x,z = c['lectern']
    angle = math.radians(34)
    sine,cosine = math.sin(angle),math.cos(angle)
    centre = y+.89
    def pt(a,b,v):
        # b follows the sloping board, v is the outward normal.
        return (x+a,centre+sine*b+cosine*v,z-cosine*b+sine*v)
    def panel(name,width,height,lo,hi,key,bevel):
        rings = []
        uv = []
        for v,cut in ((lo,bevel),(lo+bevel,0),(hi-bevel,0),(hi,bevel)):
            ring = []
            for u,t in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                ring.append(pt(u*(width/2-cut),t*(height/2-cut),v))
                uv.append(coord(key,.5+u*(.5-cut/width),.5+t*(.5-cut/height)))
            rings.append(ring)
        loft(name,rings,key,uv=uv,layer='near')

    def stone_ring(w,d,h,k):
        return [(x+dx,y+h,z+dz) for dx,dz in
                [(-w+k,-d),(w-k,-d),(w,-d+k),(w,d-k),(w-k,d),(-w+k,d),(-w,d-k),(-w,-d+k)]]
    loft('Lectern stone shoe',[stone_ring(.334,.166,-.005,.012),stone_ring(.334,.166,.044,.012),
                                stone_ring(.318,.153,.058,.011),stone_ring(.166,.098,.088,.008)],
         'Grey gable frame',layer='near')
    # The post head is mitred to the underside of the reading board.
    rings,uv = [],[]
    for high in (False,True):
        ring = []
        for i,(dx,dz) in enumerate([(-.12,-.069),(.12,-.069),(.13,-.059),(.13,.059),
                                    (.12,.069),(-.12,.069),(-.13,.059),(-.13,-.059)]):
            h = centre-(.034+sine*dz)/cosine if high else y+.083
            ring.append((x+dx,h,z+dz))
            uv.append(coord('Lectern wood',.86 if high else .11,(0,.58,.60,.95,1,.42,.40,.05)[i]))
        rings.append(ring)
    loft('Lectern upright',rings,'Lectern wood',uv=uv,layer='near')
    panel('Lectern backing',1.065,.492,-.041,.012,'Lectern wood',.007)
    panel('Veranda interpretation',.939,.405,.011,.018,'Veranda tablet',.002)
    for sign in (-1,1):
        rings,uv = [],[]
        for b,r in [(-.28,.013),(-.275,.021),(-.265,.022),(-.25,.017),(-.244,.021),
                    (.244,.021),(.25,.017),(.265,.022),(.275,.021),(.28,.013)]:
            ring = []
            for i in range(12):
                t = math.tau*i/12
                ring.append(pt(sign*.523+r*math.cos(t),b,.012+r*math.sin(t)))
                uv.append(coord('Lectern wood',.5+b*1.64,.5+.48*math.cos(t)))
            rings.append(ring)
        loft('Turned side bead',rings,'Lectern wood',uv=uv,layer='near')
        for b in (-.229,.229):
            ring = [pt(sign*.494+.006*math.cos(i*math.tau/10),b+.006*math.sin(i*math.tau/10),.014) for i in range(10)]
            mesh('Lectern fastener',ring,[tuple(range(10))],'Brass fittings',layer='near',closed=False)
    return regions


def garden_sills(bays,windows,coord,mesh,loft,block):
    """Four brick aprons alongside the six central doors in Yanyu 3."""
    rng = random.Random(3017)
    for x in bays:
        block('Sill end post',(x,.607,5.294),(.265,1.19,.263),'Red lacquer',bevel=.013)
    for bay in filter(None,windows):
        a,b = bay['left'],bay['right']
        mid,span = (a+b)*.5,b-a-.258
        block('Mortar bed',(mid,.54,5.225),(span,1.06,.208),'Stone plinth',layer='near')
        block('Distant grey brick',(mid,.54,5.23),(span,1.06,.212),'Grey gable frame',layer='far')
        block('Timber sill',(mid,1.126,5.326),(span,.125,.253),'Red lacquer',bevel=.012)
        # A sloping outer edge and a drip groove below the sill.
        profile = [(5.297,1.064),(5.297,1.023),(5.394,1.023),(5.397,1.039),
                   (5.408,1.039),(5.412,1.023),(5.432,1.023),(5.453,1.049),
                   (5.465,1.058),(5.465,1.071),(5.441,1.078)]
        loft('Sill drip moulding',[[(x,y,z) for z,y in profile] for x in (a+.133,b-.133)],
             'Deep red lacquer',layer='near')
        block('Rubbed sill bead',(mid,1.068,5.465),(span,.009,.009),'Worn red edge',layer='near')

        # Broken bond. Each brick returns to the continuous recessed bed.
        # Seeded course offsets, uneven arrises and a small depth range keep
        # joints legible in grazing light without modelling the buried backs.
        points,faces,uv = [],[],[]
        # Keep the original bond to the right of the new end jamb. Trim
        # at that jamb after drawing the original full course parameters.
        origin = bays[0] if bay is windows[0] else a
        count = round((b-origin-.258)/.354)
        pitch = (b-origin-.258)/count
        for row in range(12):
            y = .017+(row+.5)*.084
            cuts = [origin+.132]+[origin+.132+pitch*(j-.5*(row%2)+rng.uniform(-.09,.09))
                             for j in range(1,count+row%2)]+[b-.132]
            for left,right in zip(cuts,cuts[1:]):
                left = max(left,a+.132)
                cx,half = (left+right)*.5,(right-left)*.5
                depth = rng.uniform(.334,.339)
                patch = rng.randrange(24)
                flip = rng.choice((-1,1))
                # Draw all offsets before clipping so the rest of the
                # facade keeps its seeded wear and colour.
                wear = [(rng.uniform(.003,.006),rng.uniform(-.001,.001)) for _ in range(4)]
                if right-left<.02:
                    continue
                n = len(points)
                for outside in (False,True):
                    for corner,(sx,sy) in enumerate(((-1,-1),(1,-1),(1,1),(-1,1))):
                        cut,dz = wear[corner] if outside else (.0007,0)
                        z = depth+dz if outside else .328
                        points.append((cx+sx*(half-cut),y+sy*(.042-cut),5+z))
                        # 2 columns x 12 rows, 6 px gutters on every side.
                        s = 128*(patch%2)+63.5+sx*flip*min(56,half*310)
                        t = 52*(patch//2)+25.5-sy*(18 if outside else 19)
                        uv.append(coord('Sill brick',s/255,1-t/623))
                faces.append((n+4,n+5,n+6,n+7))
                for i in range(4):
                    j = (i+1)%4
                    faces.append((n+i,n+j,n+4+j,n+4+i))
        mesh('Garden running bond',points,faces,'Sill brick',uv=uv,layer='near',closed=False)
        block('Sill ochre line',(mid,1.164,5.454),(span,.009,.008),'Ochre trim',layer='near')


def garden_windows(bays,mesh,block):
    """Yanyu 3. Three broad casements in each bay beside the entrance."""
    for bay in filter(None,bays):
        w,clear = bay['width'],bay['clear']
        pitch = clear/12
        mid = (bay['centers'][0]+bay['centers'][-1])/2
        span = w*len(bay['centers'])
        for s in (-1,1):
            block('Casement return',(mid+s*(span/2+.022),2.4,5.313),
                  (.049,2.416,.223),'Deep red lacquer',bevel=.005)
            block('Casement gilt edge',(mid+s*(span/2+.009),2.4,5.428),
                  (.009,2.386,.009),'Ochre trim',layer='near')
        block('Casement lintel line',(mid,3.604,5.429),(span+.03,.011,.012),'Ochre trim',layer='near')
        for x in bay['centers']:
            for s in (-1,1):
                block('Casement stile',(x+s*(w+clear)/4,2.4,5.298),
                      (.061,2.423,.237),'Red lacquer',bevel=.006)
                block('Casement inner bead',(x+s*(clear/2+.009),2.4,5.418),
                      (.019,2.25,.018),'Rail lacquer',layer='near',bevel=.004)
            for y in (1.234,3.566):
                block('Casement rail',(x,y,5.319),(w-.003,.094,.226),'Red lacquer',bevel=.008)
            block('Casement waist',(x,2.392,5.354),(clear+.012,.029,.038),'Green paint',bevel=.004)
            for y in (1.465,2.21,2.574,3.376):
                block('Casement tie',(x,y,5.345),(clear+.014,.015,.031),
                      'Window wood',layer='near',bevel=.003)
            for k in range(-6,7):
                block('Casement bar',(x+k*pitch,2.4,5.323),(.015,2.254,.032),'Window wood',
                      layer='near' if k%2 else 'shared',bevel=.002 if k%2 else 0)
            garden_scrolls(x,pitch,mesh)


def garden_scrolls(x,pitch,mesh):
    # Paired, inward-turning scrolls. The head and foot of the grille
    # repeat a single row. The waist turns in both directions.
    turn = [(-.242,.025),(-.183,.03),(-.142,.023),(-.165,.012),
            (-.265,.005),(-.385,.009),(-.461,.022),(-.461,.041),
            (-.361,.06),(-.18,.067)]
    stroke = turn+[(-u,h) for u,h in reversed(turn)]
    points,faces = [],[]
    for y,direction in ((1.281,1),(2.402,1),(2.382,-1),(3.519,-1)):
        # A shallow ridge picks up light at the waist. The top and foot
        # are set back a few millimetres into the red rails.
        section = [(-.006,5.331),(0,5.356 if 2<y<3 else 5.349),(.006,5.331)]
        stride = len(section)
        for cell in range(12):
            centre = x+(cell-5.5)*pitch
            start = len(points)
            for i,(u,h) in enumerate(stroke):
                a,b = stroke[max(i-1,0)],stroke[min(i+1,len(stroke)-1)]
                du,dv = pitch*(b[0]-a[0]),b[1]-a[1]
                length = math.hypot(du,dv)
                n = len(points)
                for r,z in section:
                    points.append((centre+pitch*u-r*dv/length,y+direction*(h+r*du/length),z))
                if i:
                    for k in range(stride-1):
                        j = n+k
                        face = (j-stride,j,j+1,j+1-stride)
                        faces.append(face if direction>0 else face[::-1])
            # Cap the end grain of the two inward tips.
            for end in ((start,start+1,start+2),(n+2,n+1,n)):
                faces.append(end if direction>0 else end[::-1])
    mesh('Casement curls',points,faces,'Celadon fret',layer='near',closed=False)


def gallery_ceiling(bays, coord, mesh, block):
    """Two rows of inset boards. The mouldings share edges around each mitre."""
    corners = [(-1,-1),(1,-1),(1,1),(-1,1)]
    # Offsets measured from the grid centreline. The outer lip overlaps the
    # timber, but terminates above its exposed face. Winding faces the floor.
    section = [(.029,4.837),(.043,4.837),(.051,4.845),(.051,4.857),
               (.061,4.865),(.067,4.865),(.071,4.869),(.071,4.890)]
    for side in (-1,1):
        for z in (5.19,6.01,6.83):
            block('Ceiling longitudinal rib',(0,4.857,side*z),(26.27,.093,.072),
                  'Green paint',layer='near')
        for bay,(a,b) in enumerate(zip(bays,bays[1:])):
            step = (b-a)/6
            for i in range(6):
                x = a+(i+.5)*step
                block('Ceiling cross rib',(a+i*step,4.872,side*6.01),(.065,.087,1.69),
                      'Blue-green paint',layer='near')
                for row in range(2):
                    z = side*(5.60+row*.82)
                    key = f'Coffer {(i+row)%2+2*((bay+i//2+row)%2)}'
                    def square(offset, y):
                        return [(x+s*(step/2-offset),y,z+t*(.41-offset)) for s,t in corners]
                    mesh('Recessed ceiling rosette',square(.068,4.889),[(0,1,2,3)],key,
                         uv=[coord(key,(s+1)/2,(t+1)/2) for s,t in corners],closed=False,layer='near')
                    for name,finish,profile in [('Coffer bevel','Pale green trim',section[:4]),
                                                ('Coffer bead','Ochre trim',section[3:7]),
                                                ('Coffer reveal','Green paint',section[6:])]:
                        vertices = [p for offset,y in profile for p in square(offset,y)]
                        faces = [(k+j,k+(j+1)%4,k+(j+1)%4+4,k+j+4)
                                 for k in range(0,len(vertices)-4,4) for j in range(4)]
                        mesh(name,vertices,faces,finish,closed=False,layer='near')
        block('Ceiling cross rib',(bays[-1],4.872,side*6.01),(.065,.087,1.69),
              'Blue-green paint',layer='near')
