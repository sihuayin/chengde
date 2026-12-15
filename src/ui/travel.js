import {destination,eta} from '../explore/arrival.js'
import {walkingRoute,landing} from '../explore/ground.js'
import {shots} from '../cinema/views.js'
import {routes} from './guide.js'
import themeWalks from './themeWalks.json'
import {emptyTrail,readTrail,encodeTrack} from './trackData.js'

const place=i=>destination(i,shots[i][0],shots[i][3])
const knowledge=new Map(routes.flat().filter(([id])=>id>=0).map(([id,text])=>[id,text]))
for(const [id,line] of [
 [1,'避暑山庄依山就水。丽正门以北是宫殿区，再往北逐渐过渡到湖区、平原区与山区。'],
 [6,'南营子大街贯穿老城商圈。街道沿线的店名与陈设为艺术创作。'],
 [11,'武烈河穿行于山间谷地，两岸的绿道把滨水空间与桥梁串联起来。'],
 [41,'沿南营子大街步行，可观察临街橱窗、连续铺面和路口信号。'],
 [45,'澹泊敬诚殿位于山庄宫殿区。留意台基、柱础和殿前的匾额。'],
 [7,'从承德大桥向两侧看，山坡与河岸之间的狭长地带构成了城区的骨架。'],
 [8,'承德南站位于主城区以南。可以沿模拟道路向北，循武烈河进入双桥老城。']
])knowledge.set(id,line)
export function caption(i){
 return knowledge.get(i)||shots[i][0]+'　·　'+shots[i][1]
}
export function roadTrip(index,background){
 const cache=new Map()
 function leg(a,b){
  const key=a*shots.length+b
  if(!cache.has(key)){
   const p=place(a),q=place(b)
   const road=index.graph.path(p,q,true)
   cache.set(key,road?{m:road.length,gap:road.walk+road.start}:null)
  }
  return cache.get(key)
 }
 function describe(ids){
  let m=0,gap=0,missed=0
  for(let j=1;j<ids.length;j++){
   const r=leg(ids[j-1],ids[j])
   if(!r){missed++;continue}
   m+=r.m;gap+=r.gap
  }
  return {m,gap,missed,text:'路网可连接部分 '+(m?eta(m,'walk'):'0 米')+(missed?' · '+missed+' 段未连通':'')+(gap>8?' · 不含出入口接驳':'')}
 }
 function walk(ids,k,from){
  const destination=place(ids[k]),start=from||landing(index,place(ids[k-1]))
  if(!start)return null
  let route
  if(ids[k-1]===5&&ids[k]===29&&Math.hypot(start.x+361,start.z-5)<6){
   const mid=walkingRoute(index,start,{x:-361,z:-34})
   const last=mid&&walkingRoute(index,mid.line.at(-1),destination)
   if(last&&last.walk<=8&&mid.length+last.length<400){
    route={...mid,walk:last.walk,length:mid.length+last.length,line:mid.line.concat(last.line.slice(1).map(a=>({...a,s:a.s+mid.length})))}
   }
  }
  route??=walkingRoute(index,start,destination)
  if(!route||route.walk>8)return null
  return {start,route:{...route,destination,maxGap:8}}
 }
 function optimize(ids){
  const remaining=new Set(ids.slice(1)),order=ids.slice(0,1)
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  // Limit graph searches on very long itineraries, then compare the full lengths.
  while(remaining.size){
   const src=order.at(-1),p=place(src)
   const nearest=[...remaining].sort((a,b)=>distance(place(a),p)-distance(place(b),p)).slice(0,ids.length>20?2:5)
   let next=nearest[0],best=Infinity
   for(const b of nearest){
    const r=leg(src,b),score=r?r.m+r.gap:Infinity
    if(score<best){best=score;next=b}
   }
   order.push(next);remaining.delete(next)
  }
  const old=describe(ids),next=describe(order)
  return next.missed<old.missed||next.missed===old.missed&&next.m+next.gap<old.m+old.gap?order:ids.slice()
 }
 const segments=new Map()
 function summarize(legs){
  const missed=legs.filter(length=>length==null).length
  const prefix=missed?legs.indexOf(null):legs.length
  return {legs,missed,prefix,metres:legs.reduce((sum,length)=>sum+(length??0),0)}
 }
 async function inspect(ids,active=()=>true,signal){
  const known=themeWalks.find(row=>row.ids.length===ids.length&&row.ids.every((id,i)=>id===ids[i]))
  if(known)return summarize(known.lengths)
  if(background)return background('inspect',ids,signal)
  const legs=[]
  let from
  for(let k=1;k<ids.length;k++){
   if(!active())return null
   const key=[ids[k-1],ids[k],from?.x,from?.y,from?.z].join('/')
   if(!segments.has(key)){
    await new Promise(resolve=>setTimeout(resolve,0))
    if(!active())return null
    const result=walk(ids,k,from)
    const leg=result?{length:result.route.length,end:result.route.line.at(-1)||result.start}:null
    if(segments.size>=2048)segments.clear()
    segments.set(key,leg)
   }
   const leg=segments.get(key)
   legs.push(leg?.length??null)
   from=leg?.end
  }
  return summarize(legs)
 }
 function improves(next,score){
  if(next.missed!==score.missed)return next.missed<score.missed
  if(next.prefix!==score.prefix)return next.prefix>score.prefix
  return next.metres<score.metres
 }
 async function walkingOrder(ids,active=()=>true,signal){
  const known=themeWalks.filter(row=>row.ids.length===ids.length&&row.ids[0]===ids[0]&&row.ids.every(id=>ids.includes(id)))
  if(!known.length&&background)return (await background('walkingOrder',ids,signal))??ids
  let order=ids,score=await inspect(ids,active,signal)
  if(!score||!active())return ids
  if(known.length){
   for(const row of known){
    const next=summarize(row.lengths)
    if(improves(next,score)){order=row.ids;score=next}
   }
   return order.slice()
  }
  // For a custom itinerary use geographic proximity to propose an order.
  // Validate the proposal with the same entrance and ground checks used on foot.
  const remaining=new Set(ids.slice(1)),nearest=ids.slice(0,1)
  while(remaining.size){
   const p=place(nearest.at(-1))
   let best,dist=Infinity
   for(const id of remaining){
    const q=place(id),d=Math.hypot(q.x-p.x,q.z-p.z)
    if(d<dist){best=id;dist=d}
   }
   nearest.push(best);remaining.delete(best)
  }
  const roadOrder=ids.length<=12?optimize(ids):null
  for(const candidate of [roadOrder,nearest]){
   if(!candidate||!score||!active())continue
   const next=await inspect(candidate,active)
   if(!next)return ids
   if(improves(next,score)){
    order=candidate;score=next
   }
  }
  return order.slice()
 }
 function transfer(ids,k){
  const destination=place(ids[k]),start=landing(index,destination)
  if(!start)return null
  return {start,route:{line:[{...start,s:0}],length:0,walk:0,start:0,foot:true,destination,maxGap:8}}
 }
 return {describe,walk,optimize,inspect,walkingOrder,transfer}
}
// Record only when the traveller explicitly starts a ground itinerary.
// The trail is local to the scene, in metres, with separate lines for jumps.
export function trail(storage=()=>localStorage){
 const key='chengde.trail.1'
 let data=emptyTrail(),age=0,active=false
 try{data=readTrail(JSON.parse(storage().getItem(key)))}catch{}
 function save(){try{storage().setItem(key,JSON.stringify(data));return true}catch{return false}}
 function begin(route,step,resume=false){
  if(!resume)data={lines:[],route:route.slice(),step}
  else if(data.step!==step){data.step=step;delete data.arrived}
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
  if(d>35||transfer)data.lines.push([])
  const line=data.lines.at(-1)
  line.push([p.x,p.y,p.z].map(v=>Math.round(v*100)/100))
  if(line.length>6000)line.splice(0,1000)
  if(data.lines.length>120)data.lines.shift()
  if(line.length%10===1)save()
 }
 function arrive(){
  data.arrived=true
  if(data.step===data.route.length-1)data.completed=true
  save()
 }
 function stop(){active=false;save()}
 const exportJSON=()=>encodeTrack(data)
 return {begin,stop,sample,save,arrive,exportJSON,get active(){return active},get data(){return data}}
}
