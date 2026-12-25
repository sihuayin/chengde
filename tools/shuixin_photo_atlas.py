"""Build the bridge material atlas from the credited CC0 photographs."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps
from shuixin_impressions import rafter_face, rosette
from shuixin_lacquer import CROPS, finish, padded as border
from shuixin_stonework import STONE_MAPS, STONES, RAIL, PAD, rail_finish, stone_finish
from shuixin_waterline import BLOCKS, MOSS, waterline_finish
from shuixin_ironwood import SCANS, PATCHES, gate_finish
from shuixin_ceramic import ROOF_MAPS, CLAY_CROPS, fired_surface
from shuixin_polychrome import PAINT_MAPS, PAINT_CROPS, painted_surface
from shuixin_timber import CHERRY, GRAIN, timber
import shuixin_finial as finial
import shuixin_casement as window
import shuixin_brocade as silk
from shuixin_leaf import OUTLINE,OPENINGS

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('side', type=Path, help='避暑山庄水心榭 4.jpg')
parser.add_argument('walk', type=Path, help='避暑山庄水心榭 6.jpg')
parser.add_argument('front', type=Path, help='避暑山庄水心榭 7.jpg')
parser.add_argument('gate', type=Path, help='避暑山庄水心榭 5.jpg')
parser.add_argument('--sandstone',type=Path,default=ROOT/'build/blender-sluice/reference/sandstone.jpg',
                    help='Rob Tuytel / Poly Haven, Large Sandstone Blocks 01, 4k diffuse JPG')
parser.add_argument('--paving',type=Path,default=ROOT/'build/blender-treads/reference/grey.jpg',
                    help='Rob Tuytel / Poly Haven, Large Grey Tiles, 4k diffuse JPG')
parser.add_argument('--wood',type=Path,default=ROOT/'build/blender-benches/reference/grain.jpg',
                    help='Rob Tuytel / Poly Haven, Fine Grained Wood 4K colour JPG')
parser.add_argument('--wear-dir',type=Path,default=ROOT/'build/blender-lacquer/reference',
                    help='Poly Haven Wood Peeling Paint Weathered 4K, four JPEG maps')
parser.add_argument('--stone-dir',type=Path,default=ROOT/'build/blender-lattice/reference',
                    help='Poly Haven Large Grey Tiles 4K roughness, OpenGL normal, displacement')
parser.add_argument('--wall-dir',type=Path,default=ROOT/'build/blender-waterline/reference',
                    help='Poly Haven Large Sandstone Blocks 01 data maps and Mossy Rock diffuse')
parser.add_argument('--gate-dir',type=Path,default=ROOT/'build/blender-oak/reference',
                    help='Poly Haven Rough Wood and Rusty Metal 04 4K JPEG maps')
parser.add_argument('--roof-dir',type=Path,default=ROOT/'build/blender-hip/reference',
                    help='Poly Haven Grey Roof Tiles 4K colour, roughness, displacement and OpenGL normals')
parser.add_argument('--paint-dir',type=Path,default=ROOT/'build/blender-gilt/reference',
                    help='Poly Haven Blue Painted Planks 4K JPEG maps')
parser.add_argument('--timber-dir',type=Path,default=ROOT/'build/blender-lacquer2/reference',
                    help='Poly Haven Lacquered Cherry Wood 4K JPEG maps')
parser.add_argument('--silk-dir',type=Path,default=ROOT/'build/blender-silk/reference',
                    help='Poly Haven Quatrefoil Jacquard Fabric 4K JPEG maps')
parser.add_argument('--window-dir',type=Path,default=ROOT/'build/blender-casement/reference',
                    help='ambientCG Paper001 2K and Poly Haven Dark Wood 4K JPEG maps')
parser.add_argument('--finial-dir',type=Path,default=ROOT/'build/blender-finial/reference',
                    help='Poly Haven Old Sandstone 02 4K colour, normal, roughness and displacement')
args = parser.parse_args()
files = {key:(getattr(args,key),f'https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_{i}.jpg')
         for key,i in (('side',4),('walk',6),('front',7),('gate',5))}
files['wood']=(args.wood,'https://polyhaven.com/a/fine_grained_wood')
files['grain']=(args.sandstone,'https://polyhaven.com/a/large_sandstone_blocks_01')
files['paving']=(args.paving,'https://polyhaven.com/a/large_grey_tiles')
wear_maps={'Diffuse': 'd30c537e4458fe4c8a56bdca16f2d7f71c13e353d9cdbb0c5247d3ab30ad00c0', 'Displacement': 'a9c3cef9b963c0af3d0b7bee92523fd04ee9841bf247a67f6d5ca9a847455e3f', 'Rough': 'dadf21faea257fe1088d9df2cf67f255f5b0ab781cdd91d3ea9f087571f92168', 'nor_gl': 'aa3ee1442d0fdfb37e8a91295ad7530c7237c5a89811c1515cc2a19ea2ef843f'}
for key in wear_maps:
    files[key]=(args.wear_dir/(key+'.jpg'),'https://polyhaven.com/a/wood_peeling_paint_weathered')
for key in STONE_MAPS:
    files[key]=(args.stone_dir/(key+'.jpg'),files['paving'][1])
wall_maps={
    'sand_nor_gl':'0d66ab031415cfa5e2600c09b90db21924d8d20f5fe1365cd0f36f0136b1a6c4',
    'sand_Displacement':'d1b341707bbe75dfcd431eaea352ce5fac02a67621b103d227f122807b9034b7',
    'sand_Rough':'4590142c75b7a43021f526257e4c893de502d587b83f415c0b9edf30c9b6a364',
    'moss':'8539134365192ee4ed0dc9973b8316fa5e78e53be643d3fda8d89e068213085b',
}
for key in wall_maps:
    url='https://polyhaven.com/a/mossy_rock' if key=='moss' else files['grain'][1]
    files[key]=(args.wall_dir/(key+'.jpg'),url)
for asset,_,_ in PATCHES.values():
    for channel in ('Diffuse','nor_gl','Rough'):
        key=asset+'_'+channel
        files[key]=(args.gate_dir/(key+'.jpg'),'https://polyhaven.com/a/'+asset)
for key in finial.SCANS:
    files[key]=(args.finial_dir/(key+'.jpg'),'https://polyhaven.com/a/'+finial.ASSET)
for key in window.MAPS:
    url='https://ambientcg.com/a/Paper001' if key.startswith(window.PAPER) else 'https://polyhaven.com/a/dark_wood'
    files[key]=(args.window_dir/(key+'.jpg'),url)
for key in silk.MAPS:
    files[key]=(args.silk_dir/(key+'.jpg'),'https://polyhaven.com/a/'+silk.ASSET)
for key in CHERRY:
    files[key]=(args.timber_dir/(key+'.jpg'),'https://polyhaven.com/a/lacquered_cherry_wood')
for key in PAINT_MAPS:
    files[key]=(args.paint_dir/(key+'.jpg'),'https://polyhaven.com/a/blue_painted_planks')
for key in ROOF_MAPS:
    files[key]=(args.roof_dir/(key+'.jpg'),'https://polyhaven.com/a/grey_roof_tiles')
# Original CC0 photographs. Reject resized or rotated downloads before sampling.
digests = {
    **wear_maps, **STONE_MAPS, **wall_maps, **SCANS, **ROOF_MAPS, **PAINT_MAPS, **CHERRY, **silk.MAPS, **window.MAPS, **finial.SCANS,
    'wood':'0c71b4505412216bbe7b2dc2b2bcfe414dfd319d13e48992cdaeb2961f44146f',
    'paving':'52ab7e590570afe497dc7a81272c5bb7faee8c939128c2a395dc51bf820bd05b',
    'grain':'43de25fe00e1f321318376061ca23ce8b569d915133901b43370026ff5fe72ed',
    'side':'1c18536b25bd17589610ba25de13443f4f97e2137708d6347d70c797735723d5',
    'walk':'abd4f1f9802a2a67b3129ace611e1c6432fd3396015b590523bd20a093f7b466',
    'front':'fb1b6f3be67997b6794c11cfbc98adc3116334c9019ce0e1b11efa57576f89cc',
    'gate':'de86bfac4c949dedb0f1f4ddd8a9ea722dc9e27f06d5d9f0347f06716a4e015d',
}
for key,(path,_) in files.items():
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digests[key]:
        raise ValueError(f'Expected original photograph for {key}: {path}')
photos = {key:ImageOps.exif_transpose(Image.open(path)).convert('L' if key.endswith(('_Rough','Displacement','Roughness')) else 'RGB') for key,(path,_) in files.items()}
# Rectification order is top-left, bottom-left, bottom-right, top-right.
regions = {
    'lowerBeam': ('walk',[(541,519),(541,548),(861,551),(860,519)],(0,512,1024,144)),
    'upperBeam': ('front',[(583,449),(584,468),(839,470),(840,450)],(1024,512,512,144)),
    'paintedBracket': ('walk',[(671,495),(671,518),(802,521),(806,494)],(0,768,256,128)),
    'frame': ('front',[(590,419),(591,445),(839,447),(837,421)],(512,768,160,128)),
}
# Measurements taken on a 960 px proof of the gate. Preserve the native
# lettering, including the right-to-left order. Both faces share the beams.
def gate_patch(name,quad,rect):
    regions[name] = ('gate',[(x*1.5,y*1.5) for x,y in quad],rect)

gate_patch('tablet',[(399,270),(398,306.4),(557,307.8),(557,270)],(0,1024,704,192))
gate_patch('goldTie',[(333,244),(333,267.5),(621,267.5),(621,245)],(704,1024,1024,128))
gate_patch('greenTie',[(332,308),(332,331),(623,332),(623,309)],(704,1152,1024,128))
gate_patch('scroll',[(331,333.5),(331,366),(409,366),(409,334)],(1536,768,352,160))
gate_patch('stoneBand',[(267,580),(266,612),(321,612),(322,580)],(1536,928,256,96))
gate_patch('capBand',[(196,156),(195,166),(213,166),(213,156)],(1792,928,128,96))
gate_patch('roundTile',[(403.9,129.2),(403.9,138.6),(413.8,138.6),(413.8,129.2)],(1920,928,128,96))
gate_patch('shortTie',[(196,309),(196,329),(303,330),(303,309)],(0,1216,448,64))
gate_patch('timber',[(534,246),(534,266),(594,266),(594,246)],(448,1216,256,64))
# Shuixin 6 (long hall) and 7 (square pavilion). Convert positions
# from the 900 px proof to the common coordinate system in the manifest.
def pavilion_patch(name,source,quad,rect):
    regions[name]=(source,[(round(x*1.6,2),round(y*1.6,2)) for x,y in quad],rect)

pavilion_patch('rafter','walk',[(427.72,298.55),(427.72,303.55),(432.18,303.55),(431.9,298.55)],(288,1280,96,96))
pavilion_patch('cloudBand','walk',[(344,309),(344,323),(507,324),(507,309)],(864,1280,576,112))
pavilion_patch('paleTie','front',[(358,246.1),(358,259.4),(529,259.5),(529,246)],(1440,1280,608,112))
pavilion_patch('hallTie','walk',[(386,184.8),(386,198),(494,198.1),(494,184.8)],(480,1392,512,112))
pavilion_patch('turtle','walk',[(392,100.4),(392,110.8),(482,110.8),(482,100.4)],(992,1392,480,144))
pavilion_patch('paintedArm','walk',[(493,177.5),(493,193.4),(514.5,193.4),(514.5,177.5)],(1696,1392,192,112))
pavilion_patch('postFinish','walk',[(375,189),(375,238),(381,238),(381,189)],(1888,1392,128,144))
# Avoid baking the joints or the sun direction into the stone blocks.
# Local colour from the original front steps and side quay, with fine
# relief extracted from individual blocks in the Poly Haven scan.
def masonry(name,source,quad,rect):
    w,h=photos[source].size
    regions[name]=(source,[(x*1440/w,y*1080/h) for x,y in quad],rect)

# Three independent front-facing patches from the actual cap, stem and plinth.
masonry('ridgedStone','front',[(1926,524),(1926,555),(2031,555),(2031,524)],(1472,1392,224,112))
masonry('parapet','front',[(1930,674),(1929,692),(2039,692),(2037,674)],(0,1408,224,128))
masonry('finialNeck','front',[(1944,593),(1944,646),(2018,646),(2018,593)],(224,1408,160,128))
# The lower eave of Shuixin 6 has a clear rosette and a pointed water
# throw. Keep the rim inside the crop so it meets the modelled arris.
masonry('lotusEnd','walk',[(1894,1239),(1896,1281),(1939,1282),(1937,1238)],(0,1280,128,128))
masonry('curledEnd','walk',[(1627,1237),(1625,1275),(1665,1272),(1667,1232)],(480,1280,128,112))
masonry('rafterCloud','walk',[(1640,1313),(1640,1339),(1662,1341),(1662,1314)],(608,1280,128,112))
masonry('eaveFlower','walk',[(1500,1331),(1505,1353),(1527,1357),(1524,1333)],(736,1280,128,112))
masonry('drip','walk',[(1785,1279),(1788,1311),(1840,1308),(1841,1276)],(128,1280,160,128))
# Isolate neighbouring barrels on Shuixin 7. Alternate the kiln marks
# without changing the grain direction or the size of the atlas.
masonry('stampedClay','front',[(1889,1402),(1885,1506),(1917,1506),(1917,1402)],(384,1280,96,256))
masonry('ashClay','front',[(1945,1408),(1942,1497),(1976,1496),(1975,1408)],(1888,768,80,160))
masonry('smokedClay','front',[(2002,1411),(2002,1496),(2031,1496),(2030,1411)],(1968,768,80,160))

# The square pavilion has a pale floral tie, the long hall a lozenge
# frieze. Sample each directly in 4000 x 3000 source pixels.
# Only the distant lattice used the full 1024 px strip. Share the row
# with a separate upper frieze from the square pavilion, below the rafters.
masonry('squareBand','front',[(1555,1632),(1555,1680),(2403,1678),(2403,1630)],(896,768,640,128))
masonry('squareTie','front',[(1546,1688),(1546,1764),(2398,1762),(2398,1687)],(0,896,896,128))
masonry('piercedLeaf','front',[(1542,1830),(1542,1881),(1695,1880),(1695,1829)],(896,896,320,128))
masonry('armCloud','front',[(1452,1650),(1452,1680),(1536,1680),(1536,1650)],(1216,896,160,128))
masonry('lotusBlock','walk',[(1526,1435),(1526,1513),(1602,1513),(1602,1435)],(1376,896,160,128))
masonry('quay','side',[(1760,1889),(1758,1912),(1870,1917),(1870,1895)],(0,1536,512,192))
masonry('tide','side',[(1790,1929),(1789,1951),(1994,1966),(1994,1945)],(512,1536,512,192))
masonry('chisel','walk',[(1245,2584),(1242,2624),(1733,2627),(1733,2583)],(1024,1536,512,192))
masonry('nosing','front',[(1740,2519),(1743,2553),(1975,2554),(1975,2520)],(1536,1536,512,192))
for j in range(4):
    key='course'+str(j)
    a,b,c,d=BLOCKS[key]
    masonry(key,'grain',[(x*4096/590,y*4096/590) for x,y in
            [(a,b),(a,d),(c,d),(c,b)]],(352*j,1728,352,176))
for key,(asset,(a,b,c,d),pixels) in PATCHES.items():
    quad=[(c,b),(a,b),(a,d),(c,d)] if key=='stopBoard' else [(a,b),(a,d),(c,d),(c,b)]
    masonry(key,asset+'_Diffuse',quad,pixels)
# Long boards and post strips. The latter run sideways in the atlas.
# Use the seating edge and column colour from Shuixin 6/7 and remove
# the sun-facing gradient before combining it with a wood detail crop.
for i,x in enumerate((300,2180)):
    masonry('seat'+str(i),'wood',[(x,128),(x+745,128),(x+745,3968),(x,3968)],
            (1024*i,656,1024,112))
for i,(x,y,wide,high,src) in enumerate(((1397,1555,38,824,'walk'),(2476,1924,41,440,'walk'),
                                      (1467,1864,43,557,'front'),(2750,1832,34,614,'front'))):
    masonry('vermilion'+str(i),src,[(x,y),(x+wide,y),(x+wide,y+high),(x,y+high)],
            (i*512,1904,512,144))
# Share the top strip between six pavers, a stone base and a timber rail.
for i,(a,b,c,d) in enumerate(STONES):
    masonry('shoe' if i==6 else 'flag'+str(i),'paving',
            [(x*6.4,y*6.4) for x,y in ((a,b),(a,d),(c,d),(c,b))],
            (1728,0,320,240) if i==6 else (i*288,0,288,336))
masonry('lattice','wood',[(3050,640),(3520,640),(3520,3570),(3050,3570)],(1728,240,320,96))
# Shuixin 6 and 7, risers, cheek stone, side bedding and worn column lacquer.
masonry('riser','walk',[(1342,2587),(1342,2626),(1723,2627),(1728,2585)],(0,336,512,176))
masonry('arris','front',[(967,2511),(968,2555),(1338,2560),(1341,2517)],(512,336,512,176))
masonry('bed','front',[(1085,2578),(1085,2631),(1301,2626),(1304,2577)],(1024,336,448,176))
masonry('cheek','front',[(1406,2520),(1355,2625),(1468,2627),(1492,2524)],(1472,336,240,176))
masonry('lacquerFoot','front',[(1456,2347),(1447,2455),(1503,2455),(1510,2347)],(1712,424,168,88))
masonry('lacquerWorn','walk',[(1374,2322),(1370,2395),(1415,2395),(1417,2322)],(1880,424,168,88))
# Single shaded and lit rafter cheeks, taken below the two tile courses.
masonry('soffitWood','front',[(956,1574),(956,1584),(1014,1596),(1014,1586)],(1536,512,512,72))
masonry('flyingWood','front',[(985,1537),(985,1548),(1044,1563),(1044,1552)],(1536,584,512,72))
masonry('collar','front',[(1470,1708),(1470,1760),(1533,1761),(1533,1709)],(1712,336,336,88))
# The square pavilion and long gallery use different paintings below the lights.
masonry('hallInlay','walk',[(1727,1039),(1728,1080),(2186,1081),(2186,1039)],(1728,1152,320,128))
for key,src,rect in (('screenPaper',window.PAPER+'Color',(672,768,224,128)),
                     ('sashWood',window.WOOD+'Diffuse',(1728,1024,320,128))):
    l,t,r,b=window.CROPS[key]
    masonry(key,src,[(l,t),(l,b),(r,b),(r,t)],rect)
left,top,right,bottom=silk.CROP
masonry('lanternSilk',silk.ASSET+'_Diffuse',[(left,top),(left,bottom),(right,bottom),(right,top)],(256,768,256,128))
atlas = Image.new('RGB',(2048,2048),'#59493a')
# Alpha is surface roughness in the web atlas. The independent Blender
# and glTF maps keep the base colour fully opaque.
rough_atlas=Image.new('L',atlas.size,255)
normal_atlas=Image.new('RGB',atlas.size,(128,128,255))
bounds = {}
pad = 12
for key,(source,points,(x,y,w,h)) in regions.items():
    photo = photos[source]
    coords = [point[axis]*photo.size[axis]/(1440,1080)[axis] for point in points for axis in (0,1)]
    sw,sh = w-2*pad,h-2*pad
    tile = photo.transform((sw,sh),Image.Transform.QUAD,coords,Image.Resampling.BICUBIC)
    if key in finial.CROPS:
        tile,rough,normal=finial.finish(key,tile,photos)
    elif key=='lanternSilk':
        tile,rough,normal=silk.brocade((sw,sh),photos)
    elif key in PATCHES:
        tile,rough,normal=gate_finish(key,(sw,sh),photos)
    elif key.startswith(('seat','vermilion')):
        idx=int(key[-1])
        board=key.startswith('seat')
        if board:
            wood=tile
            paint=photos['front'].crop([(1214,2315,1427,2328),(2517,2305,2732,2319)][idx])
        else:
            wood=photos['wood'].crop((idx*900,0,idx*900+835,4096)).transpose(Image.Transpose.TRANSPOSE)
            paint=tile
        def detail(im,radius):
            tone=ImageOps.grayscale(im.resize((sw,sh),Image.Resampling.LANCZOS))
            relief=ImageChops.subtract(tone,tone.filter(ImageFilter.GaussianBlur(radius)),offset=128)
            return ImageOps.autocontrast(relief,cutoff=.8)
        # Preserve local abrasion while suppressing large baked highlights.
        grain=detail(wood,4)
        film=detail(paint,7)
        pigment=Image.blend(grain,film,.26 if board else .45)
        tile=ImageOps.colorize(pigment,'#682b21' if board else '#7e3325',
                               '#c56b4e' if board else '#c65e43')
        if board:
            # Very soft polish on the shoulders of the rounded seat edge.
            wear=Image.new('L',(1,sh))
            wear.putdata([round(32*max(0,1-abs(abs(j/(sh-1)-.5)-.17)*18)) for j in range(sh)])
            tile=Image.composite(Image.new('RGB',tile.size,'#dc9b67'),tile,wear.resize(tile.size))
    elif key.startswith('course') or key in ('quay','tide','chisel','nosing'):
        tone=ImageOps.autocontrast(ImageOps.grayscale(tile),cutoff=1)
        colors={'quay':('#635044','#ab9278'),'tide':('#584839','#ae9974'),
                'chisel':('#776653','#c3b5a2'),'nosing':('#817360','#c9bca7')}
        dark,light=colors.get(key,('#75624f','#baa78e'))
        tile=ImageOps.colorize(tone,dark,light)
    elif key=='shoe' or key=='lattice':
        pass
    elif source=='paving':
        # Preserve the natural veins and edge wear, lift the cast of the
        # darker slabs, and retain subtle warm/cool differences in a course.
        lum=ImageOps.grayscale(tile)
        grain=ImageChops.subtract(lum,lum.filter(ImageFilter.GaussianBlur(2)),offset=128)
        tone=ImageOps.autocontrast(lum,cutoff=.6)
        delta=(5,1,-3,-8,3,-1)[int(key[-1])]
        tone=tone.point(lambda v:max(0,min(255,v+delta*3)))
        base=ImageOps.colorize(tone,'#75716d','#b6b0a7')
        tile=ImageChops.add(base,Image.merge('RGB',(grain,)*3),offset=-128)
    elif key in ('riser','arris','bed','cheek'):
        # Keep tooling legible without stretching the deep shadows of the
        # photographed joints across the entire foundation.
        tone=ImageOps.grayscale(tile)
        scan=photos['paving'].crop((500,360,1530,720)).resize((sw,sh),Image.Resampling.LANCZOS)
        lum=ImageOps.grayscale(scan)
        pore=ImageChops.subtract(lum,lum.filter(ImageFilter.GaussianBlur(2)),offset=128)
        dark,light=('#6a6055','#a39785') if key=='bed' else ('#706256','#d4c6b3')
        base=ImageOps.colorize(tone,dark,light)
        tile=ImageChops.add(base,Image.merge('RGB',(pore,)*3),offset=-128)
    elif key=='piercedLeaf':
        # The holes are cut in the mesh. Suppress patches of sky, red
        # timber and distant walls visible through the reference carving.
        lum=ImageOps.grayscale(tile)
        edge=ImageChops.subtract(lum,lum.filter(ImageFilter.GaussianBlur(6)),offset=128)
        # Shade the lip at the actual reveal, so the rim never covers the
        # openwork. Oversample and filter to keep oblique edges stable.
        mask=Image.new('L',(sw*4,sh*4))
        draw=ImageDraw.Draw(mask)
        for loop in [OUTLINE]+OPENINGS:
            draw.polygon([(round(x*(sw*4-1)/153),round(y*(sh*4-1)/51)) for x,y in loop],
                         fill=255 if loop is OUTLINE else 0)
        broad=mask.filter(ImageFilter.GaussianBlur(15))
        lip=ImageChops.subtract(mask,broad).resize(tile.size,Image.Resampling.LANCZOS)
        tone=ImageChops.subtract(Image.blend(lum,edge,.68),lip,scale=1,offset=16)
        tile=ImageOps.colorize(tone,'#59280e','#f5c784')
        tile=tile.filter(ImageFilter.UnsharpMask(radius=1.5,percent=90,threshold=3))
    elif key in ('squareTie','armCloud','lotusBlock'):
        tile=ImageEnhance.Color(tile).enhance(.87)
        tile=ImageEnhance.Brightness(tile).enhance(.94 if key=='squareTie' else 1.14)
        tile=tile.filter(ImageFilter.UnsharpMask(radius=1.4,percent=73,threshold=4))
    elif key=='collar':
        # Neutralize sunlight across the curved source, retain the blue-green
        # middle field, gilt lines and two rows of beads.
        tone=ImageOps.grayscale(tile)
        shade=tone.resize((sw,1),Image.Resampling.BOX).filter(ImageFilter.GaussianBlur(26))
        residual=shade.resize(tile.size).point(lambda v: max(0,min(255,round(128+.82*(v-104)))))
        tile=ImageChops.subtract(tile,Image.merge('RGB',(residual,)*3),offset=128)
        tile=ImageEnhance.Brightness(tile).enhance(1.18)
    elif key.startswith('lacquer'):
        tone=ImageOps.grayscale(tile)
        relief=ImageChops.subtract(tone,tone.filter(ImageFilter.GaussianBlur(9)),offset=128)
        tile=ImageOps.colorize(ImageOps.autocontrast(relief,cutoff=1),'#8e3a29','#b5583e')
    elif key in ('rafter','rafterCloud','eaveFlower'):
        tile=rafter_face(tile,key,photos['wood'].crop((1572,1150,1932,1510)))
    elif key in ('lotusEnd','curledEnd','drip','stampedClay','ashClay','smokedClay','turtle'):
        # The underside is in deep shadow. Remove the strong orange cast on
        # fired clay and retain the contrast of the incised flower.
        tone=ImageOps.autocontrast(ImageOps.grayscale(tile),cutoff=1)
        if key.endswith('Clay'):
            # Suppress the original raking light. Keep chips, ash stains
            # and a narrow contact shadow where the next sleeve overlaps.
            local=ImageChops.subtract(tone,tone.filter(ImageFilter.GaussianBlur(sw*.22)),offset=128)
            shade=ImageOps.autocontrast(local,cutoff=1)
            palette={'stampedClay':('#494542','#aaa190'),'ashClay':('#534c42','#b4a991'),
                     'smokedClay':('#403e3b','#9a978d')}
            # Separate the small firing marks from the broad shadows of
            # several real sleeves visible in each narrow photo strip.
            pores=ImageChops.subtract(tone,tone.filter(ImageFilter.GaussianBlur(sw*.047)),offset=128)
            flecks=ImageOps.autocontrast(pores,cutoff=1)
            shade=Image.blend(Image.blend(shade,flecks,.60),Image.new('L',tone.size,119),.36)
            tile=ImageOps.colorize(shade,*palette[key])
            ao=Image.new('L',(1,sh))
            ao.putdata([round(255-88*max(0,1-j/(sh*.21))**2) for j in range(sh)])
            tile=ImageChops.multiply(tile,ao.resize(tile.size).convert('RGB'))
        elif key in ('lotusEnd','curledEnd'):
            tile=rosette(tile,key=='curledEnd')
        elif key=='drip':
            tile=ImageOps.colorize(tone,'#3a3028','#c2ae8e')
        elif key=='turtle':
            # Preserve local patina under the physical carvings while
            # attenuating the larger shadows in the photographic relief.
            fine=ImageChops.subtract(tone,tone.filter(ImageFilter.GaussianBlur(4)),offset=128)
            tile=ImageOps.colorize(Image.blend(tone,fine,.73),'#45382b','#9c876c')
        if key in ('lotusEnd','drip','stampedClay','ashClay','smokedClay','curledEnd'):
            # The stamps occupy only a few dozen source pixels. Transfer
            # just the fine porous grain, not the colour of the stone.
            x0=620+('lotusEnd','drip','stampedClay','ashClay','smokedClay','curledEnd').index(key)*320
            scan=photos['paving'].crop((x0,372,x0+sw*2,372+sh*2))
            lum=ImageOps.grayscale(scan.resize((sw,sh),Image.Resampling.LANCZOS))
            pore=ImageChops.subtract(lum,lum.filter(ImageFilter.GaussianBlur(1.7)),offset=128)
            pore=ImageOps.autocontrast(pore,cutoff=.6).point(lambda v:111+v*.13)
            if key in ('lotusEnd','curledEnd','drip'):
                pore=Image.blend(pore,Image.new('L',pore.size,128),.42 if key=='drip' else .63)
            tile=ImageChops.add(tile,Image.merge('RGB',(pore,)*3),offset=-128)
        tile=tile.filter(ImageFilter.UnsharpMask(radius=1.5,percent=80,threshold=3))
    elif key in ('squareBand','cloudBand','paleTie','hallTie','paintedArm','postFinish'):
        tile=ImageEnhance.Brightness(tile).enhance(1.33 if key=='cloudBand' else 1.26 if key=='squareBand' else 1.02)
        tile=ImageEnhance.Color(tile).enhance(.83)
    elif source=='gate':
        # Lift the shadow on the left of the tablet without flattening
        # the highlights along the gold strokes.
        if key=='tablet':
            mask=Image.new('L',tile.size)
            mask.putdata([round(max(0,min(1,(.38-x/sw)*9)) * 174)
                          for y in range(sh) for x in range(sw)])
            tile=Image.composite(ImageEnhance.Brightness(tile).enhance(1.55),tile,mask)
        tile=ImageEnhance.Brightness(tile).enhance(1.18 if key!='stoneBand' else 1.08)
        tile=tile.filter(ImageFilter.UnsharpMask(radius=1.2,percent=65,threshold=4))
    else:
        tile = ImageEnhance.Color(tile).enhance(.79)
        tile = ImageEnhance.Contrast(tile).enhance(.93)
    if key in PAINT_CROPS:
        tile,rough,normal=painted_surface(key,tile,photos)
    elif key in CLAY_CROPS:
        tile,rough,normal=fired_surface(key,tile,photos)
    elif key in BLOCKS:
        tile,rough,normal=waterline_finish(key,tile,photos)
    elif key in CROPS:
        tile,rough,normal=finish(key,tile,photos)
    elif key=='lattice':
        tile,rough,normal=rail_finish(tile,photos)
    elif source=='paving':
        tile,rough,normal=stone_finish(key,tile,photos,coords)
    if key in GRAIN:
        layer=(tile,rough,normal) if key.startswith('vermilion') else None
        tile,rough,normal=timber(key,tile,photos,layer)
    if key in window.CROPS or key in window.PANELS:
        tile,rough,normal=window.finish(key,tile,photos)
    if key in finial.CROPS or key in window.CROPS or key in window.PANELS or key=='lanternSilk' or key in GRAIN or key in PAINT_CROPS or key in CLAY_CROPS or key in PATCHES or key in CROPS or key=='lattice' or source=='paving' or key in BLOCKS:
        rough_atlas.paste(border(rough,pad),(x,y))
        normal_atlas.paste(border(normal,pad),(x,y))
    if key.startswith(('vermilion','lacquer')):
        # Same lacquer at the join. Blend the two scales of scanned wear
        # over the last few centimetres instead of a hard colour boundary.
        foot=key.startswith('lacquer')
        ramp=Image.new('L',(1,sh) if foot else (sw,1))
        size=sh if foot else sw
        ramp.putdata([round(255*min(1,(j if foot else size-1-j)/(7 if foot else 12))) for j in range(size)])
        tile=Image.composite(tile,Image.new('RGB',tile.size,'#a04833'),ramp.resize(tile.size))
    padded = Image.new('RGB',(w,h))
    padded.paste(tile,(pad,pad))
    padded.paste(tile.crop((0,0,1,sh)).resize((pad,sh)),(0,pad))
    padded.paste(tile.crop((sw-1,0,sw,sh)).resize((pad,sh)),(w-pad,pad))
    padded.paste(padded.crop((0,pad,w,pad+1)).resize((w,pad)),(0,0))
    padded.paste(padded.crop((0,h-pad-1,w,h-pad)).resize((w,pad)),(0,h-pad))
    atlas.paste(padded,(x,y))
    bounds[key] = [(x+pad+.5)/atlas.width,1-(y+h-pad-.5)/atlas.height,
                   (sw-1)/atlas.width,(sh-1)/atlas.height]
out=ROOT/'build/blender-finial'
out.mkdir(parents=True,exist_ok=True)
atlas.save(out/'shuixinColour.webp',quality=93,method=6)
normal_atlas.save(out/'shuixinNormal.png')
rough_atlas.save(out/'shuixinRoughness.png')
atlas.putalpha(rough_atlas)
atlas.save(ROOT/'src/buildings/shuixinPhoto.webp',quality=93,method=6)
(ROOT/'src/buildings/shuixinPhotoRegions.json').write_text(json.dumps(bounds,indent=2)+'\n')
provenance = {
    'author':'H2v5o68z / Rob Tuytel / Dimitrios Savva / Amal Kumar / Jenelle van Heerden / Rico Cilliers / colormass / Dario Barresi / ambientCG','license':'CC0 1.0','referenceSize':[1440,1080],
    'sources':{key:{'url':url,'author':'Dimitrios Savva' if key in finial.SCANS else 'ambientCG' if key.startswith(window.PAPER) else 'Dimitrios Savva / Rico Cilliers / Dario Barresi' if key.startswith(window.WOOD) else 'colormass / Rico Cilliers' if key in silk.MAPS else 'Jenelle van Heerden / Rico Cilliers' if key in CHERRY else 'Amal Kumar' if key.startswith('rusty_metal_04') else 'Dimitrios Savva / Rob Tuytel' if key in wear_maps else 'Rob Tuytel' if key in PAINT_MAPS or key in ROOF_MAPS or key in SCANS or key in STONE_MAPS or key in wall_maps or key in ('grain','paving','wood') else 'H2v5o68z','uprightSize':photos[key].size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
               for key,(path,url) in files.items()},
    'lacquerPBR':{'asset':'wood_peeling_paint_weathered','maps':list(wear_maps),
        'sourceCrops':CROPS,'rotated90':['lacquerFoot','lacquerWorn'],
        'webAlpha':'linear roughness, opaque material','cracks':'procedural, photo-guided'},
    'stonePBR':{'maps':list(STONE_MAPS),'asset':'large_grey_tiles',
        'regions':['flag'+str(i) for i in range(6)]+['shoe'],
        'padPigment':['front',PAD],'latticePigment':['front',RAIL]},
    'wallPBR':{'maps':list(wall_maps),'asset':'large_sandstone_blocks_01',
        'cropProofSize':[590,590],'blocks':BLOCKS,'mossyRockCrop':MOSS,
        'waterline':'Estimated irregular damp film on first course, front and reveals'},
    'gatePBR':{'maps':list(SCANS),'patches':PATCHES,'rotated90':['stopBoard']},
    'finialPBR':{'maps':list(finial.SCANS),'asset':finial.ASSET,'crops':finial.CROPS,
        'method':'Colour variation from Shuixin 7. Fine surface grain only from sandstone. Material identification, hidden sides and wiring are estimates.'},
    'windowPBR':{'maps':list(window.MAPS),'crops':window.CROPS,'paintings':window.PANELS,
        'method':'Paper and wood are visual estimates. Contact shading follows the grille. Paintings from Shuixin 7 and 6 respectively.'},
    'silkPBR':{'maps':list(silk.MAPS),'asset':silk.ASSET,'crop':silk.CROP,
        'method':'Scanned damask. Gilt border, dye, lantern fittings and tassels are artistic interpretations.'},
    'timberPBR':{'maps':list(CHERRY),'asset':'lacquered_cherry_wood','crops':GRAIN,
        'method':'Timber grain only. Pigments estimated from Shuixin 6 and 7. Reconstructed collar scrolls and bead rows.'},
    'paintPBR':{'maps':list(PAINT_MAPS),'asset':'blue_painted_planks','crops':PAINT_CROPS,
        'method':'Single-board grain only. Painted scroll and fillet relief estimated from Shuixin 6 and 7.'},
    'roofPBR':{'maps':list(ROOF_MAPS),'asset':'grey_roof_tiles','proofSize':[680,680],
        'crops':CLAY_CROPS,'press':'Estimated relief from the Shuixin 6 photographs'},
    'detailSource':'grain',
    'eaveDetail':{'grain':'wood','grainCrop':[1572,1150,1932,1510],
        'reconstructed':['rafter','rafterCloud','eaveFlower','lotusEnd','curledEnd'],
        'method':'Photo-guided reconstruction of worn motifs. Colours and missing lines are estimates.'},
    'clayDetail':{'source':'paving','grainOnly':True,'crops':{
        key:[620+i*320,372,620+i*320+2*(regions[key][2][2]-2*pad),372+2*(regions[key][2][3]-2*pad)]
        for i,key in enumerate(('lotusEnd','drip','stampedClay','ashClay','smokedClay','curledEnd'))}},
    'woodDetail':{'source':'wood','postCrops':[[i*900,0,i*900+835,4096] for i in range(4)],
                  'seatFinishSource':'front','seatFinishCrops':[[1214,2315,1427,2328],[2517,2305,2732,2319]]},
    'regions':{key:{'source':source,'quad':points,'atlasPixels':pixels}
               for key,(source,points,pixels) in regions.items()},
}
(ROOT/'docs/v448/shuixin-photo-provenance.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2)+'\n')
