import {bankJoins} from './shore.js'
import {bankMasonry,stoneCoping,waterlineStone} from '../core/surfaceKinds.js'

export function shorelineBank(ring,hole,height,waterLevel,quad,skip){
 const joins=bankJoins(ring,hole)
 for(let i=0;i<joins.length;i++){
  const a=joins[i],b=joins[(i+1)%joins.length]
  const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
  const lake=x<360&&z<0
  if(lake&&skip(x,z))continue
  const jinshan=lake&&Math.abs(x-53)<62&&Math.abs(z+856)<65
  const span=Math.hypot(b.x-a.x,b.z-a.z),count=Math.ceil(span/(jinshan?1.35:lake?4.5:12))
  function section(t){
   const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
   // Interpolate both endpoint joins; using an edge normal only between them
   // creates a kink at the first and last subdivision beside a corner.
   const dx=jinshan?a.dx+(b.dx-a.dx)*t:t===0?a.dx:t===1?b.dx:a.nx
   const dz=jinshan?a.dz+(b.dz-a.dz)*t:t===0?a.dz:t===1?b.dz:a.nz
   const crest=.39+(lake?.095:.027)*Math.sin(x*.33+z*.24)
   const local=lake?Math.max(0,Math.min(1,(64-Math.abs(x-53))/17,(68-Math.abs(z+856))/18)):0
   const worn=.035*local*Math.sin(x*1.13+z*.71)
   const point=(o,h)=>{
    const X=x+o*dx,Z=z+o*dz
    return [X,waterLevel(X,Z)+h,Z]
   }
   const toe=point(lake?-.69:-1.43,-.68),bevel=point(lake?-.50:-1.28,crest-.25+worn)
   const cap=point(lake?-.18:-1.15,crest+worn),back=point(lake?.70:1.34,crest-.055+worn*.5)
   const tie=point(lake?1.65:1.52,0)
   tie[1]=height(tie[0],tie[2])-.045
   return [toe,bevel,cap,back,tie]
  }
  let front=section(0)
  const tone=lake?[0x817764,0x91836c,0x9a8c76,0x82765f]:[0xa49b8a,0xb4a791,0xbcb099,0x96917f]
  for(let j=1;j<=count;j++){
   const next=section(j/count)
   for(let k=0;k<4;k++){
    const finish=lake?(k<2?bankMasonry:k===2?stoneCoping:waterlineStone):waterlineStone
    quad(front[k],next[k],next[k+1],front[k+1],tone[k],finish)
   }
   if(jinshan)copingBlock(quad,front[2],next[2],next[3],front[3],0xaba08a)
   front=next
  }
 }
}

// Chamfered coping leaves a narrow mortar gap above the continuous bank.
export function copingBlock(quad,a,b,c,d,tint){
 const span=Math.hypot(a[0]-b[0],a[2]-b[2])
 if(span<.34)return
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const inset=.019/span,bevel=.028/span
 const corners=(u,v,h)=>[
  mix(mix(a,b,u),mix(d,c,u),v),mix(mix(b,a,u),mix(c,d,u),v),
  mix(mix(c,d,u),mix(b,a,u),v),mix(mix(d,c,u),mix(a,b,u),v)
 ].map(([x,y,z])=>[x,y+h,z])
 const foot=corners(inset,.012,-.008),rim=corners(inset,.012,.021),top=corners(inset+bevel,.052,.046)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  quad(foot[i],foot[j],rim[j],rim[i],tint,bankMasonry)
  quad(rim[i],rim[j],top[j],top[i],tint,stoneCoping)
 }
 quad(...top,tint,stoneCoping)
}
