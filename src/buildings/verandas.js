// Decorative studies fitted to the existing stylised halls. The patterns, colours
// and bay spacing are interpretive and do not represent surveyed restoration data.
export function verandas({line,box,quad,drum,height,flush}){
 const bronze=0xb98747,cedar=0x733420,stone=0xbdb19c
 // Interlocking openwork on the south side of the upper gallery at Yanyu.
 const y=height(-178,-793)+.85+6.59
 for(let i=0;i<12;i++){
  const x=-178+24.85*((i+.5)/12-.5)
  const p=(u,h)=>[x+u,y+h,-786.72]
  for(const s of [-1,1]){
   line(p(-.95,.74+s*.17),p(.95,.74+s*.17),.06,.055,cedar)
   for(const j of [-1,1]){
    line(p(0,.74+s*.22),p(.36*j,.74),.048,.056,bronze)
    line(p(.36*j,.74),p(.52*j,.74+s*.17),.052,.05,cedar)
    box(...p(.71*j,.55),.046,.39,.05,cedar)
   }
  }
  box(...p(0,.624),.18,.19,.073,0x176158)
  box(...p(0,.676),.086,.085,.09,bronze)
 }
 for(const side of [-1,1])for(let i=0;i<9;i++){
  const x=-178+side*15.3,z=-786+2.7*i
  line([x,y-5.91,z],[x,y-5.91,z+2.7],.18,.18,cedar)
  for(let t=0;t<5;t++)box(x,y-6.57,z+.27+t*.54,.085,.64,.081,0x97462b)
  drum(x,y-6.66,z,.29,.22,.38,8,stone,7)
 }
 flush()
 // Puning's terraces. Small stepped plinths and patterned fascia distinguish
 // them from the timber arcades of the palace axis.
 for(const sign of [-1,1]){
  for(let i=0;i<3;i++){
   const x=502+sign*(10.5+9*i),z=-3851
   const h=height(x,z)
   for(let n=0;n<3;n++)box(x,h-.44+n*.33,z,2.16-n*.34,.34,2.13-n*.34,stone,7)
   drum(x,h+.52,z,.61,.39,1.37,8,0x958167,7)
   drum(x,h+1.89,z,.69,.61,.24,8,bronze,5)
   drum(x,h+2.13,z,.56,.34,.68,8,0x885135)
   drum(x,h+2.81,z,.74,.08,.52,8,0xba873c,5)
  }
  for(let k=0;k<19;k++){
   const z=-3863+k*4,x=502+sign*46.95,h=height(x,z)
   const p=(v,u)=>[x,h+u,z+v]
   box(x,h+2.25,z,.24,.86,3.94,0x692f22)
   for(const a of [-1,1]){
    const q=(v,u)=>[x-sign*.14,h+u,z+v]
    quad(q(0,2.27),q(a*.81,2.68),q(0,3.09),q(a*.51,2.68),bronze)
    line(p(a*1.9,3.26),p(a*.01,3.26),.37,.09,stone)
   }
  }
 }
 flush()
 // Granite drainage covers along the palace galleries, outside the walking axis.
 for(let side of [-1,1])for(let i=0;i<21;i++){
  const x=-362+side*18.16,z=-60-i*10
  for(let j=0;j<5;j++){
   const v=z-2*j,h=height(x,v)
   line([x,h+.18,v],[x,height(x,v-1.94)+.18,v-1.94],.54,.45,j%2?0x928676:0xa29784,7)
   for(let t of [.38,.56])box(x,h+.177,v-t,.37,.015,.064,0x493f36)
  }
 }
 flush()
}
