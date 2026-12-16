import {encodeTrack} from './trackData.js'

export class JourneyConflict extends Error {}

export function trailStore(store){
 const tables=['journeys','journeyLines']
 function write(header,changed,select){
  return store(tables,'readwrite',tx=>{
   const sessions=tx.objectStore('journeys'),lines=tx.objectStore('journeyLines')
   const prior=sessions.get(header.id)
   let conflict=false
   prior.onsuccess=()=>{
    const existing=prior.result
    if(existing&&(existing.owner>header.owner||!select&&existing.owner!==header.owner)){
     conflict=true;return
    }
    header.selected=select?header.owner:existing?.selected
    sessions.put(header)
    const keep=new Set(header.keys)
    for(const key of existing?.keys??[])if(!keep.has(key))lines.delete([header.id,key])
    for(const [key,line] of changed)if(keep.has(key))lines.put(line,[header.id,key])
   }
   return ()=>!conflict
  }).then(saved=>{if(!saved)throw new JourneyConflict('journey superseded')})
 }
 function migrate(legacy){
  const {lines,...progress}=legacy
  const keys=lines.map((_,i)=>i)
  return store(tables,'readwrite',tx=>{
   const sessions=tx.objectStore('journeys'),parts=tx.objectStore('journeyLines')
   const prior=sessions.getKey('legacy')
   prior.onsuccess=()=>{
    if(prior.result!==undefined)return
    sessions.add({...progress,id:'legacy',owner:'',selected:'',keys})
    lines.forEach((line,i)=>parts.add(line,['legacy',i]))
   }
   return ()=>{}
  })
 }
 function read(recent){
  return store(tables,'readonly',tx=>{
   const sessions=tx.objectStore('journeys'),parts=tx.objectStore('journeyLines')
   const result=[]
   const headers=recent?sessions.index('selected').openCursor(null,'prev'):sessions.openCursor()
   headers.onsuccess=()=>{
    const cursor=headers.result
    if(!cursor)return
    const {id,keys,route,step,completed,arrived}=cursor.value
    const data={lines:[],route,step,...(arrived?{arrived}:{}),...(completed?{completed}:{})}
    keys.forEach((key,i)=>{
     const line=parts.get([id,key])
     line.onsuccess=()=>{data.lines[i]=line.result}
    })
    result.push({id,keys,data})
    if(!recent)cursor.continue()
   }
   return ()=>result
  })
 }
 return {write,migrate,latest:async()=>(await read(true))[0],history:async()=>(await read(false)).map(({data})=>encodeTrack(data))}
}
