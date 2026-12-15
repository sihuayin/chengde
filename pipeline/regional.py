"""Create height fields and cartographic textures for the overview and 12 local scenes."""
from broad import *
from PIL import ImageDraw, ImageFilter
import shapely as s
from shapely import geometry as sg
def terrain(x,y,z,B,n):
 tasks=index(x,y,z,B+400)
 u=min(i for i,j,k in tasks);v=min(j for i,j,k in tasks)
 w=max(i-u for i,j,k in tasks)+1;h=max(j-v for i,j,k in tasks)+1
 a=np.zeros((256*h,256*w),'f')
 for i,j,k in tasks:
  R,G,L=np.array(Image.open(get((i,j,k)))).astype('f').transpose(2,0,1)[:3]
  a[(j-v)*256:(j-v+1)*256,(i-u)*256:(i-u+1)*256]=R*256+G+L/256-32768
 tx,ty=tile(x,y,z);p=360*111319.49*math.cos(math.radians(y))/2**z/256
 Z,X=np.mgrid[-B:B+1:2*B/n,-B:B+1:2*B/n]
 return nd.map_coordinates(a,[(ty-v)*256-.5+Z/p,(tx-u)*256-.5+X/p],mode='nearest',order=1)
def parts(g,kind):
 if g.is_empty:return
 if g.geom_type==kind:yield g
 elif hasattr(g,'geoms'):
  for f in g.geoms:yield from parts(f,kind)
def features(lon,lat,z,B):
 u,v=tile(lon,lat,z);pitch=360*111319.49*np.cos(np.deg2rad(lat))/2**z
 for i,j,k in index(lon,lat,z,B):
  data=mvt.decode(get((i,j,k)).read_bytes(),default_options={'y_coord_down':True})
  for layer in ('transportation','water','waterway','landuse','landcover','transportation_name'):
   if not layer in data or z==10 and layer in ('landuse','landcover','transportation_name'):continue
   L=data[layer]
   for feat in L['features']:
    p=feat['properties'];c=p.get('class')
    if layer=='transportation_name' and p.get('name')!='长城':continue
    if layer=='transportation' and c not in (['motorway','trunk','primary'] if z==10 else ['motorway','trunk','primary','secondary','tertiary','minor','rail','service']):continue
    if layer=='waterway' and c!='river':continue
    if p.get('brunnel')=='tunnel':continue
    g=sg.shape(feat['geometry']);g=s.transform(g,lambda a:(a/L['extent']+[i-u,j-v])*pitch)
    yield layer,c,g
def bld(idx,x,y):
 files=sorted(Path('geo/r').glob(f'b{idx}_*.json'))
 if not files:return []
 raw=s.from_wkt(sum((json.loads(f.read_text()) for f in files),[]))
 local=s.transform(raw,lambda a:(a-[x,y])*[111319.49*math.cos(math.radians(y)),-111319.49])
 local=s.simplify(s.make_valid(local),.94)
 out=[];rng=np.random.default_rng(idx)
 for v in local:
  for g in parts(v,'Polygon'):
   if g.area<25:continue
   ring=np.rint(np.array(g.exterior.coords)[:-1]).astype(int)
   if len(ring)<3 or np.max(abs(ring))>2340:continue
   h=(1 if g.area<170 else rng.integers(1,4) if g.area<350 else rng.integers(3,9) if g.area<1650 else rng.integers(2,6))*3.2
   if idx in [5,6]:h=min(7,h)
   out.append([int(h+1.7),*ring.ravel().tolist()])
 return out
