import {packGeometry} from './packGeometry.js'

self.onmessage=({data:{id,geometry}})=>{
 try{
  const tiles=packGeometry(geometry)
  const buffers=tiles.flatMap(({positions,rgba,idx,uv})=>{
   const result=[positions.buffer,rgba.buffer,idx.buffer]
   if(uv)result.push(uv.buffer)
   return result
  })
  self.postMessage({id,tiles},buffers)
 }catch{
  // The caller retains the input arrays and can pack this geometry locally.
  self.postMessage({id})
 }
}
