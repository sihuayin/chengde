// Render two matching views on demand. No second WebGL context or animation loop.
export function comparison({settings,visit,show,source,mode,detach}){
 const $=id=>document.getElementById(id)
 const frame=$('eraCompare')
 function clear(){
  frame.hidden=true
  for(const img of frame.querySelectorAll('img'))img.removeAttribute('src')
 }
 $('eraSlider').oninput=e=>frame.style.setProperty('--divide',e.target.value+'%')
 $('eraCapture').onclick=()=>{
  if(mode()!=='air')visit(38)
  detach()
  const past=settings.past
  frame.style.width='min(100%, '+(48*source.width/source.height)+'dvh)'
  frame.style.marginInline='auto'
  settings.photo=true
  try{
   for(const [id,value] of [['eraOld',true],['eraNew',false]]){
    settings.setHistory(value);show()
    $(id).src=source.toDataURL('image/jpeg',.94)
   }
   frame.hidden=false
  }finally{
   settings.photo=false;settings.setHistory(past);show()
  }
 }
 return clear
}
