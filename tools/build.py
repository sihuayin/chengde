"""Build standalone, local server and GitHub Pages editions from one manifest."""
import os, zipfile, io, base64, json, subprocess, sys, shutil
from pathlib import Path
from hashlib import sha256
from atlasparts import blocks,validate
from elevation import encode
root=Path(__file__).resolve().parents[1]
os.chdir(root)
cfg=json.loads(Path('tools/assets.json').read_text())
version=json.loads(Path('package.json').read_text())['version'].split('.')[0]
out=Path(os.environ.get('CHENGDE_OUT','dist')).resolve()
out.mkdir(exist_ok=True,parents=True)
build=root/'build'
build.mkdir(exist_ok=True)
def template(name):
 return (root/name).read_text().replace('@VERSION@',version)
def raw(name):return Path(name).read_bytes()
def b64(data):return base64.b64encode(data).decode()
def put(z,name,data):
 i=zipfile.ZipInfo(name,(2026,12,15,0,0,0))
 i.external_attr=(0o100755 if name.endswith('.command') else 0o100644)<<16
 z.writestr(i,data,zipfile.ZIP_DEFLATED,compresslevel=7)
def compress(files):
 b=io.BytesIO()
 with zipfile.ZipFile(b,'w') as z:
  for name,data in files.items():put(z,name,data)
 with zipfile.ZipFile(b) as z:assert all(z.read(k)==v for k,v in files.items())
 return b.getvalue()
def pages(html,core,atlas,thumbs,zones,photos,licenses):
 # Only this dedicated output directory is published. All links are project-relative.
 site=out/'pages'
 if site.exists():shutil.rmtree(site)
 site.mkdir()
 def asset(stem,ext,data):
  name=f'{stem}-{sha256(data).hexdigest()[:16]}.{ext}'
  (site/name).write_bytes(data)
  return name
 for name in ['graded','summits49']:
  core[name+'.h1']=encode(core.pop(name+'.bin'))
 images=['earth28.webp','south28.webp','autumn89.webp','land28.webp','habitat140.webp']
 surfaces=asset('standard','zip',compress({k:core.pop(k) for k in images}))
 lite=asset('lite','zip',compress({k:raw('lite/'+k) for k in images}))
 city=asset('city','zip',compress(core))
 subprocess.run(['node',root/'tools/verify-heights.mjs',site/city],check=True)
 districts={}
 for i in range(1,cfg['regions']+1):
  entries={name:atlas.pop(name) for name in [f'blocks-{i}.json',f'r{i}.webp']}
  districts[i]=asset(f'district-{i}','zip',compress(entries))
 regions=asset('regions','zip',compress(atlas))
 script=asset('bundle','js',(build/'bundle.js').read_bytes())
 for name,data in thumbs.items():(site/name).write_bytes(data)
 for i,data in zones.items():(site/f'z{i}.webp').write_bytes(data)
 for name,data in photos.items():(site/name).write_bytes(data)
 (site/'LICENSES.txt').write_text(licenses)
 subprocess.run(['node',root/'tools/guide.mjs',site],check=True)
 # Keep the existing loader, automatic quality and deferred region initialization.
 tags=(
  f'<script id="pages-assets" type="application/json">{json.dumps({"version":1,"districts":districts,"standard":surfaces,"lite":lite})}</script>\n'
  f'<script type="application/octet-stream" id="payload" data-src="{city}"></script>\n'
  f'<script type="application/octet-stream" id="surface-data" data-src="{surfaces}"></script>\n'
  f'<script type="application/octet-stream" id="region-data" data-src="{regions}"></script>\n'
  '<script>'+(build/'startup.js').read_text()+'</script>\n'
  f'<script src="{script}" onerror="document.getElementById(\'status\').textContent=\'漫游程序未能载入，请检查网络后刷新页面。\'"></script>'
 )
 html=html.replace('>离线版<','>在线版<').replace('<script src="bundle.js"></script>',tags)
 # On slow links a large early fetch can block even the loading UI.
 html=html.replace('</head>',f'<link rel="preload" href="{script}" as="script">\n</head>')
 html=html.replace('正在载入山川与街巷','正在载入漫游程序')
 html=html.replace('<div id="status"', '<label id="surface-choice">地表贴图 <select id="surface-mode"><option value="standard">标准</option><option value="lite">省流</option></select></label><div id="status"')
 html=html.replace('<small id="variant48">','<button id="upgrade-surface" hidden>载入标准贴图</button><small id="variant48">')
 guide='<a id="text-guide" href="guide.html">图文导览</a>'
 html=html.replace('</head>',"""<style>
 #text-guide{position:fixed;top:16px;right:16px;z-index:5;padding:8px 14px;background:#19383c;color:#ffe3a6;border:1px solid #aa9c78;border-radius:6px;text-underline-offset:.2em}
 #status[hidden] ~ #text-guide{display:none}
 body[data-district-error] #status[hidden] ~ #text-guide{display:block}
 </style>
 </head>""").replace('<canvas id="rear103"',guide+'\n<canvas id="rear103"')
 def size(name):return (site/name).stat().st_size/1048576
 assert size(city)+size(surfaces)<=9.3 and size(city)+size(lite)<=7.5
 assert size(regions)<=2.2 and all(size(name)<=.35 for name in districts.values())
 assert all(html.count(k)==1 for k in [f'src="{script}"',f'data-src="{city}"',f'data-src="{regions}"'])
 (site/'index.html').write_text(html)
 print(f'Pages V{version} → {site} ({len(list(site.iterdir()))} files)')
 for name in [city,surfaces,lite,regions,script]:print(name,(site/name).stat().st_size,'bytes')

