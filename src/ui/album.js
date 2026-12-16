import {trailStore} from './trailStore.js'
// Keep small JPEG copies locally. Original PNG downloads remain independent.
export function album(){
 let database
 const memory=[]
 const newest=(a,b)=>a.id===b.id?0:typeof a.id!==typeof b.id?(typeof a.id==='string'?-1:1):a.id>b.id?-1:1
 function open(){
  database??=new Promise((ok,fail)=>{
   const request=indexedDB.open('chengde-album',3)
   request.onupgradeneeded=e=>{
    if(e.oldVersion===0)request.result.createObjectStore('pictures',{keyPath:'id'})
    if(e.oldVersion<2)request.result.createObjectStore('tracks',{autoIncrement:true})
    request.result.createObjectStore('journeys',{keyPath:'id'}).createIndex('selected','selected')
    request.result.createObjectStore('journeyLines')
   }
   let blocked=false
   request.onerror=()=>fail(request.error)
   request.onblocked=()=>{blocked=true;fail(Error('album unavailable'))}
   request.onsuccess=()=>{
    const db=request.result
    if(blocked){db.close();return}
    db.onversionchange=()=>{db.close();database=null}
    ok(db)
   }
  }).catch(error=>{database=null;throw error})
  return database
 }
 async function store(names,mode,action){
  const db=await open()
  return new Promise((ok,fail)=>{
   const tx=db.transaction(names,mode)
   tx.onabort=()=>fail(tx.error||Error('album transaction failed'))
   try{
    const result=action(tx)
    tx.oncomplete=()=>ok(result())
   }catch(error){tx.abort();fail(error)}
  })
 }
 async function page(limit=12,before=null){
  let rows=[]
  try{
   rows=await store('pictures','readonly',tx=>{
    const list=[]
    const cursor=tx.objectStore('pictures').openCursor(before===null?null:IDBKeyRange.upperBound(before,true),'prev')
    cursor.onsuccess=()=>{
     const entry=cursor.result
     if(entry&&list.length<limit){list.push(entry.value);entry.continue()}
    }
    return ()=>list
   })
  }catch{}
  const recent=memory.filter(q=>before===null||typeof before==='string'&&q.id<before)
  return rows.concat(recent).sort(newest).slice(0,limit)
 }
 async function list(){
  const saved=await store('pictures','readonly',tx=>{
   const query=tx.objectStore('pictures').getAll()
   return ()=>query.result
  })
  return saved.concat(memory).sort(newest)
 }
 async function tracks(strict=true){
  let saved=[]
  try{
   saved=await store('tracks','readonly',tx=>{
    const query=tx.objectStore('tracks').getAll()
    return ()=>query.result
   })
  }catch(error){if(strict)throw error}
  return saved
 }
 async function add(image,title){
  await image.decode()
  const c=document.createElement('canvas'),scale=Math.min(1,2560/Math.max(image.naturalWidth,image.naturalHeight))
  c.width=Math.round(image.naturalWidth*scale);c.height=Math.round(image.naturalHeight*scale)
  c.getContext('2d').drawImage(image,0,0,c.width,c.height)
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.91))
  if(!blob)throw Error('image encoding failed')
  const random=Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('')
  const entry={id:Date.now().toString().padStart(13,'0')+'_'+random,title,blob}
  try{
   await store('pictures','readwrite',tx=>{tx.objectStore('pictures').add(entry);return ()=>true})
   return true
  }catch{memory.push(entry);return false}
 }
 async function remove(id){
  const j=memory.findIndex(e=>e.id===id)
  if(j!==-1)memory.splice(j,1)
  else await store('pictures','readwrite',tx=>{tx.objectStore('pictures').delete(id);return ()=>{}})
 }
 async function restore(pictures,records){
  // Older backups used the timestamp as the entire key. Keep an existing
  // matching JPEG, and give any other legacy JPEG a content-specific key.
  const entries=[]
  for(const picture of pictures){
   if(typeof picture.id!=='number'){entries.push(picture);continue}
   const old=await store('pictures','readonly',tx=>{
    const query=tx.objectStore('pictures').get(picture.id)
    return ()=>query.result
   })
   const bytes=new Uint8Array(await picture.blob.arrayBuffer())
   if(old){
    const previous=new Uint8Array(await old.blob.arrayBuffer())
    if(bytes.length===previous.length&&bytes.every((byte,i)=>byte===previous[i]))continue
   }
   const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
   const suffix=Array.from(hash,byte=>byte.toString(16).padStart(2,'0')).join('')
   entries.push({...picture,id:String(picture.id).padStart(13,'0')+'_'+suffix})
  }
  return store(['pictures','tracks'],'readwrite',tx=>{
   const images=tx.objectStore('pictures'),paths=tx.objectStore('tracks')
   let added=0,addedTracks=0
   for(const picture of entries){
    const query=images.getKey(picture.id)
    query.onsuccess=()=>{
     if(query.result===undefined){images.add(picture);added++}
    }
   }
   const query=paths.getAll()
   query.onsuccess=()=>{
    const known=new Set(query.result)
    for(const record of records)if(!known.has(record)){
     known.add(record);paths.add(record);addedTracks++
    }
   }
   return ()=>({added,addedTracks})
  })
 }
 return {list,add,remove,page,tracks,restore,journeys:trailStore(store)}
}
