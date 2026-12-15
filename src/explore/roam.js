// Free movement has its own fixed substeps. All coordinates and speed are in metres.
export const trips=[
 ['自由骑行','从武烈河畔出发，自选方向穿行街区',43,8.8,1.61],
 ['山庄泛舟','避暑山庄湖区 · 自主转舵，近岸减速',44,3.45,1.12],
 ['山间徒步','磬锤峰西坡 · 自由寻路，绕开陡壁',47,2.13,1.64]
]
export function pilot(id,road,index,height){
 const [, , ,limit,eye]=trips[id],boat=id===1
 const origin=id===0?road.loc(9346,6.2):boat?{x:-9,z:-824,angle:.36}:{x:2440,z:-1672}
 let {x,z}=origin,y=origin.y??height(x,z),a=origin.angle||0,s=0,d=0,t=0
 const water=(u,v)=>index.wet(u,v)&&Math.hypot(u+28,v+827)>10&&Math.hypot(u-53,v+856)>20&&Math.hypot(u+178,v+793)>19&&!index.collides(u,3.12-.00265*v,v,1.4)
 function step(delta,keys){
  let msg=''
  const steer=+keys.has('d')-keys.has('a'),gas=+keys.has('w')-keys.has('s')
  while(delta>0){
   const dt=Math.min(delta,.022);delta-=dt;t+=dt
   a+=steer*dt*(boat?.87:id===0?1.18:1.72)
   s+=(gas*limit*(gas<0?.46:1)-s)*(1-Math.exp(-dt*(boat?1.33:id===0?2.27:7.6)))
   if(keys.has(' '))s=0
   if(Math.abs(s)<.001)continue
   const u=x+Math.sin(a)*s*dt,v=z-Math.cos(a)*s*dt
   let b
   if(boat){
    if(!water(u,v)||!water(u+1,v)||!water(u-1,v)||!water(u,v-1)||!water(u,v+1))msg='近岸 · 请转向'
    b=3.12-.00265*v
   }else{
    let q=index.floor(u,y,v,false)
    if(q.error)msg=q.error
    else if(!q.surface&&Math.abs(height(u+.38*Math.sin(a),v-.38*Math.cos(a))-height(u,v))>(id?.31:.19))msg='坡度过大 · 请转向'
    else b=q.y
   }
   if(msg){s=0;break}
   x=u;z=v;y=b;d+=Math.abs(s)*dt
  }
  if(boat)y=3.12-.00265*z
  const h=y+eye+(boat?.071*Math.sin(t*1.74):(.013+.023*id)*Math.sin(d*(id?5.1:1.61)))
  const X=x+Math.sin(a)*9,Z=z-Math.cos(a)*9
  const rise=boat?0:Math.min(3,Math.max(-3,(height(X,Z)-y)*.62))
  return {x,z,h,X,Z,Y:h+rise-.32,s,d,msg,steer}
 }
 return step
}
const $=id=>document.getElementById(id)
export function manual144(auto,{cam,focus,road,index,height,enter,reset}){
 const pad=$('helm144'),row=$('routes104'),buttons=new Set(),taps=new Map()
 let seat=-1,move=null
 const tick=dt=>{
  if(seat<0)return auto.tick(dt)
  const keys=new Set(buttons)
  for(const [k,left] of taps){keys.add(k);if(left>dt)taps.set(k,left-dt);else taps.delete(k)}
  const p=move(dt,keys)
  cam.position.set(p.x,p.h,p.z);focus.set(p.X,p.Y,p.Z);cam.lookAt(focus)
  $('name').textContent=trips[seat][0]
  const speed=(Math.abs(p.s)*3.6).toFixed(1)
  $('english').textContent=(p.msg||speed+' km/h')+'　 /　'+Math.round(p.d)+' m'
  $('velocity124').textContent=speed
  $('bar124').style.setProperty('--angle',p.steer*6+'deg')
 }
 function stop(){
  if(seat<0){auto.stop();return}
  seat=-1;taps.clear();buttons.clear();pad.hidden=true
  document.body.classList.remove('on124','cycle124','boat144');reset()
 }
 function start(i){
  stop();$('field48').close();enter([2,0,3][i])
  seat=i;pad.hidden=false;document.body.classList.add('on124')
  if(!i)document.body.classList.add('cycle124')
  if(i===1)document.body.classList.add('boat144')
  $('hint').textContent='W S 前后　·　A D 转向　·　空格刹停　·　R 复位　·　Esc 退出'
  move=pilot(i,road,index,height);cam.near=.09;cam.fov=68;cam.updateProjectionMatrix();tick(0)
 }
 const head=document.createElement('h3');head.className='title124';head.textContent='自由探索 · 自己掌舵';row.prepend(head)
 let last=head
 trips.forEach(([name,subtitle,idx],i)=>{
  const item=document.createElement('article')
  item.innerHTML='<img alt=""><div><h3>'+name+'</h3><p>'+subtitle+'</p></div><button class="forward48">出发 →</button>'
  item.querySelector('img').src=window.localThumbs?.[idx]||'t'+idx+'.webp'
  const b=item.querySelector('button');b.setAttribute('aria-label','出发 · '+name);b.onclick=()=>start(i)
  last.after(item);last=item
 })
 for(const b of pad.querySelectorAll('button[data-key]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);buttons.add(b.dataset.key)
   if(b.dataset.key===' ')taps.clear()
   taps.set(b.dataset.key,b.dataset.key===' '?.14:.29)
  }
  b.onclick=e=>{if(e.detail===0)taps.set(b.dataset.key,.29)}
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>buttons.delete(b.dataset.key)
 }
 $('reset144').onclick=()=>start(seat);$('exit144').onclick=stop
 const map=k=>({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'})[k]||k
 window.addEventListener('keyup',e=>buttons.delete(map(e.key.toLowerCase())))
 window.addEventListener('blur',()=>{buttons.clear();taps.clear()})
 return {active:()=>seat>=0||auto.active(),tick,stop,key(k){
  if(seat<0)return auto.key(k)
  const q=map(k)
  if(q==='escape')stop()
  else if(q==='r')start(seat)
  else if(['a','s','w','d',' '].includes(q))buttons.add(q)
  else{if(['j','g','l','p','m'].includes(q))stop();return false}
  return true
 }}
}
