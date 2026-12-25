import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placePutuoModel} from '../src/buildings/putuoModel.js'
import {putuoPhoto} from '../src/core/surfaceKinds.js'

const origin=new Vector3(-1008,117,-3630)
let mesh
const selectDetail=placePutuoModel((geometry,material)=>(mesh=new Mesh(geometry,material)),
 new MeshBasicMaterial({side:DoubleSide}),...origin)
const g=mesh.geometry,{position,features,paint}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
g.computeBoundingBox()
const {min,max}=g.boundingBox
assert(min.x<-46&&max.x>46&&max.x<48)
assert(min.z<-37&&max.z>37&&max.z<40)
assert(min.y<0&&max.y>50&&max.y<52)
let photoVertices=0
let lapVertices=0
for(let i=0;i<position.count;i++){
 if(paint.array[i*4+3]!==putuoPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 photoVertices++
 if(v<.25)lapVertices++
}
assert(photoVertices>50000&&lapVertices>40000)

const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(selectDetail(origin.clone().add(new Vector3(22,43,0)),1))
assert.deepEqual(g.drawRange,{start:0,count:g.index.count})
mesh.updateMatrixWorld(true)
const height=(x,z,top=72)=>{
 const [hit]=new Raycaster(origin.clone().add(new Vector3(x,top,z)),new Vector3(0,-1,0),0,top)
  .intersectObject(mesh)
 assert(hit)
 return hit.point.y-origin.y
}
assert(height(0,0)>50)
assert(height(14.37,0,39)<36.72,'The hall core must sit below the lower copper roof')
assert(Math.abs(height(22,0)-24.49)<.20,'The courtyard beside the hall must remain open above the paving')
assert(Math.abs(height(34,0)-36.54)<.12,'The outer terrace joins the gallery without a gap')
assert(selectDetail(origin.clone().add(new Vector3(155,100,170)),1))
assert.deepEqual(g.drawRange,far)
console.log('Putuo roof, open courtyard, outer terrace, photo UVs and near/far geometry checked')
