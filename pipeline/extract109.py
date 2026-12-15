import pyarrow.parquet as pq
from pathlib import Path
import sys,shapely as s,json,gzip
out={}
boxes=s.union_all([s.box(117.73,40.889,117.842,41.00),s.box(117.863,40.853,118.018,41.077)])
for n in (494,495):
 p=Path(sys.argv[1])/f'o{n}.parquet'
 src=pq.ParquetFile(p)
 for i in range(src.num_row_groups):
  rg=src.metadata.row_group(i)
  cols={rg.column(j).path_in_schema:rg.column(j) for j in range(rg.num_columns)}
  bounds=s.box(*[(cols['bbox.'+k].statistics.min if 'min' in k else cols['bbox.'+k].statistics.max) for k in ('xmin','ymin','xmax','ymax')])
  if not s.intersects(boxes,bounds):continue
  try:d=src.read_row_group(i,columns=['geometry','height','num_floors']).to_pydict()
  except OSError:
   try:d=src.read_row_group(i,columns=['geometry']).to_pydict()
   except OSError:print('no geometry',n,i);continue
   d['height']=d['num_floors']=[None]*len(d['geometry'])
  g=s.from_wkb(d['geometry'])
  for j in s.intersects(g,boxes).nonzero()[0]:out[s.to_wkt(g[j],rounding_precision=7)]=[d['height'][j],d['num_floors'][j]]
print(len(out),sum(bool(h) for h,n in out.values()),sum(bool(n) for h,n in out.values()))
with gzip.open('geo/extra109.json.gz','wt') as f:json.dump(out,f,sort_keys=True)
