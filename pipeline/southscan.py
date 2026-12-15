from broad import tile, math, mvt, np, Path
from collections import defaultdict
import shapely as s
from shapely.geometry import shape
def collect():
 tx,ty=tile(117.94,40.98,14);p=360*111319.49*math.cos(math.radians(40.98))/2**14
 all=defaultdict(list)
 for f in sorted(Path('geo').glob('s14_*')):
  _,x,y=map(int,f.name[1:].split('_'))
  for k,l in mvt.decode(f.read_bytes(),default_options={'y_coord_down':True}).items():
   if k not in ['water','transportation','building','transportation_name']:continue
   for e in l['features']:
    g=s.transform(shape(e['geometry']),lambda a:(a/l['extent']+[x-tx,y-ty])*p)
    g=s.make_valid(g).intersection(s.box((x-tx)*p,(y-ty)*p,(x-tx+1)*p,(y-ty+1)*p))
    if not g.is_empty:all[k].append((g,e['properties']))
 return all
if __name__=='__main__':
 all=collect()
 for k in ['water','transportation','building']:
  for g,p in all[k]:
   if (k=='water' and g.area>48000) or (k=='transportation' and p.get('class')=='rail' and g.distance(s.Point(1539,10814))<180) or (k=='building' and g.distance(s.Point(1539,10814))<150):
    print(k,str(p)[:105],np.rint(g.bounds).astype(int),int(g.length),np.round(s.get_coordinates(g)[::max(1,len(s.get_coordinates(g))//2)]).astype(int).tolist()[:2])
