import {walkingRoute} from './ground.js'

export function findRoute(index,{origin,destination,kind}){
 return kind==='drive'?index.graph.path(origin,destination):
  walkingRoute(index,origin,destination,kind==='bike')
}

export function routePlanning(index,background){
 return async (origin,destination,kind,signal)=>{
  const {x,y,z,h,parked}=origin
  const args={origin:{x,y,z,h,parked},destination,kind}
  if(background){
   try{return await background('navigate',args,signal)}
   catch{/* Some browsers block blob workers for offline documents. */}
  }
  await new Promise(resolve=>setTimeout(resolve,0))
  return signal?.aborted?null:findRoute(index,args)
 }
}
