import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeLizhengModel} from '../src/buildings/lizhengModel.js'
import {lizhengMasonry} from '../src/buildings/resortMasonry.js'
import {gateInscription} from '../src/core/surfaceKinds.js'

function record(blenderModel){
 const quads=[],lights=[],wings=[]
 lizhengMasonry({x:-361,y:14,z:-7,height:()=>13.8,blenderModel,
  box(){},quad:(...args)=>quads.push(args),line:(...args)=>wings.push(args),placeLamp:(...args)=>lights.push(args)})
 return {quads,lights,wings}
}

const original=record()
let gate,selectDetail
const detail=record((x,y,z)=>{
 assert.equal(gate,undefined)
 assert.deepEqual([x,y,z],[-361,14,-7])
 selectDetail=placeLizhengModel((g,m)=>(gate=new Mesh(g,m)),new MeshBasicMaterial({side:DoubleSide}),x,y,z)
})
assert.equal(detail.quads.length,1)
assert.equal(detail.quads[0][5],gateInscription)
assert.deepEqual(detail.quads,original.quads.filter(p=>p[5]===gateInscription))
assert.deepEqual(detail.lights,original.lights)
assert.deepEqual(detail.wings,original.wings)
const g=gate.geometry,p=g.attributes.position
assert(p.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<p.count))
assert.equal(g.attributes.features.count,p.count)
g.computeBoundingBox()
const {min,max}=g.boundingBox
assert(min.x>-18.3&&max.x>18&&max.x<18.3)
assert(min.y===-4&&max.y>20&&max.y<21)
assert(min.z>-7.45&&max.z>7&&max.z<7.45)
const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(selectDetail(new Vector3(-361,16,2),1))
assert(g.drawRange.start===0&&g.drawRange.count>far.count&&g.drawRange.count<g.index.count)
gate.updateMatrixWorld(true)
const entranceHits=(x,y)=>new Raycaster(new Vector3(-361+x,14+y,2),new Vector3(0,0,-1),0,17).intersectObject(gate)
for(const x of [-1.7,0,1.7])for(const y of [.30,1.8,4.6]){
 assert.equal(entranceHits(x,y).length,0,'The open central gate must clear walking and dolly cameras')
}
for(const x of [-10.5,9.5])assert(entranceHits(x,1.8).length>0,'The side doors should remain closed')
assert(selectDetail(new Vector3(-418,77,69),1))
assert.deepEqual(g.drawRange,far)
console.log('Blender Lizheng Gate, central passage and side doors, original plaque and lamps, and distance roof checked')
