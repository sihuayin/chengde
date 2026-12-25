import {lakeTower} from '../buildings/gardenBridge.js'
import {yanyuPath,pathAxis,yanyuRocks,yanyuCrags} from '../buildings/yanyuSite.js'

// Irregular tussocks following the rock garden and the two edges of the walk.
// Local metres; height comes from the same terrain triangles as the path.
export function islandMeadow(height){
 let state=14327
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const result=[],stones=[...yanyuRocks,...yanyuCrags]
 for(let group=0;group<119;group++){
  const stone=stones[group%stones.length]
  const a=random()*2*Math.PI
  const x=group<69?stone[0]+Math.cos(a)*stone[2]*1.25:-7+random()*25
  const z=group<69?stone[1]+Math.sin(a)*stone[3]*1.35:11+random()*11
  const size=.25+.39*random()
  for(let j=0;j<8;j++){
   const angle=a+2.4*j,r=Math.sqrt(random())*(group<69?.94:1.79)
   const u=x+r*Math.cos(angle),v=z+r*Math.sin(angle)*.69
   if(u< -8||u>22.8||v<10.65||v>22||Math.abs(u)<7.33&&v<13.66||Math.abs(u)<3.43&&v<20.5)continue
   if(u>yanyuPath.start-.55&&Math.abs(v-pathAxis(u))<yanyuPath.half+.48)continue
   if(stones.some(([sx,sz,w,d])=>Math.hypot((sx-u)/w,(sz-v)/d)<.9))continue
   const X=lakeTower.x+u,Z=lakeTower.z+v
   result.push([X,height(X,Z)-.023,Z,size*(1-.29*r),random()])
  }
 }
 return result
}
