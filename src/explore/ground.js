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
export function footpath(index,start,end){
 const length=hypot(end.x-start.x,end.z-start.z)
 if(length>145||!Number.isFinite(length))return null
 const distance=p=>hypot(p.x-end.x,p.z-end.z)
 const root={x:start.x,y:start.y,z:start.z,s:0,cost:length,i:0,j:0}
 const open=[root],seen=new Map([[0,0]])
 let left=5400
 while(open.length&&left-->0){
  let best=0
  for(let i=1;i<open.length;i++)if(open[i].cost<open[best].cost)best=i
  const a=open[best],tail=open.pop()
  if(best<open.length)open[best]=tail
  if(distance(a)<1.45){
   const line=[]
   for(let b=a;b;b=b.prev)line.push({...point(b),s:b.s,id:0})
   return {line:line.reverse(),length:a.s,walk:distance(a),start:0,foot:true}
  }
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   if(!u&&!v)continue
   const i=a.i+u,j=a.j+v,key=i*1024+j,s=a.s+hypot(u,v)
   if(s>length+52||seen.get(key)<=s)continue
   let y=a.y,ok=true
   for(let k=1;k<=4;k++){
    const x=a.x+u*k/4,z=a.z+v*k/4,q=index.floor(x,y,z,false)
    if(q.error||index.collides(x,q.y,z,.34)){ok=false;break}
    y=q.y
   }
   if(!ok)continue
   const b={i,j,x:a.x+u,z:a.z+v,y,s,prev:a}
   b.cost=s+distance(b)*1.08
   seen.set(key,s);open.push(b)
  }
 }
 return null
}
export function walkingRoute(index,start,dest){
 const end=landing(index,dest)
 if(!end)return null
 const local=footpath(index,start,end)
 if(local)return {...local,walk:local.walk+end.offset}
 const road=index.graph.path(start,end,true)
 if(!road)return null
 const leg=footpath(index,road.line.at(-1),end)
 if(leg){
  road.line.push(...leg.line.slice(1).map(p=>({...p,id:'walk',s:p.s+road.length})))
  road.length+=leg.length;road.walk=leg.walk
 }
 road.walk+=end.offset;road.foot=true
 return road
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
