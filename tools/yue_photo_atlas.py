"""Project CC0 Mountain Resort details onto the Moon Island model."""
import argparse
import hashlib
import json
import math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageOps,ImageEnhance

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('reference',type=Path,help='Directory with the Ruyi Isle Commons source images')
parser.add_argument('--font',required=True,help='Path to a Chinese calligraphy font')
args=parser.parse_args()
credits=json.loads((root/'docs/v448/ruyi-photo-provenance.json').read_text())
# The side photograph has a long unobstructed course of weathered masonry.
bridge=json.loads((root/'docs/v448/shuixin-photo-provenance.json').read_text())
side=bridge['sources']['side']
credits['sources']['shuixin4']={**side,'author':bridge['author'],'license':bridge['license'],
                              'imageSize':side['uprightSize'],'originalSize':side['uprightSize']}
credits['sources']['qushui']={
    'url':'https://commons.wikimedia.org/wiki/File:避暑山庄曲水荷香.jpg',
    'author':'H2v5o68z','license':'CC0 1.0','imageSize':[3840,2880],'originalSize':[4000,3000],
    'sha256':'be864cd555fa5ccb59584f38459d9c8568335fedb095716f6ca26eb2e3193df6'}
for key,title,digest in [
    ('yanyu3','烟雨楼_3','13ade304ae00f823fd3d4d02e87b3efbb3cba521020c18ee7db5a3669e9e4fb7'),
    ('ruyi1','如意洲_1','7a5c9acda9956a7d7e209392ab435e0b2279f8a8c3382c14c71b0f6ca957f82c'),
    ('ruyi2','如意洲_2','c21439de76885b07ef996b13ce9f709e4367740787d08bc3ece634f3aaf9afb6'),
    ('shuixin5','水心榭_5','e8a6f55286331a4660c230b4574c197dbee1fb80176a5edb7daa0f92138b2405'),
    ('yanyu1','烟雨楼_1','946c70a1db88d87711e8b98ffbe6454132769c4881eed8fcc0def23a1f8d1418')]:
    credits['sources'][key]={
        'url':f'https://commons.wikimedia.org/wiki/File:避暑山庄{title}.jpg',
        'author':'H2v5o68z','license':'CC0 1.0','imageSize':[3840,2880],'originalSize':[4000,3000],
        'sha256':digest}
credits['sources']['resort31']={
    'url':'https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_31.jpg',
    'author':'H2v5o68z','license':'CC0 1.0','imageSize':[3840,2880],'originalSize':[4000,3000],
    'sha256':'29fc9da92fd44f5a65eb689262135fe9aa810b30921dbf36e730f8fb792d9d3f'}
ornaments={}
for number,digest in [
    (22,'4605527aa9a78e487f304dcf3ad19570e232f18a8b4636727cad8c8eb96b5615'),
    (24,'83d15cd3ab7cacb458f1dbe7ab6495425bdcdafad5fd9128e3160f696b510633'),
    (25,'765decaa9af9635d5386347cbd32bc1fe0ae4da711f58b041960c6c3038aa702'),
    (29,'c824f253ba37426e747e2f499fcd4cdd155b23d884bd569c70b6a689455b930e'),
    (26,'df7bfa2ffb852bd7e5b4df2862058272f48f6cf66e0aefeea9baf9906b597b22'),
    (27,'608b7c2eeacff015715d5cbb0bd9256bc26f71e02eb5d171dd28c26eb1bb6764'),
    (30,'59bdfa084f4e0799f20be7cf5be1c4844fe4ef0fcb90ccd5d873318cd723b46b'),
    (28,'9940c3e20bc8eb6a5facdd71fba6674d30c9142a444f199dcb5814c5ee3fb226')]:
    key=f'resort{number}'
    filename=f'Chengde_Mountain_Resort_{number}.jpg'
    ornaments[key]=filename
    credits['sources'][key]={
        'url':f'https://commons.wikimedia.org/wiki/File:{filename}',
        'author':'H2v5o68z','license':'CC0 1.0','imageSize':[3840,2880],'originalSize':[4000,3000],
        'sha256':digest}
