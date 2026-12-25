import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placePuningModel} from '../src/buildings/puningModel.js'
import {puningSite} from '../src/buildings/puningSite.js'
import {puningPhoto} from '../src/core/surfaceKinds.js'

let model
const ground=40.77
const selectDetail=placePuningModel((geometry,material)=>(model=new Mesh(geometry,material)),
 new MeshBasicMaterial({side:DoubleSide}),()=>ground)
const {geometry:g}=model
assert.deepEqual(model.position.toArray(),[puningSite.x,ground,puningSite.z])
assert(g.index.array.every(i=>i<g.attributes.position.count))

g.computeBoundingBox()
assert(g.boundingBox.max.y>38&&g.boundingBox.max.y<39)
assert(g.boundingBox.min.x<-35&&g.boundingBox.max.x>35)
const {features,paint}=g.attributes
let mapped=0
let plaque=0
for(let i=0;i<paint.count;i++){
 if(paint.array[4*i+3]!==puningPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 mapped++
 if(u<.25&&v>.333&&v<.667)plaque++
}
assert(mapped>80000&&plaque>=4)
const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(selectDetail(model.position.clone().add(new Vector3(14,11,28)),1))
assert.deepEqual(g.drawRange,{start:0,count:g.index.count})
model.updateMatrixWorld(true)

const angle=10*Math.PI/180
const front=new Vector3(Math.sin(angle),0,Math.cos(angle))
const across=new Vector3(Math.cos(angle),0,-Math.sin(angle))
const opening=u=>{
 const eye=model.position.clone().addScaledVector(front,15.3).addScaledVector(across,u)
 eye.y+=3.82
 const [hit]=new Raycaster(eye,front.clone().negate(),0,12).intersectObject(model)
 return hit?.distance
}
for(const offset of [-4.5,0,4.5])assert(opening(offset)>6,'Each of the three doors must be recessed')
assert(opening(9)<5,'The bay next to the doors must retain its wood screen')
assert(selectDetail(model.position.clone().add(new Vector3(190,82,130)),1))
assert.deepEqual(g.drawRange,far)
console.log('Mahayana Hall orientation, three recessed entries, plaque UVs and roof LOD checked')
