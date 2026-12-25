import {clamp} from '../core/world.js'
// Elapsed seconds, eye, target and lens. Separate timing and path tangents
// prevent overshoot where the camera slows down for an architectural study.
export const legs=[[0,8],[11,9],[19,0],[28,7],[35,6],[42,5],[49,1],[59,2],[66,10],[75,3],[90,4]]
export const seconds=106
const path=[
 [0,1765,72,10569,1578,-4,10785,44],
 [3.4,1582,101,10504,1578,3,10787,47],
 [7.6,1075,305,10788,1470,-6,10332,54],
 [10,1031,534,9355,734,0,7844,54],
 [14,1427,336,6737,1212,-9,5391,53],
 [18,1605,286,4750,1044,6,3330,50],
 [22,946,271,3029,255,5,1918,50],
 [25,207,227,2220,-127,15,1186,49],
 [28,-49,97,1778,-134,11,1329,52],
 [31,-132,59,1501,-188,10,1172,55],
 [34,-398,127,1145,-733,24,674,52],
 [37,-732,99,802,-783,20,557,51],
 [40,-778,101,361,-451,32,8,51],
 [42,-521,129,148,-366,24,-17,50],
 [45,-377,77,81,-361,22,-12,47],
 [47,-319,69,31,-338,28,-92,52],
 [50,-136,144,-166,-193,14,-658,51],
 [54,116,134,-493,-154,16,-827,48],
 [57,152,173,-1151,4,43,-1768,45],
 [60,114,119,-1713,7,52,-1928,42],
 [61.8,59,94,-1846,5,52,-1932,47],
 [64,164,170,-2220,416,65,-3302,52],
 [67,589,220,-3214,500,72,-3911,48],
 [70,578,150,-3688,530,63,-3907,43],
 [72,424,165,-3760,413,68,-3899,51],
 [75,-213,282,-3121,-783,119,-3620,53],
 [78,-924,251,-3193,-1008,124,-3621,47],
 [81,-1158,213,-3355,-1012,128,-3623,44],
 [83.6,-1001,209,-3371,-935,137,-3630,46],
 [87.6,-424,401,-3445,723,149,-2851,56],
 [90,1198,483,-3130,2412,188,-2157,51],
 [93,2427,333,-2268,2696,226,-1905,44],
 [96,2781,265,-2019,2694,225,-1905,42],
 [97.5,2814,249,-1930,2694,225,-1906,42],
 [99,2820,258,-1858,2692,226,-1908,42],
 [102,3057,410,-1708,2279,158,-1766,47],
 [106,3603,747,-1456,393,90,-383,55]
]
// Interpolate the viewing direction independently from the eye. Unwrap yaw at
// north and use monotone tangents so a distant next landmark cannot pull a
// nearby subject out of frame. Interpolate the focus distance in log space.
let previous
const keys=path.map(([t,x,y,z,u,v,w,lens])=>{
 const dx=u-x,dy=v-y,dz=w-z
 let yaw=Math.atan2(dx,-dz)
 if(previous!==undefined)yaw+=Math.PI*2*Math.round((previous-yaw)/(Math.PI*2))
 previous=yaw
 return [t,x,y,z,yaw,Math.atan2(dy,Math.hypot(dx,dz)),Math.log(Math.hypot(dx,dy,dz)),lens]
})
function tangent(i,j){
 const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[Math.min(keys.length-1,i+1)]
 const h=b[0]-a[0],k=c[0]-b[0]
 if(j<=3)return .77*(c[j]-a[j])/(h+k)
 if(!h)return (c[j]-b[j])/k
 if(!k)return (b[j]-a[j])/h
 const left=(b[j]-a[j])/h,right=(c[j]-b[j])/k
 if(left*right<=0)return 0
 return 3*(h+k)/((2*k+h)/left+(2*h+k)/right)
}
const derivatives=keys.map((a,i)=>a.map((_,j)=>tangent(i,j)))
function interpolate(t){
 let i=0
 while(i<keys.length-2&&t>keys[i+1][0])i++
 const a=keys[i],b=keys[i+1]
 const span=b[0]-a[0],q=clamp((t-a[0])/span,0,1),f=q*q*(3-2*q)
 return a.slice(1).map((v,k)=>{
  const j=k+1
  return v+(b[j]-v)*f+span*q*(1-q)*((1-q)*derivatives[i][j]-q*derivatives[i+1][j])
 })
}
export function routeAt(time,cam,focus){
 const [x,y,z,yaw,pitch,logDist,fov]=interpolate(time)
 const dist=Math.exp(logDist),horizontal=dist*Math.cos(pitch)
 cam.position.set(x,y,z)
 focus.set(x+horizontal*Math.sin(yaw),y+dist*Math.sin(pitch),z-horizontal*Math.cos(yaw))
 cam.fov=fov+clamp((1.28-cam.aspect)*26,0,21);cam.updateProjectionMatrix();cam.lookAt(focus)
 return [...legs].reverse().find(a=>a[0]<=time)?.[1]??8
}
// The film and the live tour share camera positions and per-shot simulation clocks.
// [gallery index, light, season, lateral arc, elevation, weather, dawn]
export const cuts=[
 [40,.72,1,0,0,.14,1],[0,.72,1,0,0,.14,1],[57,.72,1,0,0,.14,1],
 [36,.27,0],[25,.24,1,-22,5],[53,.36,1,.66,.53],[52,.21,1,-.51,.27],[22,.44,1],
 [6,.27,1],[41,.42,1],[28,.42,1,3,1],[5,.36,1,1,1],[48,.3,1,0,.049],[45,.29,1,.14,.19],
 [44,.23,1],[49,.5,2,.4,.3],[1,.27,2,-11,4],[50,.36,2,2,1],
 [46,.57,2],[46,.57,2],[54,.68,2,-5,5],[47,.56,2,1,1],[75,.46,2,2,1],[74,.26,2],[73,.47,2],[81,.29,1,0,0,.34],
 [60,.26,1],[6,.26,1],[6,.26,1],[6,.26,1],[67,.26,1],[68,.26,1],[1,.26,1],[72,.26,1],
 [82,.36,3,0,0,.83],[62,1.61,1,-.3,.7,.34],
 [96,1.55,1],[97,.45,1],[84,.32,1,1.4],[87,.54,1],[88,.53,0],[98,.26,1],[93,.47,2],[85,.48,2,3.2],[94,.22,1],[99,.52,1],
 [100,.58,2],[101,.48,2],[102,.53,1],[103,.24,1,5,1.7],[104,.29,1,-33,9],[105,.74,0,0,0,.13,1],[106,.32,1],[107,.69,2,11,4],
 [108,.33,0],[109,.25,1],[110,.5,2],[111,.29,3],[112,1.59,1,-6,5],[113,1.37,1,27,23]]