sources={}
images={}
for name,filename in [('museum','r23t3840.jpg'),('wenjin','wenjin-gate-cc0.jpg'),('shuixin6','shuixin6-cc0.jpg'),('shuixin7','shuixin7-cc0.jpg'),
                      ('shuixin4','shuixin4-cc0.jpg'),('qushui','qu3840.jpg'),
                      ('resort31','Chengde_Mountain_Resort_31.jpg'),('yanyu3','避暑山庄烟雨楼_3.jpg'),
                      ('ruyi1','避暑山庄如意洲_1.jpg'),('ruyi2','避暑山庄如意洲_2.jpg'),
                      ('shuixin5','水心榭_5-3840.jpg'),('yanyu1','烟雨楼_1-3840.jpg'),*ornaments.items()]:
    path=args.reference/filename
    if name=='shuixin4' and not path.exists():
        path=root/'build/blender-dehui/reference'/filename
    sources[name]=credits['sources'][name]
    if name=='qushui' and not path.exists():
        path=root/'build/blender-xia/reference'/filename
    if name in ('shuixin5','yanyu1') and not path.exists():
        path=root/'build/blender-nanlang/reference'/filename
    if name in ('ruyi1','ruyi2') and not path.exists():
        path=root/'build/blender-huachuang/reference'/filename
    if name in ('resort31','yanyu3','resort27','resort30') and not path.exists():
        path=root/'build/blender-beilang/reference'/filename
    if name=='resort24' and not path.exists():
        path=root/'build/blender-wadang/reference'/filename
    if name in ('resort25','resort29') and not path.exists():
        path=root/'build/blender-zhuan/reference'/filename
    if name in ornaments and not path.exists():
        path=root/'build/blender-lianzhen/reference'/filename
    if hashlib.sha256(path.read_bytes()).hexdigest()!=sources[name]['sha256']:
        raise ValueError('Check the source photo and size for '+name)
    images[name]=ImageOps.exif_transpose(Image.open(path)).convert('RGB')

# Rectify each source in TL, BL, BR, TR order. The left half holds roof and stone.
regions={}
def sample(name,key,rect,quad=None,source='museum'):
    if key:
        ref=credits['regions'][key]
        source,quad=ref['source'],ref['quad']
    regions[name]={'source':source,'quad':quad,'atlasPixels':rect}

