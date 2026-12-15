"""Rebuild the development page. The source data server is needed for film export only."""
import subprocess,os,shutil,json,runpy
from pathlib import Path
base=Path(__file__).resolve().parent.parent
os.chdir(base)
subprocess.run(['node','tools/bundle.mjs'],check=True)
shutil.copy('build/bundle.js','assets/bundle.js')
version=json.loads(Path('package.json').read_text())['version'].split('.')[0]
Path('assets/index.html').write_text(Path('src/index.html').read_text().replace('@VERSION@',version))
os.chdir('assets')
print('开发预览 http://127.0.0.1:8948/',flush=True)
runpy.run_path(str(base/'tools/server.py'),run_name='__main__')