// Two unbroken travelling shots. Lens and aim evolve independently with the eye.
function sweep(points,t,cam,focus){
 const u=t*(points.length-1),i=Math.min(Math.floor(u),points.length-2),p=u-i
 const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)]
 const v=b.map((q,k)=>q+.5*p*((c[k]-a[k])+p*((2*a[k]-5*q+4*c[k]-d[k])+p*(-a[k]+3*q-3*c[k]+d[k]))))
 cam.position.set(...v.slice(0,3));focus.set(...v.slice(3,6));cam.fov=v[6];cam.lookAt(focus)
}
const valley=[
 [1735,1840,4880,-221,76,-1230,47],[1275,1401,4210,-271,55,-1049,47],
 [662,1021,3475,-294,46,-697,49],[111,718,2914,-346,25,-215,51],
 [-338,427,2496,-451,24,378,52],[-577,237,2070,-606,16,851,50],[-644,155,1700,-665,21,1030,47]]
const gilded=[
 [-1157,236,-3503,-1008,139,-3620,43],[-1115,208,-3530,-1008,148,-3622,45],
 [-1065,191,-3544,-1008,152,-3625,47],[-1005,183,-3552,-1008,156,-3629,46],
 [-949,191,-3562,-1008,156,-3630,44],[-894,213,-3587,-1008,147,-3629,43]]
export const perCut=120,movieLength=cuts.length*perCut
export function filmFrame(frame,cam,focus,shots){
 const j=Math.min(cuts.length-1,Math.floor(frame/perCut)),[i,light,season,arc=0,lift=0,rain=0,dawn=0]=cuts[j]
 const local=Math.min(1,(frame-j*perCut)/(perCut-1)),p=local*.72+.28*local*local*(3-2*local)
 const v=shots[i][3].map((x,k)=>x+(shots[i][4][k]-x)*p),m=Math.sin(Math.PI*p)
 cam.position.set(v[0]+arc*m,v[1]+lift*m,v[2])
 focus.set(...v.slice(3,6));cam.fov=v[6]-1.1*m;cam.lookAt(focus)
 if(j<3)sweep(valley,Math.min(frame/359,1),cam,focus)
 if(j===18||j===19)sweep(gilded,Math.min((frame-2160)/239,1),cam,focus)
 if(i===100||i===101){
  const rock=i===101,x=rock?2694:-1008,z=rock?-1907:-3623,r=rock?130:246,angle=rock?1.32-1.67*p:-.92+1.79*p
  cam.position.set(x+r*Math.sin(angle),rock?281-21*p:238-26*p,z+r*Math.cos(angle))
  focus.set(x,rock?228:134,z);cam.lookAt(focus)
 }
 if(j>=54&&j<58){
  const t=(frame-6480)/479,q=3*t
  cam.position.set(-405+109*t,156-32*t,-373-22*t);focus.set(-114,12+t,-814-5*t);cam.fov=46-t;cam.lookAt(focus)
  return {j,i,light:.36-.13*Math.sin(q*2.11),season:q,local,rain:Math.max(0,(q-2.45)*1.62),dawn:0,depth:0}
 }
 return {j,i,light,season,local,rain,dawn,depth:[20,45,46,47].includes(i)?cam.position.distanceTo(focus):0}
}
