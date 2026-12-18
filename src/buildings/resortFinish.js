import {bankMasonry,dressedFoundation,stoneCoping,courtBrick,paintedBracket} from '../core/surfaceKinds.js'

import {courtPines} from './pineCourt.js'
import {jinshanPines} from './jinshanSite.js'

// Selected trunks sit beside the existing walking corridor and the stone stair.
export const resortPines=[...courtPines,...jinshanPines]

// Detail follows the model's existing palace axis, water crossing and pavilion footprint.
export function resortFinish({height,box,quad,line,drum,flush,plant,water}){
 const stones=[0xc2b39c,0xbeb19b,0xb1a48f,0xc9baa2,0xb4a48f,0xb6ad9b]
 for(const [x,z,size] of resortPines)plant(x,height(x,z),z,size,'pine')
 const stone=0xc7b9a0,green=0x325850

 // The large courts are laid in staggered flags, with a drain beside the centre processional route.
 for(let court=1;court<7;court++){
  const x=-362,z=-54-38*court,front=z+(court===0?9:6.5)
  const y=height(x,z)
  for(const side of [-1,1]){
   for(let row=0;row<8;row++){
    const v=front+4+row*1.57
    for(let col=0;col<7;col++){
     const u=x+side*(5.19+col*1.96+(row%2===0?0:.69))
     const q=(a,b)=>[a,height(a,b)+.152,b]
     quad(q(u-.945,v),q(u+.945,v),q(u+.945,v+1.54),q(u-.945,v+1.54),stones[(13*row+7*col+side+court+6)%6],courtBrick)
    }
    const u=x+side*5.03
    const a=[u,height(u,v)+.172,v],b=[u,height(u,v+1.57)+.172,v+1.57]
    line(a,b,.21,.07,0x9a8f7d)
    if(row===2||row===6){
     const g=height(u,v)+.177
     box(u,g,v,.36,.038,.38,0x71685a)
     for(let i=-2;i<=2;i++)box(u+i*.054,g+.039,v,.022,.025,.28,0xa59b84)
    }
   }
   const v=front+.63
   for(let column=0;column<(court===0?6:5);column++){
    const u=x+side*(3.1+2.69*column)
    if(court===0)continue
    box(u,y+.49,v,.66,.37,.58,stone,stoneCoping,.91)
    box(u,y+.86,v,.53,.45,.45,0xb8a890,stoneCoping,.88)
   }
  }
  flush()
 }

 // Waterfront and stair finishes share the existing pavilion coordinates.
 const x=53,z=-856,y=height(x,z)
 // The west-facing quay bends around the headland, just inland of the mapped shoreline.
 const shore=water.flat().find(ring=>ring.some(([u,v])=>u>17&&u<32&&v> -863&&v< -831))
 if(shore){
  const banks=[]
  for(let j=0;j<=12;j++){
   const v=-862+j*2.45,crossings=[]
   for(let i=0;i<shore.length;i++){
    const [a,b]=shore[i],[c,d]=shore[(i+1)%shore.length]
    if((b>v)===(d>v))continue
    const u=a+(c-a)*(v-b)/(d-b)
    if(u>13&&u<42)crossings.push(u)
   }
   if(crossings.length)banks.push([Math.min(...crossings)+1.59,6.46,v])
  }
  for(let i=0;i<banks.length-1;i++){
   const a=banks[i],b=banks[i+1]
   line(a,b,2.9,2.42,0x968c79,bankMasonry)
   line([a[0],a[1]+.12,a[2]],[b[0],b[1]+.12,b[2]],3.14,.17,0xbcad97,stoneCoping)
   line([a[0],a[1]-.054,a[2]],[b[0],b[1]-.054,b[2]],3.03,.069,0x786e60,dressedFoundation)
   const curb=([u,h,v],d)=>[u-.91,h+d,v]
   box(...curb(a,.12),.23,.90,.24,stone,0,.86)
   if(i!==6)line(curb(a,.85),curb(b,.85),.13,.13,stone)
  }
 }
 // Nosing and short stone posts on the existing rock-garden stairs.
 for(let i=0;i<25;i++){
  const v=z+26-i*.53,step=height(x,z)+.26*i+1.84
  // Two shallow stone faces on each existing tread, with a central joint and
  // narrow chamfer. The original step boxes still supply the solid stair.
  for(const side of [-1,1]){
   const u=x+side*.895,w=1.765,d=.435,b=.025,h=step+.019
   const p=(a,c,H)=>[u+a,H,v+c]
   const low=[p(-w/2,-d/2,h),p(w/2,-d/2,h),p(w/2,d/2,h),p(-w/2,d/2,h)]
   const top=[p(-w/2+b,-d/2+b,h+.013),p(w/2-b,-d/2+b,h+.013),p(w/2-b,d/2-b,h+.013),p(-w/2+b,d/2-b,h+.013)]
   const tint=stones[(i+(side+1)/2)%stones.length]
   quad(...top,tint,stoneCoping)
   for(let j=0;j<4;j++)quad(low[j],low[(j+1)%4],top[(j+1)%4],top[j],tint,stoneCoping)
  }
  line([x-1.82,step+.026,v+.245],[x+1.82,step+.026,v+.245],.10,.075,0xd9c7a8,stoneCoping)
  if(i%4===0)for(const s of [-1,1]){
   const u=x+s*1.77
   box(u,step-.013,v,.29,.10,.32,0xa0927d,dressedFoundation)
   box(u,step+.06,v,.224,.56,.247,stone,stoneCoping,.90)
   drum(u,step+.62,v,.148,.055,.17,10,stone,stoneCoping)
  }
 }
 flush()
}
