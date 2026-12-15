from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,subprocess,imageio_ffmpeg,os
from pathlib import Path
sr=24; width,height=3840,2160; fpath=Path(os.environ.get('CHENGDE_OUT','../outputs'));fpath.mkdir(exist_ok=True,parents=True)
def font(n,i=0):
 return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+('Songti.ttc' if i==0 else 'Arial.ttf' if i==1 else 'Arial Unicode.ttf'),n)
def track(draw,x,y,string,size,spacing,col,i=0):
 f=font(size,i)
 for c in string:
  draw.text((round(x),y),c,font=f,fill=col,anchor='ls');x+=f.getlength(c)+spacing
w=(255,252,238,255);gold=(246,205,139,255)
names='山河初醒 武烈河 城南屋宇 南站列车 南城立交 街角商厦 河西人家 武烈河游船 南营子大街 沿街漫步 火神庙街区 丽正门 穿过丽正门 宫苑石阶 水岸听荷 秋水回廊 避暑山庄 普宁金阁 普陀宗乘之庙 金顶梵影 山脊晚照 磬锤峰 须弥金瓦 普乐圆亭 舍利塔刹 雨后河湾 山城穿行 沿街 跟车 过街 宫墙 丽正门 入庄 金山亭 雪落山庄 桥下流光 灯市茶香 归途候车 山庄东门 宫墙深处 湖畔清音 夹岸行舟 塔前秋意 安远庙 普宁前院 金瓦流光 红山环绕 云过石峰 贴水穿行 两岸之间 高新河谷 南站晨曦 楼间穿行 双桥晚晴 山庄四季 夏 秋 冬 万家灯火 山河入夜'.split()
eng='CHENGDE VALLEY|WULIE RIVER|SOUTHERN DISTRICT|CHENGDE SOUTH|SOUTHERN INTERCHANGE|COMMERCIAL QUARTER|WEST BANK HOMES|RIVER CRUISE|NANYINGZI STREET|ON FOOT|HUOSHENMIAO|LIZHENG GATE|THROUGH LIZHENG GATE|PALACE FORECOURT|LOTUS GARDEN|AUTUMN GALLERY|MOUNTAIN RESORT|PUNING TEMPLE|PUTUO ZONGCHENG TEMPLE|GILDED ROOFS|EVENING RIDGES|QINGCHUI PEAK|XUMI FUSHOU TEMPLE|PULE TEMPLE|YONGYOU PAGODA|AFTER RAIN|FROM STREET TO GARDEN|STREET|DRIVE|CROSSING|WALL|GATE|RESORT|JINSHAN|WINTER PALACE|CHENGDE BRIDGE|TEA AT DUSK|THE BUS STOP|DEHUI GATE|PALACE COURTS|LAKESIDE HALL|ON THE LAKE|AUTUMN PAGODA|ANYUAN TEMPLE|PUNING COURT|GLAZED EAVES|ABOVE THE TERRACES|THE STONE PILLAR|WATERLINE|RIVER BANKS|SOUTH VALLEY|FIRST TRAIN|BETWEEN THE ROOFS|SHUANGQIAO|FOUR SEASONS|SUMMER|AUTUMN|WINTER|LIGHTS OF CHENGDE|NIGHTFALL'.split('|')
assert len(names)==len(eng)==60
def title(i):
 lay=Image.new('RGBA',(1100,310))
 d=ImageDraw.Draw(lay)
 for j in range(310):
  d.line((0,j,1099,j),fill=(12,25,32,int(166*(j/310)**1.39)))
 lay.putalpha(Image.fromarray((np.asarray(lay.getchannel('A'))*np.clip((1099-np.arange(1100))/600,0,1)).astype(np.uint8)))
 lines=Image.new('RGBA',lay.size);d=ImageDraw.Draw(lines)
 if i==0:
  track(d,87,190,'承德',102,16,w);d.rounded_rectangle((337,103,381,192),radius=5,fill=(157,47,31))
  for j,c in enumerate('热河'):track(d,341,141+39*j,c,36,0,w)
  track(d,93,240,'CHENGDE     /     山城行旅      ·     '+names[0],24,4,gold,2)
 else:
  track(d,90,194,names[i],69,7,w)
  d.line((94,230,142,230),fill=gold,width=2)
  track(d,161,239,eng[i],22,4,gold,1)
 shadow=Image.new('RGBA',lay.size,(9,22,23));shadow.putalpha(lines.getchannel('A').filter(ImageFilter.GaussianBlur(6)))
 lay.alpha_composite(shadow,(2,3));lay.alpha_composite(lines)
 return lay
