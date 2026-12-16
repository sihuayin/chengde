import resortPhotos from './resortPhotos.json'
import {flightArc} from './clearance.js'
import {comparison} from './comparison.js'
import {sunPosition} from '../environment/solar.js'
import * as T from 'three'
import {streetMap} from './map.js'
import {soundscape} from '../environment/sound.js'
import {gpuLens} from '../environment/lens.js'
import {routes,outlying,english,chapters,regionalNames,references,chapterNames,guideSource,guidePage} from './guide.js'
import {shots} from '../cinema/shots.js'
const $=id=>document.getElementById(id)
const buttons=id=>[...$(id).querySelectorAll('button')]
export function field({cam,focus,source,index,planRoute,free,settings,position,start,land,stop,visit,chooseTime,still,mode,current,adjust,detach,show,region,hour}){
 const dlg=$('field48'),sound=soundscape(),gpu=gpuLens(source)
 const state={lens:false,run:false,chapter:0,step:0}
 let keys=[],startTime=0
 const close=()=>{map.cancel();dlg.close();$('trip48').setAttribute('aria-expanded','false')}
 const map=streetMap({index,planRoute,free,position,start,land,visit,close})
 function note(text){
  $('notice48').hidden=!text
  $('notice48').firstElementChild.textContent=text||''
 }
 $('notice48').lastElementChild.onclick=()=>note('')
 function src(i){return window.localThumbs?window.localThumbs[i]:'t'+i+'.webp'}
 $('oldPic').src=src(38)
 const clearCompare=comparison({settings,visit,show,source,mode,detach})
 let speech=null,en=false,waiting=false
 const readLabel=()=>en?'Listen':'朗读讲解'
 $('language48').onclick=()=>{en=!en;guide()}
 const read=$('readGuide')
 window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{
  if(waiting){waiting=false;read.textContent=readLabel()}
 })
 function silence(){
  waiting=false
  if(speech){speech=null;window.speechSynthesis?.cancel()}
  read.textContent=readLabel()
 }
 read.onclick=()=>{
  if(speech){silence();return}
  const api=window.speechSynthesis
  const voice=api?.getVoices().find(v=>v.localService&&(en?/^en/i:/^zh[-_](CN|Hans)/i).test(v.lang))
  if(!voice||!window.SpeechSynthesisUtterance){waiting=true;read.textContent=en?'No local English voice':'暂无本地中文语音';return}
  const line=new SpeechSynthesisUtterance($('guideTitle').textContent+(en?'. ':'。')+$('guideText').textContent)
  speech=line;line.voice=voice;line.lang=voice.lang;line.rate=.92
  line.onend=()=>{if(speech===line){speech=null;read.textContent=readLabel()}}
  line.onerror=()=>{if(speech===line){speech=null;read.textContent=en?'Voice unavailable':'语音暂不可用'}}
  read.textContent=en?'Stop':'停止朗读';api.speak(line)
 }
 function guide(){
  silence()
  window.speechSynthesis?.getVoices()
  const {chapter,step}=state
  const group=routes[chapter],[i,txt]=group[step],name=j=>j<0?(en?regionalNames:outlying)[-j]:shots[j][en?1:0]
  $('tourBox').lang=en?'en':'zh-CN'
  $('language48').textContent=en?'中文':'English'
  const illustrated=$('stationTextGuide')
  illustrated.hidden=!$('text-guide')
  illustrated.href=guidePage(chapter,en,i)
  illustrated.textContent=en?'Illustrated guide':'图文导览'
  $('prev48').textContent=en?'Previous':'上一站'
  $('next48').textContent=en?'Next':'下一站'
  $('refHeading').textContent=references[chapter][en?2:0]
  $('refBody').textContent=references[chapter][en?3:1]
  const [source,url]=guideSource(chapter)
  $('refSource').textContent=source+' ↗'
  $('refSource').href=url
  buttons('lines48').forEach((b,k)=>b.textContent=en?chapters[k]:chapterNames[k])
  $('guideTitle').textContent=name(i)
  $('guideText').textContent=en?english[chapter][step]:txt
  $('guidePic').src=i<0?(window.zoneThumbs?.[-i]||'z'+(-i)+'.webp'):src(i)
  const photo=chapter===0?resortPhotos[i]:null
  const reference=$('resortPhoto')
  reference.hidden=!photo
  reference.open=false
  if(photo){
   $('resortPhotoTitle').textContent=en?'Compare with site photograph':'查看实景照片'
   const pic=$('resortPhotoImage')
   pic.alt=en?photo.en:photo.zh
   $('resortPhotoSource').textContent=photo.author
   $('resortPhotoSource').href=photo.source
   $('resortPhotoLicense').textContent=photo.license
   $('resortPhotoLicense').href=photo.licenseUrl
   $('resortPhotoResize').textContent=en?'Resized and converted to WebP':'缩小并转换为 WebP'
   reference.ontoggle=()=>{
    if(reference.open)pic.src=window.resortPhotos?.[photo.path]||photo.path
   }
   pic.removeAttribute('src')
   pic.hidden=true
   pic.onload=()=>{pic.hidden=false;$('resortPhotoStatus').hidden=true}
   pic.onerror=()=>{$('resortPhotoStatus').hidden=false;$('resortPhotoStatus').textContent=en?'Photo unavailable. Open the source below.':'照片加载失败，可打开下方原图。'}
   $('resortPhotoStatus').hidden=true
  }else reference.ontoggle=null
  $('go48').textContent=en?'Visit':i<0?'飞往片区':'飞往此景'
  buttons('lines48').forEach((b,k)=>b.setAttribute('aria-pressed',k===chapter))
  $('hops48').replaceChildren(...group.map(([j],k)=>{
   const b=document.createElement('button');b.textContent=(k+1)+'　'+name(j)
   b.setAttribute('aria-pressed',k===step);b.onclick=()=>{state.step=k;guide()};return b
  }))
 }
 buttons('lines48').forEach((b,i)=>b.onclick=()=>{state.chapter=i;state.step=0;guide()})
 function advance(k){const n=routes[state.chapter].length;state.step=(state.step+n+k)%n;guide()}
 $('next48').onclick=()=>advance(1);$('prev48').onclick=()=>advance(-1)
 function visitGuide(){
  close()
  const [id,txt,season]=routes[state.chapter][state.step]
  if(id<0)region(-id)
  else visit(id,season)
  note(en?english[state.chapter][state.step]:txt)
 }
 $('go48').onclick=visitGuide
 function openGuide(location){
  state.chapter=location.chapter;state.step=location.step;en=location.en
  guide()
  visitGuide()
 }
 function history(past,same){
  close()
  if(!same||mode()!=='air'){visit(38);settings.setHistory(past)}
  else {detach();settings.setHistory(past)}
  document.body.classList.toggle('past48',past)
  if(current()===38){
   $('name').textContent=past?'热河旧景':'今日承德'
   $('english').textContent=past?'JEHOL • INTERPRETATION':'CHENGDE • TODAY'
  }else $('english').textContent=past?'清代热河　 /　 历史推演':shots[current()][1]
  note(past?'清代热河 · 历史推演。按 B 在相同机位查看今日街区。':'今日承德 · 按 B 对照清代推演。')
  adjust()
 }
 $('past48').onclick=()=>history(true,false)
 $('now48').onclick=()=>history(false,false)
 $('pair48').onclick=()=>history(!settings.past,true)
 $('audio48').onclick=()=>{
  try{const on=sound.toggle();$('audio48').textContent='环境声 · '+(on?'开':'关');$('audio48').setAttribute('aria-pressed',on)}
  catch{$('audio48').textContent='当前浏览器无法播放'}
 }
 function controls(){
  const lens=+$('lens48').value,focusM=2**(+$('depth48').value/8),iris=+$('iris48').value/100,ev=+$('ev48').value,hour=+$('hour48').value
  const text=[lens+' mm',Math.round(focusM)+' m',Math.round(iris*100)+'%',ev.toFixed(1)+' EV',String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.round((hour%1)*60)).padStart(2,'0')]
  dlg.querySelectorAll('output').forEach((n,i)=>n.textContent=text[i])
  const season=[...$('seasons').children].findIndex(el=>el.getAttribute('aria-pressed')==='true')
  const altitude=sunPosition(hour,Math.max(0,season)).altitude
  $('solarInfo').textContent='北京时间 · '+['春分','夏至','秋分','冬至'][Math.max(0,season)]+'参考日 · 太阳高度约 '+altitude.toFixed(1)+'°'
  return {lens,focusM,iris,ev,hour}
 }
 function apply(p){
  cam.fov=2*Math.atan(12/p.lens)*180/Math.PI;cam.updateProjectionMatrix()
  settings.focus=p.focusM;settings.setLens(p.ev,p.iris*2.9)
 }
 for(const a of $('photoBox').querySelectorAll('input[type=range]'))a.oninput=()=>{
  const p=controls()
  if(a.id==='hour48')chooseTime(p.hour)
  if(mode()!=='air')return
  detach();state.lens=true;apply(p);show()
 }
 function reset(){
  settings.hour=null;state.lens=false;state.run=false;settings.setLens(0,.82);settings.focus=0
 }
 $('reset48').onclick=()=>{
  reset()
  const i=current();cam.fov=shots[i][3][6];cam.updateProjectionMatrix()
  for(const el of $('photoBox').querySelectorAll('input[type=range]'))el.value=el.defaultValue
  controls();chooseTime(13);adjust();show()
 }
 $('save48').onclick=()=>still()
 function status(){ $('keynote48').textContent=keys.length?'已记录 '+keys.length+' / 8 个机位，每段 5 秒，远距或遮挡严重时切镜。':'拖动画面选择构图，可记录 2 至 8 个机位。';$('play48').disabled=keys.length<2;$('record48').disabled=keys.length>=8}
 $('record48').onclick=()=>{
  if(keys.length>=8)return
  keys.push({p:cam.position.clone(),q:cam.quaternion.clone(),d:cam.position.distanceTo(focus),fov:cam.fov,lens:controls()})
  status();close();note('已记下第 '+keys.length+' 个机位。拖动选择新视角，按 P 继续。')
 }
 $('drop48').onclick=()=>{keys=[];status()}
 $('play48').onclick=()=>{
  for(let j=1;j<keys.length;j++)keys[j].lift=flightArc(index,keys[j-1].p,keys[j].p)
  close();detach();note('');state.run=true;state.lens=true;startTime=performance.now()}
 function replay(){
  if(!state.run)return
  const n=keys.length-1,t=Math.min(n,(performance.now()-startTime)/5000),i=Math.min(n-1,Math.floor(t)),b=t-i,a=keys[i],z=keys[i+1],u=z.lift==null?+(b>=.5):b*b*(3-2*b)
  const lens={};for(const k in a.lens)lens[k]=a.lens[k]+u*(z.lens[k]-a.lens[k])
  apply(lens);chooseTime(lens.hour)
  cam.fov=a.fov+(z.fov-a.fov)*u;cam.updateProjectionMatrix()
  cam.position.lerpVectors(a.p,z.p,u);cam.position.y+=4*u*(1-u)*(z.lift||0);cam.quaternion.slerpQuaternions(a.q,z.q,u)
  focus.copy(cam.position).addScaledVector(cam.getWorldDirection(new T.Vector3()),a.d+(z.d-a.d)*u)
  if(t>=n)state.run=false
 }
 function pane(id){
  silence();dlg.dataset.pane=id
  for(const b of buttons('pages48')){
   b.setAttribute('aria-pressed',b.dataset.tab===id);$(b.dataset.tab).hidden=b.dataset.tab!==id
  }
  if(id==='mapBox')map.open()
  else map.cancel()
  if(id==='tourBox')guide()
  if(id==='photoBox'){
   if(mode()!=='air')visit(current())
   if(!state.lens){
    $('hour48').value=Math.round(hour()*4)/4
    $('iris48').value=$('iris48').defaultValue
    $('ev48').value=0
    $('lens48').value=Math.round(12/Math.tan(cam.fov*Math.PI/360))
    $('depth48').value=Math.round(Math.log2(cam.position.distanceTo(focus))*8)
    show()
   }
   controls();status()
  }
 }
 function open(id){
  stop();note('');state.run=false
  if(!dlg.open)dlg.showModal()
  $('trip48').setAttribute('aria-expanded','true');pane(id||dlg.dataset.pane||'mapBox')
 }
 for(const b of buttons('pages48'))b.onclick=()=>pane(b.dataset.tab)
 $('trip48').onclick=()=>open()
 $('leave48').onclick=close
 dlg.onclose=()=>{if(!dlg.open)map.cancel();silence();clearCompare();$('trip48').setAttribute('aria-expanded','false')}
 dlg.onclick=e=>{
  if(e.target!==dlg)return
  const r=dlg.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 }
 function key(k){
  if(k==='p')open('photoBox')
  else if(k==='n')open('mapBox')
  else if(k==='b')history(!settings.past,true)
  else if(k==='t')open('tourBox')
  else return false
  return true
 }
 function frame(t,p,light,rain,season){
  const pos=free.position()
  sound.draw(t,p,Math.abs(pos?.speed||0),pos?.drive,light,rain,season)
  gpu.present(mode()!=='region')
 }
 return {openGuide,open,reset,key,frame,present:()=>gpu.present(mode()!=='region'),replay,state,note,busy:()=>dlg.open}
}
