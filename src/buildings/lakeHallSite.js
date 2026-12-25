// Approximate satellite halls. The terrain drops steeply outside the
// southernmost hall, so measure at the foot of each flight.
export const lakeHalls=[
 [-216,-819,14,9],[-208,-787,12,14],[-201,-744,13,11],
 [-231,-847,15,9],[-210,-882,11,9],[-145,-786,13,13]
]
export function hallSteps(height,x,z,l){
 const deck=height(x,z)+1.4,start=z+l*.5+1,run=.34
 let count=8
 for(let i=0;i<3;i++){
  const rise=deck-height(x,start+count*run)
  count=Math.max(1,Math.min(20,Math.round(rise/.155)-1))
 }
 const end=start+count*run,rise=(deck-height(x,end))/(count+1)
 return {x,deck,start,end,count,run,rise}
}
export function hallStepHeight(flights,x,z){
 if(x< -234||x> -142||z< -877||z> -730)return -Infinity
 for(const f of flights){
  if(Math.abs(x-f.x)>1.57||z<f.start-1||z>=f.end)continue
  const k=Math.max(0,1+Math.floor((z-f.start)/f.run))
  return f.deck-k*f.rise
 }
 return -Infinity
}
