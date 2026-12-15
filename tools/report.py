"""Store an immutable copy of the six 720p captures, then build the offline comparison."""
import base64, json, os, shutil, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
os.chdir(root)
out=Path(os.environ.get('CHENGDE_OUT','dist'))
out.mkdir(parents=True,exist_ok=True)
archive=Path('docs/v448')
prior=Path('docs/v348')
stages={348:'双语导览、行程、相册和展映',368:'通行检测、步行绕行和模式预览',388:'地形压缩、分帧装配和帧间隔监测',408:'宫苑、店铺、阳台、站前和河岸',428:'车站与行人联动、秋叶、蓝调和环境声',448:'步行行程、轨迹、续播和相册备份'}
names={44:'水岸听荷',47:'丹霞石柱',41:'南营子街边',28:'火神庙街区',45:'宫苑石阶',46:'金顶梵影',88:'南营子跟车 · 电影镜头',6:'南营子大街',7:'承德大桥',22:'武烈河游船',52:'河西人家',53:'街角商厦',54:'山脊晚照',55:'河滩暮色',56:'宫灯初上',57:'城南屋宇',51:'雨夜南营子',0:'武烈河'}
def load(name):return json.loads(((prior if name=='v348.json' else archive)/name).read_text())
screens={'home448':'城市探索入口','walk448':'步行路线预览','leg-phone448':'手机视口中的步行行程','plans-mobile':'手机视口中的主题行程'}
if '--archive' in sys.argv:
 archive.mkdir(parents=True,exist_ok=True)
 for version in stages:
  if version==348:continue
  folder=Path(f'build/v{version}-1280')
  data=folder/'metrics.json'
  shutil.copy(data,archive/f'v{version}.json')
  for i in names:
   name=f'v{version}_{i}.jpg'
   shutil.copy(folder/name,archive/name)
 shutil.copy('build/v448-1920/metrics.json',archive/'1080p.json')
 if Path('build/paired').exists():shutil.copytree('build/paired',archive/'paired',dirs_exist_ok=True)
 for key in screens:shutil.copy('build/'+key+'.jpg',archive)
 for name in ['release-e2e','local-e2e','startup','endurance']:
  shutil.copy(f'build/{name}.json',archive)
points=[dict(i=k,name=v) for k,v in names.items()]
historyData=[]
for version,task in stages.items():
 data=load(f'v{version}.json')['data']
 assert [r['i'] for r in data]==list(names)
 pictures={}
 for k in names:
  raw=((prior if version==348 else archive)/f'v{version}_{k}.jpg').read_bytes()
  assert raw.startswith(b'\xff\xd8') and raw.endswith(b'\xff\xd9')
  pictures[k]='data:image/jpeg;base64,'+base64.b64encode(raw).decode()
 historyData.append(dict(v=version,task=task,pics=pictures,data=data))
paired=[]
for path in sorted((archive/'paired').glob('*.json')):
 width,sequence,v=path.stem.split('-')
 data=json.loads(path.read_text())
 assert str(data['w'])==width and data['tier']==1
 paired.append(dict(w=int(width),v=v.upper(),counts=[r['fps'] for r in data['data']],peak=max(r['bufferMiB'] for r in data['data']),street=data['motion'][2]['p95']))
interface=[dict(title=label,src='data:image/jpeg;base64,'+base64.b64encode((archive/(name+'.jpg')).read_bytes()).decode()) for name,label in screens.items()]
payload=dict(themes=load('themes.json'),interface=interface,priorAccess=load('access348.json'),access=load('access.json'),play=load('endurance.json'),size=load('sizes.json'),paired=paired,historyData=historyData,hd=load('1080p.json'),times=load('startup.json'),initial=load('startup-before-review.json'),points=points)
html=Path('tools/report.html').read_text().replace('__REPORT__',json.dumps(payload,ensure_ascii=False,separators=(',',':')))
(out/'承德五阶段对照与性能_V448.html').write_text(html)
print('Comparison',len(historyData)*len(names),'frames')
