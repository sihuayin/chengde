import {panel} from './nanmuHall.js'
import {architecturalLight,grayBrick,lattice,nanmu,cutStone,beamX,paintedPost,paintedBracket,stoneCoping} from '../core/surfaceKinds.js'

// Lizheng Gate from daytime and front-on photographs. The measured coordinates
// are local to the scene and leave the existing central walking passage clear.
export function lizhengMasonry({x,y,z,box,line,quad,height,placeLamp,blenderModel}){
 const wall=0xa19a89,edge=0xb5aa95,wood=0x663128,iron=0xa18550
 const front=z+5.56
 blenderModel?.(x,y,z)
 // Low light aimed at the masonry piers leaves the open passage clear.
 for(const offset of [-14.2,-4.8,4.8,14.2]){
  const u=x+offset
  placeLamp(u,height(u,front+2.05)+.51,front+2.05,1.06,false)
 }
 if(!blenderModel){
  for(const u of [-15,-5,5,15])box(x+u,y-4,z,5.8,12.1,11,wall,grayBrick)
  box(x,y+5.46,z,35.8,4.63,11,wall,grayBrick)
  for(const side of [-1,1]){
   const v=z+side*5.54
   box(x,y+9.52,z+side*5.88,36.24,.50,1.08,edge,grayBrick)
   for(let j=0;j<23;j++){
    const u=x+(j-11)*1.55
    box(u,y+9.99,z+side*6.10,1.08,.78,.81,wall,grayBrick)
    box(u,y+10.76,z+side*6.10,1.12,.10,.88,edge,cutStone)
   }
   for(let j=-1;j<=1;j++){
    const u=x+j*10
    for(const offset of [-2.22,2.22])box(u+offset,y-.28,v,.39,5.83,.29,edge,cutStone)
    box(u,y+5.39,v,4.62,.51,.36,0xaaa28e,cutStone)
    box(u,y+6.01,v,4.51,.25,.31,0x827f72)
    for(const side of [-1,1]){
     const a=u+side*2.177
     box(a,y+.89,v-side*.001,.068,4.5,.36,0x928a79,cutStone)
     for(const h of [1.64,2.93,4.21])box(a,y+h,v+side*.004,.178,.036,.31,0x7c7568,cutStone)
    }
   }
  }
 }
 // The stone inscription is distinct from the timber hall's plaques.
 box(x,y+6.73,front,2.51,1.54,.18,0xb6ac93)
 panel(quad,11,x,y+6.88,front+.119,2.33,1.15)
 for(const h of [6.77,8.18])box(x,y+h,front+.108,2.54,.059,.16,edge,cutStone)
 for(const s of [-1,1])box(x+s*1.23,y+6.81,front+.112,.059,1.39,.176,edge,cutStone)
 for(const s of [-1,1]){
  box(x+s*1.19,y+6.87,front+.105,.036,1.21,.027,0x756e5e)
  box(x,y+7.45+s*.60,front+.105,2.36,.037,.027,0x756e5e)
 }
 if(!blenderModel){
  quad([x-2.1,y+5.46,z-5.5],[x+2.1,y+5.46,z-5.5],
   [x+2.1,y+5.46,z+5.5],[x-2.1,y+5.46,z+5.5],0x676258,grayBrick)
 }
 for(const side of [-1,1]){
  const u=x+side*10
  if(!blenderModel){
   box(u,y-1.8,front-.81,4.2,7.25,.32,wood,nanmu)
   for(let i=-4;i<=4;i++)for(let j=0;j<7;j++){
    box(u+i*.41,y+.45+j*.62,front-.62,.087,.082,.105,iron)
   }
   box(x+side*1.94,y-1.8,front-1.92,.20,7.16,2.93,wood,nanmu)
  }
  box(x+side*1.69,y+4.17,front-2.82,.23,.42,.30,0xa27848,architecturalLight)
  placeLamp(x+side*1.64,y+4.23,front-2.71)
  for(let j=0;j<10;j++){
   const p=x+side*(17+j*10),q=p+side*10,a=height(p,z),b=height(q,z)
   line([p,a+6.43,z],[q,b+6.43,z],2.20,10.4,0x726f63,grayBrick)
   line([p,a+6.87,z],[q,b+6.87,z],2.51,.55,0x555650,5)
  }
 }
 // Painted frame lanterns with pale panels, centered in the three upper bays.
 for(const offset of [-5.23,0,5.23]){
  const u=x+offset,v=front+.15
  box(u,y+12.66,v,.73,1.21,.51,0xf6e3ae,architecturalLight)
  for(const side of [-1,1]){
   box(u+side*.394,y+12.57,v,.068,1.43,.62,0x65392d)
   box(u,y+13.28+side*.58,v,.85,.098,.64,0x754739)
   box(u+side*.32,y+12.29,v,.048,.34,.043,0x8e3e32)
  }
  box(u,y+13.93,v,.066,.94,.07,0x734838)
  box(u,y+12.82,v+.3,.65,.9,.018,0xdfc294)
  for(const s of [-1,1]){
   box(u+s*.62,y+11.92,v,.056,2.21,.076,0x973e2b)
   box(u+s*.62,y+11.73,v,.08,.38,.08,0xb25536)
   box(u+s*.498,y+13.61,v,.27,.055,.067,0xb2915c)
  }
  placeLamp(u,y+13.19,v+.27)
 }
}

