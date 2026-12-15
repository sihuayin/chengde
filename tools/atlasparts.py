"""Identical 16 district blocks for both offline packages."""
import json
from pathlib import Path
def encode(v):
 return json.dumps(v,ensure_ascii=False,separators=(',',':')).encode('utf8')
def blocks():
 data=json.loads(Path('atlas132.json').read_bytes())
 for i in range(1,17):
  d=data['regions'][str(i)];d['count']=len(d['buildings'])
  yield f'blocks-{i}.json',encode({k:d.pop(k) for k in ('buildings','trees','wall','streets','zoning') if k in d})
 yield 'atlas132.json',encode(data)
def validate(read):
 data=json.loads(read('atlas132.json'))
 for i in range(1,17):
  d=data['regions'][str(i)]
  d.update(json.loads(read(f'blocks-{i}.json')))
  assert d.pop('count')==len(d['buildings'])
 assert data==json.loads(Path('atlas132.json').read_bytes())
 return data
