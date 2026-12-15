from pathlib import Path
import subprocess,imageio_ffmpeg as ff
from PIL import Image
import os
v=Path(os.environ.get('CHENGDE_OUT','media'))/'承德山城行旅_V148_4K.mp4'
if not v.is_file() and not os.environ.get("CHENGDE_OUT"):
 v=Path("../outputs")/v.name
exe=ff.get_ffmpeg_exe()
op=subprocess.run([exe,'-hide_banner','-i',str(v),'-filter:v','scale=128:72:flags=fast_bilinear,crop=128:46:0:2,blackframe=amount=99:threshold=22','-filter:a','volumedetect','-progress','pipe:1','-nostats','-f','null','-'],capture_output=True,text=True,check=True)
print(*[p.strip()[:180] for p in op.stderr.splitlines() if any(k in p for k in ['Duration:', 'Audio:', 'Video:','max_volume','mean_volume'])],sep='\n')
assert 'frame=7200' in op.stdout and '3840x2160' in op.stderr and '24 fps' in op.stderr and '00:05:00.00' in op.stderr
assert 'Audio: aac' in op.stderr and 'Video: h264' in op.stderr
black=[line for line in op.stderr.splitlines() if 'pblack:' in line]
assert not black,black[:12]
print('Zero blank frames in the full decode')
print('decoded',op.stdout.split('frame=')[-1][:165])
s=Image.new('RGB',(1280,2700))
for i in range(60):
 t='tmp-film.jpg'
 subprocess.run([exe,'-v','error','-ss',str(5*i+(2 if i!=59 else 3.1)),'-i',str(v),'-frames:v','1','-vf','scale=640:360','-q:v','2','-y',t],check=True)
 s.paste(Image.open(t).resize((320,180)),(320*(i%4),180*(i//4)))
s.save('filmstrip148.jpg',quality=95)
if os.environ.get('VIDEO_DEST'):v.rename(Path(os.environ['VIDEO_DEST'])/v.name)
