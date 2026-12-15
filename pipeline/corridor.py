import json,numpy as np,shapely as s
from pathlib import Path
d=json.load(open('enhanced.json'));Z,X=np.mgrid[-6144:6145:16,-6144:6145:16]
h=np.array(d['h']).reshape(769,769)/10
factor=np.clip((75-abs(X+772))/40,0,1)*np.clip((166-abs(Z-604))/52,0,1)
h=h+(14.4-h)*factor
d['h']=np.rint(10*h).astype(int).ravel().tolist()
p=[]
for f,k,r in d['buildings']:
 v=s.Polygon(r[0]);x,z=v.centroid.coords[0]
 if v.intersects(s.box(-788,484,-751,713)) or -1085<x<-935 and -3550<z<-3280:continue
 p.append([f,k,r])
d['buildings']=p
d['trees']=np.array(d['trees']).reshape(-1,3)[~np.array([(-801<a<-725 and 467<z<732) for a,z,h in np.array(d['trees']).reshape(-1,3)])].ravel().tolist()
print(len(d['buildings']),len(d['trees'])//3)
Path('urban.json').write_text(json.dumps(d,separators=(',',':')))
