const {sin,cos,hypot,atan2,abs}=Math
const point=({x,y,z,h})=>({x,y,z,h})
const valid=p=>p&&[p.x,p.y,p.z,p.h].every(Number.isFinite)&&abs(p.x)<6010&&p.z> -6010&&p.z<12150&&abs(p.y)<2500
const key='chengde.ground.1'
export function groundMemory(index,storage=()=>localStorage){
 let state
 try{state=JSON.parse(storage().getItem(key))}catch{}
 function restore(){
  if(!valid(state))return null
  const {x,y,z,drive,parked,bike}=state
  if(index.floor(x,y,z,drive===true).error)return null
  const car=valid(parked)&&!index.floor(parked.x,parked.y,parked.z,true).error?point(parked):null
  return {...point(state),drive:drive===true,bike:!drive&&bike===true,parked:drive?null:car}
 }
 function save(p){
  if(!valid(p)||p.guided)return
  state={...point(p),drive:p.drive,bike:!!p.bike,parked:valid(p.parked)?point(p.parked):null}
  try{storage().setItem(key,JSON.stringify(state))}catch{}
 }
 return {restore,save}
}
// Look close to the chosen position first, then try a road deck at its own height.
export function dismount(index,p){
 for(const side of [2.21,-2.21,3.52,-3.52]){
  const x=p.x+side*cos(p.h),z=p.z+side*sin(p.h),q=index.floor(x,p.y,z,false)
  if(!q.error)return {x,y:q.y,z,h:p.h}
 }
 return null
}
export function landing(index,dest){
 for(const r of [0,1.5,3,5,8,12,18,26,38,52]){
  const n=r?Math.ceil(r*2)+8:1
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n,x=dest.x+r*sin(a),z=dest.z+r*cos(a)
   const floor=index.height(x,z),near=index.nearest(x,dest.y??floor,z,false)
   const level=near?.y??floor
   const q=index.floor(x,level,z,false)
   if(q.error||index.collides(x,q.y,z,.48))continue
   if(index.wet(x,z)&&!q.surface)continue
   return {x,y:q.y,z,h:r?atan2(dest.x-x,z-dest.z):near?.angle??0,offset:r}
  }
 }
 return null
}
// Local walking routes sample the same height, collision and water constraints as the controller.
// A binary heap keeps local detours bounded in dense courtyards.
function push(q,node){
 let i=q.length
 while(i){
  const j=(i-1)>>1
  if(q[j].cost<=node.cost)break
  q[i]=q[j];i=j
 }
 q[i]=node
}
function pop(q){
 const first=q[0],tail=q.pop()
 if(q.length){
  let i=0
  while(2*i+1<q.length){
   let j=i*2+1
   if(j+1<q.length&&q[j+1].cost<q[j].cost)j++
   if(tail.cost<=q[j].cost)break
   q[i]=q[j];i=j
  }
  q[i]=tail
 }
 return first
}
function pass(index,x,y,z,bike,parked){
 const q=index.floor(x,y,z,false)
 if(q.error||index.collides(x,q.y,z,bike?.5:.34)||bike&&abs(q.y-y)>.28)return null
 if(parked&&abs(parked.y-q.y)<2){
  const dx=x-parked.x,dz=z-parked.z
  if(abs(dx*cos(parked.h)+dz*sin(parked.h))<1.34&&abs(dz*cos(parked.h)-dx*sin(parked.h))<2.54)return null
 }
 return q.y
}
export function footpath(index,start,end,bike=false,parked=null){
 const length=hypot(end.x-start.x,end.z-start.z)
 if(length>145||!Number.isFinite(length))return null
 const distance=p=>hypot(p.x-end.x,p.z-end.z)
 const root={x:start.x,y:start.y,z:start.z,s:0,cost:length,i:0,j:0}
 const state=(i,j,y)=>((i+256)*1024+j+256)*8192+Math.round(y/1.4)
 const open=[root],seen=new Map([[state(0,0,start.y),0]])
 let left=5400
 while(open.length&&left-->0){
  const a=pop(open)
  if(seen.get(state(a.i,a.j,a.y))<a.s)continue
  if(distance(a)<1.45&&abs(a.y-end.y)<1.1){
   const line=[]
   for(let b=a;b;b=b.prev)line.push({...point(b),s:b.s,id:'walk'})
   return {line:line.reverse(),length:a.s,walk:distance(a),start:0,foot:true,bike}
  }
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   if(!u&&!v)continue
   const i=a.i+u,j=a.j+v,s=a.s+hypot(u,v)
   if(s>length+52||seen.get(state(i,j,a.y))<=s)continue
   let y=a.y
   for(let k=1;k<=4;k++){
    y=pass(index,a.x+u*k/4,y,a.z+v*k/4,bike,parked)
    if(y==null)break
   }
   if(y==null)continue
   const key=state(i,j,y)
   if(seen.get(key)<=s)continue
   const b={i,j,x:a.x+u,z:a.z+v,y,s,prev:a}
   b.cost=s+distance(b)*1.08
   seen.set(key,s);push(open,b)
  }
 }
 return null
}
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
// Test the joins too. A graph vertex may be on a different deck, or a
// straight line between two clear points may cross a bollard or a wall.
function trace(index,line,bike,parked,from=1){
 for(let i=from;i<line.length;i++){
  const p=line[i-1],q=line[i],n=Math.max(1,Math.ceil(distance(p,q)/.25))
  let y=p.y
  for(let k=1;k<=n;k++){
   y=pass(index,p.x+(q.x-p.x)*k/n,y,p.z+(q.z-p.z)*k/n,bike,parked)
   if(y==null)return i
  }
  if(abs(q.y-y)>1.5)return i
  q.y=y
 }
 return -1
}
function extend(index,line,end,bike,parked){
 // Advance from the street onto bounded patches of open terrain.
 for(let n=0;n<6;n++){
  const a=line.at(-1),d=distance(a,end)
  if(d<=1.45)break
  const goal=d<=145?end:landing(index,{x:a.x+(end.x-a.x)*91/d,z:a.z+(end.z-a.z)*91/d})
  if(!goal||distance(goal,end)>d-2)break
  const leg=footpath(index,a,goal,bike,parked)
  if(!leg||leg.line.length<2)break
  line.push(...leg.line.slice(1))
  if(goal===end)break
 }
}
export function walkingRoute(index,start,dest,bike=false,avoid=null){
 const end=landing(index,dest),parked=start?.parked
 if(!end||!start||bike&&index.collides(start.x,start.y,start.z,.49))return null
 const local=footpath(index,start,end,bike,parked)
 if(local)return {...local,walk:distance(local.line.at(-1),dest)}
 if(dest.via){
  const first=walkingRoute(index,start,dest.via,bike)
  if(first&&first.walk<25){
   const next=walkingRoute(index,{...first.line.at(-1),parked},{...dest,via:null},bike)
   if(next&&next.walk<8)return {...first,walk:next.walk,length:first.length+next.length,
    line:first.line.concat(next.line.slice(1).map(p=>({...p,s:p.s+first.length})))}
  }
 }
 const road=index.graph.path(start,end,true,avoid)
 if(!road)return null
 let line=[{...point(start),id:'walk'},...road.line]
 extend(index,line,end,bike,parked)
 let bad=trace(index,line,bike,parked)
 for(let retry=0;bad!==-1&&retry<9;retry++){
  let fixed=false
  for(const gap of [4,7,2,10,15]){
   const l=Math.max(0,bad-gap),r=Math.min(line.length-1,bad+gap)
   if(distance(line[l],line[r])>145)continue
   const alt=footpath(index,line[l],line[r],bike,parked)
   if(!alt)continue
   const trial=[...line.slice(0,l+1),...alt.line.slice(1),...line.slice(r).map(p=>({...p}))]
   const next=trace(index,trial,bike,parked,l+1)
   if(next>0&&next<=l+alt.line.length)continue
   line=trial;bad=next;fixed=true;break
  }
  if(!fixed)break
 }
 if(bad!==-1){
  const blocked=line[bad].id
  if(avoid==null&&typeof blocked==='number')return walkingRoute(index,start,dest,bike,blocked)
  return null
 }
 let length=0
 line.forEach((p,i)=>{if(i)length+=distance(p,line[i-1]);p.s=length})
 return {line,length,walk:distance(line.at(-1),dest),start:0,foot:true,bike}
}
// A themed walk must still reach its stop after a detour or a mode change.
export function replanRoute(route,next){
 if(!next||next.start>=16||route.maxGap!=null&&!(next.walk<=route.maxGap))return null
 return {...next,destination:route.destination,maxGap:route.maxGap,cool:2}
}
// A short assisted manoeuvre on the current deck, never across an intersection.
export function pullOver(index,p){
 const lane=p.surface
 if(!lane||lane.path.w<6||['tunnel','motorway','trunk'].includes(lane.path.kind)||index.wet(p.x,p.z))return
 if(abs(cos(lane.angle-p.h))<.82)return
 const forward=cos(lane.angle-p.h)>0?1:-1
 const pose=index.at(lane.path.id,lane.s,forward*(lane.path.w/2-1.43))
 if(forward<0)pose.h+=Math.PI
 if(hypot(pose.x-p.x,pose.z-p.z)>7)return
 let y=p.y
 for(let k=1;k<=24;k++){
  const u=k/24,x=p.x+(pose.x-p.x)*u,z=p.z+(pose.z-p.z)*u
  const f=index.floor(x,y,z,true)
  if(f.error||f.surface?.path.id!==lane.path.id)return
  y=f.y
  for(const sign of [-1,0,1]){
   const X=x+1.65*sign*sin(pose.h),Z=z-1.65*sign*cos(pose.h)
   if(index.collides(X,y,Z,1.05))return
   if(index.actors?.some(a=>a.pos&&abs(a.pos.y-y)<2.7&&hypot(X-a.pos.x,Z-a.pos.z)<2.7))return
  }
 }
 return {...pose,y}
}
