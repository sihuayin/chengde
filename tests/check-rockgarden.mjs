import assert from 'node:assert/strict'
import {gardenBoulder,jinshanRocks,jinshanFootRocks} from '../src/buildings/gardenRocks.js'
import {gardenRock,westRockSurface,hasSurfaceCoordinates} from '../src/core/surfaceKinds.js'
import {jinshanGround} from '../src/buildings/jinshanGround.js'
import {sculptedStone} from '../src/buildings/sculptedStone.js'
import {heroStone} from '../src/buildings/heroStone.js'
import {westRockPart,westRockParts,fractureTriangles} from '../src/buildings/westRock.js'

const capture=build=>{
 const faces=[]
 build((...a)=>{
  assert(a.flat(Infinity).every(Number.isFinite),'Rock coordinates and surface parameters must be finite')
  assert([gardenRock,westRockSurface].includes(a[5]))
  faces.push(a)
 })
 return faces
}
const stone=()=>capture(quad=>gardenBoulder(quad,53,7,-856,4.2,3.8,2.7,1931))
assert.deepEqual(stone(),stone(),'Generation must remain stable across reloads')
assert.notDeepEqual(stone(),capture(quad=>gardenBoulder(quad,53,7,-856,4.2,3.8,2.7,1932)))
assert(hasSurfaceCoordinates(gardenRock))
const faces=stone()
assert(faces.length<80,'Small stones must stay within the static geometry budget')
const fractured=capture(quad=>gardenBoulder(quad,53,7,-856,5.6,3.8,2.4,1931,0xaba28b,true))
const authored=[0,1,2,3].map(shape=>capture(quad=>sculptedStone(quad,53,7,-856,5.6,3.8,2.4,shape,.17,0xaba28b)))
for(const shape of authored){
 assert(shape.length>=20&&shape.length<90,'Each authored stone must stay within its closed fracture budget')
 const edges=new Map()
 for(const face of shape)for(let i=0;i<3;i++){
  const key=[face[i],face[(i+1)%3]].map(p=>p.map(n=>n.toFixed(5)).join(',')).sort().join('/')
  edges.set(key,(edges.get(key)||0)+1)
 }
 for(const face of shape)for(const [x,y,z] of face.slice(0,4)){
  assert(y>=7-1e-8&&y<=9.4+1e-8,'Sloping stone caps must stay within their support and terrace height')
 }
 assert([...edges.values()].every(n=>n===2),'Authored fracture faces must form a closed hull without cracks')
 // All hull vertices must stay behind each outward fracture plane. This
 // rejects an inward picture-frame ring even when its mesh remains closed.
 for(const [a,b,c] of shape){
  const u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i])
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const distances=shape.flatMap(f=>f.slice(0,3)).map(p=>n.reduce((s,k,i)=>s+k*(p[i]-a[i]),0))
  assert(Math.min(...distances)>-1e-7||Math.max(...distances)<1e-7,
   'Broad fracture faces must remain convex, without a recessed polygon border')
 }

}
const hero=capture(q=>heroStone(q,53,7,-856,5.6,3.8,2.4,.17,0xaba28b))
assert.deepEqual(hero,capture(q=>heroStone(q,53,7,-856,5.6,3.8,2.4,.17,0xaba28b)))
assert(hero.length<64,'Authored main stone must retain a small static budget')
const heroEdges=new Map();let volume=0
for(const [a,b,c] of hero){
 for(const p of [a,b,c])assert(p[1]>=7-1e-8&&p[1]<=9.4+1e-8)
 for(const [u,v] of [[a,b],[b,c],[c,a]]){
  const key=[u,v].map(p=>p.map(n=>n.toFixed(5)).join(',')).sort().join('/')
  heroEdges.set(key,(heroEdges.get(key)||0)+1)
 }
 // Translate before signed volume to avoid cancellation at world coordinates.
 const A=a.map((n,i)=>n-[53,7,-856][i]),B=b.map((n,i)=>n-[53,7,-856][i]),C=c.map((n,i)=>n-[53,7,-856][i])
 volume+=(A[0]*(B[1]*C[2]-B[2]*C[1])+A[1]*(B[2]*C[0]-B[0]*C[2])+A[2]*(B[0]*C[1]-B[1]*C[0]))/6
}
assert([...heroEdges.values()].every(n=>n===2),'Authored stone must form one watertight shell')
assert(volume>8&&volume<5.6*3.8*2.4,'Closed stone must have outward winding and finite physical volume')
assert.notDeepEqual(authored[0],authored[1])
for(const [a,b,c,d] of [...faces,...fractured,...authored.flat()]){
 const sub=(p,q)=>p.map((n,i)=>n-q[i])
 const ab=sub(b,a),ac=sub(c,a),ad=sub(d,a)
 const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
 assert(Math.abs(n.reduce((sum,v,i)=>sum+v*ad[i],0))<1e-8,
  'Stone facets must be planar to avoid diagonal lighting seams')
}
for(let ring=0;ring<3;ring++)for(let i=0;i<11;i++){
 assert.deepEqual(faces[ring*11+i][3],faces[(ring+1)*11+i][0],'Adjacent strata must meet without gaps')
}
// Warped panels must choose the diagonal with the least normal discontinuity.
const foldScore=([a,b])=>{
 const n=([A,B,C])=>{
  const u=B.map((v,i)=>v-A[i]),v=C.map((v,i)=>v-A[i]);const q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const l=Math.hypot(...q);return q.map(v=>v/l)
 };const A=n(a),B=n(b);return A.reduce((s,v,i)=>s+v*B[i],0)
}
for(const D of [[0,1,.3],[0,1,-.5],[0,1,0]]){
 const A=[0,0,0],B=[2,0,.1],C=[2,1,.4],chosen=fractureTriangles(A,B,C,D)
 assert(foldScore(chosen)>=Math.max(foldScore([[A,B,C],[A,C,D]]),foldScore([[A,B,D],[B,C,D]]))-1e-10)
}
assert(hasSurfaceCoordinates(westRockSurface))
assert(westRockParts.filter(p=>p.fractions?.length===6).length===1,
 'Only the close central rock receives extra silhouette samples')
