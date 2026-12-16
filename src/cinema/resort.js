// Each cut has a centre of interest and restrained camera motion.
// [scene, seconds, light, season, haze, dawn, first pose, last pose, depth of field]
const cuts=[
 [1,7,.79,1,.18,.8,[196,165,-330,-117,18,-767,46],[106,115,-432,-108,15,-796,43],false],
 [5,6,.57,1,.06,0,[-370,25.8,33,-361,24,-7,41],[-359,22.1,27,-361,24,-6,43],true],
 [69,6,.44,1,.07,0,[-363.6,19,-18,-362,21,-52,46],[-362,18.72,-25,-362,21,-52,47],false],
 [69,6,.44,1,.04,0,[-362,18.66,-39,-362,19.86,-56,43],[-362,19.07,-47.98,-362,19.81,-56,50],false],
 [120,6,.44,1,.04,0,[-363.13,19.3,-48.28,-362,19.84,-56.3,51],[-361.72,19.31,-49.41,-362,20.09,-56.3,47],false],
 [44,6,.59,1,.06,0,[-55,6.72,-756,30,12,-843,53],[-45,6.81,-767,40,12,-850,50],true],
 [12,7,.71,2,.09,0,[-312,40,-735,-263,15,-807,42],[-311,30,-741,-263,15,-807,41],false],
 [13,7,1.31,2,.12,0,[106,38,-801,53,21,-856,42],[95,33,-802,53,20,-856,39],false],
 [71,5,.25,1,.03,0,[-328,7.1,-757,-257,10.3,-804,36],[-321,6.89,-773,-258,10.2,-805,37],false]
]
export const resortSeconds=cuts.reduce((total,cut)=>total+cut[1],0)

export function resortFrame(seconds,cam,focus,settings){
 let start=0,index=0
 while(index<cuts.length-1&&seconds>=start+cuts[index][1]){
  start+=cuts[index][1];index++
 }
 const [i,length,light,season,haze,dawn,a,b,macro]=cuts[index]
 const t=Math.max(0,Math.min(1,(seconds-start)/length))
 const p=t*.73+.27*t*t*(3-2*t)
 const view=a.map((n,j)=>n+(b[j]-n)*p)
 cam.position.set(...view.slice(0,3))
 focus.set(...view.slice(3,6));cam.lookAt(focus)
 cam.near=.22
 cam.fov=view[6]+Math.max(0,Math.min(21,(1.33-cam.aspect)*24))
 cam.updateProjectionMatrix()
 settings.cut(200+index)
 return {i,args:[seconds+32,light,haze,false,macro?cam.position.distanceTo(focus):0,season,dawn,0]}
}
