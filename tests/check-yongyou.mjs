import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeYongyouModel} from '../src/buildings/yongyouModel.js'
import {yongyouPhoto} from '../src/core/surfaceKinds.js'

let pagoda
const selectDetail=placeYongyouModel((geometry,material)=>(pagoda=new Mesh(geometry,material)),
 new MeshBasicMaterial({side:DoubleSide}),6,15.7,-1929)
const g=pagoda.geometry,p=g.attributes.position,uv=g.attributes.features
assert(p.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<p.count))
g.computeBoundingBox()
const {min,max}=g.boundingBox
assert(min.y<-3&&max.y>=66&&max.y<68)
assert(min.x<-11&&max.x>11&&max.x<14)
assert(min.z<-9&&max.z>21&&max.z<22)
let mapped=0
for(let i=0;i<p.count;i++){
 if(g.attributes.paint.array[i*4+3]!==yongyouPhoto)continue
 const u=uv.getX(i),v=uv.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 mapped++
}
assert(mapped>12000)
const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(selectDetail(new Vector3(27,64,-1902),1))
assert(g.drawRange.start===0&&g.drawRange.count>far.count)
pagoda.updateMatrixWorld(true)
let base=3.49
for(const [tier,h] of [7.42,6.47,6.23,6.10,5.97,5.77,5.59,5.36,5.13].entries()){
 const y=15.7+base+(tier?.30*h:1.0)
 const probe=x=>new Raycaster(new Vector3(x,y,-1896),new Vector3(0,0,-1),0,40)
 const [wall]=probe(8).intersectObject(pagoda)
 const [recess]=probe(6).intersectObject(pagoda)
 assert(wall&&recess)
 assert(wall.point.z-recess.point.z>.50,'Each of the nine tiers must have a deep central window recess')
 base+=h
}
assert(selectDetail(new Vector3(107,77,-1800),1))
assert.deepEqual(g.drawRange,far)
console.log('Yongyou pagoda nine real arched recesses, finial height, photo UVs and LOD checked')
