export function routeBackground(snapshot){
 const waiting=new Map()
 let worker,serial=0
 function start(){
  const url=URL.createObjectURL(new Blob([ROUTE_SOURCE],{type:'text/javascript'}))
  try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  worker.onmessage=({data:{id,result,error}})=>{
   waiting.get(id)?.(result,error)
  }
  const fail=event=>{
   event.preventDefault()
   worker.terminate();worker=null
   for(const finish of waiting.values())finish(null,true)
  }
  worker.onerror=worker.onmessageerror=fail
  try{worker.postMessage({init:snapshot()})}
  catch(error){worker.terminate();worker=null;throw error}
 }
 return (method,ids,signal)=>new Promise((resolve,reject)=>{
  if(signal?.aborted){resolve(null);return}
  if(!worker)start()
  const id=++serial
  const cancel=()=>{
   worker?.postMessage({id,cancel:true})
   complete(null)
  }
  function complete(result,error){
   signal?.removeEventListener('abort',cancel)
   waiting.delete(id)
   if(error)reject(Error('route worker failed'))
   else resolve(result)
  }
  waiting.set(id,complete)
  signal?.addEventListener('abort',cancel,{once:true})
  try{worker.postMessage({id,method,ids})}
  catch{complete(null,true)}
 })
}
