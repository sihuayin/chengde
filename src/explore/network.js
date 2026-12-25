import {lakeHalls,hallSteps,hallStepHeight} from '../buildings/lakeHallSite.js'
import {yanyuWalkHeight,yanyuPathHeight} from '../buildings/yanyuSite.js'
import {lakeTowerBase,bridgeWalkHeight,bridgeFeet,bridgeSeats,bridgePoint,bridgeBays} from '../buildings/gardenBridge.js'
import {puleSite} from '../buildings/puleModel.js'
import {puningSite} from '../buildings/puningSite.js'
import {xumiSite} from '../buildings/xumiSite.js'
import {anyuanSite} from '../buildings/anyuanSite.js'
import {shuxiangSite} from '../buildings/shuxiangSite.js'
import {isPurenHallFootprint,purenSite} from '../buildings/purenSite.js'
import {dehuiMasonry,dehuiSite,isDehuiFootprint} from '../buildings/dehuiSite.js'
import {ruyiSite,ruyiWalls} from '../buildings/ruyiSite.js'
import {isShuifangFootprint,shuifangSite,shuifangWalls} from '../buildings/shuifangSite.js'
import {shuiliuScreens,shuiliuSite} from '../buildings/shuiliuSite.js'
import {yueGate,yueWalls,yueSeats,yueWalkHeight} from '../buildings/yueSite.js'
import {yingHall,yingWalls,wingSeats,isHushanFootprint,yingWalkHeight} from '../buildings/yingSite.js'
import {lengCenter,lengSeats,lengWalkHeight} from '../buildings/lengSite.js'
// A local spatial index for street decks, water and footprint collision tests.
// Reuses the world renderer's actual road geometry, including its bridge elevations.
import {center} from '../buildings/sidewalk.js'
import {frame92,stalls92} from '../buildings/courts.js'
export function worldIndex(d,road,paths,height,fixtures=[]){
 const buckets=new Map(),lots=new Map(),shore=new Map(),S=48
 function insert(b,element,x0,z0,x1,z1,margin=0){
  for(let x=Math.floor((x0-margin)/S);x<=Math.floor((x1+margin)/S);x++)
   for(let z=Math.floor((z0-margin)/S);z<=Math.floor((z1+margin)/S);z++){
    let id=x+1024*z
    if(!b.has(id))b.set(id,[])
    b.get(id).push(element)
   }
 }
 const nearby=(b,x,z)=>b.get(Math.floor(x/S)+1024*Math.floor(z/S))||[]
 const {max,min,hypot,abs}=Math
 const all=[{id:-1,points:d.boulevard.p,w:14.55,kind:'axis'},...paths],byId=new Map()
 // Decks follow the spans built in heritage.js. They are pedestrian only.
 const deck=(id,n,at)=>all.push({id,kind:'footbridge',w:2.85,points:Array.from({length:n+1},(_,i)=>at(i,i/n))})
 deck(-501,bridgeBays,i=>bridgePoint(i))
 for(const [j,[x,z,u,v]] of [[-244,-960,-223,-925],[-118,-533,-176,-535],[-255,-638,-252,-695]].entries())
  deck(-502-j,29,(_,t)=>[x+(u-x)*t,7.38+3.37*Math.sin(t*Math.PI),z+(v-z)*t])
 for(const path of all){
  byId.set(path.id,path)
  let s=0
  path.stations=[0]
  const p=path.points
  for(let i=1;i<p.length;i++){
   const [x,y,z]=p[i-1],[u,v,w]=p[i],l=hypot(u-x,w-z)
   if(l>.002){
    const t={path,x,y,z,u,v,w,s,l,tx:(u-x)/l,tz:(w-z)/l}
    insert(buckets,t,min(x,u),min(z,w),max(x,u),max(z,w),24)
   }
   s+=l;path.stations.push(s)
  }
  path.length=s
 }
 function storePolygon(r,base=-Infinity,top=Infinity){
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
  for(const [x,z] of r){x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)}
  insert(lots,{r,base,top,x0,x1,z0,z1},x0,z0,x1,z1,2.1)
 }
 const omitted=new Set(d.boulevard.hide)
 d.buildings.forEach(([f,style,poly],i)=>{
  if(omitted.has(i)||d.districts.use[i]===8||isPurenHallFootprint(style,poly[0])||isDehuiFootprint(style,poly[0])||isShuifangFootprint(style,poly[0])||isHushanFootprint(style,poly[0]))return
  const r=poly[0],ys=r.map(p=>height(...p))
  storePolygon(r,Math.min(...ys)-3,Math.max(...ys)+f*3.25+3.2)
 })
 function block(x,z,w,l){storePolygon([[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]])}
 for(const sign of [-1,1])for(let i=0;i<16;i++){
  if(i===6||i===7||(sign===1&&i>=8&&i<=12))continue
  const z=506+i*12.8
  block(center(z)+sign*18.98,z,10.4,12.72)
 }
 for(const [x,z,w,l] of [[shuxiangSite.x,shuxiangSite.z,24,18],[-370.9,-7,16.2,11],[-351.1,-7,16.2,11],[-362,-54,38,20],[-178,-793,33,20],[53,-856,20,19],[puningSite.x,puningSite.z,37,31],[502,-3866,29,15],[502,-3802,18,10],[xumiSite.x,xumiSite.z,49,65],[-1008,-3620,108,95],[6,-1929,13,13],[puleSite.x,puleSite.z,36,36],[-713,635,10,10]])block(x,z,w,l)
 {
  const {x,z,angle}=anyuanSite,c=Math.cos(angle),s=Math.sin(angle)
  const base=height(x,z)
  storePolygon([[-13.1,-11.25],[13.1,-11.25],[13.1,11.25],[-13.1,11.25]]
   .map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]),base-2.42,base+28)
 }
 {
  const {x,z,angle}=purenSite,c=Math.cos(angle),s=Math.sin(angle)
  storePolygon([[-12.22,-8.12],[12.22,-8.12],[12.22,8.12],[-12.22,8.12]]
   .map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]),height(x,z)-1,height(x,z)+13)
 }
 const dehuiGround=height(dehuiSite.x,dehuiSite.z)
 for(const pier of dehuiMasonry)storePolygon(pier,dehuiGround-4.15,dehuiGround+dehuiSite.deck)
 const ruyiGround=height(ruyiSite.x,ruyiSite.z)
 for(const wall of ruyiWalls)storePolygon(wall,ruyiGround-.6,ruyiGround+5.65)
 const shuifangGround=height(shuifangSite.x,shuifangSite.z)
 for(const wall of shuifangWalls)storePolygon(wall,shuifangGround-.62,shuifangGround+5.12)
 const towerLevel=lakeTowerBase(height)
 const flights=lakeHalls.map(([x,z,,l])=>hallSteps(height,x,z,l))
 const lengGround=height(...lengCenter)
 for(const seat of lengSeats)storePolygon(seat,lengGround,lengGround+1.25)
 const yingGround=height(...yingHall)
 for(const seat of wingSeats)storePolygon(seat,yingGround-.1,yingGround+1.06)
 for(const wall of yingWalls)storePolygon(wall,yingGround-.5,yingGround+5.31)
 const yueGround=height(...yueGate)
 for(const seat of yueSeats)storePolygon(seat,yueGround-.1,yueGround+1.08)
 for(const wall of yueWalls)storePolygon(wall,yueGround-.55,yueGround+5.99)
 const shuiliuGround=height(shuiliuSite.x,shuiliuSite.z)
 for(const wall of shuiliuScreens)storePolygon(wall,shuiliuGround+.35,shuiliuGround+1.64)
 for(const {x,y,z,w,h,l} of fixtures)
  storePolygon([[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]],y-.42,y+h)
 for(const {outline,y} of bridgeSeats)storePolygon(outline,y-.52,y+.96)
 for(const {outline,y} of bridgeFeet)storePolygon(outline,y-.1,y+1.17)
 // A bridge rail only obstructs motion on its own deck.
 for(let i=0;i<road.rows.length-1;i++){
  const a=road.rows[i],b=road.rows[i+1]
  if(!(a.wet>.12))continue
  for(const side of [-1,1]){
   const edge=(p,k)=>[p.x+p.nx*side*k,p.z+p.nz*side*k]
   storePolygon([edge(a,10.14),edge(b,10.14),edge(b,10.42),edge(a,10.42)],min(a.y,b.y),max(a.y,b.y)+1.56)
  }
 }
 for(const [x,z,w,l,a] of [[1578,10785,157,63,.648],[695,1755,146,31,.533]]){
  storePolygon([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+Math.cos(a)*u*w/2-Math.sin(a)*v*l/2,z+Math.sin(a)*u*w/2+Math.cos(a)*v*l/2]))
 }
 for(const [x,z,w] of d.streets.parking)for(const j of [-1,1])for(let k=-w/2+1,i=0;k<w/2;k+=2.89,i++){
  if(i%4!==(j<0?1:2)&&k<=w/2-3)block(x+k+1.435,z+j*4.23,1.94,4.17)
 }
 for(const [i,r] of (d.courts||[]).entries()){
  const {L,pt}=frame92(r)
  for(const j of stalls92(r,i))storePolygon([pt(j-.99,7.92),pt(j+.99,7.92),pt(j+.99,12.48),pt(j-.99,12.48)])
  for(let side of [-1,1]){
   let u=L/2+3.1*side,v=side<0?0:L
   storePolygon([pt(u,13),pt(v,13),pt(v,13.33),pt(u,13.33)])
  }
 }
 for(const poly of d.water)for(const ring of poly)for(let j=0;j<ring.length;j++){
  const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length]
  if(v===z)continue
  for(let k=Math.floor(min(z,v)/16);k<=Math.floor(max(z,v)/16);k++){
   if(!shore.has(k))shore.set(k,[])
   shore.get(k).push([x,z,u,v])
  }
 }
 function wet(x,z){
  let inside=false
  for(const [a,b,c,e] of shore.get(Math.floor(z/16))||[])if((b>z)!==(e>z)&&x<a+(c-a)*(z-b)/(e-b))inside=!inside
  return inside
 }
 function collides(x,y,z,r=.31){
  for(const p of nearby(lots,x,z)){
   if(p.x0>x+r||p.x1<x-r||p.z0>z+r||p.z1<z-r||y+1.75<p.base||y>p.top)continue
   const ring=p.r
   let inside=false
   for(let j=0;j<ring.length;j++){
    const [a,b]=ring[j],[c,e]=ring[(j+1)%ring.length]
    if((b>z)!==(e>z)&&x<a+(c-a)*(z-b)/(e-b))inside=!inside
    const dx=c-a,dz=e-b,k=min(1,max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    if((x-a-dx*k)**2+(z-b-dz*k)**2<r*r)return true
   }
   if(inside)return true
  }
  return false
 }
 function project(t,x,z){
  const v=min(t.l,max(0,(x-t.x)*t.tx+(z-t.z)*t.tz)),u=t.x+t.tx*v,w=t.z+t.tz*v
  return {path:t.path,x:u,y:t.y+(t.v-t.y)*v/t.l,z:w,d:hypot(u-x,w-z),angle:Math.atan2(t.tx,-t.tz),s:t.s+v,rate:(t.v-t.y)/t.l}
 }
 function nearest(x,y,z,drive=false,wide=false){
  let best=null,cost=Infinity
  for(const t of nearby(buckets,x,z)){
   if(drive&&t.path.kind==='footbridge')continue
   const p=project(t,x,z),axis=p.path.id===-1
   const limit=wide?22:axis?(drive?7.22:(z>=490&&z<=710&&x< -730?13.8:10.53)):p.path.w*.5+(drive?.37:.64)
   if(p.d>limit)continue
   let score=p.d+(y==null?0:abs(p.y-y)*2.5)
   if(axis&&p.d<7.3)score-=2
   if(score<cost){best=p;cost=score}
  }
  return best
 }
 function at(id,s,offset=0){
  const path=byId.get(id)
  if(!path)throw Error('Missing road '+id)
  const l=path.stations
  let i=0
  while(i<l.length-2&&l[i+1]<s)i++
  const [x,y,z]=path.points[i],[u,v,w]=path.points[i+1]
  const d=l[i+1]-l[i]||.001,p=max(0,min(1,(s-l[i])/d)),dx=(u-x)/d,dz=(w-z)/d
  return {x:x+(u-x)*p-offset*dz,y:y+(v-y)*p,z:z+(w-z)*p+offset*dx,h:Math.atan2(dx,-dz)}
 }
 function approach(z){
  if(z>=23)return (nearest(-361,13.74,z,false)?.y??13.88)+(z<25.85?.16:0)
  if(z>12)return 12.75+Math.ceil((z-12)/1.226)*.153
  return height(-361,z)+.093
 }
 function floor(x,y,z,drive){
  if(abs(x)>6010||z< -6010||z>12150)return {error:'已到主城地形边界'}
  const surface=nearest(x,y,z,drive)
  const terrain=height(x,z)
  if(!drive&&abs(x+361)<1.5&&z<23&&z>=-35)return {y:approach(z),surface:null}
  let Y=terrain
  if(surface&&abs(surface.y-y)<1.7){
   Y=surface.path.id===-501?bridgeWalkHeight(x,z):surface.y
   if(!drive&&surface.path.id===-1&&surface.d>=7.28){
    // The east sidewalk opens onto the paved Central Square forecourt.
    const forecourt=x>surface.x&&z>=595&&z<=659
    Y+=.16*(forecourt?max(0,min(1,(13.8-surface.d)/1.6)):1)
   }
   if(!['tunnel','footbridge'].includes(surface.path.kind))Y=max(Y,terrain)
  }else if(drive)return {error:'驶出道路，请倒车调整'}
  else if(wet(x,z))return {error:'前方水域，请绕行'}
  if(!drive)Y=max(Y,hallStepHeight(flights,x,z),yanyuWalkHeight(x,z,towerLevel),yanyuPathHeight(x,z,terrain),lengWalkHeight(x,z,lengGround),yueWalkHeight(x,z,yueGround),yingWalkHeight(x,z,yingGround))
  if(abs(Y-y)>(drive?.88:.65))return {error:'高差过大，请绕行'}
  if(collides(x,Y,z,drive?.97:.3))return {error:'前方建筑或设施，请调整方向'}
  return {y:Y,surface}
 }
 function viewport(x,z,r){
  const found=new Set(),land=new Set()
  for(let i=Math.floor((x-r)/S);i<=Math.floor((x+r)/S);i++)
   for(let j=Math.floor((z-r)/S);j<=Math.floor((z+r)/S);j++){
    const k=i+1024*j
    for(let a of buckets.get(k)||[])found.add(a)
    for(let a of lots.get(k)||[])land.add(a)
   }
  return {roads:[...found],lots:[...land]}
 }
 function closestStation(x,z){
  let best=Infinity,value=0
  for(let i=0;i<road.rows.length;i++){
   const a=road.rows[i],d=(x-a.x)**2+(z-a.z)**2
   if(d<best){best=d;value=a.s}
  }
  return value
 }
 return {height,byId,approach,nearest,at,wet,collides,floor,viewport,closestStation}
}