sample('tile','tile',(0,0,512,512))
sample('disc',None,(512,0,128,128),[(2369,743),(2371,785),(2417,786),(2415,743)])
sample('drip',None,(640,0,128,128),[(2326,781),(2327,816),(2388,814),(2389,780)])
# Original disc and drip crops are only 46 and 62 pixels across.
# Source panel is 115 x 156. Keep its full detail while fitting a bamboo
# painting (rotated) and a corbel from the museum precinct beside it.
sample('bamboo',None,(906,0,118,178),[(1992,279),(2275,281),(2276,201),(1992,199)],'resort29')
sample('cloudEnd',None,(768,178,256,78),[(778,1468),(778,1527),(899,1530),(901,1465)],'resort25')
sample('giltPanel',None,(768,0,138,178),[(2198,2088),(2191,2238),(2306,2250),(2311,2099)],'yanyu3')
sample('vine',None,(512,128,256,128),[(3466,925),(3466,972),(3746,918),(3746,875)],'yanyu3')
sample('fascia',None,(512,256,512,128),[(2310,840),(2313,899),(2510,898),(2513,839)])
sample('bracket',None,(1024,0,280,184),[(2248,1054),(2252,1163),(2505,1167),(2504,1054)])
sample('neck',None,(1304,0,304,184),[(2411,887),(2416,1054),(2707,1057),(2704,889)])
# Reclaim the oversampled lower margins of the bracket and collar.
sample('tendril',None,(1024,184,584,72),[(1622,1697),(1623,1754),(2344,1755),(2345,1698)],'shuixin7')
# The 257px bracket and 296px collar still have almost one texel per source
# pixel. Reclaim their spare margins for two small inlays, leaving roofs intact.
sample('bouquet',None,(1608,0,184,158),[(735,2516),(551,2693),(1048,2670),(1192,2510)],'resort28')
sample('indigo',None,(1608,158,184,98),[(1689,1798),(1671,1933),(1816,1933),(1831,1798)],'resort26')
# The roundel is used on narrow doors in the north court only. Keep its
# vertical resolution and share the original slot with the relief pine.
sample('roundel','redGrain',(1792,0,132,256))
sample('pine',None,(1924,0,124,256),[(1807,1075),(1809,1625),(2134,1622),(2132,1071)],'resort28')
sample('beam',None,(1024,256,1024,192),[(1438,875),(1435,1050),(2391,1053),(2391,881)])
# Full-height beam detail is 175px in the source. Keep 172px and use the
# remaining strip for the gilded window aprons and the vertical plaque frames.
sample('dragonRail',None,(1024,448,524,64),[(1274,988),(1274,1108),(1909,1111),(1909,990)],'resort26')
sample('chasedRim',None,(1548,448,500,64),[(1456,2109),(1456,2153),(2112,2151),(2112,2105)],'resort27')
sample('honeycomb',None,(512,384,512,128),[(1622,1443),(1622,1514),(2258,1517),(2258,1448)],'shuixin6')
sample('brick','brick',(0,512,256,340))
sample('pendant','redGrain',(256,512,256,340))
sample('leng','gateSign',(0,852,512,172))
sample('stone','limestone',(512,512,512,188))
# Preserve the original atlas dimensions and the full width of the stone sample.
sample('phoenix',None,(512,700,512,124),[(1743,702),(1743,812),(2329,814),(2332,703)],'ruyi2')
sample('riser',None,(512,824,320,76),[(1730,2685),(1730,2745),(2170,2746),(2170,2684)],'ruyi2')
sample('keyEnd',None,(832,824,76,76),[(1785,405),(1785,452),(1829,452),(1829,406)],'ruyi2')
sample('lampBand',None,(908,824,116,76),[(1111,428),(1112,468),(1210,485),(1209,444)],'ruyi1')
sample('course',None,(512,900,512,124),[(1673,1867),(1672,1916),(2331,1946),(2334,1886)],'shuixin4')
# Original vertical wood samples are only 94 and 53 pixels wide. Reuse the
# horizontal oversampling space for the north court without a new GPU layer.
sample('post','redGrain',(1024,512,144,512))
# The original door swatch is unused. Pack a horizontal blossom spray
# clockwise into its narrow column without moving the other halls' UVs.
sample('spray',None,(1168,512,112,512),[(1411,629),(1804,630),(1804,523),(1411,521)],'ruyi2')
# The apron is only used on the north island. Preserve its horizontal
# resolution and pack the little gilt landscape sideways in the same strip.
sample('apron','redGrain',(1280,512,172,272))
sample('landscape',None,(1280,784,172,240),[(2468,1721),(2800,1716),(2800,1575),(2467,1581)],'resort30')
sample('west','gateSign',(1452,512,84,512))
sample('east','gateSign',(1536,512,84,512))
sample('ying','gateSign',(1620,512,428,160))
sample('hushan','hallSign',(1620,672,428,160))
sample('scroll','beamEnds',(1620,832,428,96))
sample('wave',None,(1620,928,428,96),[(930,1601),(930,1677),(1424,1675),(1424,1599)],'resort31')
# Preserve the original 264px flag sample alongside a second dressed stone.
sample('path','paving',(0,1024,284,252))
sample('slate',None,(284,1024,228,252),[(1633,2419),(1633,2570),(1960,2570),(1960,2419)],'resort22')
sample('paving',None,(512,1024,512,252),[(1628,2102),(1550,2399),(2120,2411),(2097,2098)])
# An uninterrupted painted field above the front lattice, excluding the two columns.
sample('floral',None,(0,1276,460,116),[(1715,982),(1716,1063),(2118,1064),(2118,984)],'shuixin5')
# The blue band is 309 pixels in the original. Keep that detail and use
# the spare width for the blossom centred between the two Ruyi beams.
sample('rosette',None,(794,1276,230,116),[(1933,635),(1933,706),(2137,707),(2137,635)],'ruyi2')
# This strip is only 25 px tall in the source. Keep 36 px and use the
# remainder for a rubbed museum beam and a single rolled Wenjin cover tile.
sample('barge',None,(460,1332,202,60),[(1401,187),(1401,247),(1862,236),(1862,173)],'resort24')
sample('clay',None,(662,1332,132,60),[(2469,702),(2489,695),(2436,604),(2416,611)],'wenjin')
sample('blueLintel',None,(460,1276,334,56),[(1365,1426),(1364,1451),(1673,1440),(1671,1416)],'yanyu1')
sample('cranes',None,(0,1392,1024,144),[(1212,1340),(1211,1492),(2623,1479),(2625,1329)],'qushui')
sample('gate','gateSign',(1024,1024,1024,256))
sample('hall','hallSign',(1024,1280,1024,256))

