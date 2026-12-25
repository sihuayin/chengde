import {lakeHalls} from '../buildings/lakeHallSite.js'
import {ruyiPoint} from '../buildings/ruyiSite.js'

// North-west corner and metres per texel. Store the tree and plinth contact
// masks in one array layer, using the final positions after clearance tests.
export const floorOrigin=[-336,-952]
export const floorSize=512
export function gardenFloor(batches){
 const n=floorSize,data=new Uint8Array(n*n*4)
 function patch(x,z,w,d,r,channel,strength){
  const u=(x-floorOrigin[0])*2,v=(z-floorOrigin[1])*2
  const a=(w+r)*2,b=(d+r)*2
  if(u+a<0||v+b<0||u-a>=n||v-b>=n)return
  for(let j=Math.max(0,Math.floor(v-b));j<Math.min(n,v+b);j++){
   for(let i=Math.max(0,Math.floor(u-a));i<Math.min(n,u+a);i++){
    const dx=Math.max(0,Math.abs(i+.5-u)*.5-w),dz=Math.max(0,Math.abs(j+.5-v)*.5-d)
    const t=Math.max(0,1-Math.sqrt(dx*dx+dz*dz)/r),k=(j*n+i)*4+channel
    data[k]=Math.max(data[k],Math.round(255*strength*t*t*(3-2*t)))
   }
  }
 }
 for(const [, [roots,,types,traits]] of batches){
  for(let i=0;i<roots.length;i+=4){
   const x=roots[i],z=roots[i+2],h=roots[i+3]
   if(x< -350||x> -66||z< -967||z> -681)continue
   const radius=Math.min(8,h*.47*Math.max(traits[i],traits[i+1]))
   patch(x,z,0,0,Math.max(.66,radius*.46),0,types[i/4]===4?.5:1)
   if(h>2)patch(x,z,0,0,radius*1.4,1,.88)
  }
 }
 for(const [x,z,w,d] of lakeHalls)patch(x,z,w*.5+1,d*.5+1,1.93,2,.92)
 patch(...ruyiPoint(0,.34),15.25,7,1.65,2,1)
 patch(...ruyiPoint(0,40.2),11.24,3.64,1.62,2,1)
 // Worn edges either side of the existing island walk.
 for(let v=9;v<36.8;v+=.45)patch(...ruyiPoint(0,v),2.23,.23,1.23,3,1)
 return data
}