def credit():
 layer=Image.new('RGBA',(1900,155))
 d=ImageDraw.Draw(layer)
 d.text((1844,59),'三维示意    /    建筑高度为估算，地标和街景为艺术化建模',font=font(22,2),fill=w,anchor='rs',stroke_width=1,stroke_fill='#152437')
 d.text((1844,94),'© OpenStreetMap contributors  ·  OpenFreeMap  ·  Overture Maps Foundation  ·  Mapzen / AWS  ·  ESA WorldCover 2021 / ESA  ·  Copernicus DEM GLO-30',font=font(20,1),fill=w,anchor='rs',stroke_width=1,stroke_fill='#152437')
 d.text((1844,128),'Contains modified Copernicus Sentinel data 2025  ·  European Commission, JRC / GHSL R2023A  ·  Qian Shi et al. (2023)',font=font(19,1),fill=w,anchor='rs',stroke_width=1,stroke_fill='#152437')
 return layer
import time
titles=[title(i).resize((2200,620),Image.Resampling.LANCZOS) for i in range(60)];end=credit().resize((3800,310),Image.Resampling.LANCZOS)
f=imageio_ffmpeg.get_ffmpeg_exe()
import shutil
parts=Path('media/parts148');parts.mkdir(exist_ok=True,parents=True)
def space():
 while shutil.disk_usage('.').free<145*1024**2:
  print('Waiting for disk space',flush=True);time.sleep(5)
def encoder(part):
 return subprocess.Popen([f,'-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size','3840x2160','-framerate','24','-i','-','-an','-c:v','libx264','-preset','veryfast','-b:v','15000k','-maxrate','27000k','-bufsize','34000k','-threads','5','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','120',str(part)],stdin=subprocess.PIPE)
def fade(x):
 t=max(0,min(1,x));return t*t*(3-2*t)
def over(im,lay,p,dt):
 if dt<=0:return
 mask=lay.getchannel('A').point(lambda a:round(a*dt))
 im.paste(lay,p,mask)
def frame(n):
 p=Path('frames/f%05d.jpg'%n)
 for tick in range(18000):
  if p.exists():
   try:
    im=Image.open(p);im.load()
    assert im.size==(3840,2160)
    extrema=im.resize((96,54),Image.Resampling.NEAREST).getextrema()
    assert any(hi-lo>3 for lo,hi in extrema),f'Blank input at frame {n}'
    return im
   except OSError:pass
  time.sleep(.075)
 raise ValueError(f'Missing frame {n}')
for n in range(7200):
 part=parts/('part%02d.mp4'%(n//240))
 if part.is_file():continue
 if n%24==0:space()
 if n%240==0:
  temp=part.with_suffix('.tmp.mp4')
  vp=encoder(temp)

 i,j=divmod(n,120);im=frame(n)
 
 # Short overlapping dissolves at the cut, without a black flash
 if j>=113 and i<59 and i not in (0,1,18,*range(26,33),54,55,56):im=Image.blend(im,frame((i+1)*120),fade((j-112)/8))
 a=fade((j-4)/14)*fade(((92 if i!=59 else 51)-j)/16)
 if i not in (1,2,19,*range(27,34),55,56,57):over(im,titles[i],(0,1540+round(18*(1-a))),a)
 if n>=7131:over(im,end,(0,1840),fade((n-7131)/14))
 b=fade(n/15)*fade((7199-n)/19)
 if b<1:im=Image.blend(Image.new('RGB',im.size,'#0d1d23'),im,b)
 if j==60:im.resize((960,540)).save('film%02d.jpg'%i,quality=94)
 vp.stdin.write(im.tobytes())
 if os.environ.get('CHENGDE_PRUNE')=='1' and n>=8 and n-8!=1020:Path('frames/f%05d.jpg'%(n-8)).unlink(missing_ok=True)
 if n%48==0:print(n,flush=True)
 if n%240==239:
  vp.stdin.close()
  assert vp.wait()==0
  temp.replace(part)
manifest=parts/'join.txt'
chunks=[parts/('part%02d.mp4'%i) for i in range(30)]
manifest.write_text(''.join("file '"+p.name+"'\n" for p in chunks))
while shutil.disk_usage('.').free<sum(p.stat().st_size for p in chunks)+95*1024**2:
 print('Waiting to combine segments',flush=True);time.sleep(5)
subprocess.run([f,'-loglevel','error','-y','-f','concat','-safe','0','-i',str(manifest),'-i','score.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=承德 · 山城行旅','-metadata','comment=© OpenStreetMap contributors (ODbL), OpenFreeMap, Overture Maps Foundation, Mapzen / AWS Terrain Tiles, ESA WorldCover 2021 / ESA. Contains modified Copernicus Sentinel data 2025. European Commission JRC GHSL R2023A. Copernicus DEM GLO-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. Stylized 3D reconstruction.',str(fpath/'承德山城行旅_V148_4K.mp4')],check=True)
print('Joined all 30 segments',flush=True)