assert(westRockParts.every(p=>new Set(p.heights).size>2),
 'Authored shoulder heights must vary locally instead of forming level rings')
for(const part of westRockParts){
 const faces=capture(quad=>westRockPart(quad,()=>7.7,part))
 assert(faces.length<130,'Sector pieces keep the static face budget small')
 const edges=new Map();let volume=0
 for(const face of faces){
  const [a,b,c]=face
  assert.equal(face[5],westRockSurface)
  assert.equal(face[10].length,4)
  for(const [x,y,z] of [a,b,c]){
   assert(x<51&&x>38&&z> -869&&z< -849,'Sector must stay within the western review boundary')
   assert(y>6.8&&y<15.7,'Sector must remain below the terrace and within its buried foot')
  }
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
   const key=[u,v].map(p=>p.map(n=>n.toFixed(5)).join(',')).sort().join('/')
   edges.set(key,(edges.get(key)||0)+1)
  }
  const A=a.map((v,i)=>v-[53,7.7,-856][i]),B=b.map((v,i)=>v-[53,7.7,-856][i]),C=c.map((v,i)=>v-[53,7.7,-856][i])
  volume+=(A[0]*(B[1]*C[2]-B[2]*C[1])+A[1]*(B[2]*C[0]-B[0]*C[2])+A[2]*(B[0]*C[1]-B[1]*C[0]))/6
 }
 assert([...edges.values()].every(n=>n===2),'Every authored sector mass must remain closed')
 assert(volume>1,'Sector faces must have outward winding and positive volume')
 assert.deepEqual(faces,capture(quad=>westRockPart(quad,()=>7.7,part)))
}
const all=capture(quad=>{jinshanRocks({quad,height:()=>7.7});jinshanFootRocks({quad,height:()=>7.7})})
assert(all.length>1500&&all.length<5500)
for(const face of all){
 const points=face.slice(0,4)
 const loX=Math.min(...points.map(p=>p[0])),hiX=Math.max(...points.map(p=>p[0]))
 const loZ=Math.min(...points.map(p=>p[2])),hiZ=Math.max(...points.map(p=>p[2]))
 assert(hiZ<=-843||loZ>=-829||hiX<=50.8||loX>=55.2,
  'New rock faces must leave the 4.4 m central stair approach and arrival clear')
}
const terrain=(x,z)=>7.7+.013*(x-53)-.02*(z+856),soil=[]
jinshanGround({height:terrain,quad:(...face)=>soil.push(face)})
assert(soil.length<260,'Root soil and needle litter must stay within a small static face budget')
for(const face of soil)for(const [x,y,z] of face.slice(0,4)){
 assert([x,y,z].every(Number.isFinite))
 const lift=y-terrain(x,z)
 assert(lift>.02&&lift<.08,'Root dressing must follow the terrain without changing walkable height')
 assert(Math.abs(x-53)>2.2||z< -843||z> -829,'Soil dressing must keep the stair approach clear')
}
console.log('Stable stratified rocks, connected rings, bounded geometry and clear Jinshan stair approach checked')
