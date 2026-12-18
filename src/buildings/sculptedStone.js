import {gardenRock} from '../core/surfaceKinds.js'

const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// Broad fracture faces, clipped corners and a sloping cap. Only selected
// foreground stones use these authored proportions. Shared hull edges stay
// fixed; broad uninterrupted faces meet unequal corner fractures.
export function sculptedStone(quad,x,y,z,width,depth,rise,shape,turn,tint){
 const variants=[
  [[.16,1,.11,1.02],[-.24,-1,.09,-.04],[1,.17,0,.47],[-1,-.09,0,.46],[0,.10,1,.45],[0,-.13,-1,.43],
   [.83,.39,1,.62],[-1,.07,-1,.64],[1,-.34,-1,.66],[-1,.41,.66,.58],[-.21,.94,-.73,.97]],
  [[-.13,1,.19,.98],[.12,-1,-.08,-.025],[1,.11,0,.49],[-1,-.16,0,.44],[0,-.09,1,.43],[0,.07,-1,.47],
   [1,.19,1,.64],[-1,-.13,-1,.63],[.74,.14,-1,.66],[-1,.25,.81,.60],[.62,.86,.18,1.02]],
  [[.04,1,-.12,1.01],[.09,-1,.07,-.02],[1,-.07,0,.48],[-1,.08,0,.47],[0,.04,1,.46],[0,-.06,-1,.44],
   [1,.12,.84,.65],[-1,.26,-1,.62],[1,-.08,-1,.65],[-1,.13,1,.70],[.72,.88,.24,1.06]],
  [[.23,1,-.08,1.04],[-.12,-1,.13,-.03],[1,.21,.03,.46],[-1,-.20,.12,.48],
   [.12,-.18,1,.47],[-.09,.19,-1,.42],[.82,.53,1,.79],[-1,.34,.59,.68],
   [1,-.21,-.72,.62],[-.63,.05,-1,.65],[.37,1,.78,1.24],[1,.71,.21,.86]]
 ]
 const planes=variants[shape],vertices=[]
 for(let a=0;a<planes.length;a++)for(let b=a+1;b<planes.length;b++)for(let c=b+1;c<planes.length;c++){
  const A=planes[a],B=planes[b],C=planes[c],bc=cross(B,C),ca=cross(C,A),ab=cross(A,B)
  const det=dot(A,bc)
  if(Math.abs(det)<1e-8)continue
  const p=bc.map((n,i)=>(n*A[3]+ca[i]*B[3]+ab[i]*C[3])/det)
  if(planes.some(n=>dot(n,p)>n[3]+1e-7))continue
  if(vertices.some(v=>Math.hypot(...v.map((n,i)=>n-p[i]))<1e-6))continue
  vertices.push(p)
 }
 const low=Math.min(...vertices.map(p=>p[1])),high=Math.max(...vertices.map(p=>p[1]))
 const project=p=>[x+Math.cos(turn)*p[0]*width-Math.sin(turn)*p[2]*depth,
  y+(p[1]-low)/(high-low)*rise,z+Math.sin(turn)*p[0]*width+Math.cos(turn)*p[2]*depth]
 for(const plane of planes){
  const face=vertices.filter(p=>Math.abs(dot(plane,p)-plane[3])<1e-6)
  if(face.length<3)continue
  const center=[0,1,2].map(i=>face.reduce((s,p)=>s+p[i],0)/face.length)
  const normal=plane.slice(0,3),axis=cross(normal,Math.abs(normal[1])>.9?[1,0,0]:[0,1,0]),other=cross(normal,axis)
  face.sort((a,b)=>{
   const u=a.map((v,i)=>v-center[i]),v=b.map((n,i)=>n-center[i])
   return Math.atan2(dot(u,other),dot(u,axis))-Math.atan2(dot(v,other),dot(v,axis))
  })
  const points=face.map(project)
  // One continuous fracture plane has no inset border. Unequal clipping
  // planes supply local breaks at the hull edge rather than framing each face.
  for(let i=1;i<points.length-1;i++)quad(points[0],points[i],points[i+1],points[i+1],tint,gardenRock)
 }
}
