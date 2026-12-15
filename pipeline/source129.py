"""Clip Overture 2026-11-18 building geometry to district study extents."""
import pyarrow.parquet as pq,shapely as s, numpy as np,json,gzip,sys
from pathlib import Path
zones=json.load(open('atlas112.json'))['sites']
out=set();extent=[s.box(x-.057,y-.043,x+.057,y+.043) for _,x,y in zones[1:]]
for file in sys.argv[1:]:
 p=pq.ParquetFile(file)
 for i in range(p.num_row_groups):
  rg=p.metadata.row_group(i)
  C={rg.column(j).path_in_schema:rg.column(j) for j in range(rg.num_columns)}
  bounds=s.box(*[(C['bbox.'+k].statistics.min if 'min' in k else C['bbox.'+k].statistics.max) for k in ('xmin','ymin','xmax','ymax')])
  hits=np.where(s.intersects(extent,bounds))[0]
  if not len(hits):continue
  try:g=s.from_wkb(p.read_row_group(i,columns=['geometry']).column(0).to_pylist())
  except Exception as err:print('missing',file,i,hits+1);continue
  for j in hits:
   sel=g[s.intersects(g,extent[j])];out.update(s.to_wkt(sel,rounding_precision=7))
   if len(sel):print(file,i,j+1,len(sel),flush=True)
print(len(out))
with gzip.open('geo/sheets129.json.gz','wt') as f:json.dump(sorted(out),f)
