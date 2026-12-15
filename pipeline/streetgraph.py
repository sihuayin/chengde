"""V16. Compute a connected axis from local OSM road centerlines.
This is a scene path. Divided roads and prescribed traffic directions are simplified.
"""
from geography import *
from collections import defaultdict
from heapq import heappush,heappop
from scipy.spatial import cKDTree
from shapely.geometry import LineString,Point
def network():
 weights={'trunk':1,'secondary':1.02,'primary':1,'tertiary':1.08,'minor':1.31,'service':1.7}
 rows=[(w,b,k,r) for w,b,k,r in roads if k in weights and min(x for x,z in r)<2800 and max(x for x,z in r)>-2100 and max(z for x,z in r)>-4410]
 # Node all city street intersections, then snap small tile gaps.
 lines=[LineString(r) for w,b,k,r in rows]
 tree=s.STRtree(lines)
 edges=s.get_parts(s.node(s.MultiLineString(lines)))
 G=defaultdict(dict)
 for e in edges:
  pts=list(e.coords);middle=e.interpolate(.5,normalized=True)
  ix=int(tree.nearest(middle));w,b,k,r=rows[ix]
  for a,c in zip(pts,pts[1:]):
   dst=math.dist(a,c)
   if dst<.0001:continue
   G[a][c]=G[c][a]=(dst*weights[k],ix)
 keys=list(G.keys());kd=cKDTree(keys)
 for i,j in kd.query_pairs(4.5):
  a,c=keys[i],keys[j]
  if c not in G[a]:G[a][c]=G[c][a]=(math.dist(a,c)*1.6,-1)
 def path(a,b):
  start,end=keys[kd.query(a)[1]],keys[kd.query(b)[1]]
  q=[(0,start)];best={start:0};parent={}
  while q:
   dist,p=heappop(q)
   if p==end:break
   if dist>best[p]:continue
   for t,(l,ix) in G[p].items():
    if dist+l<best.get(t,1e12):
     best[t]=dist+l;parent[t]=p;heappush(q,(best[t],t))
  if end not in parent:raise RuntimeError((start,end,'no path'))
  p=end;route=[p];used=set()
  while p!=start:
   u=parent[p]
   used.add(G[u][p][1])
   p=u;route.append(p)
  pts=list(reversed(route))
  return pts,used
 return path,rows,keys
nodes=[(1570,10670),(1480,8760),(1063,6616),(1466,4500),(1119,2650),(-37,1412),(-236,1380),(-772,606),(-362,34),(418,-3688),(-1008,-3260)]
if __name__=='__main__':
 path,rows,keys=network()
 for a,b in zip(nodes,nodes[1:]):
  try:
   route,used=path(a,b);l=LineString(route)
   print('section',a,b,round(l.length),len(used),np.rint(l.simplify(23).coords).astype(int).tolist())
  except Exception as e:print(e)
