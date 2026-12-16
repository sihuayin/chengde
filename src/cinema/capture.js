import * as T from 'three'
import {paintCar} from '../explore/explore.js'
import {streetPose} from '../explore/navigate.js'
import {direct} from './cinema.js'
import {palaceFrame,palaceSeconds} from './palace.js'
import {resortFrame,resortSeconds} from './resort.js'
import {movieLength,routeAt,seconds} from './route.js'
import {shots,shotAt,followBoat} from './shots.js'
export async function capture({cam,render,road,navIndex,player,quality,settings},R,status){
 settings.capture=true
 const q=new URLSearchParams(location.search),test=q.has('check'),w=+(q.get('w')||1440),len=+(q.get('len')||168)
 R.setSize(w,w*9/16,false);cam.aspect=16/9
 const f=new T.Vector3()
 const free=q.has('free')
 const street=free||q.has('drive')||q.has('walk'),drive=q.has('drive')
 const sequence=(q.get('meters')||road.stops.map(a=>a[1]).join(',')).split(',').map(Number)
 const movie=q.has('film'),route=q.has('route'),resort=q.has('resort'),palace=q.has('palace')
 const from=+(q.get('from')||0),to=+(q.get('to')||(street?sequence.length:movie?movieLength:palace?palaceSeconds*24:resort?resortSeconds*24:route?seconds*24:shots.length*len))
 if(q.has('validate')){
  const raw=Array.from(navIndex.byId.values()).slice(1).filter(p=>p.kind!=='link'&&p.kind!=='footbridge').map(({id,w,kind,name,points})=>({id,w,kind,name,points}))
  const response=await fetch('/check-routes',{method:'POST',body:JSON.stringify(raw)})
  if(!response.ok)throw Error('Network verification data missing')
 }
 if(q.has('tier'))quality(Number(q.get('tier')))
 const start=performance.now()
 // Pre-roll the current shot when resuming, including its shadow and velocity history.
 if(movie&&!test&&from){
  const start=from>=3120&&from<4080?3120:from>=2160&&from<2400?2160:from<360?0:Math.floor(from/120)*120
  for(let n=start;n<from;n++){
   if(n>=start+4&&n<from-4&&n%12!==0)continue
   render(...direct(n,cam,f,settings,player,navIndex).args)
  }
 }
 for(let n=from;n<to;n+=Number(q.get("skip"))||(street?1:test?len/Number(q.get("steps")||2):1)){
  // A browser may clear its drawing buffer at the next event loop turn.
  // Finish all asynchronous back-pressure checks before rendering.
  if(movie&&!test&&q.has('bounded')&&n%16===0){
   while(!(await fetch('/ready148?n='+n,{cache:'no-store'})).ok)await new Promise(r=>setTimeout(r,490))
  }
  let i=Math.floor(n/len),t=test&&(!q.has("steps"))?(n%len/len+.22):n%len/(len-1)
  if(free){
   cam.near=.14;cam.fov=65;cam.updateProjectionMatrix()
   const id=Number(q.get('id')||-2)
   const p=navIndex.at(id,sequence[n],Number(q.get('off')||0))
   if(q.has('reverse'))p.h+=Math.PI
   p.surface=navIndex.nearest(p.x,p.y,p.z,true);p.drive=true;p.look=Number(q.get('yaw')||0)
   paintCar(cam,player,p,navIndex,!q.has('inside'))
   render(n/4,.23,0,true,0,Number(q.get('season')||1))
  }else if(street){
   cam.near=.14;cam.fov=drive?74:69;cam.updateProjectionMatrix()
   streetPose(cam,road,sequence[n],drive,q.has('reverse')?-1:1,0,Number(q.get('yaw')||0))
   render(n*2,Number(q.get('light')||.21),Number(q.get('rain')||0),drive,0,Number(q.get('season')||1),Number(q.get('dawn')||0))
  }else if(movie){
   const frame=direct(n,cam,f,settings,player,navIndex)
   render(...frame.args)
  }else if(palace){
   render(...palaceFrame(n/24,cam,f,settings).args)
  }else if(resort){
   render(...resortFrame(n/24,cam,f,settings).args)
  }else if(route){
   routeAt(n/24,cam,f);render(n/24,.21,0,false,0,1)
  }else{
   cam.near=[41,44,45,48,49,51].includes(i)?.1:.55
   shotAt(i,t,cam,f)
   if(i===36||i===37)settings.trains.ride(cam,f,n/24,i-35)
   if(settings.past!==(i===38))settings.setHistory(i===38)
   if(i===22)followBoat(cam,f,n/24,t)
   render(n/24,q.has('light')?Number(q.get('light')):shots[i][2],Number(q.get('rain')||(i===51||i===82||i===111||i===118?1:i===80?.63:i===81?.34:0)),false,0,q.has('season')?Number(q.get('season')):(i>=108&&i<=111?i-108:[2,4,14,15,46,47,49,50,93].includes(i)?2:i===3||i===39||i===82?3:[1,8,12].includes(i)?0:1),i===43||i===80||i===105?1:0)
  }
  let b=await new Promise(res=>R.domElement.toBlob(res,'image/jpeg',.941))
  if(!b)throw Error('帧缓冲不可用 '+n)
  let r
  for(let retry=0;retry<5;retry++){
   r=await fetch('/frames/'+(free?'free':street?(drive?'road':'walk'):palace?'palace':resort?'resort':route?'route':movie&&test?'proof':test?'test':'f')+String(n).padStart(5,'0')+'.jpg',{method:'POST',body:b}).catch(()=>null)
   if(r?.ok)break
   await new Promise(ok=>setTimeout(ok,250*(retry+1)))
  }
  if(!r?.ok){
   if(movie&&!test&&q.get('resume')==='1'&&(n>from||Number(q.get('attempt')||0)<3)){
    q.set('attempt',String(n===from?Number(q.get('attempt')||0)+1:0))
    await new Promise(resolve=>setTimeout(resolve,1100))
    q.set('from',String(n));location.replace(location.pathname+'?'+q)
    return
   }
   throw new Error('写入帧错误 '+n)
  }
  if(test||n%12===0)status.textContent='画面输出 '+(n+1)+' / '+to+'  ·  '+((performance.now()-start)*.001).toFixed(1)+' s'
 }
 status.textContent='输出完成'
}
export async function stills(atlas,R,status){
 R.setSize(1920,1080,false)
 atlas.init(()=>{})
 for(let i of [6,5,7,1,13,14,15,16]){
  atlas.select(i,true);await atlas.ready()
  atlas.camera.aspect=16/9;atlas.camera.updateProjectionMatrix()
  atlas.update();atlas.draw(true)
  let blob=await new Promise(resolve=>R.domElement.toBlob(resolve,'image/jpeg',.972))
  let res=await fetch('/frames/region'+i+'.jpg',{method:'POST',body:blob})
  if(!res.ok)throw new Error('保存分区预览图失败')
 }
 atlas.exit()
 status.textContent='片区预览完成'
}
