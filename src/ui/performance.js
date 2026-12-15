// Count all passes for a submitted frame, including mirrors and postprocessing.
export function performancePanel(R,settings){
 const toggle=document.getElementById('togglePerf'),hud=document.getElementById('perf')
 let start=0,count=0,calls=0,triangles=0,mirrors=0
 toggle.onclick=()=>{
  hud.hidden=!hud.hidden
  toggle.setAttribute('aria-pressed',String(!hud.hidden))
  toggle.textContent=hud.hidden?'显示性能面板 · U':'关闭性能面板 · U'
  if(!hud.hidden)document.getElementById('info').close()
  start=count=calls=triangles=0
 }
 return {
  begin(ms){
   if(hud.hidden)return
   if(!start){start=ms;mirrors=settings.mirrors}
   R.info.autoReset=false;R.info.reset()
  },
  end(ms){
   if(hud.hidden)return
   R.info.autoReset=true
   if(ms-start>2200){start=count=calls=triangles=0;return}
   count++;calls+=R.info.render.calls;triangles+=R.info.render.triangles
   if(ms-start<700)return
   hud.textContent=Math.round((count-1)*1000/(ms-start))+' FPS  ·  '+R.domElement.width+' × '+R.domElement.height+
    '\n每帧 '+Math.round(calls/count)+' 次绘制  ·  '+Math.round(triangles/count/10000)+' 万三角形\n反射 '+(settings.mirrors-mirrors)+' / '+count+' 帧  ·  U 隐藏'
   start=count=calls=triangles=0
  }
 }
}
