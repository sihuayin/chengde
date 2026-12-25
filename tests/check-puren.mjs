import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placePurenModel} from '../src/buildings/purenModel.js'
import {isPurenHallFootprint,purenSite} from '../src/buildings/purenSite.js'
import {purenPhoto} from '../src/core/surfaceKinds.js'

const footprint=[[905.7,-1208.2],[930.4,-1211],[928.2,-1230.1],[903.5,-1227.3]]
assert(isPurenHallFootprint(2,footprint))
assert(!isPurenHallFootprint(0,footprint))
assert(!isPurenHallFootprint(2,footprint.map(([x,z])=>[x,z-30])))

let hall
const ground=19.4
const selectDetail=placePurenModel((geometry,material)=>(hall=new Mesh(geometry,material)),
 new MeshBasicMaterial({side:DoubleSide}),()=>ground)
assert.deepEqual(hall.position.toArray(),[purenSite.x,ground,purenSite.z])
const g=hall.geometry,{position,paint,features}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
g.computeBoundingBox()
assert(g.boundingBox.min.z<-70&&g.boundingBox.max.z>96)
assert(g.boundingBox.max.y>11.7&&g.boundingBox.max.y<12.3)
let mapped=0,plaque=0
for(let i=0;i<position.count;i++){
 if(paint.array[4*i+3]!==purenPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 if(u>.375&&u<.75&&v>.333&&v<.667)plaque++
 mapped++
}
assert(mapped>28000&&plaque>=4)
const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(selectDetail(hall.position.clone().add(new Vector3(12,10,28)),1))
assert.deepEqual(g.drawRange,{start:0,count:g.index.count})
hall.updateMatrixWorld(true)

const a=purenSite.angle,front=new Vector3(Math.sin(a),0,Math.cos(a))
const across=new Vector3(Math.cos(a),0,-Math.sin(a))
function probe(offset){
 const eye=hall.position.clone().addScaledVector(front,11.8).addScaledVector(across,offset)
 eye.y+=3.12
 return new Raycaster(eye,front.clone().negate(),0,15).intersectObject(hall)[0]?.distance
}
const centralDepth=probe(0),adjacentDepth=probe(4.89)
assert(adjacentDepth>4&&adjacentDepth<4.7,'Adjacent bays retain timber panels')
assert(centralDepth-adjacentDepth>2.25&&centralDepth-adjacentDepth<2.8,
 'The entrance extends about 2.5 m behind the adjacent shutter panels')
const gate=new Raycaster(new Vector3(922,30,-1125),new Vector3(0,-1,0),0,20)
assert(gate.intersectObject(hall)[0]?.point.y>21,'The gate remains at the independently aligned entrance')
assert(selectDetail(hall.position.clone().add(new Vector3(200,150,232)),1))
assert.deepEqual(g.drawRange,far)
console.log('Puren footprint, recessed entrance, independently aligned gate, UVs and distance geometry checked')
