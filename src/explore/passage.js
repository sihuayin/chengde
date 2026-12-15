import {landing} from './ground.js'
// On-rails, first-person city studies. Distances follow the shared centreline.
const $=id=>document.getElementById(id)
const plans=[
 ['街巷步行','从店檐下走到十字街口',41,1.48,[['茶铺',0],['街灯',22],['书局',43],['路口',65]]],
 ['公交通勤','模拟线路 · 站停 4 秒 · 前排视角',42,13,[['承德南站',0],['高新区',3340],['迎宾路',6674],['武烈河',9346],['承德大桥',11703],['南营子',13254],['双桥老城',13750]]],
 ['滨河骑行','武烈河至承德大桥 · 约 2.5 公里',43,5.9,[['武烈河',9346],['河堤',10100],['桥南',11200],['过桥',11840]]],
 ['入庄徒步','沿中轴穿过丽正门，行至殿前',48,1.52,[['广场',0],['门前',31],['门洞',43],['宫苑',66]]]
]
export function passage({cam,focus,road,index,enter,reset,land}){
 let seat=0,look=0,requested=false
 let active=false,paused=false,id=0,k=0,s=0,speed=0,dwell=0,rate=1
 const bar=$('passage124'),rail=$('stops124'),pause=$('pause124'),pace=$('speed124')
 const stops=()=>plans[id][4]
 const done=()=>k===stops().length-1
 function stop(){
  if(!active)return
  active=false;bar.hidden=true;document.body.classList.remove('on124','bus124','cycle124')
  reset()
 }
 function sync(){
  pause.textContent=done()?'再出发':paused?'继续':'暂停'
  pace.textContent=rate+'×'
  for(const [i,el] of [...rail.children].entries())el.setAttribute('aria-current',i===k)
  rail.children[k].scrollIntoView({inline:'nearest',block:'nearest'})
 }
 function jump(n){
  k=n;s=stops()[k][1];speed=0;dwell=0;paused=done();sync();tick(0)
 }
 function start(i,n){
  requested=false;$('alight').textContent='下车';$('alight').hidden=i!==1;seat=look=0;$('seat144').hidden=i!==1;$('seat144').textContent='前排'
  stop();$('field48').close();enter(i);id=i;rate=1;bar.hidden=false;active=true
  document.body.classList.add('on124')
  if(id===1||id===2)document.body.classList.add(id===1?'bus124':'cycle124')
  rail.replaceChildren(...stops().map(([name],j)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>jump(j);return b}))
  cam.near=.09;cam.fov=id===1?70:68;cam.updateProjectionMatrix();jump(n)
 }
 function tick(dt){
  if(!active)return
  const rows=stops(),bus=id===1,cycle=id===2
  if(!paused){
   let left=dt*rate
   while(left>.00001&&!paused){
    let dt=Math.min(left,.05);left-=dt
    if(dwell>0){dwell=Math.max(0,dwell-dt);continue}
    const goal=rows[bus?k+1:rows.length-1][1]
    const target=Math.min(plans[id][3],Math.sqrt(Math.max(.04,3.4*(goal-s))))
    speed+=Math.min(1.66*dt,Math.max(-2.2*dt,target-speed))
    s=Math.min(goal,s+speed*dt)
    if(s>=rows[k+1][1]-.003){
     k++
     if(bus||done()){s=rows[k][1];speed=0;dwell=done()?0:4}
     if(done())paused=true
     if(bus&&requested){alight();if(!active)return}
     sync()
    }
   }
  }
  if(bus||cycle){
   const lane=bus?4.84:6.29,a=road.loc(s,lane),b=road.loc(s+(bus?17:10),lane)
   const h=bus?2.41:1.62
   cam.position.set(a.x,a.y+h+(cycle?.018*Math.sin(s*1.6):0),a.z)
   if(bus){
    look+=((seat===1?-1.19:seat===2?1.19:0)-look)*Math.min(1,dt*6)
    const angle=a.angle+look
    cam.position.x+=.79*Math.sin(look)*a.nx;cam.position.z+=.79*Math.sin(look)*a.nz
    focus.set(a.x+15*Math.sin(angle),a.y+h-1.12,a.z-15*Math.cos(angle))
   }else focus.set(b.x,b.y+h-.46,b.z)
   if(cycle){
    const delta=Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle))
    $('bar124').style.setProperty('--angle',Math.max(-8,Math.min(8,delta*19))+'deg')
    $('velocity124').textContent=(paused?0:speed*3.6).toFixed(1)
   }else $('destination124').textContent=(done()?'终点　':dwell>0?'到站　':'下一站　')+rows[done()||dwell>0?k:k+1][0]
  }else{
   let z=(id?36.2:570)-s,base=id?index.approach(z):15.11
   let x=id?-361:-783.43+(z-590)*.0123
   cam.position.set(x+.031*Math.sin(s*4.3),base+1.63+.035*Math.sin(s*8.6),z)
   focus.set(id?-361:x-2.65,id?index.approach(Math.max(-30,z-9))+2.38:17.37,z-8.6)
  }
  cam.lookAt(focus)
  const progress=(s-rows[0][1])/(rows.at(-1)[1]-rows[0][1])
  bar.style.setProperty('--advance',progress*100+'%')
  $('name').textContent=plans[id][0]
  $('english').textContent=(done()?'已抵达 '+rows[k][0]:dwell>0?rows[k][0]+' · 停靠 '+Math.ceil(dwell)+' 秒':'前往 '+rows[k+1][0])+'　/　'+Math.round(s-rows[0][1])+' m'
 }
 const shelf=$('routes104')
 const heading=document.createElement('h3');heading.textContent='第一人称 · 沿线体验';heading.className='title124';shelf.prepend(heading)
 let last=heading
 plans.forEach(([name,caption,im,_,stops],i)=>{
  const row=document.createElement('article')
  row.innerHTML='<img alt=""><div><h3><small>0'+(i+1)+'</small> '+name+'</h3><div></div><p>'+caption+'</p></div><button class="forward48">出发 →</button>'
  row.querySelector('img').src=window.localThumbs?.[im]||'t'+im+'.webp'
  const launch=row.querySelector('button');launch.setAttribute('aria-label','出发 · '+name);launch.onclick=()=>start(i,0)
  stops.forEach(([label],j)=>{let b=document.createElement('button');b.textContent=label;b.onclick=()=>start(i,j);row.querySelector('div div').append(b)})
  last.after(row);last=row
 })
 const h=heading.cloneNode();h.textContent='自驾与分站导览';last.after(h)
 $('seat144').onclick=()=>{seat=(seat+1)%3;$('seat144').textContent=['前排','左窗','右窗'][seat]}
 $('alight').onclick=()=>{
  if(s-stops()[k][1]>2&&!done()){
   requested=!requested
   $('alight').textContent=requested?'取消下站下车':'下车'
   if(requested&&paused)pause.click()
  }else alight()
 }
 function alight(){
  requested=false
  $('alight').textContent='下车'
  const a=road.loc(s,8.85),pos=landing(index,a)
  if(!pos||pos.offset>10){$('destination124').textContent='此处无法下车';return}
  stop();land({...pos,h:a.angle})
 }
 $('end124').onclick=stop
 $('next124').onclick=()=>jump(done()?0:k+1)
 pace.onclick=()=>{rate=rate>=(id===1?8:2)?1:rate*2;sync()}
 pause.onclick=()=>{if(done())jump(0);else{paused=!paused;sync()}}
 return {stop,active:()=>active,tick,key(key){
  if(!active)return false
  if(key==='v'&&id===1)$('seat144').click()
  else if(key==='escape')stop()
  else if(key===' ')pause.click()
  else if(key==='arrowright')$('next124').click()
  else if(key==='arrowleft')jump(Math.max(0,k-1))
  else if(['j','g','l','p','r','m'].includes(key)){stop();return false}
  else return false
  return true
 }}
}