// Five bays of round vermilion posts, recessed diamond screens and a blue-green lintel.
export function gateGallery({x,y,z,box,quad,drum,roof}){
 const red=0x9a4030,beam=0x244856,rim=0xc09a63
 box(x,y,z,29,.89,12,0x998f7d,cutStone)
 box(x,y+.89,z,24.8,4.76,7.71,0x57352a,nanmu)
 for(const s of [-1,1]){
  const v=z+s*5.11
  for(let i=0;i<6;i++){
   const u=x+(i-2.5)*5.23
   drum(u,y+.81,v,.332,.323,.09,16,0xa49a86,stoneCoping)
   drum(u,y+.9,v,.323,.261,.115,16,0xb7ab93,stoneCoping)
   drum(u,y+.99,v,.243,.212,4.40,20,red,paintedPost)
   drum(u,y+4.53,v,.233,.238,.096,16,rim)
   const p=(u0,h)=>[u+u0,y+h,v+s*.291]
   for(const a of [-1,1]){
    quad(p(0,4.55),p(a*.89,4.60),p(a*.675,4.37),p(a*.20,4.34),0x968566,paintedBracket)
    quad(p(a*.20,4.42),p(a*.66,4.52),p(a*.49,4.56),p(a*.15,4.49),0x455f5a,paintedBracket)
   }
   for(let j=0;j<3;j++){
    box(u,y+4.22+j*.124,v,.72+j*.575,.135,.37,0x5c7365,paintedBracket)
    box(u,y+4.62+j*.122,v,.54+j*.32,.151,.69,beam,paintedBracket)
   }
   if(i===5)continue
   for(let j=0;j<6;j++){
    const a=u+(j+.5)*5.23/6,b=z+s*3.99
    const p=(t,h)=>[a+t,y+h,b]
    box(a,y+1,b-.08*s,.86,3.3,.131,0x5c3a28,nanmu)
    quad(p(-.37,1.81),p(.37,1.81),p(.37,4.18),p(-.37,4.18),0x615c32,lattice,3.15,10)
    for(const k of [-1,1])box(a+k*.388,y+1.48,b,.069,2.94,.086,0x8c6041,nanmu)
    for(const h of [1.67,1.78,4.16,4.29])box(a,y+h,b,.78,.055,.113,0x986442)
   }
  }
  box(x,y+4.61,v,26.8,.48,.49,beam,beamX)
  for(const h of [4.6,5.08,5.57])box(x,y+h,v,26.95,.044,.52,rim)
  for(let j=-17;j<=17;j++){
   const a=x+j*.765
   box(a,y+5.13,v,.386,.29,.79,0x29645e,paintedBracket)
   for(const h of [5.19,5.31,5.42])box(a,y+h,v+s*.42,.221,.035,.083,0x91a08a,beamX)
   box(a,y+5.37,v,.64,.196,1.1,0x355371,paintedBracket)
   box(a,y+5.55,v+s*.59,.23,.19,1.88,red)
  }
 }
 roof(x,y+6,z,31,14,3.65,0x7f7159)
}
