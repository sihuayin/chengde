import {destination,eta} from '../explore/arrival.js'
import {dismount,landing} from '../explore/ground.js'
import {shots} from '../cinema/shots.js'
const $=id=>document.getElementById(id)
export function streetMap({index,planRoute,position,start,visit,close,free,land}){
 const canvas=$('plan48'),ctx=canvas.getContext('2d')
 let loaded=false,pending,viewChanges=0
 let x,z,scale=.48,dest,route,w,h,drag,origin,way='drive',begin
 const modes=[...$('routeMode').children]
 const sites=new Map()
 function load(){
  if(loaded)return
  loaded=true
  const streets=new Map()
  for(const {name,points,length} of index.byId.values()){
   if(name&&!sites.has(name)&&!(streets.get(name)?.length>=length)){
    const [x,,z]=points[Math.floor(points.length/2)]
    streets.set(name,{name,x,z,length})
   }
  }
  for(const [name,p] of streets)sites.set(name,p)
 }
 shots.forEach(([name,eng,l,p],id)=>sites.set(name,destination(id,name,p)))
 const defaults=['大佟沟路','丽正门','承德南站','潘塔隧道','避暑山庄','二仙居西街','承德大桥','普宁寺','酒仙庙街','烟雨楼','安远庙','磬锤峰']
 function results(){
  const q=$('search48').value.trim()
  const names=q?[...sites.keys()].filter(v=>v.includes(q)).slice(0,24):defaults
  $('results48').replaceChildren(...names.map(n=>{
   const b=document.createElement('button');b.textContent=n;b.type='button'
   b.setAttribute('aria-pressed',String(n===dest?.name))
   b.onclick=()=>select(sites.get(n));return b
  }))
  if(!names.length)$('results48').textContent='没有匹配的地名，可点选地图'
 }
 function draw(){
  if(!origin||!canvas.clientWidth)return
  w=canvas.clientWidth;h=canvas.clientHeight
  if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2}
  ctx.setTransform(2,0,0,2,w,h);ctx.fillStyle='#132f34';ctx.fillRect(-w/2,-h/2,w,h)
  ctx.lineJoin=ctx.lineCap='round'
  const X=u=>(u-x)*scale,Z=v=>(v-z)*scale
  const point=(p,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(p.x),Z(p.z),r,0,Math.PI*2);ctx.fill()}
  const line=(pts,c,r)=>{ctx.beginPath();for(const p of pts)ctx.lineTo(X(p.x),Z(p.z));ctx.lineWidth=r;ctx.strokeStyle=c;ctx.stroke()}
  for(const poly of index.water){
   ctx.beginPath();for(const ring of poly){ctx.moveTo(X(ring[0][0]),Z(ring[0][1]));for(const [u,v] of ring)ctx.lineTo(X(u),Z(v));ctx.closePath()}
   ctx.fillStyle='#216373';ctx.fill('evenodd')
  }
  if(scale>.15){
   const view=index.viewport(x,z,Math.max(w,h)/2/scale+10)
   ctx.beginPath()
   for(const lot of view.lots){ctx.moveTo(X(lot.r[0][0]),Z(lot.r[0][1]));for(const [a,b] of lot.r)ctx.lineTo(X(a),Z(b));ctx.closePath()}
   ctx.fillStyle='#2b4748';ctx.fill()
  }
  for(const v of index.byId.values()){
   ctx.beginPath();for(const [a,b,c] of v.points)ctx.lineTo(X(a),Z(c))
   ctx.lineWidth=Math.max(v.id===-1?2:.78,scale*v.w*.74)
   ctx.strokeStyle=v.id===-1?'#ccaa73':v.id===-2?'#ccbfe2':v.w>=10?'#8da6a2':'#597976';ctx.stroke()
  }
  if(route){line(route.line,'#183536',8);line(route.line,way==='drive'?'#48f5ce':way==='bike'?'#92d8ff':'#ffd385',4.4);point(route.line.at(-1),5,'#faf5e1')}
  const occupied=[]
  ctx.font='12px "PingFang SC",sans-serif';ctx.textAlign='center'
  for(const p of [...sites.values()].sort((a,b)=>Number(b.id!=null)-Number(a.id!=null))){
   const a=X(p.x),b=Z(p.z)
   if(Math.abs(a)>w/2||Math.abs(b)>h/2-23)continue
   const k=ctx.measureText(p.name).width/2+9
   if(Math.abs(a)>w/2-k||occupied.some(([u,v,l])=>Math.abs(a-u)<k+l&&Math.abs(b-v)<25))continue
   occupied.push([a,b,k]);ctx.strokeStyle='#0d2c34';ctx.lineWidth=4;ctx.strokeText(p.name,a,b-9)
   ctx.fillStyle=p.id!=null?'#ffe0a6':'#c9e3dc';ctx.fillText(p.name,a,b-9)
   if(p.id!=null)point(p,2.4,'#ecc181')
  }
  for(const [p,c] of [[origin,'#4af7d1'],[dest,'#ff9e65']])if(p){point(p,8,'#122932');point(p,6,c);point(p,2.25,'#fff')}
  let ruler=10;while(ruler*scale<38)ruler*=2
  ctx.fillStyle='#fbefda';ctx.textAlign='left';ctx.fillText('N  ↑',17-w/2,30-h/2)
  ctx.fillRect(17-w/2,h/2-21,ruler*scale,2);ctx.fillText(ruler+' m',17-w/2,h/2-29)
 }
 function fit(){
  x=(origin.x+dest.x)/2;z=(origin.z+dest.z)/2
  let u=Math.min(origin.x,dest.x),v=Math.min(origin.z,dest.z),a=Math.max(origin.x,dest.x),b=Math.max(origin.z,dest.z)
  for(const p of route?.line||[]){u=Math.min(u,p.x);v=Math.min(v,p.z);a=Math.max(a,p.x);b=Math.max(b,p.z)}
  x=(u+a)/2;z=(v+b)/2
  scale=Math.max(.012,Math.min(1.1,(canvas.clientWidth-62)/(a-u+76),(canvas.clientHeight-74)/(b-v+76)))
  draw()
 }
 function startingPoint(kind){
  if(kind==='drive')return origin
  const current=free.position()
  const point=current?.drive?dismount(index,current):current||landing(index,origin)
  if(!point)return null
  const parked=current?.drive?{x:current.x,y:current.y,z:current.z,h:current.h}:current?.parked
  return {...point,parked}
 }
 function cancel(){pending?.abort();pending=null}
 async function select(p,keep){
  if(!p)return
  cancel()
  const controller=pending=new AbortController(),{signal}=controller
  const kind=way
  dest=p;begin=null;route=null
  for(const b of modes)b.setAttribute('aria-pressed',b.dataset.way===kind)
  const trigger={drive:'drive48',walk:'foot48',bike:'cycleRoute'}
  for(const id of Object.values(trigger)){
   $(id).hidden=id!==trigger[kind]
   $(id).classList.toggle('forward48',id===trigger[kind])
   $(id).disabled=true
  }
  $('resume48').hidden=!free.memory.restore()
  $('car48').hidden=!free.position()?.parked
  $('stop48').hidden=!index.active
  $('fly48').hidden=p.id==null
  $('destination48').textContent=p.name
  const info=p.label&&p.label!=='附近观景'?p.label+' · ':''
  $('cost48').textContent=info+'正在计算路线…'
  results();keep?draw():fit()
  const camera=viewChanges,start=startingPoint(kind)
  let answer
  try{answer=start&&await planRoute(start,p,kind,signal)}
  catch{
   if(!signal.aborted)warn('路线计算失败，请重新选择地点或方式')
   return
  }
  if(signal.aborted||pending!==controller)return
  pending=null;begin=start;route=answer
  $(trigger[kind]).disabled=!route
  $('cost48').textContent=info+(route?eta(route.length,kind)+(route.walk>8?' · 终点距目标 '+Math.round(route.walk)+' 米':''):'无连续路线，可落地或切换方式')
  keep||camera!==viewChanges?draw():fit()
  return Boolean(route)
 }
 for(const b of modes)b.onclick=()=>{way=b.dataset.way;select(dest)}
 $('search48').oninput=results
 $('search48').onkeydown=e=>{if(e.key==='Enter')$('results48').querySelector('button')?.click()}
 $('drive48').onclick=()=>{
  if(way!=='drive'||!route)return
  if(!free.position()?.drive){
   const a=route.line[0],b=route.line[1]||a
   if(route.start>16||index.floor(a.x,a.y,a.z,true).error)return warn('请先走近可上车道路')
   close();land({...a,h:Math.atan2(b.x-a.x,a.z-b.z),drive:true})
  }else close()
  start(route,dest);free.refresh()
 }
 const warn=msg=>{$('cost48').textContent=msg}
 $('resume48').onclick=()=>{
  const p=free.memory.restore()
  if(!p)return warn('该位置已不可用')
  close();land(p)
 }
 $('land48').onclick=()=>{
  const p=landing(index,dest)
  if(!p)return warn('附近没有平坦落点，请另选位置')
  close();land(p)
 }
 async function foot(p,kind='walk'){
  if(way!==kind||p!==dest){way=kind;if(!await select(p))return}
  if(!route||!begin)return warn('未找到连续路线，可尝试落地或切换方式')
  close();land({...begin,drive:false,bike:kind==='bike',h:origin.h??begin.h})
  index.active={...route,destination:p};free.refresh()
 }
 $('foot48').onclick=()=>foot(dest)
 $('cycleRoute').onclick=()=>foot(dest,'bike')
 $('car48').onclick=()=>{
  const p=free.position()?.parked
  if(p)foot({x:p.x+2.28*Math.cos(p.h),z:p.z+2.28*Math.sin(p.h),name:'停车位置'})
 }
 $('fly48').onclick=()=>{close();visit(dest.id)}
 $('stop48').onclick=()=>{index.active=null;free.refresh();close()}
 function zoom(k,a=0,b=0){
  viewChanges++
  const old=scale;scale=Math.max(.012,Math.min(3.2,scale*k))
  x+=a/old-a/scale;z+=b/old-b/scale;draw()
 }
 $('plus48').onclick=()=>zoom(1.65);$('minus48').onclick=()=>zoom(1/1.65)
 $('center48').onclick=()=>{viewChanges++;fit()}
 canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.25:.8,e.offsetX-w/2,e.offsetY-h/2)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,z]}
 canvas.onpointermove=e=>{if(!drag)return;viewChanges++;x=drag[2]-(e.clientX-drag[0])/scale;z=drag[3]-(e.clientY-drag[1])/scale;draw()}
 canvas.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
   const p={x:x+(e.offsetX-w/2)/scale,z:z+(e.offsetY-h/2)/scale,name:'自选地点'}
   let best=16
   for(const site of sites.values()){
    const d=Math.hypot(p.x-site.x,p.z-site.z)*scale
    if(d<best){best=d;Object.assign(p,{target:site})}
   }
   select(p.target||p,true)
  }
  drag=null
 }
 canvas.onpointercancel=()=>drag=null
 new ResizeObserver(draw).observe(canvas)
 return {cancel,open(){load();origin=position();way=origin.bike?'bike':origin.drive===false?'walk':'drive';$('origin48').textContent=free.enabled()?'从当前探索位置出发':origin.label||'从南营子大街出发';$('search48').value='';select(index.active?.destination||dest||sites.get(defaults[0]))}}
}
