import {bankJoins} from './shore.js'
import {waterlineStone} from '../core/surfaceKinds.js'

export function shorelineBank(ring,hole,height,waterLevel,quad,skip){
 const joins=bankJoins(ring,hole)
 for(let i=0;i<joins.length;i++){
  const a=joins[i],b=joins[(i+1)%joins.length]
  const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
  const lake=x<360&&z<0
  if(lake&&skip(x,z))continue
  const span=Math.hypot(b.x-a.x,b.z-a.z),count=Math.ceil(span/(lake?4.5:12))
  function section(t){
   const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
   const dx=t===0?a.dx:t===1?b.dx:a.nx,dz=t===0?a.dz:t===1?b.dz:a.nz
   const crest=.39+(lake?.095:.027)*Math.sin(x*.33+z*.24)
   const point=(o,h)=>{
    const X=x+o*dx,Z=z+o*dz
    return [X,waterLevel(X,Z)+h,Z]
   }
   const toe=point(lake?-.69:-1.43,-.68),bevel=point(lake?-.50:-1.28,crest-.25)
   const cap=point(lake?-.18:-1.15,crest),back=point(lake?.70:1.34,crest-.055)
   const tie=point(lake?1.65:1.52,0)
   tie[1]=height(tie[0],tie[2])-.045
   return [toe,bevel,cap,back,tie]
  }
  let front=section(0)
  const tone=lake?[0x817764,0x91836c,0x9a8c76,0x82765f]:[0xa49b8a,0xb4a791,0xbcb099,0x96917f]
  for(let j=1;j<=count;j++){
   const next=section(j/count)
   for(let k=0;k<4;k++)quad(front[k],next[k],next[k+1],front[k+1],tone[k],waterlineStone)
   front=next
  }
 }
}
