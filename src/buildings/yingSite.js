import layout from './yingLayout.json'

const {x,z,heading,rear,cross,floor,rearFloor,wings}=layout
const angle=heading*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
export const yingSite={x,z,angle,rear,cross}
export function yingPoint(u,v){
 return [x+c*u+s*v,z-s*u+c*v]
}
export const yingHall=yingPoint(0,0),hushanHall=yingPoint(0,rear)
export const yingCourt=yingPoint(0,cross),hushanCourt=yingPoint(0,-15.73)
export function wingPath(u){
 if(u>=-1.6||u<=-17.39)return cross
 return cross+layout.pathBend*Math.sin(Math.PI*(-u-1.6)/15.79)**2
}
export const westWing=yingPoint(-21.4,cross),wingAccess=yingPoint(-10,wingPath(-10))
export const yingRoofs=[
 [...yingHall,26.5,13.4],[...hushanHall,24,12.4],
 ...[-1,1].flatMap(side=>[[...yingPoint(side*21.4,cross),9.8,26],
  [...yingPoint(side*18.35,-16),11.1,31]])
]

export function isHushanFootprint(type,ring){
 return type===2&&ring.length===4&&ring.every(([X,Z])=>X>=-81&&X<=-59&&Z>=-614&&Z<=-605)
}
function wall(u,v,w,d){
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>yingPoint(u+a*w/2,v+b*d/2))
}
export const yingWalls=[
 wall(0,-.15,21.82,6.66),wall(0,rear-.15,18.85,5.18),
 ...[-1,1].flatMap(side=>[wall(side*21.84,cross,4.95,10.63),wall(side*(wings.x+.477),wings.z,4.86,16.73)])
]

export const wingSeats=[-1,1].flatMap(side=>[
 ...[-1,1].map(sign=>wall(side*18.75,cross+sign*3.64,.42,2.84)),
 ...[-1,1].flatMap(sign=>[
  wall(side*15.01,1.54+sign,7.91,.24),
  wall(side*14.97,23.94+sign,5.35,.24),
  wall(side*(20.45+sign),5.91,.24,2.91),
  wall(side*(20.45+sign),19.58,.24,4.34)
 ])
])

// End the inside rails at the mitre. The outside rails run around the bend.
for(const side of [-1,1]){
 for(const [v,start] of wings.returns){
  const direction=Math.sign(wings.z-v)
  const stop=wings.z-direction*wings.half
  for(const edge of [-1,1]){
   const u=wings.turn-edge,z=v+direction*edge
   wingSeats.push(wall(side*(start+u)/2,z,u-start,.31),wall(side*u,(stop+z)/2,.31,Math.abs(stop-z)))
  }
 }
 for(const bay of wings.bays)wingSeats.push(wall(side*(wings.x-3.182),wings.z+bay,.32,.32))
}

export function yingWalkHeight(X,Z,ground){
 const dx=X-x,dz=Z-z
 if(Math.abs(dx)>28||Math.abs(dz)>38)return -Infinity
 const offset=c*dx-s*dz,u=Math.abs(offset),v=s*dx+c*dz
 function stair(dist,n,top,foot){
  const step=Math.min(n,Math.max(1,1+Math.floor((dist-.069)/.369)))
  return ground+top-(top-foot)*step/(n+1)
 }
 if(u<=11.65&&Math.abs(v)<=4.75)return ground+floor
 if(u<=10.16&&Math.abs(v-rear)<=4.01)return ground+rearFloor
 if(u<=6.86&&v>4.75&&v<5.86)return stair(v-4.67,3,floor,.105)
 if(u<=7.032&&v>=5.86&&v<=6.388)return ground+.114
 if(u<=2.17&&v>rear+4.01&&v<rear+5.49)return stair(v-rear-3.93,4,rearFloor,.16)
 const wingFront=wings.x-wings.depth,dv=Math.abs(v-wings.z)
 if(dv<=wings.half&&u>=wingFront&&u<=wings.x+wings.depth)return ground+wings.floor
 if(dv<1.62&&u<wingFront&&u>wingFront-.746)return stair(wingFront-u+.059,2,wings.floor,.172)
 for(const [z0,start,top] of wings.returns){
  if(u>=start&&u<=wings.turn+1.188&&Math.abs(v-z0)<1.188){
   const i=Math.min(3,1+Math.floor((u-start)/.346))
   return ground+(Math.abs(v-z0)<.804?top-(top-wings.deck)*i/3:wings.deck)
  }
  if(Math.abs(u-wings.turn)<1.188&&dv>wings.half&&dv<=Math.abs(z0-wings.z)&&v<0){
   if((v-wings.z)*(z0-wings.z)<0)continue
   return ground+(dv<wings.half+.349&&Math.abs(u-wings.turn)<.805?(wings.floor+wings.deck)/2:wings.deck)
  }
 }
 if(u>=18.13&&u<24.67&&Math.abs(v-cross)<5.62)return ground+.493
 if(u>=17.39&&u<18.13&&Math.abs(v-cross)<2.04)return stair(18.185-u,2,.493,.114)
 if(u>10.84&&u<21.63&&(Math.abs(v-1.54)<1.18||u>=11.06&&Math.abs(v-23.94)<1.18))return ground+.374
 if(Math.abs(u-20.45)<1.18&&v>1.54&&v<23.94)return ground+.38
 if((u<=1.6&&v>=5.86&&v<=19.25)||(u<17.39&&Math.abs(v-wingPath(offset))<1.6))return ground+.114
 if((u<=1.6&&v>=rear+5.49&&v< -4.66)||(u<wingFront-.736&&dv<1.6))return ground+.172
 return -Infinity
}

// Keep blade tips clear of the crossed paving strips and stair cheeks.
export function yingGrass(X,Z){
 const dx=X-x,dz=Z-z
 if(Math.abs(dx)>27||Math.abs(dz)>38)return 1
 const offset=c*dx-s*dz,u=Math.abs(offset),v=s*dx+c*dz
 if(u>24.5||v>22.5||v<rear-5.5)return 1
 if(u<2.23||Math.abs(v-wingPath(offset))<2.21||Math.abs(v-cross)<2.21||Math.abs(v+15.73)<2.21)return 0
 if(Math.abs(v)<5.37||Math.abs(v-rear)<4.81||v>20.54)return 0
 if((u<7.38&&v>0&&v<6.74)||u>(v>0?16.48:13.51))return 0
 return .46
}
