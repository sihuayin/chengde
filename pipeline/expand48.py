"""V48 additional local terrain from Terrarium z11 and OpenFreeMap z13."""
from regional import *
zones=[('滦河谷地',117.929,40.891),('高新区',117.961,40.912),('双塔山南麓',117.785,40.9285),('武烈河上游',117.957,41.037)]
def expand():
 new=zones
 data=json.load(open('atlas.json'))
 data['sites']=data['sites'][:13]+[list(t) for t in new]
 def footprints(i,x,y):
  raw=[]
  for f in [Path('geo/new48.json'),Path('geo/footprints.json'),Path('geo/south.json'),*sorted(Path('geo/r').glob('b1_*'))]:
   raw+=json.load(f.open())
  p=s.from_wkt(raw)
  subset=p[s.within(p,s.box(x-.0275,y-.0207,x+.0275,y+.0207))]
  names=sorted(set(s.to_wkt(subset,rounding_precision=7)))
  p=s.from_wkt(names)
  used=set();picked=[]
  for j in range(len(p)):
   c=tuple(np.round(s.get_coordinates(p[j].centroid)[0],5))
   if c not in used:used.add(c);picked.append(names[j])
  Path(f'geo/r/b{i}_48_0.json').write_text(json.dumps(picked))
 for i,(_,x,y) in enumerate(new,13):
  footprints(i,x,y)
  data['regions'][str(i)]=sheet(i,x,y)
 Path('atlas48.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False))
if __name__=='__main__':
 jobs=set()
 for _,x,y in zones:
  for z in [11,13]:jobs.update(index(x,y,z,5200))
 print('tiles',len(jobs),flush=True)
 with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(get,jobs))
 expand()
