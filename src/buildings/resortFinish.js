import {grayBrick,cutStone} from '../core/surfaceKinds.js'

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
     quad(q(u-.945,v),q(u+.945,v),q(u+.945,v+1.54),q(u-.945,v+1.54),stones[(13*row+7*col+side+court+6)%6],7)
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
    box(u,y+.49,v,.66,.37,.58,stone,0,.91)
    box(u,y+.86,v,.53,.45,.45,0xb8a890,0,.88)
   }
  }
  flush()
 }

 // Shadow gaps between the bridge flags, carved coping and rails with open panels.
 const bridge=(i,across=0,up=0)=>[-156+3.12*i,7.2+1.72*Math.sin(i*Math.PI/26)+up,-799-3.4*Math.sin(i*.235)+across]
 for(let i=0;i<26;i++){
  for(let j=0;j<3;j++){
   const a=-2.40+j*1.60,b=a+1.56
   for(let row=0;row<2;row++){
    const u=i+.013+row*.50,v=u+.475
    quad(bridge(u,a,.036),bridge(v,a,.036),bridge(v,b,.036),bridge(u,b,.036),stones[(i+2*j+row)%6],7)
   }
  }
  for(const side of [-1,1]){
   const a=side*2.40
   line(bridge(i,a,.19),bridge(i+1,a,.19),.29,.19,stone)
   line(bridge(i,a,.79),bridge(i+1,a,.79),.19,.105,0xd1c2a8)
   for(const t of [.27,.73]){
    const p=bridge(i+t,a,.28)
    box(...p,.087,.46,.11,0xae9d84)
   }
   if(i%3===0){
    const [x,y,z]=bridge(i,a,1.035)
    drum(x,y,z,.171,.13,.18,8,stone)
    drum(x,y+.18,z,.13,.034,.13,8,stone)
   }
  }
 }
 flush()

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
   box(x,base+1.89,v+side*.34,w+.19,.13,.19,green)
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
   line(a,b,2.9,2.42,0x968c79,grayBrick)
   line([a[0],a[1]+.12,a[2]],[b[0],b[1]+.12,b[2]],3.14,.17,0xbcad97,cutStone)
   const curb=([u,h,v],d)=>[u-.91,h+d,v]
   box(...curb(a,.12),.23,.90,.24,stone,0,.86)
   if(i!==6)line(curb(a,.85),curb(b,.85),.13,.13,stone)
  }
 }
 // Nosing and short stone posts on the existing rock-garden stairs.
 for(let i=0;i<25;i++){
  const v=z+26-i*.53,step=height(x,z)+.26*i+1.84
  line([x-1.82,step+.026,v+.245],[x+1.82,step+.026,v+.245],.10,.075,0xd9c7a8)
  if(i%4===0)for(const s of [-1,1]){
   const u=x+s*1.77
   box(u,step,v,.236,.64,.262,stone)
   drum(u,step+.64,v,.155,.057,.18,8,stone)
  }
 }
 flush()
}