neutral={'barge':(136,50,36),'clay':(125,124,121),'slate':(158,154,146),'tile':(119,122,122),'brick':(102,106,108),'stone':(151,141,126),
         'post':(165,63,46),'paving':(172,160,142),
         'path':(147,139,121),'gate':(23,41,121),'hall':(25,53,108)}
neutral.update({'pendant':(120,44,37),'roundel':(115,43,35),'course':(139,131,117),'apron':(112,41,33),'west':(23,54,139),'east':(23,54,139),
                'leng':(22,57,85),'ying':(21,47,131),'hushan':(25,47,113)})
labels={'gate':'聲江色月','hall':'房山寄靜','ying':'堂心瑩','hushan':'畫罨山湖',
        'leng':'亭香冷','west':'天然風景勝西湖','east':'自有山川連北極'}

def gilded_apron(im):
    # The reference has three cloud heads, decreasing in relief toward the
    # waisted lower scroll. Work oversize to soften the fine gilt strokes.
    a,b=im.width*4,im.height*4
    mask=Image.new('L',(a,b))
    draw=ImageDraw.Draw(mask)
    for sign in (-1,1):
        def half(points,width=.018):
            draw.line([(round(a*(.5+sign*x)),round(b*y)) for x,y in points],
                      fill=255,width=round(a*width),joint='curve')
        def curve(p0,p1,p2,p3,width=.018):
            half([tuple((1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d
                        for a,b,c,d in zip(p0,p1,p2,p3)) for t in [i/32 for i in range(33)]],width)
        def curl(x,y,r,angle,turn):
            half([(x+r*(1-t)*math.cos(angle+turn*t*math.tau*1.28),
                   y+r*.51*(1-t)*math.sin(angle+turn*t*math.tau*1.28)) for t in [i/64 for i in range(65)]])
        half([(0,.036),(.337,.036),(.395,.052),(.421,.083),(.421,.886),(.389,.924),(.328,.947),(.143,.947)],.022)
        curve((.143,.947),(.051,.94),(.039,.88),(0,.873),.023)
        curve((.421,.314),(.401,.235),(.299,.282),(.198,.212))
        for y,w in [(.181,.206),(.376,.25),(.536,.263)]:
            curve((0,y-.074),(.072,y-.069),(.078,y-.016),(.71*w,y-.022),.021)
            curve((.71*w,y-.022),(1.2*w,y-.015),(w,y+.038),(.62*w,y+.015))
            curve((.62*w,y+.015),(.061,y+.016),(.079,y+.049),(0,y+.047))
            curl(.098,y+.008,.052,.06,1)
            half([(0,y-.039),(.041,y-.013),(0,y+.003)])
        curve((0,.88),(.008,.804),(.031,.731),(.19,.698),.022)
        curve((0,.861),(.16,.756),(.398,.926),(.344,.714),.022)
        curl(.217,.725,.13,-.074,1)
        curl(.132,.636,.091,1.44,1)
        curl(.291,.624,.055,2.4,-1)
        half([(0,.781),(.039,.743),(.012,.696),(.062,.656),(0,.619)])
    mask=mask.resize(im.size,Image.Resampling.LANCZOS)
    im.paste((74,24,19),(1,2,im.width+1,im.height+2),mask)
    im.paste((237,190,105),mask=mask)

def gilded_roundel(im):
    # Symmetric scrolls around a circular field, redrawn from the east court doors.
    n=max(im.size)*4
    mask=Image.new('L',(n,n))
    draw=ImageDraw.Draw(mask)
    def stroke(points,w=.012):
        draw.line([(round((.5+x)*n),round(y*n)) for x,y in points],fill=255,width=round(n*w),joint='curve')
    def coil(cx,cy,r,phase,sign,flip):
        pts=[]
        for i in range(65):
            t=i/64
            angle=phase+flip*t*math.tau*1.31
            pts.append((sign*(cx+r*(1-t)*math.cos(angle)),cy+r*(1-t)*math.sin(angle)))
        stroke(pts,.015)
    for side in (-1,1):
        for r in (.351,.368):
            stroke([(side*r*math.sin(t*math.pi/128),.56-r*.841*math.cos(t*math.pi/128)) for t in range(129)])
        for x,y,r,phase,f in [(.216,.169,.091,0,-1),(.095,.123,.052,math.pi,1),(.095,.356,.076,1.55,-1),
                               (.227,.491,.069,-1.6,1),(.12,.553,.091,.12,-1),(.194,.658,.067,2.6,1),
                               (.059,.748,.05,0,1),(.271,.843,.056,-1.68,1)]:
            coil(x,y,r,phase,side,f)
        for line in [[(0,.26),(0,.155),(.058,.16),(.122,.226),(.19,.22)],
                     [(0,.342),(.032,.414),(.092,.428),(.176,.398),(.229,.423)],
                     [(0,.688),(.02,.617),(.083,.618),(.155,.68),(.137,.71),(.096,.777)],
                     [(0,.858),(.082,.888),(.192,.834),(.23,.774),(.277,.794)],
                     [(.30,.873),(.35,.912),(.21,.897),(.144,.926),(.08,.907),(0,.965)]]:
            stroke([(side*x,y) for x,y in line],.017)
    for k in range(8):
        t=math.tau*k/8
        stroke([(r*math.cos(t+a),.525+r*math.sin(t+a)) for r,a in [(0,0),(.035,-.34),(.067,0),(.035,.34),(0,0)]])
    mask=mask.resize(im.size,Image.Resampling.LANCZOS)
    im.paste((76,32,22),(1,2,im.width+1,im.height+2),mask)
    im.paste((233,187,102),mask=mask)

def study_apron(im):
    # Paired scrolls above a pendant with two open lobes, from the study doors.
    w,h=im.width*4,im.height*4
    mask=Image.new('L',(w,h))
    d=ImageDraw.Draw(mask)
    for sign in (-1,1):
        def line(points,weight=.024):
            d.line([(round((.5+sign*x)*w),round(y*h)) for x,y in points],
                   fill=255,width=round(w*weight),joint='curve')
        def spiral(x,y,r,start,turn=1):
            line([(x+r*(1-t/51)*math.cos(start+turn*t*.163),
                   y+.67*r*(1-t/51)*math.sin(start+turn*t*.163)) for t in range(51)])
        for y in [.073,.925]:
            line([(0,y+.019),(.071,y-.019),(.143,y+.017),(.229,y-.019),(.29,y)])
            spiral(.284,y,.055,0)
            spiral(.123,y,.038,-1,-1)
        line([(0,.282),(.131,.237),(.218,.283),(.301,.242),(.257,.186)])
        spiral(.219,.191,.062,.71,-1)
        spiral(.331,.314,.09,-.6)
        line([(0,.255),(0,.377),(.107,.37),(.201,.332),(.251,.289)])
        line([(0,.394),(.13,.428),(.244,.4),(.345,.446),(.385,.542),
              (.373,.634),(.319,.699),(.157,.75),(.058,.717),(0,.672)])
        for x,y,r,t,turn in [(.112,.474,.076,-1.27,1),(.25,.547,.104,-1.59,-1),
                              (.091,.613,.09,-.42,1),(.221,.673,.087,1.44,-1),
                              (.262,.776,.076,1.8,1),(.362,.739,.083,3.26,-1)]:
            spiral(x,y,r,t,turn)
        line([(0,.484),(.025,.537),(.108,.54),(.199,.48),(.257,.453)])
        line([(0,.664),(.096,.677),(.158,.73),(.128,.788),(.067,.807),(0,.826)])
    for cy in (.327,.576):
        for k in range(8):
            angle=k*math.pi/4
            line([(r*math.cos(angle+t),cy+r*.68*math.sin(angle+t))
                  for r,t in [(0,0),(.059,-.36),(.084,0),(.059,.36),(0,0)]],.018)
    mask=mask.resize(im.size,Image.Resampling.LANCZOS)
    im.paste((72,27,23),(2,2,im.width+2,im.height+2),mask)
    im.paste((232,186,107),mask=mask)

atlas=Image.new('RGB',(2048,1536))
bounds={}
pad=10
for k,region in regions.items():
    x,y,w,h=region['atlasPixels']
    a,b=w-pad*2,h-pad*2
    im=images[region['source']].transform((a,b),Image.Transform.QUAD,
        [c for p in region['quad'] for c in p],Image.Resampling.BICUBIC)
    if k in neutral:
        blurred=im.filter(ImageFilter.GaussianBlur(min(a,b)/10))
        strength=.26 if k in labels else .45 if k=='tile' else .86
        im.putdata([tuple(max(0,min(255,base+round(strength*(v-m)))) for base,v,m in zip(neutral[k],p,avg))
                    for p,avg in zip(im.get_flattened_data(),blurred.get_flattened_data())])
    else:
        im=ImageEnhance.Brightness(im).enhance(1 if k in ('pine','bamboo','cloudEnd','wave','vine','giltPanel','bouquet','indigo','chasedRim','dragonRail','tendril','spray','rosette','landscape') else .74 if k in ('disc','drip') else 1.52)
        im=ImageEnhance.Color(im).enhance(1.16)
    if k in ('giltPanel','vine','wave'):
        # Suppress the cast shadows crossing the wood relief, keeping carving depth.
        tone=ImageOps.grayscale(im)
        if k=='wave':
            blur=tone.filter(ImageFilter.GaussianBlur(18))
            tone=Image.new('L',im.size)
            tone.putdata([max(0,min(255,128+x-y)) for x,y in
                          zip(ImageOps.grayscale(im).get_flattened_data(),blur.get_flattened_data())])
        dark,mid,light={
            'giltPanel':('#4f211b','#a25236','#f0ca80'),
            'vine':('#142427','#2d5957','#94aa85'),
            'wave':('#321c15','#77432d','#ddac68')
        }[k]
        im=ImageOps.colorize(ImageOps.autocontrast(tone,cutoff=1),dark,light,mid=mid)
    elif k in ('phoenix','keyEnd','lampBand','riser'):
        # Correct the blue cast in the deeply shaded portico and retain the
        # actual photographed strokes, including wear along the gilt borders.
        tone=ImageOps.autocontrast(ImageOps.grayscale(im),cutoff=1)
        dark,mid,light={
            'phoenix':('#1b3035','#626457','#e5c98f'),
            'keyEnd':('#69432d','#b48449','#ffdf87'),
            'lampBand':('#2d201d','#705037','#e5bc78'),
            'riser':('#61564c','#908377','#bfb3a3')
        }[k]
        im=ImageOps.colorize(tone,dark,light,mid=mid)
    elif k in ('dragonRail','chasedRim'):
        # Preserve fine incised lines, remove broad glare on the frame.
        gray=ImageOps.grayscale(im)
        blur=gray.filter(ImageFilter.GaussianBlur(11))
        gray.putdata([max(0,min(255,128+v-m)) for v,m in
                      zip(gray.get_flattened_data(),blur.get_flattened_data())])
        dark,mid,light=(('#39150e','#964226','#f2bc66') if k=='dragonRail'
                        else ('#381f13','#8d6034','#ecce83'))
        im=ImageOps.colorize(ImageOps.autocontrast(gray,cutoff=1),dark,light,mid=mid)
    elif k=='pine':
        # The warm ground separates from the darker carved branches in red.
        # Keep both the tree silhouette and the specular edges on the trunk.
        tone=ImageOps.autocontrast(im.getchannel('R'),cutoff=.6)
        tone=tone.filter(ImageFilter.UnsharpMask(radius=1.4,percent=72,threshold=4))
        im=ImageOps.colorize(tone,'#201c19','#fbe2a2',mid='#855239',midpoint=138)
    elif k=='bamboo':
        # Retain the negative space in the golden ground around the brushwork.
        tone=ImageOps.grayscale(im).filter(ImageFilter.UnsharpMask(radius=1,percent=92,threshold=3))
        im=ImageOps.colorize(tone,'#143234','#ffda8f',mid='#644027',midpoint=138)
    elif k=='cloudEnd':
        tone=ImageOps.autocontrast(ImageOps.grayscale(im),cutoff=1)
        im=ImageOps.colorize(tone,'#132c36','#f6dfaf',mid='#357369',midpoint=103)
    elif k=='landscape':
        # Retain the original mountain and pines. Compress glare on the gilding.
        tone=ImageOps.grayscale(im).filter(ImageFilter.UnsharpMask(radius=1.2,percent=65,threshold=6))
        im=ImageOps.colorize(tone,'#112125','#ffdb8b',mid='#456462',midpoint=98)
    elif k=='rosette':
        tone=ImageOps.autocontrast(im.getchannel('G'),cutoff=1)
        tone=tone.filter(ImageFilter.UnsharpMask(radius=1.5,percent=74,threshold=6))
        im=ImageOps.colorize(tone,'#1a2828','#f7d18a',mid='#865136',midpoint=128)
    elif k=='spray':
        # The original blue channel is dominated by reflected skylight.
        tone=ImageOps.autocontrast(im.getchannel('G'),cutoff=1)
        tone=tone.filter(ImageFilter.UnsharpMask(radius=1.2,percent=80,threshold=5))
        im=ImageOps.colorize(tone,'#132932','#e6c280',mid='#255b61',midpoint=124)
    elif k=='tendril':
        tone=ImageOps.autocontrast(ImageOps.grayscale(im),cutoff=2)
        im=ImageOps.colorize(tone,'#162d36','#debc76',mid='#346e68',midpoint=156)
    elif k=='indigo':
        tone=ImageOps.autocontrast(ImageOps.grayscale(im),cutoff=2)
        im=ImageOps.colorize(tone,'#0f2544','#ecc68d',mid='#296780',midpoint=130)
    elif k=='bouquet':
        im=ImageEnhance.Contrast(im).enhance(1.11)
        im=ImageEnhance.Color(im).enhance(1.21)
    elif k=='pendant':
        study_apron(im)
    elif k=='floral':
        im=ImageOps.colorize(ImageOps.grayscale(im),'#1a353c','#efce8c',mid='#34736a',midpoint=167)
    elif k=='clay':
        # Along the fall of the roof, roll off into a shaded joint, then
        # catch light on the exposed lip of the next course.
        def exposure(x):
            t=x/(a-1)
            return 1+.24*math.exp(-((t-.035)/.029)**2)-.34*t**9-.25*math.exp(-(t/.012)**2)
        im.putdata([tuple(max(0,min(255,round(exposure(i%a)*(125+.58*(v-125))))) for v in px)
                    for i,px in enumerate(im.get_flattened_data())])
    elif k=='blueLintel':
        im=ImageEnhance.Brightness(im).enhance(1.32)
    elif k=='roundel':
        gilded_roundel(im)
    elif k=='apron':
        gilded_apron(im)
    elif k=='honeycomb':
        im=ImageOps.colorize(ImageOps.grayscale(im),'#142e37','#f6d494',mid='#257672',midpoint=168)
    elif k=='scroll':
        im=ImageOps.colorize(ImageOps.grayscale(im), '#192f37', '#d5b173',mid='#3b655e',midpoint=192)
    if k in labels:
        d=ImageDraw.Draw(im)
        gold=(231,187,93)
        vertical=k in ('west','east')
        for inset,color,width in [(2,gold,4),(8,(146,95,43),3),(18,gold,2)]:
            if vertical and inset>2:continue
            d.rectangle((inset,inset,a-1-inset,b-1-inset),outline=color,width=width)
        if k=='gate':
            # Repeat the angular return along all four edges of the blue tablet.
            for edge in range(4):
                length=a if edge%2==0 else b
                count=round((length-20)/22)
                for j in range(count):
                    stroke=[]
                    for u,v in [(0,0),(0,1),(.74,1),(.74,.35),(.39,.35),(.39,.63)]:
                        sx,sy=10+(j+u)*(length-20)/count,7+v*10
                        stroke.append([(sx,sy),(a-1-sy,sx),(a-1-sx,b-1-sy),(sy,b-1-sx)][edge])
                    d.line(stroke,fill=gold,width=2)
        for i in range(13,a-12,14) if not vertical and k!='gate' else []:
            for j in [13,b-14]:
                d.polygon([(i-6,j),(i,j+5),(i+6,j),(i,j-5)],fill=(198,145,63))
        font=ImageFont.truetype(args.font,54 if vertical else 174 if b>200 else 90)
        for i,ch in enumerate(labels[k]):
            left,top,right,bottom=font.getbbox(ch)
            u,v=a*(.166+.222*i)-(left+right)/2,(b-top-bottom)/2
            if vertical:u,v=a/2-(left+right)/2,b*(.091+i*.136)-(top+bottom)/2
            elif k in ('ying','leng'):u=a*(.22+.28*i)-(left+right)/2
            for dx,dy,color in [(3,4,(91,53,30)),(-1,-1,(255,232,145)),(0,1,gold)]:
                d.text((u+dx,v+dy),ch,font=font,fill=color)
    # Replicate edge texels before mipmapping.
    patch=Image.new('RGB',(w,h))
    patch.paste(im,(pad,pad))
    for j,dest in [(0,0),(a-1,w-pad)]:
        patch.paste(im.crop((j,0,j+1,b)).resize((pad,b)),(dest,pad))
    for j,dest in [(pad,0),(h-pad-1,h-pad)]:
        patch.paste(patch.crop((0,j,w,j+1)).resize((w,pad)),(0,dest))
    atlas.paste(patch,(x,y))
    bounds[k]=[(x+pad+.5)/2048,1-(y+h-pad-.5)/1536,(a-1)/2048,(b-1)/1536]
atlas.save(root/'src/buildings/yuePhoto.webp',quality=93,method=6)
(root/'src/buildings/yuePhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
info={'textLeftToRightOrTopToBottom':labels,'sources':sources,'regions':regions,'atlasLicense':credits['atlasLicense'],
      'atlasLicenseUrl':credits['atlasLicenseUrl'],'inscriptions':'Recreated lettering, '+font.getname()[0]}
(root/'docs/v448/yue-photo-provenance.json').write_text(json.dumps(info,indent=2,ensure_ascii=False)+'\n')
