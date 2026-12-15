import * as T from 'three'
import {shots,shotAt} from './shots.js'
import {direct} from './cinema.js'
export async function probe(world,R,status,q){
 const {cam,settings,quality,player,navIndex,render,scene}=world
 const mark=q.get('probe'),tier=+(q.get('tier')||1),w=Number(q.get('width'))===1920?1920:1280
 R.setSize(w,w*9/16,false);cam.aspect=16/9;quality(tier)
 const target=new T.Vector3(),data=[],gl=R.getContext(),px=new Uint8Array(4)
 R.info.autoReset=false
 const frame=(i,t)=>{
  if(i===88){render(...direct(1020+t*24,cam,target,settings,player,navIndex).args);return}
  settings.cut(null);player.car.visible=false;player.car.userData.streetShot=false
  cam.near=[41,44,45].includes(i)?.12:.55;shotAt(i,.4,cam,target)
  render(12+t,shots[i][2],[7,51].includes(i)?1:0,false,0,i===47?2:1,i===43?1:0)
 }
 const sync=()=>gl.readPixels(4,4,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
 for(const i of [44,47,41,28,45,46,88,6,7,22,52,53,54,55,56,57,51,0]){
  status.textContent='场景检查 · '+mark+' / '+i
  for(let a=0;a<3;a++){frame(i,0);sync()}
  const blob=await new Promise(ok=>R.domElement.toBlob(ok,'image/jpeg',.955))
  if(!(await fetch('/frames/'+mark+'_'+i+'.jpg',{method:'POST',body:blob})).ok)throw Error('无法保存检查图')
  const times=[]
  for(let k=0;k<12;k++){
   R.info.reset()
   const t=performance.now();frame(i,k/24);sync()
   times.push(performance.now()-t)
  }
  const seen=new Set();let bytes=0
  function count(a){if(a&&!seen.has(a.buffer)){seen.add(a.buffer);bytes+=a.buffer.byteLength}}
  scene.traverse(obj=>{
   for(const att of Object.values(obj.geometry?.attributes||{}))count(att.array)
   for(const alt of obj.geometry?.userData?.indices148||[])count(alt.array)
   count(obj.geometry?.index?.array);count(obj.instanceMatrix?.array);count(obj.instanceColor?.array)
  })
  const sorted=times.slice().sort((a,b)=>a-b)
  data.push({i,medianMs:(sorted[5]+sorted[6])/2,fps:12000/times.reduce((s,x)=>s+x,0),...R.info.render,...R.info.memory,bufferMiB:bytes/1048576,heapMiB:performance.memory?.usedJSHeapSize/1048576,times})
 }
 // Continuous motion uses the same readback barrier, two real-time passages and one accelerated transition.
 const motion=[]
 for(const [name,start,step] of [['南营子驾车',3290,.4],['金顶环绕',2170,.4],['穿街至宫苑',3580,2]]){
  const times=[]
  for(let k=-3;k<120;k++){
   const stamp=performance.now()
   render(...direct(start+k*step,cam,target,settings,player,navIndex).args)
   sync()
   if(k>=0)times.push(performance.now()-stamp)
  }
  const sorted=[...times].sort((a,b)=>a-b)
  motion.push({name,start,step,fps:times.length*1000/times.reduce((s,x)=>s+x,0),p95:sorted[Math.ceil(.95*times.length)-1],times})
 }
 const res=await fetch('/metrics/'+mark,{method:'POST',body:JSON.stringify({w,tier,data,motion})})
 if(!res.ok)throw Error('无法保存检查记录')
 status.textContent='输出完成'
}
