import {clamp} from '../core/world.js'
const {sin,cos,abs}=Math
const $=id=>document.getElementById(id)
function frame(road,s,dir,drive){
 const look=drive?11:5,a=road.loc(s-dir*look*.6),b=road.loc(s+dir*look)
 const l=Math.hypot(b.x-a.x,b.z-a.z)
 const turn=Math.atan2(b.x-a.x,a.z-b.z)
 return {turn,slope:Math.atan2(b.y-a.y,l)}
}
export function streetPose(cam,road,s,drive,dir=1,side=0,yaw=0,pitch=0,bob=0){
 const {turn,slope}=frame(road,s,dir,drive)
 const mall=clamp(Math.min(s-13235,13453-s)/14,0,1)
 const offset=dir*((drive?3.12:8.94+mall*2.62)+side)
 const p=road.loc(s,offset,(drive?1.54:1.82)+bob)
 const h=turn+yaw,v=clamp(pitch+slope*cos(yaw)+(drive?.018:.043),-1.16,1.23)
 cam.position.set(p.x,p.y,p.z)
 cam.lookAt(p.x+sin(h)*cos(v),p.y+sin(v),p.z-cos(h)*cos(v))
 return h
}
// Limit lateral acceleration in curves. Integrate from the destination
// backwards so an automatic drive can slow before entering either bend.
export function cruiseProfile(road){
 const rows=road.rows
 const limit=rows.map((v,i)=>{
  const a=rows[Math.max(0,i-2)],b=rows[Math.min(rows.length-1,i+2)]
  const rate=Math.abs(Math.atan2(a.nx*b.nz-a.nz*b.nx,a.nx*b.nx+a.nz*b.nz))/(b.s-a.s)
  return Math.min(26**2,2.55/Math.max(.001,rate))
 })
 const forward=limit.slice(),reverse=limit.slice()
 const last=rows.length-1
 forward[last]=reverse[0]=0
 for(let i=last-1;i>=0;i--)forward[i]=Math.min(forward[i],forward[i+1]+6.4*(rows[i+1].s-rows[i].s))
 for(let i=1;i<=last;i++)reverse[i]=Math.min(reverse[i],reverse[i-1]+6.4*(rows[i].s-rows[i-1].s))
 return (s,dir)=>{
  const limits=dir>0?forward:reverse
  let i=Math.min(last-1,Math.floor(s/road.length*last))
  while(i&&rows[i].s>s)i--
  while(i<last-1&&rows[i+1].s<s)i++
  const f=(s-rows[i].s)/(rows[i+1].s-rows[i].s)
  return Math.sqrt(Math.max(.49,limits[i]*(1-f)+limits[i+1]*f))
 }
}
export function navigator(cam,canvas,keys,active,road){
 const speedLimit=cruiseProfile(road)
 const {stops,length}=road
 let state,drag,lastIndex=-1,lastName='',lastPercent=-1
 const gauge=$('gauge'),slider=$('mileage'),auto=$('cruise')
 const axes={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'}
 slider.max=length
 const markers=stops.map(([name,s],i)=>{
  const el=document.createElement('button')
  el.textContent=name;el.title=(i+1)%10+'  ·  '+(s/1000).toFixed(2)+' km'
  el.onclick=()=>jump(i);$('waypoints').append(el)
  const pt=document.createElement('i');pt.style.left=s/length*100+'%';$('rail').append(pt)
  return el
 })
 for(const b of $('pad').querySelectorAll('button')){
  const key=b.dataset.key
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(key);b.classList.add('down')}
  b.onlostpointercapture=()=>{keys.delete(key);b.classList.remove('down')}
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!active())return
  canvas.setPointerCapture(e.pointerId);drag=[e.pointerId,e.clientX,e.clientY]
 })
 canvas.addEventListener('pointermove',e=>{
  if(!active()||drag?.[0]!==e.pointerId)return
  state.yaw+=(e.clientX-drag[1])*.005
  state.pitch=clamp(state.pitch+(e.clientY-drag[2])*.004,-.94,1.1)
  drag=[e.pointerId,e.clientX,e.clientY]
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 function recenter(){state.yaw=state.pitch=0}
 canvas.addEventListener('dblclick',()=>{if(active())recenter()})
 function cruise(on){
  state.auto=on
  auto.textContent=on?'暂停':'自动前进'
  auto.setAttribute('aria-pressed',on)
  if(!on)state.speed=0
 }
 function stop(){if(state)cruise(false)}
 function jump(i){
  stop();keys.clear();state.anchor=i;state.s=stops[i][1]
  if(!i)state.dir=1
  state.side=0;recenter();advance(0)
 }
 function enter(drive){
  drag=null
  const anchor=state?.anchor??(drive?0:5)
  state={drive,dir:state?.dir??1,s:state?.s??stops[anchor][1],anchor,side:0,speed:0,step:0,yaw:0,pitch:0}
  cam.fov=drive?74:69;cam.near=.14;cam.updateProjectionMatrix()
  lastIndex=-1;lastName='';lastPercent=-1
  stop();advance(0)
 }
 function reverse(){state.dir*=-1;state.speed=state.side=0;recenter();advance(0)}
 $('reverse').onclick=reverse
 auto.onclick=()=>{
  if(!state.auto&&((state.dir===1&&state.s>=length-.1)||(state.dir===-1&&state.s<=.1)))reverse()
  cruise(!state.auto)
 }
 slider.oninput=()=>{stop();state.s=+slider.value;state.side=0;recenter();advance(0)}
 const map=$('bend'),ctx=map.getContext('2d')
 let mapAt=-100,lastYaw=-99
 function bends(s,yaw){
  if(abs(s.s-mapAt)<.85&&abs(yaw-lastYaw)<.02)return
  mapAt=s.s;lastYaw=yaw
  const c=road.loc(s.s),h=frame(road,s.s,s.dir,s.drive).turn
  ctx.setTransform(2,0,0,2,138,157);ctx.clearRect(-69,-79,138,122)
  function path(from,to,color,line){
   ctx.beginPath()
   for(let j=from;j<=to;j+=4){
    const a=road.loc(s.s+j*s.dir),x=a.x-c.x,z=a.z-c.z
    ctx.lineTo((x*cos(h)+z*sin(h))*.205,(z*cos(h)-x*sin(h))*.205)
   }
   ctx.strokeStyle=color;ctx.lineWidth=line;ctx.lineJoin=ctx.lineCap='round';ctx.stroke()
  }
  path(-240,600,'#091d24',9);path(-240,0,'#a0baba',4);path(0,600,'#f6d597',5)
  ctx.rotate(yaw-h)
  ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(-8,8);ctx.lineTo(0,5);ctx.lineTo(8,8);ctx.closePath()
  ctx.strokeStyle='#102c31';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff';ctx.fill()
 }
 function update(s,yaw){
  const idx=road.index(s.s),back=s.dir<0
  if(lastIndex!==idx){
   markers.forEach((b,i)=>b.setAttribute('aria-current',i===idx))
   $('name').textContent=stops[idx][0]
   const item=markers[idx],row=$('waypoints')
   if(item.offsetLeft<row.scrollLeft||item.offsetLeft+item.offsetWidth>row.scrollLeft+row.clientWidth)
    row.scrollLeft=item.offsetLeft-row.clientWidth/2+item.offsetWidth/2
   lastIndex=idx
  }
  const k=back?stops.findLastIndex(p=>p[1]<s.s-1):stops.findIndex(p=>p[1]>s.s+1)
  const [target,next]=stops[k]||[back?'南站起点':'普宁寺路段终点',back?0:length]
  const d=abs(next-s.s)
  const label=d<1?'已抵达路线端点　·　可掉头返回':'前方 '+target+'　·　'+(d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m')
  if(lastName!==label){$('english').textContent=lastName=label}
  const percent=Math.round(s.s*10000/length)
  if(percent!==lastPercent){
   slider.value=s.s;slider.style.setProperty('--r',percent/100+'%')
   $('km').textContent=(s.s/1000).toFixed(2)+' / '+(length/1000).toFixed(2)+' km'
   lastPercent=percent
  }
  const speed=(s.speed<0?'−':'')+(abs(s.speed)*3.6).toFixed(s.drive?0:1)+' km/h'
  if(gauge.textContent!==speed)gauge.textContent=speed
  bends(s,yaw)
 }
 function advance(dt){
  const s=state,fh=+keys.has('w')-keys.has('s'),side=+keys.has('d')-keys.has('a'),fast=keys.has('shift')
  const brake=keys.has(' ')
  if(s.auto&&(fh||brake)){s.auto=false;auto.textContent='自动前进';auto.setAttribute('aria-pressed','false')}
  const input=brake?0:s.auto?1:fh
  if(s.drive){
   const a=(brake?23:input*s.speed<0?10.4:input?5.5:7.4)*dt
   let desired=input<0?-5:input*(fast?26:s.auto?16.6:13.9)
   if(s.auto)desired=Math.min(desired,speedLimit(s.s,s.dir))
   s.speed+=clamp(desired-s.speed,-a,a)
   s.side=clamp(s.side+side*clamp(abs(s.speed)*.46,0,2.15)*dt,-1.89,2.54)
  }else{
   s.speed=input*(fast?5.3:1.8)
   s.step+=Math.hypot(s.speed,side)*dt*4.11
   s.side=clamp(s.side+side*1.8*dt,-.57,.53)
  }
  const wanted=s.s+s.speed*s.dir*dt
  s.s=clamp(wanted,0,length)
  if(s.s!==wanted)stop()
  const yaw=streetPose(cam,road,s.s,s.drive,s.dir,s.side,s.yaw,s.pitch,s.drive?0:.023*sin(s.step))
  update(s,yaw)
 }
 function locate(m,direction=state.dir){
  state.dir=direction
  state.s=clamp(m,0,road.length);state.anchor=road.index(state.s)
  state.side=0;stop();recenter();lastIndex=-1;lastPercent=-1;lastName='';mapAt=-999
  advance(0)
 }
 function start(){
  const {s,dir,drive}=state
  const r=road.loc(s,dir*(drive?2.48:8.87))
  return {x:r.x,y:r.y,z:r.z,h:r.angle+(dir<0?Math.PI:0)}
 }
 return {advance,enter,axes,jump,locate,start,reverse,reset:()=>jump(state.anchor),north:()=>{state.yaw=-frame(road,state.s,state.dir,state.drive).turn;state.pitch=-.04},stop,
  meta:()=> (state.drive?'驾车':'步行')+'　/　'+(state.dir<0?'往承德南站':'往普宁寺')}
}
