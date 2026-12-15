// The book stores only local scene identifiers, numeric camera and environment data.
const key='chengde.journal.1'
export function notebook(size,storage=()=>window.localStorage){
 const valid=i=>Number.isInteger(i)&&i>=0&&i<size
 const list=a=>Array.isArray(a)?[...new Set(a.filter(valid))]:[]
 let persistent=true,raw={}
 try{raw=JSON.parse(storage().getItem(key))||{}}catch{persistent=false}
 const {last}=raw
 const finite=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
 const vector=v=>Array.isArray(v)&&v.length===3&&v.every(x=>finite(x,-50000,50000))
 const choice=k=>Number.isInteger(k)&&k>=0&&k<4
 const safe=last&&valid(last.i)&&choice(last.weather)&&choice(last.season)&&finite(last.light,0,2)&&finite(last.morning,0,1)&&finite(last.fraction,0,1)&&vector(last.eye)&&vector(last.focus)&&finite(last.fov,5,120)
 const book={resume:valid(raw.resume)?raw.resume:null,stars:list(raw.stars),seen:list(raw.seen),route:list(raw.route),last:safe?last:null,welcomed:raw.welcomed===true}
 let saved=''
 function save(){
  const value=JSON.stringify(book)
  if(value===saved)return
  try{storage().setItem(key,value);persistent=true;saved=value}catch{persistent=false}
 }
 function visit(i){
  if(!valid(i))return
  book.seen=[i,...book.seen.filter(n=>n!==i)]
  save()
 }
 function toggle(id,i){
  if(!valid(i)||!['stars','route'].includes(id))return
  const a=book[id],j=a.indexOf(i)
  if(j===-1)a.push(i)
  else a.splice(j,1)
  save()
 }
 function move(index,delta){
  const a=book.route,k=index+delta
  if(k<0||k>=a.length||index<0||index>=a.length)return
  ;[a[k],a[index]]=[a[index],a[k]]
  save()
 }
 return {book,save,visit,toggle,move,get persistent(){return persistent}}
}