def sheet(idx,x,y):
 overview=idx<0
 B,n,res=(168000,640,2048) if overview else (4800,192,1536)
 rng=np.random.default_rng(8341+idx)
 H=terrain(x,y,9 if overview else 11,B,n);step=B*2/n
 H=nd.gaussian_filter(H,.39 if overview else .56)
 houses=[] if overview else bld(idx,x,y)
 forest=Image.new('L',(res,res));fc=ImageDraw.Draw(forest)
 civic=Image.new('L',forest.size);cc=ImageDraw.Draw(civic)
 scale=res/(2*B)
 def conv(pts):return list(map(tuple,((np.array(pts)+B)*scale).round().astype(int)))
 polys=[];streams=[];roads=[];wall=[]
 for layer,c,g in features(x,y,10 if overview else 13,B):
  if layer in ['landcover','landuse']:
   for poly in parts(g,'Polygon'):
    draw=fc if c=='wood' else cc if c in ('residential','industrial','retail','commercial') else None
    if not draw:continue
    draw.polygon(conv(poly.exterior.coords),255)
    for r in poly.interiors:draw.polygon(conv(r.coords),0)
  elif layer=='water':polys.extend(parts(g,'Polygon'))
  elif layer=='waterway':streams.extend(parts(g,'LineString'))
  elif layer=='transportation' and c:roads.extend((c,line) for line in parts(g,'LineString'))
  elif idx==6 and layer=='transportation_name':
   for l in parts(g.intersection(s.box(-2650,-1700,2650,1700)),'LineString'):
    if l.length>35:wall.append(np.rint(np.array(l.simplify(4.5).coords)).astype(int).ravel().tolist())
 shadow=Image.new('L',forest.size);sh=ImageDraw.Draw(shadow)
 for h,*r in houses:
  points=np.reshape(r,(-1,2))
  sh.polygon(conv(points+[h*.57,h*.48]),183)
  cc.polygon(conv(points),255)
 if not overview:
  city=nd.gaussian_filter(np.asarray(civic.resize(H.shape),dtype='f')/255,1.82)
  H-=np.minimum(1,city*1.8)*(H-nd.grey_opening(H,size=4))
 zgrad,xgrad=np.gradient(H,step);slope=np.hypot(zgrad,xgrad)
 def resize(a):return np.asarray(Image.fromarray(a.astype('f')).resize((res,res),Image.Resampling.BICUBIC))
 def rgb(hex):return np.array(list(bytes.fromhex(hex)),dtype='f')
 if overview:
  alt=resize(H)
  values=[0,300,650,1000,1350,1750,2340];colors=list(map(rgb,['b5c3a0','78a597','417f77','3d716a','83946b','b09b70','f8dfa9']))
  base=np.stack([np.interp(alt,values,k).astype('f') for k in zip(*colors)],axis=-1)
  contour=np.clip(1-abs((alt/200+.5)%1-.5)*22,0,1)
  base*=1-.079*contour[:,:,None]
 else:
  high=np.clip((H-nd.minimum_filter(H,size=17))/120,0,1)
  green=np.maximum(resize(np.clip(.15+slope*2.35+high*.42,0,1)),np.asarray(forest,dtype='f')/255*.86)
  town=np.maximum(nd.gaussian_filter(np.asarray(civic,dtype='f'),2.7)/255,resize(city))
  green*=1-town*.92
  base=rgb('a4ad79')+(rgb('446a4b')-rgb('a4ad79'))*green[:,:,None]
  if idx==5:base=base*.82+rgb('558d6b')*.18
  base=base*(1-town[:,:,None]*.91)+rgb('b7ad97')*town[:,:,None]*.91
  base*=1-np.asarray(shadow.filter(ImageFilter.GaussianBlur(1.24)),dtype='f')[:,:,None]/530
 # Multiscale relief with a northwest light, then drape waterways and transport
 nz=1.8 if not overview else 3.5
 slopeLight=resize(np.clip((xgrad+zgrad*.75)*nz,-.56,.45))
 base*=1+slopeLight[:,:,None]*.65
 base*=1+rng.normal(0,.017 if overview else .033,forest.size).astype('f')[:,:,None]
 im=Image.fromarray(np.clip(base,0,255).astype('uint8'));draw=ImageDraw.Draw(im,'RGBA')
 for l in streams:draw.line(conv(l.coords),fill='#74bfcd' if overview else '#51969d',width=2 if overview else 4)
 for a in polys:
  draw.polygon(conv(a.exterior.coords),'#5499ad' if overview else '#478899')
  for ring in a.interiors:draw.polygon(conv(ring.coords),'#79a36c')
 # Supersample linework for a smooth, thin road network.
 mult=1 if overview else 3
 if not overview:
  overlay=Image.new('RGBA',(res*mult,res*mult))
  lines=ImageDraw.Draw(overlay)
 else:lines=draw
 for c,l in roads:
  big=c in ('trunk','motorway','primary')
  coords=list(map(tuple,((np.array(l.coords)+B)*scale*mult).round().astype(int)))
  lines.line(coords,fill=((249,207,137,167) if c=='motorway' else (244,215,157,105)) if overview else ('#e6cd99' if big else '#d5cdb7'),width=(3 if c=='motorway' else 1) if overview else (9 if big else 5),joint='curve')
 if not overview:
  soft=overlay.resize(im.size,Image.Resampling.LANCZOS)
  im.paste(soft,(0,0),soft)
 trees=[]
 if not overview:
  # Use point clusters on woodland terrain and keep them clear of mapped roads.
  radius=2900 if idx==5 else 2250 if idx==6 else 3100
  clusters=rng.uniform(-radius,radius,size=(7200 if idx==5 else 4200 if idx==6 else 1850,2))
  hits=np.repeat(clusters,9 if idx in [5,6] else 6,axis=0)
  hits+=rng.normal(0,28,size=hits.shape)
  pix=((hits+B)*scale).astype(int)
  r,g,b=np.array(im)[pix[:,1],pix[:,0]].astype('f').T
  use=(g>r*1.14)&(g>b*1.12)
  if idx==6:
   avoid=Image.new('L',im.size)
   for row in wall:ImageDraw.Draw(avoid).line(conv(np.array(row).reshape(-1,2)),255,width=4)
   use&=np.asarray(avoid)[pix[:,1],pix[:,0]]==0
  dots=Image.new('L',im.size);ds=ImageDraw.Draw(dots)
  for u,v in pix[use]:ds.ellipse((u,v,u+2,v+2),101)
  im.paste((32,51,37),mask=dots.filter(ImageFilter.GaussianBlur(.93)))
  trees=np.rint(hits[use]).astype(int).ravel().tolist()
 im.save(f'r{idx}.webp',quality=86 if overview else 82)
 print(idx,x,y,round(H.min()),round(H.max()),len(houses),'buildings',len(wall),'lines',len(trees)//2,'trees',flush=True)
 return dict(lon=x,lat=y,B=B,n=n,h=np.rint(H).astype(int).ravel().tolist(),buildings=houses,trees=trees,wall=wall)
if __name__=='__main__':
 d=dict(sites=sites,regions={})
 for idx,(label,x,y) in [(-1,('承德',117.63,41.48)),*list(enumerate(sites))[1:]]:
  d['regions'][idx]=sheet(idx,x,y)
 Path('atlas.json').write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False))
