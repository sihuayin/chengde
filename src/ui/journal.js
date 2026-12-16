import {caption,roadTrip} from './travel.js'
import {trail as createTrail} from './trail.js'
import {album} from './album.js'
import {library} from './collections.js'
import markup from './journal.html'
import css from './journal.css'
import {notebook,notebookKey} from './notes.js'
import {shots} from '../cinema/shots.js'

const $=id=>document.getElementById(id)
const thumb=i=>window.localThumbs?.[i]||'t'+i+'.webp'
const title=i=>shots[i][0]
export function journal({index,backgroundRoutes,free,land,openMap,getView,restore,visit,stopAll,photo,sets,show,pan}){
 const style=document.createElement('style')
 style.textContent=css;document.head.append(style)
 document.body.insertAdjacentHTML('beforeend',markup)
 const model=notebook(shots.length),{book}=model
 const intro=$('arrival'),dlg=$('journal'),bar=$('jRoute')
 if($('text-guide'))intro.querySelector('.introTextGuide').hidden=false
 const tabs=[...$('jTabs').children],picker=$('jPicker')
 const lists=['route','stars','seen']
 let current=0,tab=0,active=false,selecting=false,paused=false,step=0,elapsed=0,age=0
 let exhibition=null
 const photos=album(),roads=roadTrip(index,backgroundRoutes)
 const trail=createTrail(photos.journeys,failed=>{$('legSave').hidden=!failed})
 $('legRetry').onclick=()=>trail.retry()
 $('legExport').onclick=()=>$('trackFile').click()
 const legBar=$('legBar'),text=$('journeyText')
 let waiting=false,arrived=false,walkingTo=null,advanceRequest
 function finish(){
  if(!trail.active)return
  advanceRequest?.abort()
  if(free.enabled())free.stop()
  trail.stop()
  legBar.hidden=true;text.hidden=true
  waiting=arrived=false
  if(index.active?.maxGap!=null&&index.active.destination.id===walkingTo)index.active=null
  walkingTo=null
  if(free.enabled())free.refresh()
 }
 async function startWalk(ids,k,resume,transfer=false,signal){
  const stored=trail.data.lines.at(-1)?.at(-1)
  let start=resume&&trail.active?free.position():null
  if(!start&&resume&&stored){
   const [x,y,z]=stored,q=index.floor(x,y,z,false)
   if(!q.error)start={x,y:q.y,z,h:0}
  }
  const savedArrival=resume&&trail.data.step===k&&trail.data.arrived
  let segment
  if(transfer)segment=roads.transfer(ids,k)
  else if(savedArrival&&start){
   segment={start,route:{line:[start],destination:{id:ids[k]},maxGap:8}}
  }else if(backgroundRoutes){
   const origin=start&&{x:start.x,y:start.y,z:start.z,h:start.h,parked:start.parked}
   try{segment=await backgroundRoutes('walkLeg',[ids,k,origin],signal)}
   catch{if(!signal?.aborted)segment=roads.walk(ids,k,start)}
  }else segment=roads.walk(ids,k,start)
  if(signal?.aborted||!segment)return false
  const route=segment.route,a=segment.start,b=route.line[1]||a
  stopAll();land({x:a.x,y:a.y,z:a.z,h:b===a?(a.h??0):Math.atan2(b.x-a.x,a.z-b.z)})
  trail.begin(ids,k,resume);trail.sample(a,1,transfer);trail.save()
  index.active=route;walkingTo=ids[k];waiting=arrived=false
  legBar.hidden=false;text.hidden=true
  $('legTitle').textContent=(k+1)+' / '+ids.length+'　'+title(ids[k])
  $('legNext').hidden=true;$('legNext').textContent='下一站';delete $('legNext').dataset.transfer
  $('legPause').hidden=false;$('legPause').textContent='暂停'
  $('legEnd').textContent='结束'
  model.visit(ids[k-1]);free.refresh()
  if(transfer||savedArrival)showArrival()
  return true
 }
 $('legPause').onclick=()=>{
  if(trail.data.completed)return
  waiting=!waiting;free.stop();trail.save()
  $('legPause').textContent=waiting?'继续':'暂停'
 }
 $('legEnd').onclick=finish
 $('legNext').onclick=async()=>{
  const {route,step}=trail.data,next=route[step+1],button=$('legNext')
  const transfer=button.dataset.transfer==='true'
  const request=advanceRequest=new AbortController()
  button.disabled=true
  const wasWaiting=waiting
  waiting=true;free.stop()
  try{
   if(await startWalk(route,step+1,true,transfer,request.signal)||request.signal.aborted)return
   waiting=wasWaiting
   if(transfer){text.textContent='下一站暂时找不到可落脚的位置。';return}
   text.textContent='本段需要接驳。确认后将前往「'+title(next)+'」，并另起一段轨迹。'
   button.textContent='接驳到下一站';button.dataset.transfer='true'
  }finally{button.disabled=false;advanceRequest=null}
 }
 function showArrival(){
  arrived=true;model.visit(walkingTo);trail.sample(free.position(),1);trail.arrive()
  const done=trail.data.completed
  text.textContent=caption(walkingTo);text.hidden=false
  const next=$('legNext')
  next.hidden=done;next.textContent='下一站';delete next.dataset.transfer
  $('legTitle').textContent=(done?'行程完成 · ':'已到 · ')+title(walkingTo)
  if(done){
   waiting=true;free.stop()
   $('legPause').hidden=true;$('legEnd').textContent='收起'
  }
 }
 function walkTick(dt){
  if(!trail.active)return
  const p=free.position(),route=index.active
  if(!p||route?.maxGap==null||route.destination?.id!==walkingTo){finish();return}
  trail.sample(p,dt)
  const end=route.line.at(-1)
  if(arrived||Math.hypot(p.x-end.x,p.z-end.z)>3.1||Math.abs(p.y-end.y)>2)return
  showArrival()
 }
 const refreshLibrary=library({model,render,thumb,roads,trail,photos,startWalk,exhibit(route){
  stopAll();exhibition=route;active=true;paused=false
  $('exhibition').hidden=false;document.body.classList.add('exhibiting')
  jump(0)
 }})
 $('exhibitStop').onclick=stop
 window.addEventListener('storage',e=>{
  if(e.key!==notebookKey&&e.key!==null)return
  const previous=book.route
  model.sync()
  if(dlg.open)render()
  if(previous.join()===book.route.join())return
  refreshLibrary()
  if(active&&!exhibition)stop()
 })
 const remember=()=>{
  const view=getView()
  if(view&&book.welcomed&&!intro.open)model.set('last',view)
 }
 window.addEventListener('pagehide',()=>{remember();if(trail.active)trail.save()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){remember();if(trail.active)trail.save()}})
 function welcome(){
  model.set('welcomed',true)
  intro.close()
 }
 intro.oncancel=e=>{e.preventDefault();welcome()}
 $('skipIntro').onclick=welcome
 $('cityIntro').onclick=()=>{welcome();openMap()}
 for(const [id,go] of [['watchIntro','startMovie'],['driveIntro','freedom'],['guideIntro','jGuide']]){
  $(id).onclick=()=>{welcome();$(go).click()}
 }
 $('jGuide').onclick=()=>{dlg.close();$('trip48').click();document.querySelector('[data-tab=tourBox]').click()}
 $('jPost').onclick=()=>{dlg.close();photo()}
 $('jHome').onclick=()=>{dlg.close();visit(0);show();intro.showModal()}
 $('leaveBook').onclick=()=>dlg.close()
 $('openBook').onclick=()=>{
  stop();stopAll();remember();model.sync();render()
  dlg.showModal()
 }
 dlg.onclick=e=>{
  const r=dlg.getBoundingClientRect()
  if(e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dlg.close()
 }
 for(const [name,ids] of sets){
  const group=document.createElement('optgroup')
  group.label=name
  for(const i of ids)group.append(new Option(title(i),i))
  picker.append(group)
 }
 function action(text,label,fn,disabled=false){
  const b=document.createElement('button')
  b.textContent=text;b.setAttribute('aria-label',label);b.title=label
  b.disabled=disabled;b.onclick=fn
  return b
 }
 function syncPicker(){
  $('jPlus').disabled=book.route.includes(+picker.value)
 }
 picker.onchange=syncPicker
 async function add(i){
  await model.toggle('route',i,true)
  tab=0;render()
  $('jList').scrollTop=$('jList').scrollHeight
 }
 $('jPlus').onclick=()=>add(+picker.value)
 $('include').onclick=()=>add(current)
 $('bookmark').onclick=async()=>{await model.toggle('stars',current);render()}
 tabs.forEach((b,k)=>b.onclick=()=>{tab=k;render();$('jList').scrollTop=0})
 function render(){
  const list=book[lists[tab]],star=book.stars.includes(current)
  $('jPic').src=thumb(current);$('jPlace').textContent=title(current)
  $('jGroup').textContent=sets.find(([,ids])=>ids.includes(current))[0]+'　 /　'+String(current+1).padStart(2,'0')
  $('bookmark').setAttribute('aria-pressed',star)
  $('bookmark').textContent=star?'已收藏':'收藏此景'
  $('include').disabled=book.route.includes(current)
  $('include').textContent=$('include').disabled?'已加入':'加入路线'
  tabs.forEach((b,i)=>{b.setAttribute('aria-pressed',i===tab);b.textContent=['我的路线','收藏','足迹'][i]+' · '+book[lists[i]].length})
  $('jStats').textContent='已探索 '+book.seen.length+' / '+shots.length+' 景'
  $('jProgress').lastElementChild.value=book.seen.length
  picker.parentElement.hidden=tab!==0
  syncPicker()
  const rows=list.map((i,k)=>{
   const div=document.createElement('div');div.className='jRow'
   const go=action((tab===0?(k+1)+' · ':'')+title(i),'前往'+title(i),()=>{dlg.close();visit(i)})
   const img=document.createElement('img')
   img.alt='';img.loading='lazy';img.src=thumb(i);go.prepend(img);div.append(go)
   if(tab===0){
    for(const delta of [-1,1]){
     const dest=k+delta
     div.append(action(delta>0?'↓':'↑',(delta>0?'下移':'上移')+title(i),async()=>{
      await model.move(k,delta);render();$('jList').children[dest]?.firstChild.focus()
     },dest<0||dest>=list.length))
    }
    div.append(action('×','移除'+title(i),async()=>{await model.toggle('route',i,false);render()}))
   }else div.append(action('＋','加入路线 · '+title(i),()=>add(i),book.route.includes(i)))
   return div
  })
  if(!rows.length){
   const p=document.createElement('p')
   p.textContent=['选择想去的景点加入路线，用箭头调整顺序。每站停留 8 秒。','点击「收藏此景」，把喜欢的风景留在手账里。','从选景栏出发，记下每一站。'][tab]
   rows.push(p)
  }
  $('jList').replaceChildren(...rows)
  $('jMessage').textContent=model.persistent?'保存在此浏览器 · '+book.route.length+' 站，约 '+(8*book.route.length)+' 秒':'本地存储不可用，手账仅本次有效'
  $('jPlay').disabled=!book.route.length
  const resume=book.route.indexOf(book.resume)
  $('jContinue').hidden=resume<0
  $('jContinue').textContent='续播第 '+(resume+1)+' 站'
 }
 function stop(){
  if(selecting)return
  if(exhibition){
   exhibition=null;$('exhibition').hidden=true
   document.body.classList.remove('exhibiting')
  }
  if(active)text.hidden=true
  active=false;bar.hidden=true;document.body.classList.remove('myTour')
 }
 function jump(j){
  const list=exhibition||book.route
  step=(j+list.length)%list.length;elapsed=0;selecting=true
  try{visit(list[step])}finally{selecting=false}
  if(!exhibition){
   model.set('resume',list[step])
   text.textContent=caption(list[step]);text.hidden=false
  }
  if(exhibition){
   const [name,subtitle]=shots[list[step]]
   $('exhibitTitle').textContent=name
   $('exhibitSubtitle').textContent=subtitle+'　 /　'+(step+1)+' · '+list.length
  }
  $('jCounter').textContent='我的路线　'+(step+1)+' / '+book.route.length
 }
 $('jPlay').onclick=()=>playFrom(0)
 $('jContinue').onclick=()=>playFrom(Math.max(0,book.route.indexOf(book.resume)))
 function playFrom(first){
  if(!book.route.length)return
  dlg.close();stopAll();active=true;paused=false
  $('jPause').textContent='暂停';bar.hidden=false;document.body.classList.add('myTour');jump(first)
 }
 $('jPause').onclick=()=>{paused=!paused;$('jPause').textContent=paused?'继续':'暂停'}
 $('jPrev').onclick=()=>jump(step-1)
 $('jNext').onclick=()=>jump(step+1)
 $('jEnd').onclick=stop
 function key(k,repeat){
  if(trail.active&&['escape',' '].includes(k)){
   if(!repeat)$(k==='escape'?'legEnd':'legPause').click()
   return true
  }
  if(!active)return false
  const id=({' ':'jPause',arrowright:'jNext',arrowleft:'jPrev',escape:'jEnd'})[k]
  if(!id)return !!exhibition
  if(!repeat)$(id).click()
  return true
 }
 function tick(dt){
  walkTick(dt)
  age+=dt
  if(age>3){age=0;remember()}
  if(!active||paused)return
  elapsed+=dt
  if(exhibition){
   if(elapsed>=12)jump(step+1)
   pan(exhibition[step],elapsed/12)
   return
  }
  if(elapsed>=8){if(step===book.route.length-1){model.set('resume',null);stop()}else jump(step+1)}
 }
 function ready(){
  if(book.welcomed&&book.last)restore(book.last)
  else{seen(0);if(!book.welcomed)intro.showModal()}
 }
 function seen(i){
  stop();current=i
  model.visit(i)
  picker.value=String(i)
 }
 return {stop,ready,seen,key,tick,remember,waiting:()=>waiting,busy:()=>dlg.open||intro.open||$('plans').open}
}

export function postcard(canvas,name,subtitle){
 const card=document.createElement('canvas'),w=card.width=canvas.width,h=canvas.height
 const foot=Math.ceil(w*.104)
 card.height=h+foot
 const ctx=card.getContext('2d')
 ctx.drawImage(canvas,0,0);ctx.fillStyle='#f9eed7';ctx.fillRect(0,h,w,foot)
 ctx.fillStyle='#163237';ctx.font='600 '+w*.034+'px "Songti SC",serif'
 ctx.fillText(name,w*.032,h+w*.052,w*.63)
 ctx.fillStyle='#456463';ctx.font=w*.012+'px Arial,sans-serif'
 ctx.fillText(subtitle,w*.034,h+w*.079,w*.6)
 ctx.textAlign='right';ctx.fillStyle='#923a29';ctx.font='600 '+w*.019+'px "Songti SC",serif'
 ctx.fillText('承 德　·　山 城 行 旅',w*.966,h+w*.046)
 ctx.fillStyle='#456463';ctx.font=w*.009+'px Arial'
 ctx.fillText('© OpenStreetMap contributors · Overture · ESA · Mapzen',w*.966,h+w*.078)
 return card
}
