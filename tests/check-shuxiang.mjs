import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeShuxiangModel} from '../src/buildings/shuxiangModel.js'
import {shuxiangSite} from '../src/buildings/shuxiangSite.js'
import {shuxiangPhoto} from '../src/core/surfaceKinds.js'

const ground=59.40625
let hall
const selectDetail=placeShuxiangModel((geometry,material)=>(hall=new Mesh(geometry,material)),
 new MeshBasicMaterial({side:DoubleSide}),()=>ground)
assert.deepEqual(hall.position.toArray(),[shuxiangSite.x,ground,shuxiangSite.z])
const g=hall.geometry,{position,paint,features}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
g.computeBoundingBox()
assert(g.boundingBox.min.z< -57&&g.boundingBox.max.z>106)
assert(g.boundingBox.max.y>20&&g.boundingBox.max.y<22)
const groups=[0,0,0]
for(let i=0;i<position.count;i++){
 if(paint.array[i*4+3]!==shuxiangPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 groups[Math.min(2,Math.floor(v*3))]++
}
assert(groups[0]>200&&groups[1]>100&&groups[2]>22000)
const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(selectDetail(hall.position.clone().add(new Vector3(12,12,28)),1))
assert.deepEqual(g.drawRange,{start:0,count:g.index.count})
hall.updateMatrixWorld(true)
const a=shuxiangSite.angle,front=new Vector3(Math.sin(a),0,Math.cos(a))
const across=new Vector3(Math.cos(a),0,-Math.sin(a))
function probe(offset,y){
 const eye=hall.position.clone().addScaledVector(front,10.3).addScaledVector(across,offset)
 eye.y+=y
 return new Raycaster(eye,front.clone().negate(),0,15).intersectObject(hall)[0]?.distance
}
assert(probe(0,3.10)>7.1,'The main doorway is recessed behind seven timber bays')
assert(probe(2.96,3.10)<6.25,'Adjacent bays have closed wooden panels')
const pavilion=new Raycaster(new Vector3(-1747,90,-3664),new Vector3(0,-1,0),0,46)
const apex=pavilion.intersectObject(hall)[0]
assert(apex&&apex.point.y>79&&apex.point.y<81,'The octagonal pavilion is independently aligned on the rear hill')
assert(selectDetail(hall.position.clone().add(new Vector3(185,112,170)),1))
assert.deepEqual(g.drawRange,far)
console.log('Shuxiang entrance, detached Baoxiang Pavilion, mapped stone and tile LOD checked')
