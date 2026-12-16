import {emptyTrail,readTrail,encodeTrack} from './trackData.js'
import {JourneyConflict} from './trailStore.js'

const legacyKey='chengde.trail.1'
const stamp=()=>String(Math.round(performance.timeOrigin*1000+performance.now()*1000)).padStart(16,'0')+
 '-'+Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(16).padStart(8,'0')).join('')

export function trail(store,onStatus=()=>{},storage=()=>localStorage){
 const unsaved=new Map()
 let data=emptyTrail(),active=false,id=null,owner=null,selecting=false,age=0,sequence=0
 let keys=[],dirty=new Set(),failed=false,queue=Promise.resolve()
 let legacy
 try{legacy=readTrail(JSON.parse(storage().getItem(legacyKey)))}catch{}
 if(legacy?.route.length){data=legacy;id='legacy';keys=data.lines.map((_,i)=>i);sequence=keys.length}
 async function refresh(){
  await queue
  if(active||failed)return
  try{
   if(legacy?.route.length){
    await store.migrate(legacy)
    legacy=null
   }
   const record=await store.latest()
   if(active||failed||!record)return
   ;({id,keys,data}=record)
   sequence=(keys.at(-1)??-1)+1
   owner=null;selecting=false;dirty.clear()
  }catch{/* A saved legacy record is still readable when IndexedDB is unavailable. */}
 }
 function save(){
  if(!owner)return queue
  const {lines,...progress}=data
  const header={...progress,id,owner,keys:keys.slice()}
  const changed=new Map(keys.flatMap((key,i)=>dirty.has(key)?[[key,lines[i].slice()]]:[]))
  const requested=selecting
  dirty.clear();selecting=false
  queue=queue.then(async()=>{
   const prior=unsaved.get(header.id)
   const parts=new Map([...(prior?.changed??[]),...changed])
   try{
    await store.write(header,parts,requested||prior?.requested)
    unsaved.delete(header.id)
   }catch(error){
    unsaved.set(header.id,{header,changed:parts,requested:requested||prior?.requested,
     record:encodeTrack({...progress,lines}),conflict:error instanceof JourneyConflict})
   }
   failed=unsaved.size>0
   onStatus(failed)
  })
  return queue
 }
 async function retry(){
  await queue
  for(const [key,entry] of unsaved){
   if(key===id)continue
   try{
    const {header,changed,requested,record,conflict}=entry
    if(conflict){
     const {lines}=JSON.parse(record)
     await store.write({...header,id:header.owner},new Map(header.keys.map((key,i)=>[key,lines[i]])),true)
    }else await store.write(header,changed,requested)
    unsaved.delete(key)
   }catch{}
  }
  if(unsaved.get(id)?.conflict){
   unsaved.delete(id)
   id=owner;selecting=true
   for(const key of keys)dirty.add(key)
  }
  return save()
 }
 function begin(route,step,resume=false){
  if(!resume){
   id=stamp();data={lines:[],route:route.slice(),step};keys=[];dirty=new Set();sequence=0
  }else if(data.step!==step){data.step=step;delete data.arrived}
  if(!active||!resume){owner=stamp();selecting=true}
  if(selecting)for(const key of keys)dirty.add(key)
  age=0;active=true
 }
 function sample(p,dt,transfer=false){
  if(!active||!p||data.completed)return
  age+=dt
  if(age<.4&&!transfer)return
  age=0
  const last=data.lines.at(-1)?.at(-1)
  const d=last?Math.hypot(last[0]-p.x,last[2]-p.z):Infinity
  if(d<1.2&&!transfer)return
  if(d>35||transfer){
   data.lines.push([]);keys.push(sequence++)
   if(keys.length>120){dirty.delete(keys.shift());data.lines.shift()}
  }
  const line=data.lines.at(-1)
  line.push([p.x,p.y,p.z].map(v=>Math.round(v*100)/100))
  if(line.length>6000)line.splice(0,1000)
  dirty.add(keys.at(-1))
  if(line.length%10===1)save()
 }
 function arrive(){
  data.arrived=true
  if(data.step===data.route.length-1)data.completed=true
  return save()
 }
 function stop(){active=false;return save()}
 async function history(strict=true){
  await queue
  let records=[]
  try{records=await store.history()}catch(error){if(strict)throw error}
  return [...new Set([...records,...Array.from(unsaved.values(),entry=>entry.record)])]
 }
 const exportJSON=()=>encodeTrack(data)
 return {begin,stop,sample,save,retry,arrive,refresh,history,exportJSON,
  get active(){return active},get failed(){return failed},get data(){return data}}
}
