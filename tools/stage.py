from pathlib import Path
import json,sys
n=sys.argv[1]
assert n.isdecimal()
for f in ['package.json','package-lock.json']:
 p=Path(f);s=json.loads(p.read_text())
 s['version']=n+'.0.0'
 if 'packages' in s:s['packages']['']['version']=s['version']
 p.write_text(json.dumps(s,indent=2,ensure_ascii=False)+'\n')