def pack():
 subprocess.run(['node','tools/bundle.mjs'],check=True)
 code=(build/'bundle.js').read_text().replace('</script','<\\/script')
 html=template('src/index.html')
 licenses=template('LICENSES.txt')
 os.chdir(root/'assets')
 core={k:raw(k) for k in cfg['core']}
 assert len(core['graded.bin'])==769*1153*2 and len(core['summits49.bin'])==769**2*2
 for k in ['urban.json','south.json']:
  d=json.loads(core[k])
  for key in ['h','far']:d.pop(key,None)
  core[k]=json.dumps(d,ensure_ascii=False,separators=(',',':')).encode()
 atlas=dict(blocks())
 data=validate(atlas.__getitem__)
 assert sum(len(d['buildings']) for d in data['regions'].values())==85650
 atlas.update({f'r{i}.webp':raw(f'r{i}.webp') for i in [-1,*range(1,cfg['regions']+1)]})
 thumbs={f't{i}.webp':raw(f't{i}.webp') for i in range(cfg['views'])}
 zones={i:raw(f'z{i}.webp') for i in cfg['regionThumbnails']}
 credits=json.loads((root/'src/ui/resortPhotos.json').read_text())
 photos={p['path']:raw(p['path']) for p in credits.values()}
 url=lambda v:'data:image/webp;base64,'+b64(v)
 def compact(group):
  return {k:raw('compact/'+k) if Path('compact',k).exists() else v for k,v in group.items()}
 if '--pages' in sys.argv:
  return pages(html,compact(core),compact(atlas),thumbs,zones,photos,licenses)
 scripts=''.join(f'<script type="application/octet-stream" id="{i}">'+b64(compress(compact(group)))+'</script>\n' for i,group in [('payload',core),('region-data',atlas)])
 scripts+='<script>window.localThumbs='+json.dumps(list(map(url,thumbs.values())))+';window.zoneThumbs='+json.dumps({i:url(d) for i,d in zones.items()})+';window.resortPhotos='+json.dumps({k:url(v) for k,v in photos.items()})+';\n'+code+'</script>\n<!--\n'+licenses+'\n-->'
 target='<script src="bundle.js"></script>'
 assert html.count(target)==1
 preview=html.replace(target,scripts)
 (build/'preview.html').write_text(preview)
 if '--preview' in sys.argv:return
 (out/f'承德三维漫游_V{version}.html').write_text(preview)
 local=html.replace('>离线版<','>本地完整版<').replace(target,'<script>window.full48=true</script>'+target)
 scene={**core,**atlas,**thumbs,**photos,**{f'z{i}.webp':d for i,d in zones.items()},'bundle.js':(build/'bundle.js').read_bytes(),'index.html':local.encode()}
 docs={'启动承德.command':b'#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nexec python3 launch.py\n','launch.py':template('tools/launch.py').encode(),'LICENSES.txt':licenses.encode(),'使用说明.md':template('README.md').encode()}
 docs['docs/v448/避暑山庄实景参考.md']=template('docs/v448/避暑山庄实景参考.md').encode()
 docs['docs/v448/岩段形态参照.jpg']=(root/'docs/v448/岩段形态参照.jpg').read_bytes()
 prefix=f'Chengde-V{version}/'
 zipped=compress({**{prefix+'scene/'+k:v for k,v in scene.items()},**{prefix+k:v for k,v in docs.items()}})
 (out/f'承德三维漫游_V{version}_本地完整版.zip').write_bytes(zipped)
 print('V'+version,len(scene),'items, standalone',len(preview.encode()),'local',len(zipped))
if __name__=='__main__':pack()
