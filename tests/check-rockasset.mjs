import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {westRockAsset,rockAssetMesh,rockAtlasLayout} from '../src/buildings/westRockAsset.js'
import {westRockAtlas} from '../src/environment/westRockAtlas.js'
import {rockAssetLevel,placeWestRock} from '../src/buildings/westRockLOD.js'
import {Scene,MeshBasicMaterial} from 'three'

const near=rockAssetMesh(()=>7.7,true),far=rockAssetMesh(()=>7.7,false)
assert.deepEqual(near,rockAssetMesh(()=>7.7,true))
assert(near.length>far.length&&near.length<500)
for(const mesh of [near,far])for(let id=0;id<westRockAsset.length;id++){
 const edges=new Map(),directions=new Map();let volume=0
 const faces=mesh.filter(t=>t.id===id)
 for(const {p,uv} of faces){
  assert(p.flat().concat(uv.flat()).every(Number.isFinite))
  for(const [x,y,z] of p)assert(x>37&&x<52&&z> -870&&z< -848&&y>=7&&y<15.7,'Keep the asset inside the western support envelope')
  for(const [u,v] of uv){
   assert(Math.floor(u*4)===id%4&&Math.floor(v*3)===Math.floor(id/4),'Each stone must stay inside its padded material tile')
  }
  for(let i=0;i<3;i++){
   const key=[p[i],p[(i+1)%3]].map(q=>q.map(v=>v.toFixed(6)).join(',')).sort().join('/')
   edges.set(key,(edges.get(key)||0)+1)
   const from=p[i].map(v=>v.toFixed(6)).join(','),to=p[(i+1)%3].map(v=>v.toFixed(6)).join(',')
   directions.set(key,(directions.get(key)||0)+(from<to?1:-1))
  }
  const [a,b,c]=p.map(q=>q.map((v,i)=>v-[53,7.7,-856][i]))
  volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6
 }
 assert([...edges.values()].every(n=>n===2),'Both detail levels must close each stone without cracks')
 assert([...directions.values()].every(n=>n===0),'Shared edges must have opposite winding')
 assert(volume>0,'Each stone must have outward winding')
}
const bounds=mesh=>[0,1,2].flatMap(k=>[Math.min(...mesh.flatMap(t=>t.p.map(p=>p[k]))),Math.max(...mesh.flatMap(t=>t.p.map(p=>p[k])))])
assert.deepEqual(bounds(near),bounds(far),'Interior spalls must not change the LOD silhouette')
assert.equal(rockAssetLevel(104,1,0),0)
assert.equal(rockAssetLevel(106,1,0),1)
assert.equal(rockAssetLevel(90,1,1),1)
assert.equal(rockAssetLevel(85,1,1),0)
assert.equal(rockAssetLevel(140,1.48,0),0,'Telephoto views retain close detail longer')
const a=westRockAtlas(),b=westRockAtlas()
assert.equal(a.width,512);assert.equal(a.height,384);assert.deepEqual(a.data,b.data)
const {cell,pad}=rockAtlasLayout
for(let id=0;id<westRockAsset.length;id++){
 const x=id%4*cell,y=Math.floor(id/4)*cell
 const px=(u,v)=>a.data.slice(((y+v)*a.width+x+u)*4,((y+v)*a.width+x+u)*4+4)
 assert.deepEqual(px(0,pad),px(pad,pad),'Texture gutters must extend edge data')
}
const scene=new Scene(),material=new MeshBasicMaterial(),update=placeWestRock(scene,material,()=>7.7)
assert.equal(scene.children.length,1)
const mesh=scene.children[0],detail=mesh.geometry
update(new Vector3(500,20,-856),1);assert.notEqual(mesh.geometry,detail)
update(new Vector3(38,13,-860),1);assert.equal(mesh.geometry,detail)
assert.equal(mesh.geometry.index,null,'Dedicated LOD asset must bypass static index packing')
console.log(`Closed authored rocks, padded atlas and silhouette-preserving LOD checked (${near.length}/${far.length} triangles)`)
