import * as T from 'three'
import {packGeometry} from './packGeometry.js'
export {partition} from './packGeometry.js'

function inputs(object,material){
 const geometry=object.geometry
 if(object.material!==material||object.scale.x!==1||object.position.length()||object.children.length||!geometry?.index)return
 const {position,paint,features}=geometry.attributes
 if(!paint||position.count<1000)return
 return {P:position.array,C:paint.array,F:features?.array,I:geometry.index.array}
}

// Submit completed geometry while the remaining city models are being constructed.
export function prepareBatches(){
 let worker,url
 const waits=[],jobs=[],prepared=new Map()
 let submitted=0
 try{
  url=URL.createObjectURL(new Blob([PACK_SOURCE],{type:'text/javascript'}))
  worker=new Worker(url)
  worker.onmessage=({data})=>{
   const {id,tiles}=data
   const {object,done}=jobs[id]
   if(tiles)prepared.set(object,tiles)
   done()
  }
  worker.onerror=e=>{
   e.preventDefault()
   worker.terminate();worker=null
   jobs.forEach(job=>job.done())
  }
 }catch{worker=null}
 return {
  submit(scene,material){
   if(!worker)return
   for(const object of scene.children.slice(submitted)){
    const geometry=inputs(object,material)
    if(!geometry)continue
    const id=jobs.length
    waits.push(new Promise(done=>{
     jobs.push({object,done})
     try{worker.postMessage({id,geometry})}catch{done()}
    }))
   }
   submitted=scene.children.length
  },
  async finish(){
   try{await Promise.all(waits);return prepared}
   finally{worker?.terminate();if(url)URL.revokeObjectURL(url)}
  }
 }
}
export function packStatic(scene,material,prepared=new Map()){
 const tiles=[]
 material.defaultAttributeValues.features=[0,0]
 for(const o of scene.children.slice()){
  const data=inputs(o,material)
  if(!data)continue
  const original=o.geometry
  for(const batch of prepared.get(o)??packGeometry(data)){
   const {positions,rgba,idx,uv,coarse,unit,center,min,max}=batch
   const g=new T.BufferGeometry(),mesh=new T.Mesh(g,material)
   if(uv){
    const attribute=original.attributes.features.isFloat16BufferAttribute?new T.Float16BufferAttribute(uv,2):new T.BufferAttribute(uv,2)
    g.setAttribute('features',attribute)
   }
   g.setAttribute('position',new T.BufferAttribute(positions,3))
   g.setAttribute('paint',new T.BufferAttribute(rgba,4,true))
   g.setIndex(new T.BufferAttribute(idx,1))
   g.boundingBox=new T.Box3(new T.Vector3(...min),new T.Vector3(...max))
   if(unit){
    mesh.position.fromArray(center);mesh.scale.setScalar(unit)
    for(const v of [g.boundingBox.min,g.boundingBox.max])v.sub(mesh.position).divideScalar(unit).round()
   }
   mesh.matrixAutoUpdate=false;mesh.updateMatrix();g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
   tiles.push({mesh,g,coarse,fine:idx.length,s:g.boundingSphere.clone().applyMatrix4(mesh.matrix)})
   o.add(mesh)
  }
  o.geometry=new T.BufferGeometry();o.isMesh=false;original.dispose()
 }
 return (p,tier,zoom)=>{
  for(const {mesh,g,s,coarse,fine} of tiles){
   const d=s.distanceToPoint(p)
   mesh.visible=d<Math.min([2750,4800,16500][tier],Math.max(220,s.radius*[82,155,900][tier])*zoom)+(mesh.visible?90:0)
   const limit=[430,740,3000][tier]*zoom+(g.drawRange.count===fine?75:0)
   g.setDrawRange(0,d>limit?coarse:fine)
  }
 }
}
