const $=id=>document.getElementById(id)

export function regionEntry(renderer,atlas,district,status){
 const canvas=renderer.domElement,body=document.body
 const keys=new Set()
 const toCity=()=>{
  const url=new URL(location.href)
  for(const parameter of ['guide','stop','lang'])url.searchParams.delete(parameter)
  url.hash=''
  location.assign(url)
 }
 const pending='市域片区正在载入'
 function select(){
  $('name').textContent=pending
  atlas.select(district,true)
 }
 atlas.init(toCity,()=>{
  const retry=document.createElement('button')
  retry.textContent='重新载入市域'
  retry.onclick=select
  status.textContent='市域未能载入。'
  status.append(retry)
  status.hidden=false
 })
 body.classList.add('region','region-entry')
 $('surface-choice').hidden=true
 $('hint').textContent='拖动环顾　·　捏合或滚轮缩放'
 $('regionCity').onclick=toCity
 $('in').onclick=()=>zoom(.68)
 $('out').onclick=()=>zoom(1.48)
 $('home').onclick=()=>atlas.reset()
 $('north').onclick=()=>{
  const camera=atlas.camera,target=atlas.controls?.target
  if(!target)return
  atlas.cancel()
  const offset=camera.position.sub(target)
  offset.set(0,offset.y,Math.hypot(offset.x,offset.z)).add(target)
  atlas.controls.update()
 }
 function zoom(ratio){
  const target=atlas.controls?.target
  if(!target)return
  atlas.cancel()
  atlas.camera.position.sub(target).multiplyScalar(ratio).add(target)
  atlas.controls.update()
 }
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight,false)
  atlas.resize()
 }
 resize()
 window.addEventListener('resize',resize)
 window.addEventListener('blur',()=>keys.clear())
 window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase()
  if(['w','a','s','d','shift'].includes(key)){atlas.cancel();keys.add(key);e.preventDefault()}
  if(key==='r')atlas.reset()
 })
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 let last=performance.now(),lost=false,marked=false
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();lost=true
  status.hidden=false;status.textContent='图形设备连接中断，正在等待恢复…'
 })
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;status.hidden=false;resize();atlas.draw(true);status.hidden=true})
 function frame(now){
  const dt=Math.min(.08,(now-last)/1000)
  last=now
  if(!lost&&!atlas.loading){
   atlas.update(dt,keys)
   atlas.draw()
   $('meta').textContent=atlas.meta()
   if(!marked&&atlas.detailReady){
    marked=true
    performance.mark('region-interactive')
   }
  }
  requestAnimationFrame(frame)
 }
 select()
 body.classList.add('ready')
 requestAnimationFrame(frame)
}
