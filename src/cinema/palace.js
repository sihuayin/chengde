// Local proportions are tied to the court and the photographed front of the hall.
export const palaceSeconds=20
export const palaceDay=.16
const clamp01=x=>Math.max(0,Math.min(1,x))
const smooth=(a,b,x)=>{
 const t=clamp01((x-a)/(b-a))
 return t*t*(3-2*t)
}

export function palaceFrame(seconds,cam,focus,settings){
 const t=clamp01(seconds/palaceSeconds)
 const progress=(1-Math.cos(Math.PI*t))*.5
 const z=-18.4-31.56*progress
 const climb=smooth(23.6,27.5,-z-18.4)
 const within=smooth(22,30,-z-18.4)
 const x=-362.6+.6*smooth(.17,.68,t)+.56*smooth(.86,1,t)
 const y=18.12+.86*climb+.20*within
 cam.position.set(x,y,z)
 focus.set(-362,20.62-1.38*within,-54.8-.99*within)
 cam.lookAt(focus)
 cam.near=.13
 cam.fov=49-3*within+Math.max(0,Math.min(23,(1.38-cam.aspect)*25))
 cam.updateProjectionMatrix()
 settings.cut(240)
 const stage=z> -42?0:z> -47.5?1:2
 const titles=['殿前松庭','澹泊敬诚殿 · 明间','楠木殿内']
 const subtitles=['PINE COURT','CENTRAL BAY','THRONE ROOM']
 return {i:stage===2?120:69,title:titles[stage],subtitle:subtitles[stage],
  args:[36+seconds,palaceDay,0,false,0,1,0,0]}
}
