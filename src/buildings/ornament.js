// Interpretive studies, separate batches for each site so the other two can be culled.
export function ornaments({box,line,quad,drum,height,flush,placeLamp}){
 const copper=0x516853,bronze=0xae8145,gold=0xe8b85c,red=0x8f291a,wood=0x692617,stone=0xd8ccb6
 const {cos,sin,PI}=Math
 const ring=(x,y,z,r,h,c)=>drum(x,y,z,r,r,h,12,c)
 const dia=(x,y,z,r,c)=>{
  for(let a of [-1,1])for(let b of [-1,1])line([x+r*a,y,z],[x,y+b*r,z],.046,.052,c)
 }
 const X=-362,Y=height(X,-54)
 for(let i=-6;i<6;i++){
  const x=X+3*i+1.5
  for(let j of [-1,1]){
   const u=x+j*.635,z=-45.04
   box(u,Y+1,z,1.25,1.06,.14,wood)
   box(u,Y+1.11,z+.088,1.02,.81,.052,red)
   dia(u,Y+1.54,z+.14,.31,bronze)
   for(let k of [-1,1])box(u+k*.585,Y+1,z+.04,.085,4.25,.101,red)
   for(let k of [2,2.31,4.61,5.12])box(u,Y+k,z+.04,1.16,.085,.13,bronze)
   for(let k of [2.66,4.28,4.86])dia(u,Y+k,z+.109,k>4.7?.219:.323,k>4.7?gold:bronze)
   for(let k of [-1,0,1])box(u+k*.28,Y+2.32,z,.043,2.32,.06,wood)
   box(u-.44*j,Y+2.21,z+.152,.081,.25,.072,gold)
  }
 }
 for(const s of [-1,1]){
  const x=X+s*6.66,z=-40.32,y=height(x,z)+.12
  for(let j=0;j<3;j++)box(x,y+.15*j,z,1.66-.166*j,.16,1.66-.166*j,stone)
  for(let a of [-1,1])for(let b of [-1,1])drum(x+.31*a,y+.44,z+.31*b,.084,.114,.55,7,copper)
  for(const [h,r,R,H,c] of [[.94,.43,.67,.28,copper],[1.21,.67,.58,.54,copper],[1.75,.69,.7,.1,bronze],[1.85,.58,.31,.29,copper],[2.14,.31,.69,.14,copper],[2.28,.69,.1,.3,copper],[2.58,.14,.03,.27,bronze]])drum(x,y+h,z,r,R,H,14,c)
  for(let a of [-1,1]){
   box(x+a*.76,y+1.51,z,.105,.6,.2,bronze)
   box(x+a*.64,y+2.09,z,.35,.11,.21,bronze)
   box(x+a*.64,y+1.51,z,.35,.11,.21,copper)
  }
  for(let k of [1.32,1.61])ring(x,y+k,z,.668-(k-1.32)*.16,.05,bronze)
 }
 flush()
 // Terrace coping, spaced stone posts and gilded ridgework on the red terrace.
 for(let s of [-1,1]){
  for(let i=0;i<36;i++){
   const x=-1052+i*2.52,z=-3630+s*36.3
   box(x,154.2,z,.26,1.34,.26,stone)
   box(x,155.51,z,.37,.18,.35,gold)
   if(i<35)for(let h of [154.63,155.25])box(x+1.26,h,z,2.52,.13,.18,stone)
  }
  for(let j=0;j<15;j++){
   const x=-1008+s*(2.9+j*.82)
   for(let k=0;k<8;k++){
    const t=k/8,point=t=>[x,-.09+166.95+7.56*(t*.46+t*t*.54),-3630+12.47*(1-t)]
    if(Math.abs(x+1008)<13.4-11.99*(t+.125))line(point(t),point(t+.125),.124,.22,gold,5)
   }
  }
 }
 for(let i=-5;i<=5;i++){
  const x=-1008+i*5.44,y=155.4,z=-3606
  box(x,y-.99,z,5.13,.27,6.76,0x944032,7)
  if(Math.abs(i)%2)for(let side of [-1,1]){
   const u=x+side*1.74
   ring(u,154.47,z,.19,1.7,wood);ring(u,156.15,z,.38,.48,0xda7c29)
   drum(u,156.63,z,.44,.05,.38,8,gold,5)
  }
 }
 flush()
 // Puning: canopy, stacked metal spires and rails under the five rooflines.
 for(const i of [-1,0,1])for(const k of [-1,1]){
  if(!i&&k===1)continue
  const x=502+21*i,z=-3910+(i?19*k:0),y=height(x,z)+(i?21.2:32.67),r=i?.69:1.09
  drum(x,y,z,r*1.45,r,1.04,12,bronze)
  for(let j=0;j<7;j++){
   const a=r*(1-j*.098)
   drum(x,y+1.03+j*.383,z,a,a*.71,.389,12,j%2?bronze:gold,5)
  }
  drum(x,y+3.66,z,r*.46,.046,1.85,10,gold,5)
  for(let b of [-1,1])for(let c of [-1,1]){
   let q=x+b*(i?4.44:11.98),v=z+c*(i?4.14:10.13)
   line([x,y+2.21,z],[q,y-(i?1.5:4.81),v],.061,.061,bronze)
  }
 }
 const y=height(502,-3910)
 for(let m=-4;m<=4;m++){
  const x=502+m*3.11
  for(let k=0;k<=12;k++){
   let a=k*PI/12,b=(k+1)*PI/12
   line([x+1.26*cos(a),y+5.21+1.26*sin(a),-3896.52],[x+1.26*cos(b),y+5.21+1.26*sin(b),-3896.52],.17,.155,gold)
  }
  for(let s of [-1,1])box(x+s*1.26,y+1,-3896.52,.157,4.23,.21,red)
  dia(x,y+6.98,-3896.52,.34,gold)
 }
 flush()
}
