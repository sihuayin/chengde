import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {isPuleTerraceFootprint,placePuleModel,puleSite} from '../src/buildings/puleModel.js'
import {pulePhoto} from '../src/core/surfaceKinds.js'

const originalFootprint=[[1352.4,-1817.5],[1306.8,-1814.9],[1309.4,-1769.6],[1355,-1772.1]]
assert(isPuleTerraceFootprint(2,originalFootprint))
assert(!isPuleTerraceFootprint(2,originalFootprint.map(([x,z])=>[x-26,z])))

let model
const ground=66.5
const select=placePuleModel((geometry,material)=>(model=new Mesh(geometry,material)),
 new MeshBasicMaterial({side:DoubleSide}),()=>ground)
assert.equal(model.position.x,puleSite.x)
assert.equal(model.position.z,puleSite.z)
const g=model.geometry,{position,features,paint}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(index=>index<position.count))
g.computeBoundingBox()
const {min,max}=g.boundingBox
assert(min.x < -33 && max.x > 23 && max.y > 33 && max.y < 34)
let mapped=0
for(let i=0;i<position.count;i++){
 if(paint.array[i*4+3]!==pulePhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 mapped++
}
assert(mapped>60000)

const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(select(model.position.clone().add(new Vector3(-29,16,7)),1))
assert(g.drawRange.start===0&&g.drawRange.count>far.count&&g.drawRange.count<g.index.count)
model.updateMatrixWorld(true)
const rotation=-Math.PI/2+.10
const facing=new Vector3(Math.sin(rotation),0,Math.cos(rotation))
const across=new Vector3(Math.cos(rotation),0,-Math.sin(rotation))
function probe(u){
 const eye=model.position.clone().addScaledVector(facing,19.45).addScaledVector(across,u)
 eye.y+=5.94
 const [hit]=new Raycaster(eye,facing.clone().negate(),0,10).intersectObject(model)
 return hit?.distance
}
assert(probe(-7.52)>4,'The upper terrace arch must be recessed')
assert(probe(-4.5)<2,'The masonry next to the arch must remain solid')
assert(select(model.position.clone().add(new Vector3(150,110,95)),1))
assert.deepEqual(g.drawRange,far)
console.log('Pule surveyed footprint, west-facing arch, photo UVs and roof LOD checked')
