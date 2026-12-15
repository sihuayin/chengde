// The atlas owns the current and recent models. Keep only their archives and
// the request for the district the camera is approaching.
export function districtArchives(load,decodeBlock,urls=URL){
  const entries=new Map()
  function prepare(id){
    if(!entries.has(id)){
      const controller=new AbortController()
      const entry={controller}
      entries.set(id,entry)
      entry.pending=load(id,controller.signal).then(({files})=>{
        controller.signal.throwIfAborted()
        entry.block=files['blocks-'+id+'.json']
        entry.image=urls.createObjectURL(new Blob([files['r'+id+'.webp']],{type:'image/webp'}))
      }).catch(error=>{
        if(entries.get(id)===entry)entries.delete(id)
        throw error
      })
    }
    return entries.get(id).pending
  }
  function retain(ids){
    for(const [id,entry] of entries){
      if(ids.includes(id))continue
      entries.delete(id)
      entry.controller.abort()
      if(entry.image)urls.revokeObjectURL(entry.image)
    }
  }
  return {
    prepare,retain,
    texture:id=>entries.get(id).image,
    block:id=>decodeBlock(entries.get(id).block)
  }
}
