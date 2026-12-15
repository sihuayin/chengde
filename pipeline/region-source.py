"""Optional extraction of cropped WKT for V48, using Overture 2026-11-18.0, parts 00494/00495."""
import pyarrow.parquet as pq
from pathlib import Path
import sys,shapely as s,json
from expand48 import zones
out=set()
for n in (494,495):
 p=Path(sys.argv[1])/f'o{n}.parquet'
 src=pq.ParquetFile(p)
 for i in range(src.num_row_groups):
  rg=src.metadata.row_group(i)
  cols={rg.column(j).path_in_schema:rg.column(j) for j in range(rg.num_columns)}
  a,b,c,d=[(cols['bbox.'+k].statistics.min if 'min' in k else cols['bbox.'+k].statistics.max) for k in ('xmin','ymin','xmax','ymax')]
  bounds=s.box(a,b,c,d)
  hit=[s.box(x-.028,y-.021,x+.028,y+.021) for name,x,y in zones if s.intersects(s.box(x-.028,y-.021,x+.028,y+.021),bounds)]
  if not hit:continue
  print(n,i,len(hit),flush=True)
  geos=s.from_wkb(src.read_row_group(i,columns=['geometry']).to_pydict()['geometry'])
  for b in hit:out.update(s.to_wkt(geos[s.intersects(geos,b)],rounding_precision=7))
print(len(out))
Path('geo/new48.json').write_text(json.dumps(sorted(out)))
