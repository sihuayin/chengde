export function joystick(el){
 let pointer=null
 const handle=el.firstElementChild,axis={x:0,y:0}
 function move(e){
  if(e.pointerId!==pointer)return
  const b=el.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
  const d=Math.max(32,Math.hypot(x,y))
  axis.x=Math.abs(x/d)>.14?x/d:0;axis.y=Math.abs(y/d)>.14?-y/d:0
  handle.style.transform='translate('+axis.x*32+'px,'+(-axis.y*32)+'px)'
 }
 function clear(){pointer=null;axis.x=axis.y=0;handle.style.transform=''}
 el.onpointerdown=e=>{
  if(pointer!==null)return
  e.preventDefault();pointer=e.pointerId;el.setPointerCapture(pointer);move(e)
 }
 el.onpointermove=move
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(pointer===e.pointerId)clear()}
 window.addEventListener('blur',clear)
 document.addEventListener('visibilitychange',clear)
 return {axis,clear}
}
