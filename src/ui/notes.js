// List edits are serialized across tabs. View changes use separate keys so that
// a background tab can save its camera without writing a stale itinerary.
const key='chengde.journal.1'
export {key as notebookKey}
export function notebook(size,storage=()=>window.localStorage,locks=globalThis.navigator?.locks){
 const valid=i=>Number.isInteger(i)&&i>=0&&i<size
 const list=a=>Array.isArray(a)?[...new Set(a.filter(valid))]:[]
 const fields=['route','stars','seen']
 const parsed=(store,k)=>{
  const value=store.getItem(k)
  try{return JSON.parse(value)}catch{return null}
 }
 const readLists=store=>{
  const raw=parsed(store,key)||{}
  return Object.fromEntries(fields.map(k=>[k,list(raw[k])]))
 }
 const book={resume:null,stars:[],seen:[],route:[],last:null,welcomed:false}
 const pending=[]
 let persistent=true
 const finite=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
 const vector=v=>Array.isArray(v)&&v.length===3&&v.every(x=>finite(x,-50000,50000))
 const choice=k=>Number.isInteger(k)&&k>=0&&k<4
 function sync(){
  if(pending.length)return
  try{Object.assign(book,readLists(storage()));persistent=true}catch{persistent=false}
 }
 sync()
 try{
  const store=storage(),legacy=parsed(store,key)||{}
  const scalar=k=>store.getItem(key+'.'+k)===null?legacy[k]:parsed(store,key+'.'+k)
  const last=scalar('last'),resume=scalar('resume')
  const safe=last&&valid(last.i)&&choice(last.weather)&&choice(last.season)&&finite(last.light,0,2)&&finite(last.morning,0,1)&&finite(last.fraction,0,1)&&vector(last.eye)&&vector(last.focus)&&finite(last.fov,5,120)
  book.last=safe?last:null
  book.resume=valid(resume)?resume:null
  book.welcomed=scalar('welcomed')===true
 }catch{persistent=false}
 function set(field,value){
  book[field]=value
  try{
   const store=storage(),name=key+'.'+field,encoded=JSON.stringify(value)
   if(store.getItem(name)!==encoded)store.setItem(name,encoded)
  }catch{persistent=false}
 }
 function update(edit){
  function apply(){
   pending.push(edit)
   let next
   try{next=readLists(storage())}catch{}
   if(next)for(const operation of pending)operation(next)
   else{
    next=Object.fromEntries(fields.map(k=>[k,book[k].slice()]))
    edit(next)
   }
   Object.assign(book,next)
   try{
    const store=storage(),value=JSON.stringify(next)
    // Preserve legacy scalar fields until they get their own keys.
    const raw=parsed(store,key)||{}
    if(JSON.stringify(Object.fromEntries(fields.map(k=>[k,raw[k]])))!==value){
     store.setItem(key,JSON.stringify({...raw,...next}))
    }
    pending.length=0;persistent=true
   }catch{persistent=false}
  }
  return locks?locks.request(key,apply).catch(apply):apply()
 }
 function merge(values){
  return update(state=>{
   for(const k of fields)if(values[k])state[k]=list(state[k].concat(values[k]))
  })
 }
 function visit(i){
  if(!valid(i))return
  return update(state=>{state.seen=[i,...state.seen.filter(n=>n!==i)]})
 }
 function toggle(field,i,selected=!book[field]?.includes(i)){
  if(!valid(i)||!['stars','route'].includes(field))return
  return update(state=>{
   const a=state[field],j=a.indexOf(i)
   if(selected&&j===-1)a.push(i)
   if(!selected&&j!==-1)a.splice(j,1)
  })
 }
 function move(index,delta){
  const id=book.route[index]
  if(!valid(id))return
  return update(state=>{
   const a=state.route,j=a.indexOf(id),k=j+delta
   if(j<0||k<0||k>=a.length)return
   ;[a[k],a[j]]=[a[j],a[k]]
  })
 }
 async function order(before,after,signal){
  await update(state=>{
   if(!signal?.aborted&&state.route.length===before.length&&before.every((id,i)=>id===state.route[i]))state.route=after.slice()
  })
  return after.length===book.route.length&&after.every((id,i)=>id===book.route[i])
 }
 return {book,sync,set,merge,visit,toggle,move,order,get persistent(){return persistent}}
}
