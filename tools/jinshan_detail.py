from pathlib import Path
from PIL import Image,ImageOps
import hashlib,json,sys
from yanyu_eaves_atlas import add_eaves
# Crop points use the upright 500 x 667 reference coordinate system. A full
# resolution original is EXIF-oriented and scaled into the same coordinates.
source=Path(sys.argv[1] if len(sys.argv)>1 else 'build/portico/jin2-original.jpg')
image=ImageOps.exif_transpose(Image.open(source)).convert('RGB')
# Pillow QUAD uses top-left, bottom-left, bottom-right, top-right.
# Full visible plaques and painted panels, rectified from H2v5o68z, CC0.
regions=[
 [(194,402),(193,423),(313,418),(313,398)],
 [(193,231),(192,251),(302,246),(302,226)],
 [(196,114),(196,134),(296,130),(296,110)],
 [(144,380),(143,397),(352,391),(350,374)],
 [(228,516),(228,562),(252,562),(253,516)],
 [(165,214),(165,225),(326,217),(325,205)],
 [(180,104),(180,114),(311,104),(309,94)]
]
atlas=Image.new('RGB',(1024,1024),'#4d3b31')
for i,points in enumerate(regions):
 scaled=[v*image.size[axis]/(500 if axis==0 else 667) for pair in points for axis,v in enumerate(pair)]
 panel=image.transform((240,240),Image.Transform.QUAD,scaled,Image.Resampling.BICUBIC)
 # Mirror padding protects every panel's independent mip chain.
 padded=Image.new('RGB',(256,256));padded.paste(panel,(8,8))
 padded.paste(panel.crop((0,0,1,240)).resize((8,240)),(0,8))
 padded.paste(panel.crop((239,0,240,240)).resize((8,240)),(248,8))
 padded.paste(padded.crop((0,8,256,9)).resize((256,8)),(0,0))
 padded.paste(padded.crop((0,247,256,248)).resize((256,8)),(0,248))
 atlas.paste(padded,((i%4)*256,(i//4)*256))
yanyu=add_eaves(atlas,Path(sys.argv[2] if len(sys.argv)>2 else 'build/blender-beilang/reference/避暑山庄烟雨楼_3.jpg'),
                Path(sys.argv[3] if len(sys.argv)>3 else 'build/blender-lianzhen/reference/避暑山庄烟雨楼_6.jpg'))
target=Path('src/buildings/jinshan.webp')
atlas.save(target,quality=88,method=6)
Path('docs/v448/jinshan-detail-provenance.json').write_text(json.dumps({
 'source':'https://commons.wikimedia.org/wiki/File:Golden_Hill_Isle_2.jpg',
 'author':'H2v5o68z','license':'CC0 1.0','sha256':hashlib.sha256(source.read_bytes()).hexdigest(),
 'uprightSourceSize':image.size,'referenceCoordinates':[500,667],
 'regions':regions,'yanyu':yanyu,'output':str(target)
},indent=2))
print(target,target.stat().st_size)
