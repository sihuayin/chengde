// Interpretive studies, separate batches for each site so the other two can be culled.
export function ornaments({box,line,quad,drum,height,flush,placeLamp}){
 const copper=0x516853,bronze=0xae8145,gold=0xe8b85c,red=0x574438,wood=0x3e3128,stone=0xd8ccb6
 const {cos,sin,PI}=Math
 const ring=(x,y,z,r,h,c)=>drum(x,y,z,r,r,h,12,c)
 const dia=(x,y,z,r,c)=>{
  for(let a of [-1,1])for(let b of [-1,1])line([x+r*a,y,z],[x,y+b*r,z],.046,.052,c)
 }
 for(const s of [-1,1]){
  const x=-362+s*3.94,z=-40.87,y=height(x,z)+.199
  for(let j=0;j<3;j++)box(x,y+.104*j,z,1.24-.109*j,.109,1.24-.109*j,stone)
  for(const a of [-1,1])for(const b of [-1,1])drum(x+.204*a,y+.311,z+.204*b,.047,.078,.364,9,copper)
  const profile=[[.65,.244],[.72,.394],[.82,.43],[1.06,.391],[1.11,.447],[1.16,.456],[1.21,.335],[1.36,.21],[1.41,.468],[1.53,.274],[1.59,.113],[1.72,.049]]
  for(let i=1;i<profile.length;i++){
   const [h,r]=profile[i-1],[H,R]=profile[i]
   drum(x,y+h,z,r,R,H-h,22,i===5||i===11?0x857051:0x4c5a51)
  }
  for(const a of [-1,1]){
   box(x+a*.497,y+.926,z,.049,.355,.074,0x605c43)
   for(const h of [.926,1.25])box(x+a*.441,y+h,z,.162,.047,.075,0x736248)
  }
  for(const k of [.852,1.01])ring(x,y+k,z,.434-(k-.852)*.19,.028,0x756445)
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
