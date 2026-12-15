import {cruiseProfile} from './navigate.js'
const $=s=>document.getElementById(s)
const original=[['承德南站',0],['迎宾路',6674],['武烈河',9346],['承德大桥',11703],['南营子',13254],['停车下车',14149],['丽正门',14172],['宫苑',14215]]
const daily=[['承德南站',0],['高新区',3340],['迎宾路',6674],['武烈河',9346],['承德大桥',11703],['南营子',13254],['双桥老城',13750]]
export const approachZ=s=>36.2-(s-14149)
export function journey({free,change,road,index,pressed,clock}){
 const limit=cruiseProfile(road),rail=$('stages84'),go=$('guide84')
 let s=0,inside=false,running=false,hold=false,v=0,stage=-1
 let breaks=original,commute=false
 const stops=breaks.map(([name],i)=>{
  let b=document.createElement('button');b.textContent=name;b.onclick=()=>jump(i);rail.append(b);return b
 })
 function carAt(m){
  const r=road.loc(m,2.92+2.48*Math.max(0,1-(14149-m)/40)**2)
  return {x:r.x,y:r.y,z:r.z,h:r.angle}
 }
 function stop(){
  if(!inside)return
  const p=free.position()
  if(p){
   p.guided=false;p.speed=0
   $('moveHint').textContent=p.drive?'W / S 行驶　·　A / D 转向　·　空格制动':'W A S D 行走　·　Q / E 转身　·　Shift 加速'
  }
  document.body.classList.remove('journey84')
  inside=running=false
  $('hint').textContent='拖动环顾　·　F 上下车　·　R 重置　·　M 放大地图'
 }
 function jump(i){
  stop()
  if(free.enabled())free.leave()
  const drive=commute||i<=5
  change(drive?'drive':'walk')
  s=breaks[i][1];stage=-1;hold=!commute&&i===5;v=0;running=!hold&&i<breaks.length-1
  const z=approachZ(s)
  free.enter(drive?carAt(s):{x:-361,y:index.approach(z),z,h:0},drive,drive?null:carAt(14149))
  inside=true;document.body.classList.add('journey84')
  free.position().guided=true;free.position().commute=commute
  tick(0)
 }
 function action(){
  if(commute&&s>=13750){stop();return}
  if(hold){
   const z=approachZ(s)
   free.leave();inside=false
   change('walk')
   free.enter({x:-361,z,h:0,y:index.approach(z)},false,carAt(14149))
   inside=true;document.body.classList.add('journey84')
   free.position().guided=true
   hold=false;running=true;v=0
  }else if(s>=14215){stop();return}
  else running=!running
  tick(0)
 }
 function tick(dt){
  if(!inside)return
  const p=free.position()
  if(!p?.guided||['w','s','a','d','q','e'].some(k=>pressed.has(k))){stop();return}
  let yieldLight=false
  if(running){
   let target=p.drive?Math.min(19.4,limit(s,1),Math.sqrt(Math.max(0,5*((commute?13750:14149)-s)))):2.12
   if(p.drive&&s>13200&&s<13550&&clock()%22>9.7){
    const gap=p.z-591
    if(gap>-.25&&gap<41){target=Math.min(target,Math.max(0,gap*.95));yieldLight=gap<1}
   }
   v+=Math.min(dt*(p.drive?3.4:4),Math.max(-dt*7,target-v))
   s+=dt*v
   if(commute&&s>=13749.97){s=13750;running=false;v=0}
   if(p.drive&&s>=14148.97){s=14149;hold=true;running=false;v=0}
   if(!p.drive&&s>=14215){s=14215;running=false;v=0}
  }else v=0
  if(p.drive)Object.assign(p,carAt(s))
  else{
   p.z=approachZ(s);p.x=-361;p.h=0;p.y=index.approach(p.z)
   p.pitch=p.z>0?.196:p.z> -14?.1:.168
  }
  p.surface=index.nearest(p.x,p.y,p.z,p.drive)
  p.speed=v;p.odometer=s
  let j=breaks.findLastIndex(a=>s>=a[1])
  if(stage!==j){
   stage=j;stops.forEach((b,k)=>b.setAttribute('aria-current',j===k))
   stops[j].scrollIntoView({inline:'nearest',block:'nearest'})
  }
  if(commute){
   const end=j===daily.length-1
   $('skip84').hidden=end;$('exit84').hidden=end
   go.textContent=end?'自由驾驶':running?'暂停':'继续前进'
   $('hint').textContent=end?'抵达双桥老城':'城市通勤　·　空格暂停　·　W A S D 接管　·　C 切换视角'
   $('moveHint').textContent=end?'抵达双桥老城':yieldLight?'红灯 · 等待行人过街':breaks[j+1][0]+'　'+Math.ceil(breaks[j+1][1]-s)+' m'
   return
  }
  $('skip84').hidden=j===7
  $('exit84').hidden=j===7
  go.textContent=hold?'下车入庄':j===7?'自由步行':running?'暂停':'继续前进'
  $('hint').textContent=hold?'已停稳　·　按 F 下车，步行穿过丽正门':j===7?'已到宫苑　·　可切换自由步行':'空格 暂停　·　W A S D 自行接管　·　Esc 退出引导'
  $('moveHint').textContent=yieldLight?'红灯 · 等待行人过街':hold?'按 F 下车':j===7?'抵达宫苑':breaks[j+1][0]+'　'+Math.ceil(breaks[j+1][1]-s)+' m'
 }
 function start(city=false,i=0){
  commute=city;breaks=city?daily:original
  stops.forEach((b,k)=>{b.hidden=k>=breaks.length;b.textContent=breaks[k]?.[0]||''})
  rail.setAttribute('aria-label',city?'城市通勤站点':'入庄之路站点')
  jump(i)
 }
 $('start84').onclick=()=>start()
 go.onclick=action;$('skip84').onclick=()=>jump(Math.min(breaks.length-1,stage+1))
 $('exit84').onclick=stop
 return {start,stop,tick,active:()=>inside,key(k){
  if(k==='l'){if(inside)stop();else start();return true}
  if(!inside)return false
  if(k==='escape'||k==='g'){stop();return true}
  if(k===' '||hold&&k==='f'){action();return true}
  if(k==='r'){jump(stage);return true}
  if(k==='f'||/^[0-9]$/.test(k))stop()
  return false
 }}
}
