import * as T from 'three'
// The small rear camera looks in vehicle coordinates, independent of mouse look.
// One async GPU transfer at a time. The DOM canvas flips both readback rows and left/right.
export function rearView(R,scene){
 const w=320,h=86,rt=new T.WebGLRenderTarget(w,h),eye=new T.PerspectiveCamera(23,w/h,.22,1350)
 const pixels=new Uint8Array(w*h*4),canvas=document.getElementById('rear103')
 let last=-9,pending=false,enabled=true
 if(!canvas)return ()=>{}
 const ctx=canvas.getContext('2d'),data=ctx.createImageData(w,h)
 return (p,t)=>{
  if(!enabled||pending||t>=last&&t-last<.118)return
  const a=Math.sin(p.h),b=Math.cos(p.h)
  last=t;pending=true
  eye.position.set(p.x-a*2,p.y+1.58,p.z+b*2)
  eye.lookAt(p.x-a*22,p.y+.16-20*(p.surface?.rate||0)*Math.cos((p.surface?.angle||0)-p.h),p.z+b*22)
  const previous=R.getRenderTarget()
  R.setRenderTarget(rt);R.render(scene,eye);R.setRenderTarget(previous)
  R.readRenderTargetPixelsAsync(rt,0,0,w,h,pixels).then(()=>{
   data.data.set(pixels);ctx.putImageData(data,0,0)
  }).catch(()=>{enabled=false;canvas.hidden=true}).finally(()=>{pending=false})
 }
}
