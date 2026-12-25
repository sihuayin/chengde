import {routePlanning} from '../explore/routePlanning.js'
import {sunPosition} from '../environment/solar.js'
import {performancePanel} from './performance.js'
import {journal,postcard} from './journal.js'
import {governor,isSwiftShader} from './adaptive.js'
import {manual144} from '../explore/roam.js'
import {passage} from '../explore/passage.js'
import {themes} from '../explore/themes.js'
import {journey} from '../explore/journey.js'
import {field} from './field.js'
import {airLabels} from './airLabels.js'
import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {shots,shotAt,followBoat} from '../cinema/shots.js'
import {seconds as flightSeconds,movieLength,routeAt} from '../cinema/route.js'
import {direct} from '../cinema/cinema.js'
import {palaceFrame,palaceSeconds,palaceDay} from '../cinema/palace.js'
import {resortFrame,resortSeconds} from '../cinema/resort.js'
import {explore} from '../explore/explore.js'
import {navigator} from '../explore/navigate.js'
import {clamp} from '../core/world.js'
const $=id=>document.getElementById(id),qa=s=>[...document.querySelectorAll(s)]
const v=(...a)=>new T.Vector3(...a)
export function setupUI({rear,cam,render,height,road,navIndex,backgroundRoutes,player,quality,settings},R,status,atlas,guideLocation){
 let transit,itinerary,kit,notes,canvas=R.domElement
 const perf=performancePanel(R,settings)
 const labelView=airLabels(cam,height)
 const controls=new OrbitControls(cam,canvas)
 controls.enableDamping=false;controls.minDistance=17;controls.maxDistance=5400;controls.maxPolarAngle=Math.PI*.495;controls.minPolarAngle=.07;controls.screenSpacePanning=false
 controls.zoomSpeed=1.1;controls.rotateSpeed=.53
 const focus=controls.target,pressed=new Set(),lights=qa('.tools .lightbar button')
 let current=0,t=0,fraction=.27,light=0,goal=0,playing=false,moved=false,clean=false,last=0
 const duration=10,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 let moisture=0,clouds=0
 let mode='air',weather=0,season=1,seasonGoal=1,cycle=false,clock=0,morning=0,dawnBlend=0,travel=false,paused=false,progress=0
 const seasonBtns=qa('#seasons button')
 const updateWeather=()=>{$('weather').querySelector('span').textContent=['晴天','雾海',seasonGoal===3?'小雪':'小雨',seasonGoal===3?'雪霁':'雨后'][weather]}
 seasonBtns.forEach((b,i)=>b.onclick=()=>{
  seasonGoal=i;if(reduced)season=i
  seasonBtns.forEach((n,k)=>n.setAttribute('aria-pressed',i===k))
  updateWeather()
 })
 function day(on){
  settings.hour=null
  cycle=on;$('cycle').setAttribute('aria-pressed',on)
  if(on){clock=Math.acos(1-clamp(light,0,2));if(morning>.5)clock=Math.PI*2-clock}
 }
 $('cycle').onclick=()=>day(!cycle)
 const slider=$('track')
 const resortShows={resort:{title:'山庄光影',seconds:resortSeconds,frame:resortFrame},
  palace:{title:'走进楠木殿',seconds:palaceSeconds,frame:palaceFrame}}
 let cinema=false,seconds=flightSeconds,movieArgs=null
 function flight(on,film=false){
  if(on)stopPlayback()
  if(cinema){
   player.car.visible=false;player.car.userData.streetShot=false
   settings.cut(null);cam.near=.55;cam.updateProjectionMatrix()
  }
  cinema=on&&film;movieArgs=null
  const show=resortShows[cinema]
  seconds=show?.seconds??(cinema?movieLength/24:flightSeconds)
  $('inspectPalace').hidden=cinema!=='palace'
  document.body.classList.toggle('cinema68',cinema)
  slider.max=seconds;slider.setAttribute('aria-label',show?show.title+'进度':cinema?'山城之旅进度':'连续航线进度')
  $('endFlight').textContent=cinema?'退出观赏':'退出航线'
  if(cinema)day(false)
  travel=on;paused=false
  document.body.classList.toggle('flying',on)
  if(on){
   kit?.reset();kit?.note('');settings.setHistory(false);document.body.classList.remove('past48')
   play(false);pressed.clear();progress=0;moved=false
   $('hint').textContent=show?'空格暂停　·　拖动进度条选镜头　·　Esc 退出':cinema?'空格暂停　·　驾驶或步行镜头按 G 接管　·　J 退出':'拖动进度条选位置　·　空格暂停　·　拖动画面自由接管'
   updateRoute()
  }else if(mode==='air')$('hint').textContent=hint
  pause(false)
 }
 function pause(value){
  paused=value;$('hold').textContent=cinema?(value?'继续观赏':'暂停观赏'):(value?'继续飞行':'暂停飞行')
 }
 $('startMovie').onclick=()=>flight(true,'city')
 $('startResort').onclick=()=>flight(true,'resort')
 $('startPalace').onclick=()=>flight(true,'palace')
 $('inspectPalace').onclick=()=>userMove()
 $('startFlight').onclick=()=>flight(true)
 $('hold').onclick=()=>{if(progress>=seconds)progress=0;pause(!paused)}
 $('endFlight').onclick=()=>{flight(false);select(current,.37)}
 let resume=false
 slider.onpointerdown=e=>{
  slider.setPointerCapture(e.pointerId)
  resume=!paused
  pause(true)
 }
 slider.onlostpointercapture=()=>{if(resume&&progress<seconds)pause(false);resume=false}
 slider.oninput=()=>{progress=Number(slider.value);updateRoute()}
 const clockText=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0')
 function updateRoute(){
  const show=resortShows[cinema]
  let frame
  if(cinema){
   frame=show?show.frame(progress,cam,focus,settings):
    direct(Math.min(movieLength-1,progress*24),cam,focus,settings,player,navIndex)
   current=frame.i;movieArgs=frame.args
   document.body.classList.toggle('past48',settings.past)
  }else current=routeAt(progress,cam,focus)
  $('name').textContent=frame?.title??(cinema&&current===41?'沿街漫步':shots[current][0])
  $('english').textContent=show?show.title+'　 /　 '+(frame.subtitle??shots[current][1]):
   cinema?'山城之旅　 /　 '+(current===38?'历史推演':shots[current][1]):'南站至磬锤峰　 /　 连续航线'
  $('routeTime').textContent=clockText(progress)+'  /  '+clockText(seconds)
  slider.value=progress
  slider.style.setProperty('--r',progress/seconds*100+'%')
 }

 const street=()=>mode==='walk'||mode==='drive'
 const planRoute=routePlanning(navIndex,backgroundRoutes)
 const walking=navigator(cam,canvas,pressed,()=>street()&&!free.enabled(),road)
 const free=explore({cam,index:navIndex,planRoute,road,keys:pressed,canvas,active:street,change,walking,player})
 const mover=()=>free.enabled()?free:walking
 const path84=journey({free,change,road,index:navIndex,pressed,clock:()=>t})
 function toggleFree(){
  if(path84.active()){path84.stop();return}
  if(cinema==='city'&&[6,24,41].includes(current)){
   const walk=current===41
   const start=walk?{x:cam.position.x,y:cam.position.y-1.67,z:cam.position.z,h:Math.atan2(focus.x-cam.position.x,cam.position.z-focus.z)}:
    {x:player.car.position.x,y:player.car.position.y-.062,z:player.car.position.z,h:-player.car.rotation.y}
   change(walk?'walk':'drive');walking.stop()
   free.enter(start,!walk)
   return
  }
  if(!street()){change('drive');walking.locate(13343,1)}
  walking.stop()
  if(free.enabled()){
   const s=free.leave()
   walking.enter(mode==='drive');walking.locate(s)
   $('moveHint').textContent=mode==='drive'?'W / S 行驶　·　A / D 横移　·　空格制动':'W A S D 行走　·　Shift 加速'
   $('hint').textContent='拖动环顾　·　双击回正　·　Shift 加速　·　R 回所选站'
  }else free.enter(walking.start(),mode==='drive')
 }
 $('freedom').onclick=toggleFree
 $('reverse').onclick=()=>mover().reverse()
 $('brake').onclick=()=>{pressed.clear();mover().stop()}
 const modes=qa('#modes button'),hint=$('hint').textContent
 const scene=()=>mode==='region'?atlas.camera:cam
 const orbit=()=>mode==='region'?atlas.controls:controls
 const show=()=>mode==='region'?atlas.draw():movieArgs?render(...movieArgs):render(t,light,clouds,mode==='drive',kit?.state.lens?settings.focus:travel&&cam.position.distanceTo(focus)<250?cam.position.distanceTo(focus):0,season,dawnBlend,moisture)
 function stopPlayback(){
  notes?.stop();transit?.stop();itinerary?.stop()
  if(kit)kit.state.run=false
 }
 function change(kind,region=-1){
  notes?.remember();stopPlayback()
  path84.stop()
  const was=mode
  if(kit){kit.reset();kit.note('')}
  if(kind!=='air'){settings.setHistory(false);document.body.classList.remove('past48')}
  if(street())mover().stop()
  if(free.enabled()){
   if(kind==='drive'||kind==='walk'){
    if(kind===mode||!free.switchMode(kind==='drive'))return
    mode=kind
    modes.forEach(b=>b.setAttribute('aria-pressed',kind===b.dataset.mode))
    return
   }
   free.leave()
  }
  if(travel)flight(false)
  if(was==='region'&&kind!=='region')atlas.exit()
  play(false);pressed.clear();mode=kind
  document.body.classList.toggle('street',street())
  document.body.classList.toggle('region',kind==='region')
  controls.enabled=kind==='air'
  modes.forEach(b=>b.setAttribute('aria-pressed',kind===b.dataset.mode))
  cam.near=.55
  if(kind==='region'){
   day(false)
   $('hint').textContent='点击地名飞往片区　·　W A S D 移动　·　滚轮缩放'
   atlas.select(region);return
  }
  if(street()){
   $('moveHint').textContent=kind==='drive'?'W / S 行驶与倒车　·　A / D 调整车位　·　空格制动':'W A S D 行走　·　按住 Shift 加速'
   $('hint').textContent='拖动环顾　·　双击回正　·　Shift 加速　·　R 回所选站'
   if(was==='region')timeTo(0,true)
   walking.enter(kind==='drive');return
  }
  $('hint').textContent=hint
  select(was==='region'?0:current,.32,was==='region')
 }
 modes.forEach(b=>b.onclick=()=>change(b.dataset.mode))
 if(atlas)atlas.init(()=>change('air'))
 else modes.at(-1).disabled=true
 $('weather').onclick=()=>{
  weather=(weather+1)%4
  updateWeather()
 }
 const nav=document.querySelector('.strip')
 nav.onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX))nav.scrollLeft+=e.deltaY}
 const thumbs=shots.map(([name],i)=>{
  const btn=document.createElement('button');btn.className='thumb';btn.title=name
  btn.innerHTML='<img loading="lazy" decoding="async" alt="" src="'+(window.localThumbs?window.localThumbs[i]:'t'+i+'.webp')+'"><span>'+name+'</span><i></i>'
  btn.onclick=()=>{play(false);select(i,.4,true)}
  nav.append(btn);return btn
 })
 const places=$('places128')
 const sets=[
  ['山庄宫苑',[1,5,69,120,121,122,123,124,125,126,88,127,89,130,128,129,12,13,19,20,21,29,30,31,38,44,45,48,49,56,67,68,70,71,72,84,86,87,90,91,92,98,108,109,110,111]],
  ['古寺塔影',[2,3,10,14,18,32,33,34,46,50,73,74,75,76,77,78,85,93,94,95,99,100,115,116]],
  ['山河四季',[0,4,11,15,22,23,35,39,40,43,47,54,55,79,80,81,82,101,102,103,104,113,114,117]],
  ['城中街巷',[6,17,26,27,28,41,51,52,53,57,60,61,64,65,83,96,97,106,107,112,118]],
  ['车站与桥梁',[7,8,9,16,24,25,36,37,42,58,59,62,63,66,105,119]]
 ]
 for(const [name,ids] of sets){
  const group=document.createElement('optgroup');group.label=name
  for(const i of ids)group.append(new Option(String(i+1).padStart(2,'0')+'　'+shots[i][0],i))
  places.append(group)
 }
 places.onchange=()=>{const i=+places.value;places.blur();play(false);select(i,.4,true)}
 function updateGallery(){
  $('backViews').hidden=nav.scrollLeft<3
  $('moreViews').hidden=nav.scrollWidth-nav.scrollLeft-nav.clientWidth<3
 }
 nav.addEventListener('scroll',updateGallery,{passive:true})
 for(const [id,direction] of [['backViews',-1],['moreViews',1]])
  $(id).onclick=()=>nav.scrollBy({left:direction*Math.max(105,nav.clientWidth-125),behavior:reduced?'instant':'smooth'})
 const gallerySize=new ResizeObserver(updateGallery)
 gallerySize.observe(nav)
 const software=isSwiftShader(R.getContext())
 let preset=window.full48?2:3,tier=1,scale=1,sample=governor()
 function configure(){
  const label=['流畅','高清','极致','自动'][preset]
  $('level').querySelector('span').textContent=label
  $('level').title=label+' · '+['降低渲染负荷','均衡画质','增强光影和细节','根据帧耗时调节分辨率、阴影、反射和植被'][preset]
  tier=preset===3?(software?0:1):preset;scale=1;sample=governor()
  quality(tier,software);resize()
 }
 $('level').onclick=()=>{preset=[3,2,0,1][preset];configure()}
 function adapt(ms){
  if(software||preset!==3||!kit||kit.state.lens||kit.state.run||mode==='region'||ms<=0||ms>280)return
  const next=sample(ms)
  if(!next)return
  if(tier!==next[0]){tier=next[0];quality(tier,software)}
  scale=next[1];setPixels(innerWidth,innerHeight)
 }
 function setPixels(w,h){
  const ratio=Math.min(devicePixelRatio*[.81,1,1.25][tier],[1,1.6,2][tier],Math.sqrt([1140000,2380000,4200000][tier]/w/h))
  const cap=preset===3&&matchMedia('(pointer:coarse)').matches?Math.sqrt(1300000/(w*h)):Infinity
  R.setPixelRatio(Math.min(cap,ratio)*scale)
 }
 function resize(){
  const w=innerWidth,h=innerHeight
  setPixels(w,h)
  R.setSize(w,h,false);cam.aspect=w/h
  if(mode==="region")atlas.resize();else if(travel)updateRoute();else if(mode==="air"&&!moved)shotAt(current,fraction,cam,focus)
  cam.updateProjectionMatrix()
  if(notes?.busy())show()
 }
 configure()
 window.addEventListener('resize',resize)
 function play(value){
  playing=value
  $('play').classList.toggle('on',value)
  $('play').innerHTML='<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="'+(value?'M5 3h5v18H5zM14 3h5v18h-5z':'M5 3 21 12 5 21Z')+'"/></svg>'+(value?'暂停航拍':'自动航拍')
  if(value&&moved)select(current,0,false)
  if(!value)thumbs[current].lastElementChild.style.width='0'
 }
 function timeTo(i,instant=false){
  goal=i;if(instant||reduced){light=i;dawnBlend=morning}
  lights.forEach((b,k)=>b.setAttribute('aria-pressed',k===(morning>.5&&Math.round(i)===1?3:Math.round(i))))
 }
 lights.forEach((b,i)=>b.onclick=()=>{day(false);morning=i===3?1:0;timeTo(i===3?.95:i)})
 function cameraLimits(){
  controls.minDistance=current===120?3.2:current===69||current===71?6:17
  controls.maxDistance=current===120?8.63:5400
  controls.minPolarAngle=current===120?1.29:.07
  controls.minAzimuthAngle=current===120?-.77:-Infinity
  controls.maxAzimuthAngle=current===120?.77:Infinity
  controls.maxPolarAngle=current===120?1.71:current===69||current===71?1.79:Math.PI*.495
  cam.near=[41,44,45,48,49,51,69,120].includes(current)?.12:.55
  cam.updateProjectionMatrix()
 }
 function select(i,f,defaultLight=false){
  transit?.stop()
  itinerary?.stop()
  current=(i+shots.length)%shots.length;fraction=f;moved=false
  if(kit){kit.reset();kit.note('')}
  if(settings.past!==(current===38))settings.setHistory(current===38)
  document.body.classList.toggle('past48',current===38)
  if(current===51){if(seasonGoal===3)seasonBtns[1].click();weather=2;updateWeather()}
  if(current>=80||current===39){
   weather=({80:1,81:3,82:2,111:2,118:2})[current]||0;seasonBtns[current>=108&&current<=111?current-108:current===82||current===39?3:current===93?2:1].click();updateWeather()
  }
  if(current===22&&seasonGoal===3||current===44&&seasonGoal!==1)seasonBtns[1].click()
  if(defaultLight&&[46,47,49,50].includes(current))seasonBtns[2].click()
  cameraLimits()
  const [name,english,lightT]=shots[current];places.value=current
  if(defaultLight&&!cycle){morning=current===43||current===80||current===105?1:0;timeTo(lightT,true)}
  shotAt(current,fraction,cam,focus);if(current<58&&![6,40,41,44,45,48,49,51].includes(current))controls.update()
  $('number').textContent=String(current+1).padStart(2,'0');$('name').textContent=name;$('english').textContent=english
  thumbs.forEach((btn,k)=>{
   btn.setAttribute('aria-current',current===k)
   btn.lastElementChild.style.width='0'
  })
  centerThumb()
  notes?.seen(current)
 }
 function centerThumb(){
  const b=thumbs[current]
  updateGallery()
  if(nav.scrollWidth>nav.clientWidth)nav.scrollTo({left:current===0?0:b.offsetLeft-nav.clientWidth/2+b.clientWidth/2,behavior:reduced?'instant':'smooth'})
 }
 function userMove(){
  stopPlayback()
  if(travel){
   const inspect=cinema==='palace'
   flight(false)
   if(inspect){
    if(cam.position.z< -47.5)current=120
    cameraLimits();morning=0;timeTo(palaceDay,true)
   }
   thumbs.forEach((b,i)=>b.setAttribute('aria-current',i===current))
   $('name').textContent=shots[current][0];$('english').textContent=shots[current][1]
   $('number').textContent=String(current+1).padStart(2,'0')
   places.value=current;centerThumb()
  }
  if(playing)play(false)
  moved=true
 }
 controls.addEventListener('start',userMove)
 const toggle=()=>{notes?.stop();itinerary?.stop();if(!playing&&!moved&&fraction>=.25&&current===0)fraction=0;play(!playing)}
 $('play').onclick=toggle
 $('home').onclick=()=>{if(path84.active()){path84.key('r');return}if(travel){progress=0;updateRoute();return}if(mode==='region')return atlas.reset();if(street())return mover().reset();play(false);select(current,.38)}
 function zoom(k){if(mode==="region"&&atlas.loading)return;
  userMove();if(mode==='region')atlas.cancel();let target=orbit().target
  scene().position.sub(target).multiplyScalar(k).add(target);orbit().update()
 }
 $('in').onclick=()=>zoom(.72);$('out').onclick=()=>zoom(1.39)
 $('north').onclick=()=>{if(mode==="region"&&atlas.loading)return;if(street())return mover().north()
  userMove();if(mode==='region')atlas.cancel();const f=orbit().target;let a=scene().position.sub(f);a.set(0,a.y,Math.hypot(a.x,a.z)).add(f);orbit().update()}
 const print=$('print48')
 $('back48').onclick=()=>print.close()
 print.onclose=()=>{
  $('image48').removeAttribute('src');$('download48').removeAttribute('href')
 }
 print.onclick=e=>{
  if(e.target!==print)return
  const b=print.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)print.close()
 }
 $('save').onclick=()=>saveFrame(false)
 let lastCard=false
 $('highRes').onclick=async()=>{
  if(settings.upgradeSurface){
   const button=$('highRes')
   button.disabled=true;button.textContent='正在载入标准贴图…'
   try{await settings.upgradeSurface()}catch{button.textContent='重试高清重拍';return}
   finally{button.disabled=false}
   if(!print.open)return
  }
  if(mode==='region')return
  const ratio=R.getPixelRatio(),size=R.getSize(new T.Vector2())
  const max=Math.min(R.capabilities.maxTextureSize,3840)
  const factor=Math.min(max/Math.max(size.x,size.y),Math.sqrt(8300000/(size.x*size.y)))
  if(factor<=ratio){$('highRes').textContent='已是高清';return}
  try{
   R.setPixelRatio(factor)
   saveFrame(lastCard,true)
  }finally{R.setPixelRatio(ratio)}
 }
 function saveFrame(card,hd=false){
  lastCard=card;$('highRes').textContent='高清重拍';$('highRes').hidden=mode==='region'||hd
  if(lost||mode==="region"&&atlas.loading)return;
  pressed.clear();mover().stop()
  if(mode==='region')atlas.draw(true)
  else{
   settings.photo=true
   try{show()}finally{settings.photo=false}
  }
  const output=card?postcard(canvas,$('name').textContent,$('english').textContent):canvas
  const a=$('download48'),data=output.toDataURL('image/png')
  const title=$('name').textContent+(settings.past?' · 推演':'')
  $('subject48').textContent=title+(card?' · 明信片':'')
  $('pixels48').textContent=output.width+' × '+output.height+' px'
  $('addAlbum').disabled=false;$('addAlbum').textContent='存入相册'
  $('image48').src=data
  a.download='承德·'+title+(card?'·明信片':'')+'.png';a.href=data
  if(!print.open)print.showModal()
 }
 $('compactHUD').onclick=()=>{
  const on=document.body.classList.toggle('simple')
  $('compactHUD').setAttribute('aria-pressed',on)
  $('compactHUD').textContent=on?'展开':'精简'
 }
 const hide=()=>{clean=!clean;document.body.classList.toggle('clean',clean)}
 $('clean').onclick=$('restore').onclick=$('quietHUD').onclick=hide
 if(!document.fullscreenEnabled)$('full').style.display='none'
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{hide()}}
 document.addEventListener('fullscreenchange',()=>{$('full').title=document.fullscreenElement?'退出全屏':'全屏'})
 const info=$('info')
 $('help').onclick=$('credits').onclick=()=>{play(false);pressed.clear();mover().stop();info.showModal()}
 $('close').onclick=()=>info.close()
 info.addEventListener('click',e=>{if(e.target===info){const r=info.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)info.close()}})
 window.addEventListener('keydown',e=>{
  if(e.target===places||notes?.busy()||kit?.busy()||print.open||info.open||e.ctrlKey||e.altKey||e.metaKey)return
  let k=e.key.toLowerCase()
  if(k==='u'&&!e.repeat){$('togglePerf').click();return}
  if(notes?.key(k,e.repeat)){e.preventDefault();return}
  if(transit?.active()&&e.repeat&&[" ","escape"].includes(k)){e.preventDefault();return}
  if(transit?.key(k)||itinerary?.key(k)){e.preventDefault();return}
  if(path84.active()&&e.repeat&&[' ','l','f','r'].includes(k)){e.preventDefault();return}
  if(!e.repeat&&path84.key(k)){e.preventDefault();return}
  if(k==='j'&&!e.repeat){
   e.preventDefault()
   if(cinema)$('endFlight').click()
   else{if(mode!=='air')change('air');flight(true,'city')}
   return
  }
  if(!e.repeat&&kit.key(k)){e.preventDefault();return}
  if(travel&&k===' '){e.preventDefault();if(!e.repeat)$('hold').click();return}
  if(travel&&k==='escape'&&!clean){$('endFlight').click();return}
  if(travel&&['arrowleft','arrowright'].includes(k)){e.preventDefault();progress=clamp(progress+(k==='arrowleft'?-2:2),0,seconds);updateRoute();return}
  if(clean&&k==='escape'){hide();return}
  if((street()||mode==='air')&&k==='g'){if(!e.repeat)toggleFree();return}
  if(free.enabled()&&k==='x'&&!e.repeat){$(free.position().drive?'parkCar':'bikeGround').click();return}
  if(free.enabled()&&['c','f','m'].includes(k)){
   e.preventDefault()
   if(!e.repeat)({c:free.view,f:()=>$("mount").click(),m:free.enlarge})[k]()
   return
  }
  if(free.enabled()&&/^[0-9]$/.test(k)){if(!e.repeat&&k>0&&k<=6)free.land(+k-1);return}
  if(street()&&/^[0-9]$/.test(k)){if(!e.repeat)walking.jump((Number(k)+9)%10);return}
  if(street())k=walking.axes[e.key]||k
  // A brief tap may begin and end between animation frames.
  if(street()&&k===' '){if(!e.repeat)mover().stop();pressed.add(k);e.preventDefault();return}
  if(mode==='region'&&['w','s','a','d','shift'].includes(k)){atlas.cancel();pressed.add(k);e.preventDefault();return}
  if(mode==='region'&&k!=='h'&&k!=='escape'&&k!=='r'){
   if(!e.repeat&&k.startsWith('arrow'))atlas.next(k==='arrowleft'||k==='arrowup'?-1:1)
   return
  }
  if(['w','s','a','d','q','e','shift'].includes(k)){pressed.add(k);if(k!=='shift')userMove();e.preventDefault();return}
  if(e.repeat)return
  if(k===' '){e.preventDefault();toggle()}
  if(k==='h')hide()
  if(k==='arrowleft'||k==='arrowright'){play(false);select(current+(k==='arrowleft'?-1:1),.4,true)}
  if(k==='r')$('home').click()
 })
 window.addEventListener('keyup',e=>pressed.delete(walking.axes[e.key]||e.key.toLowerCase()))
 window.addEventListener('blur',()=>{pressed.clear();mover().stop()})
 function navigate(dt){
  if(pressed.size){
   const speed=clamp(cam.position.distanceTo(focus)*.42,current===120?2:28,300)*dt*(pressed.has('shift')?3:1)
   let fw=cam.getWorldDirection(v());fw.y=0;fw.normalize()
   const side=fw.clone().cross(cam.up)
   let offset=fw.multiplyScalar((+pressed.has('w')-pressed.has('s'))*speed).addScaledVector(side,(+pressed.has('d')-pressed.has('a'))*speed)
   offset.y=(+pressed.has('e')-pressed.has('q'))*speed*.64
   cam.position.add(offset);focus.add(offset)
  }
  for(let axis of ['x','z']){
   let shift=clamp(focus[axis],-5450,axis==="z"?11540:5450)-focus[axis]
   cam.position[axis]+=shift;focus[axis]+=shift
  }
  if(current===120){
   for(const [axis,lo,hi] of [['x',-363.65,-360.35],['y',18.98,20.34],['z',-56.5,-56.13]]){
    const v=clamp(focus[axis],lo,hi)
    cam.position[axis]+=v-focus[axis];focus[axis]=v
   }
  }
  const y=cam.position.y
  const close=current===120||current===69||current===71
  cam.position.y=clamp(y,height(cam.position.x,cam.position.z)+(close?1.38:6),4500)
  focus.y+=cam.position.y-y
  controls.update()
 }
 let lost=false
 let prevMeta=''
 function draw(ms){
  const elapsed=ms-last,dt=Math.min(.1,Math.max(0,elapsed/1000));last=ms
  if(lost||mode==="region"&&atlas.loading){requestAnimationFrame(draw);return}
  if(!info.open&&!print.open&&!document.hidden&&!kit?.busy()&&!notes?.busy()){
   adapt(elapsed)
   t+=dt
   const blend=reduced?1:1-Math.exp(-2.15*dt)
   clouds+=([0,.63,1,.34][weather]-clouds)*blend
   moisture+=([0,0,1,.48][weather]-moisture)*blend
   season+=(seasonGoal-season)*Math.min(1,dt*4)
   if(Math.abs(seasonGoal-season)<.004)season=seasonGoal
   if(cycle){
    clock=(clock+dt*Math.PI/34)%(Math.PI*2)
    morning=clock>Math.PI?Math.min(1,(clock-Math.PI)*3,(Math.PI*2-clock)*1.42):0
    const newGoal=1-Math.cos(clock)
    timeTo(newGoal,true)
   }
   notes?.tick(dt);itinerary?.tick(dt)
   if(travel){
    if(!paused){progress=Math.min(seconds,progress+dt);if(progress>=seconds)pause(true)}
    updateRoute()
   }
   else if(free.enabled()){path84.tick(dt);free.draw(notes?.waiting()?0:dt)}
   else if(street())walking.advance(dt)
   else if(mode==='region')atlas.update(dt,pressed)
   else if(playing){
    fraction+=dt/duration
    if(fraction>=1)select(current+1,fraction-1,true)
    shotAt(current,fraction,cam,focus)
    thumbs[current].lastElementChild.style.width=(fraction*100)+'%'
   }else if(moved)navigate(dt)
   const lightBlend=1-Math.exp(-dt*3.1)
   light+=(goal-light)*lightBlend
   dawnBlend+=(morning-dawnBlend)*lightBlend
   if((current===36||current===37)&&!moved&&!travel&&mode==='air')settings.trains.ride(cam,focus,t,current-35)
   if(current===22&&!travel&&mode==="air"&&!settings.past){
    if(!moved)followBoat(cam,focus,t,fraction)
    const label=season>=2.78?'冬季停航　 /　 WULIE RIVER':shots[22][1]
    if($('english').textContent!==label)$('english').textContent=label
   }
   kit.replay();transit?.tick(dt)
   const p=scene().position
   const a=scene().getWorldDirection(v())
   $('needle').style.transform='rotate('+(-Math.atan2(a.x,-a.z))+'rad)'
   const meta=mode==="region"?atlas.meta():street()?mover().meta():(40.98-p.z/111319.49).toFixed(4)+'° N　'+(117.94+p.x/84014).toFixed(4)+'° E　 /　离地约 '+Math.round(p.y-height(p.x,p.z))+' m'
   if(prevMeta!==meta){$('meta').textContent=meta;prevMeta=meta}
   perf.begin(ms);show()
   if(mode==='drive'&&free.enabled()&&document.body.classList.contains('inCab'))rear(free.position(),t)
   perf.end(ms)
   labelView(mode==='air'&&!clean&&!travel&&!playing&&!settings.past&&!kit.state.lens&&!transit.active())
   kit.frame(t,p,movieArgs?.[1]??light,movieArgs?.[2]??clouds,movieArgs?.[5]??season)
  }
  requestAnimationFrame(draw)
 }
 function land(pos){
  if(free.enabled())free.leave()
  change(pos.drive?'drive':'walk')
  walking.stop();navIndex.active=null
  free.enter(pos,!!pos.drive,pos.parked||null)
 }
 kit=field({land,cam,focus,settings,index:navIndex,planRoute,free,source:canvas,mode:()=>mode,current:()=>current,show(){show();kit.present()},
  hour(){return settings.hour??(morning>.5?10-2.5*goal:goal<.08?13:15+3*goal)},
  stop(){notes?.stop();transit?.stop();play(false);if(travel)pause(true);mover().stop();pressed.clear()},
  detach(){userMove();pressed.clear()},
  still(){$('save').click()},adjust(){if(mode==='air')controls.update()},
  visit(i,s){if(mode!=='air')change('air');if(travel)flight(false);play(false);select(i,.4,true);if(s!=null)seasonBtns[s].click()},
  position(){return free.position()||(street()?{...walking.start(),label:'从当前主线位置出发'}:navIndex.at(-1,13343,2.48))},
  start(route,dest){path84.stop();if(!free.enabled())toggleFree();route.destination=dest;navIndex.active=route;free.refresh()},
  chooseTime(h){
   day(false);settings.hour=h
   const solar=sunPosition(h,season)
   morning=solar.dawn;timeTo(solar.light,true)
  },
  region(i){if(mode!=='region')change('region',i);else atlas.select(i,true)}
 })
 itinerary=themes({
  commute(i){day(false);weather=0;updateWeather();morning=0;timeTo(.16,true);navIndex.active=null;path84.start(true,i)},
  frame(i,f){fraction=f;shotAt(i,f,cam,focus)},
  stopAll(){play(false);if(travel)flight(false);path84.stop();day(false);pressed.clear()},
  visit(i,s){
   if(i<0){change('region');atlas.select(1,true,true);return}
   if(mode!=='air')change('air')
   weather=0;updateWeather();select(i,0,true);seasonBtns[s].click()
  }
 })
 const context144={land,cam,focus,road,index:navIndex,height,enter(i){
  change('air');select([41,42,43,48][i],.35,true);controls.enabled=false
  weather=0;updateWeather();day(false);settings.setHistory(false)
  $('hint').textContent='空格暂停　·　方向键换站　·　Esc 退出　 /　场景推演'
 },reset(){controls.enabled=true;$('hint').textContent=hint;select(current,.36)}}
 transit=manual144(passage(context144),context144)
 $('trip48').addEventListener('click',()=>transit?.stop(),true)
 play(false);select(0,.27,true)
 notes=journal({index:navIndex,backgroundRoutes,free,land,openMap:()=>kit.open('mapBox'),
  sets,show,
  pan(i,f){fraction=f;shotAt(i,f,cam,focus)},
  getView(){
   if(mode!=='air'||travel||transit.active()||playing||kit.state.run)return null
   return {i:current,eye:cam.position.toArray(),focus:focus.toArray(),fov:cam.fov,fraction,
    moved,season:seasonGoal,weather,hour:settings.hour,light:goal,morning,past:settings.past}
  },
  restore(view){
   select(view.i,view.fraction,true)
   seasonBtns[view.season].click();season=view.season;weather=view.weather;updateWeather()
   moisture=[0,0,1,.48][weather];clouds=[0,.63,1,.34][weather]
   if(Number.isFinite(view.hour)&&view.hour>=0&&view.hour<24)settings.hour=view.hour
   morning=view.morning;timeTo(view.light,true)
   settings.setHistory(!!view.past);document.body.classList.toggle('past48',settings.past)
   if(current===38&&!settings.past){$('name').textContent='今日承德';$('english').textContent='CHENGDE • TODAY'}
   cam.position.fromArray(view.eye);focus.fromArray(view.focus)
   cam.fov=view.fov;cam.updateProjectionMatrix();cam.lookAt(focus)
   moved=!!view.moved
  },
  visit(i){
   if(mode!=='air')change('air')
   if(travel)flight(false)
   day(false);play(false);weather=0;seasonBtns[1].click();select(i,.4,true)
  },
  stopAll(){pressed.clear();play(false);kit.state.run=false;if(travel)flight(false);transit.stop();itinerary.stop()},
  photo(){saveFrame(true)}
 })
 status.hidden=true
 if(guideLocation)kit.openGuide(guideLocation)
 else notes.ready()
 if(notes.busy())show()
 draw(performance.now())
 document.body.classList.add('ready')
 document.addEventListener('visibilitychange',()=>{last=performance.now()})
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();lost=true;notes.remember()
  status.hidden=false;status.textContent='图形设备连接中断，正在等待恢复…'
 })
 canvas.addEventListener('webglcontextrestored',()=>{
  lost=false;status.hidden=true;quality(tier,software);resize();last=performance.now();show()
 })
}
