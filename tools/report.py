"""Store an immutable copy of the six 720p captures, then build the offline comparison."""
import base64, json, os, shutil, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
os.chdir(root)
out=Path(os.environ.get('CHENGDE_OUT','dist'))
out.mkdir(parents=True,exist_ok=True)
archive=Path('docs/measurements')
stages={148:'原始版本',168:'后台解压与市域延迟加载',188:'街区立面、屋顶与山水地标',208:'人行铺装、设施碰撞与驾驶',228:'几何复用、天气与自动画质',248:'三种入口、手账与自选路线'}
names={44:'水岸听荷',47:'丹霞石柱',41:'南营子街边',28:'火神庙街区',45:'宫苑石阶',46:'金顶梵影',88:'南营子跟车 · 电影镜头',6:'南营子大街',7:'承德大桥',22:'武烈河游船',52:'河西人家',53:'街角商厦',54:'山脊晚照',55:'河滩暮色',56:'宫灯初上',57:'城南屋宇',51:'雨夜南营子',0:'武烈河'}
def load(name):return json.loads((archive/name).read_text())
if '--archive' in sys.argv:
 archive.mkdir(parents=True,exist_ok=True)
 for version in stages:
  folder=Path(f'build/v{version}-1280')
  data=folder/'metrics.json'
  if version==148:folder=Path('build/frames');data=Path('build/v148.json')
  shutil.copy(data,archive/f'v{version}.json')
  for i in names:
   name=f'v{version}_{i}.jpg'
   shutil.copy(folder/name,archive/name)
 shutil.copy('build/v248-1920/metrics.json',archive/'1080p.json')
 if Path('build/paired').exists():shutil.copytree('build/paired',archive/'paired',dirs_exist_ok=True)
 for name in ['release-e2e','local-e2e','startup']:
  shutil.copy(f'build/{name}.json',archive)
points=[dict(i=k,name=v) for k,v in names.items()]
historyData=[]
for version,task in stages.items():
 data=load(f'v{version}.json')['data']
 assert [r['i'] for r in data]==list(names)
 pictures={}
 for k in names:
  raw=(archive/f'v{version}_{k}.jpg').read_bytes()
  assert raw.startswith(b'\xff\xd8') and raw.endswith(b'\xff\xd9')
  pictures[k]='data:image/jpeg;base64,'+base64.b64encode(raw).decode()
 historyData.append(dict(v=version,task=task,pics=pictures,data=data))
paired=[]
for path in sorted((archive/'paired').glob('*.json')):
 width,sequence,v=path.stem.split('-')
 data=json.loads(path.read_text())
 assert str(data['w'])==width and data['tier']==1
 paired.append(dict(w=int(width),v=v.upper(),counts=[r['fps'] for r in data['data']]))
payload=dict(paired=paired,historyData=historyData,hd=load('1080p.json'),times=load('startup.json'),points=points)
html=Path('tools/report.html').read_text().replace('__REPORT__',json.dumps(payload,ensure_ascii=False,separators=(',',':')))
(out/'承德五阶段对照与性能_V248.html').write_text(html)
print('Comparison',len(historyData)*len(names),'frames')
