from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
import os
out=Path(os.environ.get('CHENGDE_OUT','../outputs'))
out.mkdir(parents=True,exist_ok=True)
root=Path('/System/Library/Fonts/Supplemental')
def font(size,f='Songti.ttc'):
 return ImageFont.truetype(str(root/f),size)
def line(d,p,s,ft,fill,anchor='ls'):d.text(p,s,font=ft,anchor=anchor,fill=fill)
W=2048;pad=56;gap=14
cw=(W-pad*2-gap)//2;ch=474
H=4*ch+3*gap+174+141
ink='#10252a';paper='#fff9e9';gold='#f4d29d'
canvas=Image.new('RGB',(W,H),ink)
draw=ImageDraw.Draw(canvas)
line(draw,(57,115),'承德',font(83),paper)
draw.rounded_rectangle((242,47,281,119),4,fill='#b5402b')
for j,c in enumerate('热河'):line(draw,(247,78+j*33),c,font(30),paper)
draw.line((318,53,318,113),fill='#ffffff',width=1)
line(draw,(356,80),'山 城 行 旅',font(36),paper)
line(draw,(358,115),'C H E N G D E     /     3 D    A T L A S',font(16,'Arial.ttf'),gold)
line(draw,(W-pad,107),'穿行山城街巷     /     泛舟山庄湖区     /     寻访山庄与外八庙',font(28),paper,'rs')
names=[('test%05d'%(100*i+40),c,e) for i,c,e in [
 (107,'双桥晚晴','SHUANGQIAO'),(100,'红台环飞','ABOVE THE TERRACES'),
 (106,'楼间穿行','BETWEEN THE ROOFS'),(6,'南营子大街','NANYINGZI STREET'),
 (98,'山庄泛舟','ON THE LAKE'),(94,'普宁寺前院','PUNING COURT'),
 (47,'磬锤峰','QINGCHUI PEAK'),(111,'山庄冬雪','WINTER RESORT')]]
# Include the driving shot when present, with a gallery-only fallback.
if Path('frames/f01020.jpg').exists(): names[3]=('f01020',*names[3][1:])

for j,(f,cn,en) in enumerate(names):
 photo=ImageOps.fit(Image.open('frames/'+f+'.jpg').convert('RGB'),(cw,ch),method=Image.Resampling.LANCZOS)
 overlay=Image.new('RGBA',photo.size);d=ImageDraw.Draw(overlay)
 for y in range(169):
  d.line((0,ch-169+y,cw,ch-169+y),fill=(4,19,23,round(200*(y/169)**1.5)))
 photo.paste(overlay,mask=overlay)
 d=ImageDraw.Draw(photo)
 line(d,(30,ch-54),cn,font(42),paper)
 line(d,(31,ch-24),en,font(17,'Arial.ttf'),gold)
 line(d,(cw-32,ch-32),str(j+1).zfill(2),font(28,'Georgia Italic.ttf'),gold,'rs')
 canvas.paste(photo,(pad+(j%2)*(cw+gap),174+(j//2)*(ch+gap)))
line(draw,(pad,H-92),'三维场景渲染   ·   建筑高度、地标细节、街景及植被为示意',font(23),paper)
line(draw,(W-pad,H-92),'Three.js     /     V148',font(22,'Arial.ttf'),gold,'rs')
line(draw,(pad,H-56),'© OpenStreetMap contributors   ·   OpenFreeMap   ·   Overture Maps   ·   Mapzen / AWS   ·   ESA WorldCover   ·   JRC GHSL   ·   Qian Shi et al. (2023)   ·   Contains modified Copernicus Sentinel data 2025',font(17,'Arial.ttf'),'#b7c8c4')
line(draw,(pad,H-28),'Copernicus DEM GLO-30   ·   © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.',font(17,'Arial.ttf'),'#b7c8c4')
canvas.save(out/'承德漫游预览_V148.jpg',quality=94,subsampling=0)
canvas.resize((1024,H//2)).save('poster-check.jpg',quality=91)
