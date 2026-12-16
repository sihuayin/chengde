import {worldIndex} from '../explore/network.js'
import {planner} from '../explore/roads.js'
import {terrainHeight} from '../core/dataset.js'
import {roadTrip} from './travel.js'
import {findRoute} from '../explore/routePlanning.js'

let roads,index
const pending=new Map()
self.onmessage=async({data:{init,id,method,ids,cancel}})=>{
 if(init){
  const {data,rows,paths,heights,fixtures}=init
  index=worldIndex(data,{rows},paths,terrainHeight(heights),fixtures)
  let graph
  Object.defineProperty(index,'graph',{get:()=>graph??=planner(index)})
  roads=roadTrip(index)
  return
 }
 if(cancel){pending.delete(id);return}
 pending.set(id,true)
 try{
  const result=method==='navigate'?findRoute(index,ids):
   method==='walkLeg'?roads.walk(...ids):await roads[method](ids,()=>pending.has(id))
  if(pending.has(id))self.postMessage({id,result})
 }catch{
  if(pending.has(id))self.postMessage({id,error:true})
 }finally{pending.delete(id)}
}
