import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeAnyuanModel} from '../src/buildings/anyuanModel.js'
import {anyuanSite} from '../src/buildings/anyuanSite.js'
import {anyuanPhoto} from '../src/core/surfaceKinds.js'

let hall
const ground=58.5
const selectDetail=placeAnyuanModel((geometry,material)=>(hall=new Mesh(geometry,material)),
 new MeshBasicMaterial({side:DoubleSide}),()=>ground)
assert.deepEqual(hall.position.toArray(),[anyuanSite.x,ground,anyuanSite.z])
const g=hall.geometry,{position,features,paint}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
g.computeBoundingBox()
assert(g.boundingBox.max.y>28.8&&g.boundingBox.max.y<29.1)
assert(g.boundingBox.min.x< -54&&g.boundingBox.max.x>21)
let mapped=0,plaque=0
for(let i=0;i<position.count;i++){
 if(paint.array[4*i+3]!==anyuanPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 if(u>.25&&u<.50&&v>.333&&v<.667)plaque++
 mapped++
}
assert(mapped>25000&&plaque>=4)
const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(selectDetail(hall.position.clone().add(new Vector3(-26,12,19)),1))
assert.deepEqual(g.drawRange,{start:0,count:g.index.count})
hall.updateMatrixWorld(true)
const a=anyuanSite.angle,front=new Vector3(Math.sin(a),0,Math.cos(a))
const across=new Vector3(Math.cos(a),0,-Math.sin(a))
function fromFront(offset,height){
 const eye=hall.position.clone().addScaledVector(front,14.8).addScaledVector(across,offset)
 eye.y+=height
 return new Raycaster(eye,front.clone().negate(),0,12).intersectObject(hall)[0]?.distance
}
for(const offset of [-3.56,0,3.56])assert(fromFront(offset,2.62)>6,'Each of the three portals has a deep vault')
assert(fromFront(1.9,2.62)<4,'The stone pier between portals stays solid')
const approach=hall.position.clone().addScaledVector(front,24)
approach.y+=7
const pavement=new Raycaster(approach,new Vector3(0,-1,0),0,8).intersectObject(hall)[0]
assert(pavement,'Paving in the middle of the approach must follow the surveyed roll of the terrain')
assert(Math.abs(pavement.point.y-ground-1.01)<.37)
assert(selectDetail(hall.position.clone().add(new Vector3(-175,135,102)),1))
assert.deepEqual(g.drawRange,far)
console.log('Anyuan hall axis, three deep archways, photo UVs and distance geometry checked')
