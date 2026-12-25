import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeXumiModel} from '../src/buildings/xumiModel.js'
import {xumiSite} from '../src/buildings/xumiSite.js'
import {xumiPhoto} from '../src/core/surfaceKinds.js'

let mesh
const ground=43.3
const selectDetail=placeXumiModel((geometry,material)=>(mesh=new Mesh(geometry,material)),
 new MeshBasicMaterial({side:DoubleSide}),()=>ground)
assert.deepEqual(mesh.position.toArray(),[xumiSite.x,ground,xumiSite.z])
const g=mesh.geometry,{position,paint,features}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
g.computeBoundingBox()
assert(g.boundingBox.min.z < -33 && g.boundingBox.max.z > 40)
assert(g.boundingBox.min.x < -24 && g.boundingBox.max.x > 24)
assert(g.boundingBox.max.y > 42.7 && g.boundingBox.max.y < 43)
let mapped=0
let copper=0
for(let i=0;i<position.count;i++){
 if(paint.array[i*4+3]!==xumiPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 mapped++
 if(u<.5&&v>.667)copper++
}
assert(mapped>25000&&copper>20000)

const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(selectDetail(mesh.position.clone().add(new Vector3(12,24,22)),1))
assert.deepEqual(g.drawRange,{start:0,count:g.index.count})
mesh.updateMatrixWorld(true)
const angle=Math.PI/60
const front=new Vector3(Math.sin(angle),0,Math.cos(angle))
const across=new Vector3(Math.cos(angle),0,-Math.sin(angle))
function probe(x,z){
 const origin=mesh.position.clone().add(new Vector3(x*Math.cos(angle)+z*Math.sin(angle),65,
  z*Math.cos(angle)-x*Math.sin(angle)))
 const [hit]=new Raycaster(origin,new Vector3(0,-1,0),0,67).intersectObject(mesh)
 return hit?.point.y-ground
}
assert(probe(.04,.07)>42,'The central finial should remain above the twin eaves')
assert(Math.abs(probe(14.4,0)-18.16)<.09,'The narrow inner courtyard stays open to the sky')
assert(Math.abs(probe(22,0)-29.8)<.12,'The paved parapet walk joins the outer terrace')
for(const x of [-23,23]){
 const origin=mesh.position.clone().addScaledVector(across,x).addScaledVector(front,39)
 origin.y+=17.5
 const [hit]=new Raycaster(origin,front.clone().negate(),0,12).intersectObject(mesh)
 assert(hit)
 assert.equal(paint.array[hit.face.a*4+3],xumiPhoto,'Stone backing must stay behind the outer red walls')
 assert(features.getX(hit.face.a)<.25&&features.getY(hit.face.a)>.333&&features.getY(hit.face.a)<.667)
}
assert(selectDetail(mesh.position.clone().add(new Vector3(168,115,176)),1))
assert.deepEqual(g.drawRange,far)
console.log('Xumi roof tier and finial, open inner court, terrace and CC0-photo UVs checked')
