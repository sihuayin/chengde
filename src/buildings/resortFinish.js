import {bankMasonry,dressedFoundation,stoneCoping,courtBrick,paintedBracket} from '../core/surfaceKinds.js'

import {courtPines} from './pineCourt.js'

// Selected trunks sit beside the existing walking corridor and the stone stair.
export const resortPines=[...courtPines,[41,-866,11],[65,-869,12],[34,-852,10],[72,-859,12],[38,-841,12],[69,-842,10]]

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

 // Three diminishing roofs with painted panels and green balcony rails.
 const x=53,z=-856,y=height(x,z)
 for(let tier=0;tier<3;tier++){
  const w=13-tier*2.3,base=y+8+tier*5.5
  for(const side of [-1,1]){
   const v=z+side*(w*.455+.52)
   box(x,base+3.72,v,w+.04,.50,.14,0x31635d)
   box(x,base+3.81,v+side*.08,w*.61,.30,.05,0x2f4c57)
   for(let i=0;i<8;i++){
    const u=x+w*((i+.5)/8-.5)
    box(u,base+1.32,v,w*.108,.84,.089,0x6d3c31)
    box(u,base+2.20,v,w*.108,1.49,.094,0x3b463d)
    for(let j=-1;j<=1;j++)box(u+j*w*.033,base+2.25,v+side*.069,.046,1.23,.059,0x9c8a62)
    for(let j=0;j<3;j++)box(u,base+2.44+j*.35,v+side*.071,w*.109,.052,.058,0x897c5a)
    box(u,base+3.82,v+side*.083,w*.102,.104,.065,0xb09a5d)
   }
   box(x,base+1.89,v+side*.34,w+.19,.13,.19,green,paintedBracket)
  }
 }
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
