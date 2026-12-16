import {dismount,groundMemory,pullOver,replanRoute} from './ground.js'
import {joystick} from '../ui/joystick.js'
import {navHint} from './roads.js'
import * as T from 'three'
const {sin,cos,atan2,min,max,hypot,abs,PI}=Math
const clamp=(n,a,b)=>min(b,max(a,n))
const $=id=>document.getElementById(id)
const delta=a=>atan2(sin(a),cos(a))
const square=(x,z)=>x*x+z*z

const set=(el,s)=>{if(el.textContent!==s)el.textContent=s}
export function motor(p,dt,keys,index,stick={x:0,y:0}){
 const fast=keys.has('shift'),side=stick.x||+keys.has('d')-keys.has('a'),forward=stick.y||+keys.has('w')-keys.has('s')
 const move=keys.has(' ')?0:forward
 const inside=p.surface?.path.kind==='tunnel'
 let vx,vz
 if(p.drive){
  const wet=index.wetness||0
  const wanted=move<0?-4.5:move*(fast?20:10.7)*(1-.18*wet)
  const grade=(p.surface?.rate||0)*cos((p.surface?.angle||0)-p.h)
  const a=dt*(keys.has(' ')?28:move*p.speed<0?10:move?clamp(5.3-grade*5*move,3.4,7.2):6.8)
  p.speed+=clamp(wanted-p.speed,-a,a)
  // Brake for moving agents occupying the near lane.
  if(p.speed>0)for(const a of index.actors||[]){
   if(!a.pos||abs(a.pos.y-p.y)>2.6)continue
   const dx=a.pos.x-p.x,dz=a.pos.z-p.z,gap=dx*sin(p.h)-dz*cos(p.h)
   if(gap>0&&gap<5.36+p.speed*(.32+.26*wet)&&abs(dx*cos(p.h)+dz*sin(p.h))<1.78){
    p.speed=min(p.speed,max(0,(gap-4.86)*1.6));p.warning='前车减速 · 保持车距';p.timer=.6
   }
  }
  if(index.simTime%22>=12&&abs(p.x+772)<7.2&&p.speed>0){
   let gap=(p.z-584)*cos(p.h)
   if(gap>5.7&&gap<19&&abs(cos(p.h))>.81){p.speed=min(p.speed,max(0,(gap-6.1)*1.23));p.warning='红灯 · 礼让行人';p.timer=.5}
  }
  // Heading control with a low-speed pivot on narrow streets.
  if(side){
   const speed=abs(p.speed)
   const rate=clamp(1.96-speed*.076,.67,1.84)
   p.h+=side*dt*(p.speed<-.25?-1:1)*min(rate,13/max(1,speed))*(1-.14*wet)
  }
  else if(p.surface&&abs(p.speed)>.05){
   const r=p.surface
   let turn=delta(r.angle-p.h)
   if(abs(turn)>PI/2)turn=delta(turn+PI)
   if(abs(turn)<.48){
    const path=r.path
    const forward=cos(r.angle-p.h)>0?1:-1
    const ahead=clamp(r.s+forward*5,0,path.length)
    if(abs(ahead-r.s)>2){
     const q=index.at(path.id,ahead)
     const bias=atan2(q.x-r.x,r.z-q.z)
     const curve=delta(bias-p.h)
     if(abs(curve)<.68)turn=curve
    }
    const lateral=(r.x-p.x)*cos(p.h)+(r.z-p.z)*sin(p.h)
    if(inside||path.w<8)turn+=clamp(lateral*.12,-.19,.19)*(p.speed>0?1:-1)
    p.h+=turn*min(1,dt*(inside?7:3.7))
   }
  }
  vx=p.speed*sin(p.h);vz=-p.speed*cos(p.h)
 }else if(p.bike){
  const wet=index.wetness||0
  const target=move*(move<0?2:fast?9:6.5)*(1-.23*wet)
  const rate=keys.has(' ')?14:move?3.35:2.9
  p.speed+=clamp(target-p.speed,-rate*dt,rate*dt)
  p.h+=side*dt*(p.speed<-.1?-1:1)*clamp(1.84-.082*abs(p.speed),.96,1.84)
  vx=p.speed*sin(p.h);vz=-p.speed*cos(p.h)
 }else{
  p.h+=dt*1.85*(+keys.has('e')-keys.has('q'))
  const v=(fast?5.3:2.07)/max(1,hypot(move,side))
  vx=v*(sin(p.h)*move+cos(p.h)*side);vz=v*(-cos(p.h)*move+sin(p.h)*side)
  p.speed=hypot(vx,vz)
 }
 const num=max(1,Math.ceil(hypot(vx,vz)*dt/.31))
 const dx=vx*dt/num,dz=vz*dt/num
 if(!dx&&!dz)return
 function step(x,z){
  if(!p.drive&&p.parked){
   const a=p.parked,dx=x-a.x,dz=z-a.z
   if(abs(a.y-p.y)<2&&abs(dx*cos(a.h)+dz*sin(a.h))<1.29&&abs(dz*cos(a.h)-dx*sin(a.h))<2.48){
    p.warning='靠近车辆，按 F 上车';p.timer=1.56;return false
   }
  }
  const result=index.floor(x,p.y,z,p.drive)
  if(result.error){p.warning=result.error;p.timer=1.56;return false}
  if(p.bike&&(index.collides(x,result.y,z,.49)||abs(result.y-p.y)>.28)){
   p.warning='减速下车 · 前方狭窄或有台阶';p.timer=1.5;return false
  }
  if(p.drive){
   const r=p.speed<0?-1:1
   for(const side of [-1,1]){
    const u=x+1.69*r*sin(p.h)+side*.83*cos(p.h),v=z-1.69*r*cos(p.h)+side*.83*sin(p.h)
    if(index.collides(u,result.y,v,.18)){p.warning='前方建筑，请倒车调整';p.timer=1.56;return false}
   }
  }
  p.odometer+=hypot(x-p.x,z-p.z)
  p.x=x;p.y=result.y;p.z=z;p.surface=result.surface;p.timer=0
  return true
 }
 for(let i=0;i<num;i++){
  if(step(p.x+dx,p.z+dz))continue
  if(!p.drive&&!p.bike&&(abs(dx)>.0001&&step(p.x+dx,p.z)||abs(dz)>.0001&&step(p.x,p.z+dz)))continue
  p.speed=0;return
 }
}
export function paintCar(cam,player,p,index,chase){
 const {x,y,z,h,drive}=p
 const road=p.surface,theta=h+(p.look||0)
 const grade=road?Math.atan(road.rate*cos(road.angle-h)):0
 const car=player.car
 if(drive){
  car.visible=chase
  car.position.set(x,y+.062,z)
  car.rotation.order='YXZ';car.rotation.set(grade,-h,0)
 }else car.visible=!!p.parked
 const foot=p.bike?.012*sin(p.odometer*1.42):!drive?.024*sin(p.odometer*4.83):0
 const tunnel=road?.path.kind==='tunnel'
 const slope=(drive&&!chase?(p.eyeGrade??grade):grade)*cos(theta-h)
 if(drive&&chase){
  let back=tunnel?5.76:7.38
  for(let i=1.9;i<=back;i+=.62)if(index.collides(x-i*sin(theta),y+2.3,z+i*cos(theta),.29)){
   back=max(2.54,i-.74);break
  }
  const eyeY=y+(tunnel?2.76:3.43)-sin(slope)*back*.89
  cam.position.set(x-sin(theta)*back,eyeY,z+cos(theta)*back)
  cam.lookAt(x+sin(theta)*3.2,y+1.01+sin(slope)*3.2+(p.pitch||0)*6,z-cos(theta)*3.2)
 }else{
  const pitch=clamp((p.pitch||0)+.021+slope*(drive?.93:.65),-1.15,1.1)
  cam.position.set(x,y+(drive?1.54+(p.eyeBounce||0):1.67)+foot,z)
  cam.lookAt(x+sin(theta)*cos(pitch),cam.position.y+sin(pitch),z-cos(theta)*cos(pitch))
 }
 return theta
}
export function explore({cam,index,planRoute,player,road,keys,canvas,active,change,walking}){
 const stick=joystick($('groundStick')),memory=groundMemory(index)
 const remember=()=>memory.save(p)
 window.addEventListener('pagehide',remember)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()})
 const ctx=$('bend').getContext('2d')
 let p,drag,anchor,third=true,lastMap,zoom=false,replanning
 function cancelPlan(){replanning?.controller.abort();replanning=null}
 const screens=['南营子大街','大佟沟路','酒仙庙街','小佟沟街','潘塔隧道','四条胡同']
 const scenes=[[-1,13343,1,2.4],[973,72,-1,0],[926,30,1,0],[977,16,1,0],[344,0,1,1.88],[956,12,1,0]]
 const buttons=screens.map((name,i)=>{
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>land(i);$('nearby').append(b);return b
 })
 const fresh=(pos,drive)=>({...pos,surface:index.nearest(pos.x,pos.y,pos.z,drive),drive,speed:0,odometer:0,look:0,pitch:0,timer:0})
 function land(i){
  index.active=null
  const [id,m,dir,k]=scenes[i],path=index.byId.get(id)
  const start=index.at(id,i===4?path.length-40:m,k)
  if(dir<0)start.h+=PI
  enter(start,p.drive)
 }
 function enter(pos,drive,parked=null){
  cancelPlan();stick.clear()
  keys.clear();drag=null;anchor={...pos};p=fresh(pos,drive);p.parked=parked
  player.car.visible=false;lastMap=null;cam.near=.14
  if(!drive&&parked){
   player.car.position.set(parked.x,parked.y+.062,parked.z)
   player.car.rotation.set(0,-parked.h,0)
  }
  cam.fov=drive?third?65:74:69;cam.updateProjectionMatrix()
  document.body.classList.add('exploring')
  $('freedom').setAttribute('aria-pressed','true')
  $('freedom').querySelector('span').textContent='返回主线'
  $('parkCar').hidden=!drive
  $('bikeGround').hidden=drive
  $('bikeGround').textContent=p.bike?'下车步行':'骑行'
  $('brake').hidden=!drive&&!p.bike
  $('bend').setAttribute('aria-label','北向小地图 · 点击切换大小')
  $('mount').textContent=drive?'下车':'上车'
  $('chase').hidden=!drive;$('chase').textContent=third?'车内视角':'跟车视角'
  $('moveHint').textContent=drive?'W / S 行驶　·　A / D 转向　·　空格制动':'W A S D 行走　·　Q / E 转身　·　Shift 加速'
  if(p.bike)$('moveHint').textContent='W / S 前进倒退　·　A / D 转向　·　空格刹车'
  $('hint').textContent='拖动环顾　·　F 上下车　·　R 回到出发点　·　M 放大地图'
  draw(0)
 }
 function switchMode(drive){
  if(drive===p.drive)return
  const {x,y,z,h}=p
  let start={x,y,z,h}
  if(drive){
   const parked=player.car.position
   if(player.car.visible&&abs(y-parked.y)<2.4&&square(x-parked.x,z-parked.z)<64){
    start={x:parked.x,y:parked.y-.062,z:parked.z,h:-player.car.rotation.y}
   }else{
    const near=index.nearest(x,y,z,true,true)
    if(!near||near.d>16||abs(near.y-y)>3.1){p.timer=2.3;p.warning='请走近道路后上车';return false}
    start={x:near.x,y:near.y,z:near.z,h:near.angle+(cos(near.angle-h)<0?PI:0)}
    if(index.collides(start.x,start.y,start.z,1)){p.timer=2;p.warning='此处空间不足，请沿路移动';return false}
   }
  }else{
   start=dismount(index,p)
   if(!start){p.timer=2;p.warning='两侧空间不足，请换处下车';return false}
  }
  index.active=null
  enter(start,drive,drive?null:{x,y,z,h})
  if(!drive){
   player.car.position.set(x,y+.062,z);player.car.rotation.set(0,-h,0);player.car.visible=true;lastMap=null
  }
  return true
 }
 $('bikeGround').onclick=async()=>{
  if(!p||p.drive||p.guided)return
  if(!p.bike&&index.collides(p.x,p.y,p.z,.49)){p.warning='空间不足，请走到开阔处';p.timer=2;return}
  if(index.active?.foot){
   cancelPlan()
   const trip=index.active,actor=p,kind=p.bike?'walk':'bike'
   const controller=new AbortController()
   replanning={trip,controller}
   let answer
   try{answer=await planRoute(p,trip.destination,kind,controller.signal)}catch{}
   if(replanning?.controller!==controller)return
   replanning=null
   if(p!==actor||index.active!==trip)return
   const next=replanRoute(trip,answer)
   if(next&&hypot(p.x-next.line[0].x,p.z-next.line[0].z)>4)return
   if(!next){p.timer=2;p.warning='当前路线不适用，请先结束导航';return}
   index.active=next
  }
  enter({x:p.x,y:p.y,z:p.z,h:p.h,bike:!p.bike},false,p.parked)
 }
 $('parkCar').onclick=()=>{
  if(!p?.drive||p.guided)return
  const pos=abs(p.speed)<1.4&&pullOver(index,p)
  if(!pos){p.warning='请在宽阔直路上减速至停车';p.timer=2;return}
  enter(pos,true);change('walk')
 }
 function leave(){
  cancelPlan();remember();stick.clear()
  index.active=null
  const s=index.closestStation(p.x,p.z)
  document.body.classList.remove('exploring','maplarge')
  $('bend').setAttribute('aria-label','前方路线示意')
  $('freedom').setAttribute('aria-pressed','false')
  $('freedom').querySelector('span').textContent='自由探索'
  document.body.classList.remove('inCab')
  player.car.userData.active=false
  player.car.visible=false;drag=null;zoom=false;keys.clear()
  p=null;lastMap=null
  return s
 }
 function map(yaw){
  if(lastMap&&square(p.x-lastMap.x,p.z-lastMap.z)<.45&&abs(lastMap.a-yaw)<.017)return
  lastMap={x:p.x,z:p.z,a:yaw}
  const scale=zoom?.267:.558,r=zoom?355:192
  ctx.setTransform(2,0,0,2,138,121);ctx.clearRect(-69,-61,138,121)
  const {roads,lots}=index.viewport(p.x,p.z,r)
  ctx.save();ctx.scale(scale,scale);ctx.translate(-p.x,-p.z)
  ctx.fillStyle='#a1bdb730'
  for(const {r} of lots){ctx.beginPath();for(const v of r)ctx.lineTo(...v);ctx.closePath();ctx.fill()}
  ctx.lineCap='round'
  for(const a of roads){
   const axis=a.path.id===-1,here=p.surface?.path.id===a.path.id
   ctx.strokeStyle=here?'#ffd382':axis?'#c09765':a.path.kind==='tunnel'?'#b1e1f5':'#abbbb9'
   ctx.lineWidth=max(1.45/scale,a.path.w*.63);ctx.beginPath();ctx.moveTo(a.x,a.z);ctx.lineTo(a.u,a.w);ctx.stroke()
  }
  if(index.active){
   ctx.beginPath();for(const v of index.active.line)ctx.lineTo(v.x,v.z)
   ctx.strokeStyle='#39dfc6';ctx.lineWidth=3/scale;ctx.stroke()
  }
  ctx.restore()
  if(p.parked){
   const x=(p.parked.x-p.x)*scale,z=(p.parked.z-p.z)*scale
   if(abs(x)<63&&abs(z)<55){
    ctx.save();ctx.fillStyle='#f58f64';ctx.beginPath();ctx.arc(x,z,3,0,2*PI);ctx.fill()
    ctx.fillStyle='#fff0c7';ctx.font='bold 10px Arial';ctx.fillText('P',x+5,z-4);ctx.restore()
   }
  }
  ctx.fillStyle='#fff4d5';ctx.font='10px Georgia';ctx.fillText('N',-60,-44)
  ctx.save();ctx.rotate(yaw);ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,5);ctx.lineTo(-7,8);ctx.closePath()
  ctx.strokeStyle='#12282d';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff9eb';ctx.fill();ctx.restore()
  ctx.font='9px Arial';ctx.fillText(zoom?'100 m':'50 m',30,51)
  ctx.fillRect(30,54,(zoom?100:50)*scale,1.3)
 }
 // Local driving suggestions for the tested links in both directions.
 function suggestion(){
  const r=p.surface
  if(!p.drive||!r||p.speed<0)return ''
  const dir=cos(p.h-r.angle)
  if(abs(dir)<.74)return ''
  const forward=dir>0,id=r.path.id
  let name,metres=forward?r.path.length-r.s:r.s,left
  if(id===-1){
   metres=(13358-r.s)*(forward?1:-1);name='大佟沟路';left=forward
  }else if(id===973){
   name=forward?'南营子大街':'酒仙庙街';left=!forward
  }else if(id===926){
   name=forward?'小佟沟街':'大佟沟路';left=forward
  }else if(id===977&&!forward){name='酒仙庙街';left=false}
  else return ''
  if(metres>55||metres<-.8)return ''
  const turn=left?'左转':'右转'
  return metres>10?'前方 '+Math.round(metres)+' m 可'+turn+'进入'+name:'按 W + '+(left?'A':'D')+' '+turn+'进入'+name
 }
 function draw(dt){
  if(!p)return
  p.timer-=dt
  if(!p.guided&&dt>0)motor(p,dt,keys,index,stick.axis)
  if(p.drive&&dt>0){
   const acc=clamp((p.speed-(p.lastSpeed??p.speed))/dt,-12,8)
   p.acceleration=(p.acceleration||0)+(acc-(p.acceleration||0))*(1-Math.exp(-8*dt))
   p.lastSpeed=p.speed
  }
  if(p.drive&&p.surface){
   const wheel=(s,k)=>{
    const x=p.x+1.424*s*sin(p.h)+k*.838*cos(p.h),z=p.z-1.424*s*cos(p.h)+k*.838*sin(p.h)
    return clamp((index.nearest(x,p.y,z,true)?.y??p.y)-p.y,-.28,.28)
   }
   const a=wheel(1,1),b=wheel(1,-1),c=wheel(-1,1),d=wheel(-1,-1)
   p.bank=(p.bank||0)+(clamp((a+c-b-d)/3.35,-.056,.056)-(p.bank||0))*min(dt*6,1)
   p.heave=clamp((a+b+c+d)*.25,-.057,.057)
   const grade=Math.atan(p.surface.rate*cos(p.surface.angle-p.h))
   const smooth=1-Math.exp(-7*dt)
   p.eyeGrade=(p.eyeGrade??grade)+(grade-(p.eyeGrade??grade))*smooth
   p.eyeBounce=(p.eyeBounce||0)+(p.heave*.5+(p.acceleration||0)*.0025-(p.eyeBounce||0))*smooth
  }
  const trip=index.active
  if(replanning&&replanning.trip!==trip)cancelPlan()
  if(trip?.destination&&dt>0&&!replanning){
   trip.cool=(trip.cool||0)-dt
   if(trip.cool<=0){
    trip.cool=1.1
    const row=trip.line[trip.cursor||0]
    if(Math.hypot(row.x-p.x,row.z-p.z)>38){
     const actor=p,controller=new AbortController(),from={x:p.x,z:p.z}
     replanning={trip,controller}
     planRoute(p,trip.destination,trip.foot?p.bike?'bike':'walk':'drive',controller.signal).then(next=>{
      if(replanning?.controller!==controller||p!==actor||index.active!==trip||
       hypot(p.x-from.x,p.z-from.z)>(p.drive?14:5))return
      const plan=replanRoute(trip,next)
      if(!plan)return
      index.active=plan
      p.warning='已按当前位置重新规划';p.timer=1.36;lastMap=null
     }).catch(()=>{}).finally(()=>{if(replanning?.controller===controller)replanning=null})
    }
   }
  }
  player.dynamics(p,dt,keys)
  const cab=p.drive&&!third
  document.body.classList.toggle('inCab',cab)
  if(cab){
   $('wheel48').style.transform='rotate('+(p.steer*108)+'deg)'
   set($('cabSpeed'),Math.round(Math.abs(p.speed)*3.6)+'')
   set($('cabGear'),(p.speed<-.1?'R':p.speed>.1?'D':'N')+'   /   km/h')
   $('cabSignal').textContent=performance.now()*.001<p.until&&performance.now()%1000<570?(p.signal===1?'▶':'◀'):''
  }
  if(cab){
   const rev=Math.min(1,(840+Math.abs(p.speed)*365%3100)/4950)
   $('rpm103').style.setProperty('--rpm',rev*100+'%')
   set($('nav103'),p.guided?$('moveHint').textContent:index.active?navHint(index.active,p):suggestion()||'自由行驶')
  }
  const yaw=paintCar(cam,player,p,index,third)
  const cur=p.surface?.path
  const name=cur?.id===344&&p.surface.s>cur.length-58?'潘塔隧道':cur?.id===-1?road.stops[road.index(p.surface.s)][0]:cur?.name||(!cur?'街区步行':({motorway:'高速路段',trunk:'城市干道',primary:'主干道',secondary:'城区道路',service:'街坊道路'})[cur.kind]||'城市支路')
  set($('name'),p.guided&&!p.drive?p.z< -17?'宫苑石阶':'丽正门':name)
  set($('english'),p.guided?(p.commute?'城市通勤　 /　 ':'入庄之路　 /　 ')+(p.drive?'沿线驾驶':'宫苑步行'):p.timer>0?p.warning:index.active?navHint(index.active,p):suggestion()||'自由探索　 /　 '+(p.drive?third?'第三人称驾驶':'第一人称驾驶':p.bike?'自由骑行':'自由步行'))
  set($('gauge'),(p.speed<0?'−':'')+(abs(p.speed)*3.6).toFixed(p.drive?0:1)+' km/h')
  set($('trip'),p.odometer>999?(p.odometer/1000).toFixed(2)+' km':Math.floor(p.odometer)+' m')
  buttons.forEach((b,i)=>{const on=screens[i]===name;if((b.getAttribute('aria-current')==='true')!==on)b.setAttribute('aria-current',on)})
  map(yaw)
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!p||!active())return
  canvas.setPointerCapture(e.pointerId);drag=[e.pointerId,e.clientX,e.clientY]
 })
 canvas.addEventListener('pointermove',e=>{
  if(!p||drag?.[0]!==e.pointerId)return
  const k=(e.clientX-drag[1])*.0055
  if(p.drive)p.look+=k;else p.h+=k
  p.pitch=clamp(p.pitch+(e.clientY-drag[2])*.0036,p.drive&&third?-.42:-.97,p.drive&&third?.43:1.05)
  drag=[e.pointerId,e.clientX,e.clientY]
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 canvas.addEventListener('dblclick',()=>{if(p){p.look=p.pitch=0}})
 function view(){
  if(!p?.drive)return
  third=!third;cam.fov=third?65:74;cam.updateProjectionMatrix();p.look=p.pitch=0
  $('chase').textContent=third?'车内视角':'跟车视角';draw(0)
 }
 function enlarge(){
  if(!p)return
  zoom=!zoom;document.body.classList.toggle('maplarge',zoom);lastMap=null;draw(0)
 }
 $('bend').onclick=enlarge;$('chase').onclick=view
 $('mount').onclick=()=>change(p.drive?'walk':'drive')
 return {memory,position:()=>p,refresh:()=>{lastMap=null;draw(0)},draw,enter,leave,switchMode,view,enlarge,land,enabled:()=>!!p,reverse:()=>{p.h+=PI;p.speed=p.pitch=p.look=0;draw(0)},reset:()=>enter(anchor,p.drive,p.parked),stop:()=>{stick.clear();if(p)p.speed=0},north:()=>{if(p.drive)p.look=-p.h;else p.h=0},meta:()=> (40.98-p.z/111319.49).toFixed(4)+'° N　'+(117.94+p.x/84039.37).toFixed(4)+'° E'}
}
