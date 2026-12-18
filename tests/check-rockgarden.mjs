import assert from 'node:assert/strict'
import {gardenBoulder,jinshanRocks,jinshanFootRocks} from '../src/buildings/gardenRocks.js'
import {gardenRock,hasSurfaceCoordinates} from '../src/core/surfaceKinds.js'

const capture=build=>{
 const faces=[]
 build((...a)=>{
  assert(a.flat(Infinity).every(Number.isFinite),'Rock coordinates and surface parameters must be finite')
  assert.equal(a[5],gardenRock)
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
for(const [a,b,c,d] of [...faces,...fractured]){
 const sub=(p,q)=>p.map((n,i)=>n-q[i])
 const ab=sub(b,a),ac=sub(c,a),ad=sub(d,a)
 const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
 assert(Math.abs(n.reduce((sum,v,i)=>sum+v*ad[i],0))<1e-8,
  'Stone facets must be planar to avoid diagonal lighting seams')
}
for(let ring=0;ring<3;ring++)for(let i=0;i<11;i++){
 assert.deepEqual(faces[ring*11+i][3],faces[(ring+1)*11+i][0],'Adjacent strata must meet without gaps')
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
console.log('Stable stratified rocks, connected rings, bounded geometry and clear Jinshan stair approach checked')
