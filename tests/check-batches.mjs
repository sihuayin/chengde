import * as T from 'three'
import assert from 'node:assert/strict'
import {meshWriter} from '../src/core/meshWriter.js'
import {packStatic} from '../src/core/batches.js'
import {roofTile,stationGlass} from '../src/core/surfaceKinds.js'
const scene=new T.Scene(),mat=new T.ShaderMaterial()
const b=meshWriter((g,m)=>{const obj=new T.Mesh(g,m);scene.add(obj);return obj},mat)
for(let j=0;j<20000;j++){
 const x=j%500*4,z=Math.floor(j/500)*4
 const custom=j%5===0&&j%2!==0
 const kind=custom?roofTile:j%2?6:j%5===0?stationGlass:7
 const corners=custom?[[0.125,j],[2,j],[1.75,j+1],[.25,j+1]]:undefined
 b.quad([x,0,z],[x+2,0,z],[x+2,0,z+2],[x,0,z+2],0x13579b,kind,2,2,-1,j,corners)
}
const base=b.flush()
assert.equal(base.geometry.index.array.BYTES_PER_ELEMENT,4)
assert.equal(b.count,0)
const tick=packStatic(scene,mat)
assert(base.children.length>1)
assert.equal(base.children.reduce((n,o)=>n+o.geometry.index.count,0),120000)
for(const obj of base.children){
 const g=obj.geometry
 assert(g.attributes.position.count<65535)
 assert.equal(g.index.array.BYTES_PER_ELEMENT,2)
 for(let i=0;i<g.attributes.position.count;i+=4){
  const {position,paint,features}=g.attributes
  const world=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(obj.matrix)
  const j=Math.round(world.z/4)*500+Math.round(world.x/4)
  const custom=j%5===0&&j%2!==0
  const kind=custom?roofTile:j%2?6:j%5===0?stationGlass:7
  assert.equal(paint.array[i*4+3],kind)
  if(kind===7)assert.equal(features,undefined)
  else{
   assert.equal(features.getY(i),j)
   assert.equal(features.getX(i),custom?.125:-1)
  }
 }
}
tick(new T.Vector3(),1,1)
console.log('20,000 quads across spatial tiles preserved colour, material, long UVs and index ranges')
