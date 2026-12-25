import {lakeHalls} from '../buildings/lakeHallSite.js'
import {studies} from '../buildings/architecture.js'
import {ruyiGate,ruyiSite} from '../buildings/ruyiSite.js'
import {shuifangSite} from '../buildings/shuifangSite.js'
import {shuiliuSite} from '../buildings/shuiliuSite.js'
import {yueGate,yueHall,yueAccess,yueRoofs} from '../buildings/yueSite.js'
import {yingHall,hushanHall,yingCourt,hushanCourt,yingRoofs} from '../buildings/yingSite.js'
import {lengCenter,lengAccess} from '../buildings/lengSite.js'

// Roof and deck extents in scene metres, including overhanging eaves.
export const gardenRoofs=[
 [-263,-807,36,23],[53,-856,18,18],[-362,-49,42,24],
 ...studies.filter(([name,x,z])=>name!=='月色江声'&&name!=='莹心堂'&&x<0&&z> -1400).map(([,x,z,w,d])=>[x,z,w+4,d+4]),
 [...lengCenter,8.7,8.7],...yueRoofs,...yingRoofs,
 ...[[-275,-365,9],[-334,-42,12],[-372,-706,14],[-273,-685,14],[-28,-827,12]]
  .map(([x,z,w])=>[x,z,w+4,w*.68+4]),
 [shuiliuSite.x,shuiliuSite.z,17,15],
 [shuifangSite.x,shuifangSite.z-1.4,34,22],
 [ruyiSite.x,ruyiSite.z,32,15],[ruyiGate.x,ruyiGate.z,25,9],
 ...[...lakeHalls,[-264,-505,12,10]].map(([x,z,w,d])=>[x,z,w+3,d+3])
]
const approaches=[
 [...lengAccess,...lengCenter,2.42],
 [...yingCourt,...yingHall,3.63],[...hushanCourt,...hushanHall,3.5],
 [...yueAccess,...yueGate,4.9],[...yueGate,...yueHall,3.6],
 [-350,-949,shuiliuSite.x,shuiliuSite.z,2.5],
 [shuifangSite.x,shuifangSite.z+17,shuifangSite.x,shuifangSite.z+6,2.9],
 [ruyiGate.x,ruyiGate.z+10,ruyiSite.x,ruyiSite.z+5,3.05],
 [-324,-771,-275,-805,3.0],[-214,-780,-268,-783,2.8],
 [-28,-825,53,-856,3.4],[-157,-798,-76,-800,3.5],
 [-245,-959,-221,-925,2.9],[-249,-926,-228,-961,2.8],
 [-272,-522,-250,-562,3.0],[-54,-755,-15,-788,2.8],
 [-548,-1228,-529,-1274,2.6],
 [-224,1646,-199,1620,4.1],[-193,1773,-170,1746,3.6],[-169,1877,-145,1850,3.6]
]
const size=48,limit=20
const key=(x,z)=>x+1024*z
export function sightlines(){
 const cells=new Map()
 for(const [x,z,u,v,radius] of approaches){
  const dx=u-x,dz=v-z,inverse=1/(dx*dx+dz*dz),pad=radius+limit
  const band={x,z,dx,dz,inverse,radius}
  for(let a=Math.floor((Math.min(x,u)-pad)/size);a<=Math.floor((Math.max(x,u)+pad)/size);a++)
   for(let b=Math.floor((Math.min(z,v)-pad)/size);b<=Math.floor((Math.max(z,v)+pad)/size);b++){
    const k=key(a,b)
    let list=cells.get(k)
    if(!list)cells.set(k,list=[])
    list.push(band)
   }
 }
 return (x,z)=>{
  let clearance=limit
  for(const band of cells.get(key(Math.floor(x/size),Math.floor(z/size)))||[]){
   const u=x-band.x,v=z-band.z
   const t=Math.max(0,Math.min(1,(u*band.dx+v*band.dz)*band.inverse))
   clearance=Math.min(clearance,Math.hypot(u-t*band.dx,v-t*band.dz)-band.radius)
  }
  return clearance
 }
}
