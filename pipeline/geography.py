import json, math,pickle,shapely as s,numpy as np
from scipy import ndimage as nd
from pathlib import Path
from PIL import Image,ImageDraw
urban=json.load(open('urban.json'))
south=json.load(open('south.json'))
buildings=urban['buildings']+south['buildings']
roads=urban['roads']+south['roads']
g=pickle.load(open('geo/osm.pkl','rb'))
Z,X=np.mgrid[-6144:12289:16,-6144:6145:16]
H=np.array(urban['h']+south['h'][769:]).reshape(Z.shape)/10
def export(k,v): Path(k+'.json').write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')))
def sample(x,z,H=H):
 return nd.map_coordinates(H,[(np.asarray(z)+6144)/16,(np.asarray(x)+6144)/16],order=1,mode='nearest')
def height(x,z):return sample([x],[z])[0]
def features():
 for k in ['landuse','landcover']:
  for v,p in g[k]:
   if p.get('class') in ['pitch','track','rock','college','industrial','hospital']: print(p.get('class'),np.rint(v.bounds).astype(int),int(v.area))
 for v,p in g['mountain_peak']:print(p['class'],np.rint(v.bounds).astype(int))
 for x,z in [[2692,-1907],[2803,-1584],[704,1784],[-178,-793],[-92,-524],[-357,-3245],[-713,635],[502,-3910],[1293,-1789],[-361,-7],[-1008,-3630]]:print(x,z,height(x,z))
if __name__=='__main__':features()
