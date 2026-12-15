import {decode} from './decode.js'
self.onmessage=({data})=>{
 try{
   const result=decode(data)
   const transfers=Object.values(result.files).map(a=>a.buffer)
   for(const tile of result.tiles||[])transfers.push(tile.positions.buffer,tile.normals.buffer)
   self.postMessage(result,Array.from(new Set(transfers)))
 }catch(e){self.postMessage({error:e.message})}
}
