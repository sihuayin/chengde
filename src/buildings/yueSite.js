import layout from './yueLayout.json'

const {x,z,heading,gate,hall,gateBays,hallBays,arcade}=layout
const angle=heading*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
export const yueSite={x,z,angle,gate,hall}
export function yuePoint(u,v){
 return [x+c*u+s*v,z-s*u+c*v]
}
export const yueGate=yuePoint(0,gate)
export const yueHall=yuePoint(0,hall)
export const yueAccess=yuePoint(0,gate+9)
export const yueRoofs=[
 [...yueGate,21.4,9.4],[...yueHall,26.9,12.5],
 ...[-1,1].map(sign=>[...yuePoint(sign*arcade.center,.76),4.6,32.1])
]

function rectangle(u0,u1,v0,v1){
 return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>yuePoint(u,v))
}
export const yueWalls=[
 rectangle(hallBays[0],hallBays.at(-1),hall-4.36,hall+3.16),
 ...[-1,1].map(side=>rectangle(side*gateBays[4],side*gateBays[5],gate-2.95,gate+2.95))
]

// Benches stop at the two junctions and the centre crossing. Keep the centreline
// of each return clear, including the west approach from Lengxiang Pavilion.
const {center,ends,posts,gaps,floor:deck}=arcade
export const yueArcadeLights=[-1,1].flatMap(side=>arcade.lampPosts.map(i=>
 yuePoint(side*(center-arcade.lampOffset),posts[i])))
export const yueSeats=[]
for(const side of [-1,1]){
 for(const edge of [-1,1]){
  const u=side*(center+edge)
  for(let i=0;i<posts.length-1;i++){
   if(gaps.includes(i))continue
   yueSeats.push(rectangle(u-.17,u+.17,posts[i],posts[i+1]))
  }
  for(const [v,start] of [[gate,9.49],[hall+1.52,12.172]]){
   yueSeats.push(rectangle(side*start,side*(center-1.27),v+edge-.17,v+edge+.17))
  }
 }
}

// Match the visible paving, step nosings and raised decks along the walking axis.
export function yueWalkHeight(X,Z,ground){
 const dx=X-x,dz=Z-z
 if(Math.abs(dx)>19||Math.abs(dz)>29)return -Infinity
 const u=Math.abs(c*dx-s*dz),v=s*dx+c*dz
 const {gateFloor:gf,hallFloor:hf}=layout
 if(u>=center-1.27&&u<=center+1.27&&v>=ends[0]&&v<=ends[1])return ground+deck
 if(u>=center-1.63&&u<center-1.27&&Math.abs(v-.76)<.96)return ground+.193
 if(u>9.49&&u<center-1.27&&Math.abs(v-gate)<1.23){
  const i=Math.min(3,1+Math.floor((u-9.49)/.359))
  return ground+(Math.abs(v-gate)>.84?deck:gf-i*(gf-deck)/3)
 }
 if(u>12.16&&u<center-1.27&&Math.abs(v-hall-1.52)<1.23){
  const i=Math.min(6,1+Math.floor((u-12.16)/.361))
  return ground+(Math.abs(v-hall-1.52)>.855?deck:hf-i*(hf-deck)/6)
 }
 if(u<=9.49&&Math.abs(v-gate)<=3.7)return ground+gf
 if(u<=12.16&&Math.abs(v-hall)<=5.22)return ground+hf
 if(u<=2.21){
  if(v<hall-5.22&&v>=hall-7.06)return ground+hf-(hf-.32)*(1+Math.floor((hall-5.22-v)/.369))/6
  if(v>gate+3.7&&v<gate+4.8)return ground+gf-(gf-.027)*Math.min(3,1+Math.floor((v-gate-3.68)/.36))/4
  if(v<gate-3.7&&v>gate-4.72)return ground+gf-.138*(1+Math.floor((gate-3.7-v)/.345))
  if(v>hall+5.22&&v<hall+7.02)return ground+hf-(hf-.263)*(1+Math.floor((v-hall-5.22)/.36))/6
 }
 if(u<=1.63&&v>hall+6.99&&v<gate-4.69)return ground+.24-.0073*(v-hall-6.99)
 if(u<=1.63&&v>gate+4.8&&v<gate+11.56)return ground+.072
 return -Infinity
}

// Measured in courtyard coordinates so grass stays outside the rotated decks.
export function yueGrass(X,Z){
 const dx=X-x,dz=Z-z
 if(Math.abs(dx)>20||Math.abs(dz)>24)return 1
 const u=Math.abs(c*dx-s*dz),v=s*dx+c*dz
 if(u>center+1.97||v< hall-7.56||v>gate+5.41)return 1
 if(u<2.37||Math.abs(u-center)<1.96&&v>ends[0]-.68&&v<ends[1]+.68)return 0
 if(Math.abs(v-gate)<(u<10.22?4.31:1.88)||Math.abs(v-hall)<5.87&&u<12.91)return 0
 if(Math.abs(v-hall-1.52)<1.94||Math.abs(v-.76)<1.52&&u>center-2.21)return 0
 return .47
}
