import {studies} from '../buildings/architecture.js'

// Roof and deck extents in scene metres, including overhanging eaves.
export const gardenRoofs=[
 [-263,-807,36,23],[53,-856,18,18],[-362,-49,42,24],
 ...studies.filter(([,x,z])=>x<0&&z> -1400).map(([,x,z,w,d])=>[x,z,w+4,d+4]),
 ...[[-89,-552,23],[-275,-365,9],[-334,-42,12],[-372,-706,14],[-273,-685,14],[-28,-827,12]]
  .map(([x,z,w])=>[x,z,w+4,w*.68+4]),
 ...[[-181,-762,20,10],[-216,-819,14,9],[-208,-787,12,14],[-201,-744,13,11],[-231,-847,15,9],
  [-210,-882,11,9],[-145,-786,13,13],[-264,-505,12,10]].map(([x,z,w,d])=>[x,z,w+3,d+3])
]
const approaches=[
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
