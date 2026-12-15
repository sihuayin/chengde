// Keep small JPEG copies locally. Original PNG downloads remain independent.
export function album(){
 let database
 const memory=[]
 function open(){
  database??=new Promise((ok,fail)=>{
   const request=indexedDB.open('chengde-album',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('pictures',{keyPath:'id'})
   request.onerror=request.onblocked=()=>fail(Error('album unavailable'))
   request.onsuccess=()=>ok(request.result)
  })
  return database
 }
 async function store(mode,action){
  const db=await open()
  return new Promise((ok,fail)=>{
   const tx=db.transaction('pictures',mode)
   const query=action(tx.objectStore('pictures'))
   tx.oncomplete=()=>ok(query.result)
   tx.onerror=tx.onabort=()=>fail(tx.error)
  })
 }
 async function page(limit=12,before=Infinity){
  let rows=[]
  try{
   const db=await open()
   rows=await new Promise((ok,fail)=>{
    const list=[],tx=db.transaction('pictures','readonly')
    const r=tx.objectStore('pictures').openCursor(Number.isFinite(before)?IDBKeyRange.upperBound(before,true):null,'prev')
    r.onsuccess=()=>{
     const cursor=r.result
     if(cursor&&list.length<limit){list.push(cursor.value);cursor.continue()}
    }
    tx.oncomplete=()=>ok(list)
    tx.onabort=tx.onerror=()=>fail(tx.error)
   })
  }catch{}
  return rows.concat(memory.filter(q=>q.id<before)).sort((a,b)=>b.id-a.id).slice(0,limit)
 }
 async function list(){
  let saved=[]
  try{saved=await store('readonly',s=>s.getAll())}catch{}
  return saved.concat(memory).sort((a,b)=>b.id-a.id)
 }
 async function add(image,title){
  await image.decode()
  const c=document.createElement('canvas'),scale=Math.min(1,2560/Math.max(image.naturalWidth,image.naturalHeight))
  c.width=Math.round(image.naturalWidth*scale);c.height=Math.round(image.naturalHeight*scale)
  c.getContext('2d').drawImage(image,0,0,c.width,c.height)
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.91))
  if(!blob)throw Error('image encoding failed')
  const entry={id:Date.now(),title,blob}
  try{await store('readwrite',s=>s.put(entry));return true}
  catch{memory.push(entry);return false}
 }
 async function remove(id){
  const j=memory.findIndex(e=>e.id===id)
  if(j!==-1)memory.splice(j,1)
  else await store('readwrite',s=>s.delete(id))
 }
 return {list,add,remove,page}
}
