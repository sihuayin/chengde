import {library} from './collections.js'
import markup from './journal.html'
import css from './journal.css'
import {notebook} from './notes.js'
import {shots} from '../cinema/shots.js'

const $=id=>document.getElementById(id)
const thumb=i=>window.localThumbs?.[i]||'t'+i+'.webp'
const title=i=>shots[i][0]
export function journal({getView,restore,visit,stopAll,photo,sets,show,pan}){
 const style=document.createElement('style')
 style.textContent=css;document.head.append(style)
 document.body.insertAdjacentHTML('beforeend',markup)
 const model=notebook(shots.length),{book}=model
 const intro=$('arrival'),dlg=$('journal'),bar=$('jRoute')
 const tabs=[...$('jTabs').children],picker=$('jPicker')
 const lists=['route','stars','seen']
 let current=0,tab=0,active=false,selecting=false,paused=false,step=0,elapsed=0,age=0
 let exhibition=null
 library({model,render,thumb,exhibit(route){
  stopAll();exhibition=route;active=true;paused=false
  $('exhibition').hidden=false;document.body.classList.add('exhibiting')
  jump(0)
 }})
 $('exhibitStop').onclick=stop
 const remember=()=>{
  const view=getView()
  if(view&&book.welcomed&&!intro.open){book.last=view;model.save()}
 }
 window.addEventListener('pagehide',remember)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()})
 function welcome(){
  book.welcomed=true;model.save()
  intro.close()
 }
 intro.oncancel=e=>{e.preventDefault();welcome()}
 $('skipIntro').onclick=welcome
 for(const [id,go] of [['watchIntro','startMovie'],['driveIntro','freedom'],['guideIntro','jGuide']]){
  $(id).onclick=()=>{welcome();$(go).click()}
 }
 $('jGuide').onclick=()=>{dlg.close();$('trip48').click();document.querySelector('[data-tab=tourBox]').click()}
 $('jPost').onclick=()=>{dlg.close();photo()}
 $('jHome').onclick=()=>{dlg.close();visit(0);show();intro.showModal()}
 $('leaveBook').onclick=()=>dlg.close()
 $('openBook').onclick=()=>{
  stop();stopAll();remember();render()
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
 function add(i){
  if(!book.route.includes(i))model.toggle('route',i)
  tab=0;render()
  $('jList').scrollTop=$('jList').scrollHeight
 }
 $('jPlus').onclick=()=>add(+picker.value)
 $('include').onclick=()=>add(current)
 $('bookmark').onclick=()=>{model.toggle('stars',current);render()}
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
     div.append(action(delta>0?'↓':'↑',(delta>0?'下移':'上移')+title(i),()=>{
      model.move(k,delta);render();$('jList').children[dest].firstChild.focus()
     },dest<0||dest>=list.length))
    }
    div.append(action('×','移除'+title(i),()=>{model.toggle('route',i);render()}))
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
 }
 function stop(){
  if(selecting)return
  if(exhibition){
   exhibition=null;$('exhibition').hidden=true
   document.body.classList.remove('exhibiting')
  }
  active=false;bar.hidden=true;document.body.classList.remove('myTour')
 }
 function jump(j){
  const list=exhibition||book.route
  step=(j+list.length)%list.length;elapsed=0;selecting=true
  try{visit(list[step])}finally{selecting=false}
  if(exhibition){
   const [name,subtitle]=shots[list[step]]
   $('exhibitTitle').textContent=name
   $('exhibitSubtitle').textContent=subtitle+'　 /　'+(step+1)+' · '+list.length
  }
  $('jCounter').textContent='我的路线　'+(step+1)+' / '+book.route.length
 }
 $('jPlay').onclick=()=>{
  if(!book.route.length)return
  dlg.close();stopAll();active=true;paused=false
  $('jPause').textContent='暂停';bar.hidden=false;document.body.classList.add('myTour');jump(0)
 }
 $('jPause').onclick=()=>{paused=!paused;$('jPause').textContent=paused?'继续':'暂停'}
 $('jPrev').onclick=()=>jump(step-1)
 $('jNext').onclick=()=>jump(step+1)
 $('jEnd').onclick=stop
 function key(k,repeat){
  if(!active)return false
  const id=({' ':'jPause',arrowright:'jNext',arrowleft:'jPrev',escape:'jEnd'})[k]
  if(!id)return !!exhibition
  if(!repeat)$(id).click()
  return true
 }
 function tick(dt){
  age+=dt
  if(age>3){age=0;remember()}
  if(!active||paused)return
  elapsed+=dt
  if(exhibition){
   if(elapsed>=12)jump(step+1)
   pan(exhibition[step],elapsed/12)
   return
  }
  if(elapsed>=8){if(step===book.route.length-1)stop();else jump(step+1)}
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
 return {stop,ready,seen,key,tick,remember,busy:()=>dlg.open||intro.open||$('plans').open}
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
