import earcut from 'earcut'
import {westRockSurface} from '../core/surfaceKinds.js'

// Authored contours in arc metres / height / radius. These are individual
// interlocking stones, not interpolated concentric courses. Hidden backs close
// inside the retained structural core. Visible dimensions remain estimates.
export const westRockAsset=[
 {name:'south-foot',points:[[-9.55,-.53,12.5],[-5.6,-.66,12.8],[-5.0,.6,12.6],[-5.3,2.67,12.1],[-6.9,3.34,12.0],[-9.4,2.8,12.2]],tone:[.96,.97,1],scar:.2},
 {name:'south-shoulder',points:[[-9.1,2.77,11.9],[-7,2.95,12.1],[-5.2,2.65,11.7],[-4.9,4.96,10.8],[-6.4,5.37,10.9],[-8.9,4.7,10.7]],tone:[1.02,1,.97],scar:.6},
 {name:'wide-bearing',points:[[-5.65,-.61,12.6],[-1.8,-.60,13],[-.7,.55,12.7],[-1.0,2.06,12.2],[-2.8,2.65,12.3],[-5.25,2.24,12.2]],tone:[1,.99,.96],scar:.4},
 {name:'inclined-main',points:[[-5.1,2.15,12.2],[-2.8,2.56,12.1],[-.6,1.88,11.8],[.42,3.16,11.8],[.05,5.7,10.7],[-1.65,6.18,10.7],[-3.2,5.3,11.1],[-4.96,4.9,11.3]],tone:[.99,1,1.02],scar:.8},
 {name:'middle-foot',points:[[-1.4,-.58,12.5],[2.65,-.64,12.7],[3.25,.85,12.4],[2.48,3.08,12.0],[.4,3.57,12.15],[-.86,2.02,12.2]],tone:[1,.98,.96],scar:.5},
 {name:'north-face',points:[[2.55,-.57,12.5],[6.75,-.54,12.4],[7.4,1.6,12.0],[6.8,4.67,11.5],[4.8,5.02,11.7],[3.45,3.82,11.8],[2.35,2.95,12.0]],tone:[.98,1,1],scar:.3},
 {name:'north-shoulder',points:[[.3,3.43,11.8],[2.55,3.0,11.7],[3.7,3.9,11.7],[5.1,5.01,11.2],[4.4,6.84,9.8],[2.3,7.66,9.1],[.2,6.99,9.3],[-.18,5.63,10.2]],tone:[1.01,1,.98],scar:.7},
 {name:'south-cap',points:[[-8.65,4.61,10.4],[-5.1,5.0,10.5],[-3.8,5.4,10.3],[-4.15,7.64,9.0],[-6.7,7.57,9.0],[-8.5,6.6,9.5]],tone:[1.03,1.02,1],scar:.25},
 {name:'center-cap',points:[[-3.9,5.23,10.8],[-1.68,6.1,10.4],[.12,5.66,10.2],[.48,7.62,9.1],[-2.35,7.68,9.0],[-3.9,7.39,9.1]],tone:[1.02,1.01,.99],scar:.45},
 {name:'north-return',points:[[4.5,4.93,11.0],[6.8,4.65,10.9],[9.55,4.7,10.5],[9.72,6.47,9.9],[7.9,7.61,9.1],[4.2,7.63,9.2]],tone:[1,.99,.97],scar:.6},
 // A short wedge bridges two bearing stones, not another continuous course.
 {name:'small-wedge',points:[[-.7,2.02,12.3],[.65,3.56,12.3],[.3,4.3,11.85],[-.2,3.8,12.1]],tone:[.95,.97,.98],scar:.9}
]
export const rockAtlasLayout={columns:4,rows:3,cell:128,pad:5}
const signedVolume=tris=>tris.reduce((v,[a,b,c])=>v+(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6,0)
export function rockAssetMesh(height=()=>0,detailed=true){
 const origin=height(53,-856),triangles=[]
 for(const [id,stone] of westRockAsset.entries()){
  const p=stone.points,n=p.length
  const center=p.reduce((a,v)=>a.map((s,i)=>s+v[i]/n),[0,0,0]),angle=3.5+center[0]/12
  const radial=[Math.cos(angle),Math.sin(angle)],tangent=[-radial[1],radial[0]]
  // One broad fracture plane per stone, with a shallow perimeter bevel.
  // Do not bend a flat face around the circular foundation into triangles.
  const radialSlope=(p.at(-1)[2]-p[0][2])/Math.max(1,p.at(-1)[1]-p[0][1])*.32
  const project=([s,h],depth)=>{
   const r=center[2]+radialSlope*(h-center[1])+depth
   return [radial[0]*r+tangent[0]*(s-center[0]),h,radial[1]*r+tangent[1]*(s-center[0])]
  }
  const rim=p.map(v=>project(v,-.008))
  const front=p.map(([s,h],i)=>{
   const edge=i===(id+1)%n?.976:.997
   return project([center[0]+(s-center[0])*edge,center[1]+(h-center[1])*edge],.010)
  })
  const back=p.map(([s,h])=>[Math.cos(3.5+s/12)*7.45,h,Math.sin(3.5+s/12)*7.45])
  const flat=p.flatMap(([s,h])=>[s,h]),indices=earcut(flat),tris=[]
  const lo=[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1]))],hi=[Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))]
  const uv=([s,h])=>{
   const {columns,rows,cell,pad}=rockAtlasLayout,u=pad+(s-lo[0])/(hi[0]-lo[0])*(cell-2*pad),v=pad+(h-lo[1])/(hi[1]-lo[1])*(cell-2*pad)
   return [(id%columns+u/cell)/columns,(Math.floor(id/columns)+v/cell)/rows]
  }
  for(let k=0;k<indices.length;k+=3){
   const ids=indices.slice(k,k+3),a=ids.map(i=>front[i]),u=ids.map(i=>uv(p[i]))
   // One local, shallow spall per main stone. Outer silhouette is identical
   // between LODs; only interior relief is reduced for distant passes.
   if(detailed&&id<10&&k===3){
    const mid=[0,1,2].map(j=>a.reduce((s,v)=>s+v[j],0)/3),r=Math.hypot(mid[0],mid[2]),sink=.035+.018*(id%3)
    mid[0]*=1-sink/r;mid[2]*=1-sink/r
    const mu=[0,1].map(j=>u.reduce((s,v)=>s+v[j],0)/3)
    for(let j=0;j<3;j++)tris.push({p:[a[j],a[(j+1)%3],mid],uv:[u[j],u[(j+1)%3],mu]})
   }else tris.push({p:a,uv:u})
   tris.push({p:ids.slice().reverse().map(i=>back[i]),uv:ids.slice().reverse().map(i=>uv(p[i]))})
  }
  for(let i=0;i<n;i++){
   const j=(i+1)%n,u=uv(p[i]),v=uv(p[j])
   tris.push({p:[rim[i],back[i],back[j]],uv:[u,u,v]},{p:[rim[i],back[j],rim[j]],uv:[u,v,v]},
    {p:[rim[i],rim[j],front[j]],uv:[u,v,v]},{p:[rim[i],front[j],front[i]],uv:[u,v,u]})
  }
  const reverse=signedVolume(tris.map(t=>t.p))<0
  for(const t of tris){
   const order=reverse?[0,2,1]:[0,1,2]
   triangles.push({id,p:order.map(i=>[53+t.p[i][0],origin+t.p[i][1],-856+t.p[i][2]]),uv:order.map(i=>t.uv[i])})
  }
 }
 return triangles
}
export function emitRockAsset(quad,height,detailed=true){
 for(const {p:[a,b,c],uv:[u,v,w]} of rockAssetMesh(height,detailed))quad(a,b,c,c,0xafa58f,westRockSurface,0,0,0,0,[u,v,w,w])
}
