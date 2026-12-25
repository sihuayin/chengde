// The normal governor ignores intervals above 280 ms. SwiftShader can
// spend seconds on a single frame, so select its starting tier up front.
export function isSwiftShader(gl){
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 return !!info&&/SwiftShader/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
}

// Sample one window at a time. Fast downshift, slow recovery and a cooldown
// prevent repeated shadow/colour target allocation on isolated slow frames.
const levels=[[1,1],[1,.9],[1,.8],[0,1],[0,.84],[0,.72]]
export function governor(){
 let elapsed=0,count=0,level=0,recovery=0,slow=0,cooldown=900
 return ms=>{
  if(ms<=0||ms>280)return
  if(cooldown>0){cooldown-=ms;return}
  elapsed+=ms;count++
  if(elapsed<1250||count<16)return
  const mean=elapsed/count
  elapsed=count=0
  recovery=mean<18.6?recovery+1:0
  slow=mean>23?slow+1:0
  const old=level
  if(mean>37||slow>=2)level=Math.min(levels.length-1,level+1)
  else if(recovery>=4)level=Math.max(0,level-1)
  if(old===level)return
  slow=recovery=0
  cooldown=level>old?1350:3600
  return levels[level]
 }
}
