// Interpretive studies, separate batches for each site so the other two can be culled.
export function ornaments({box,line,drum,height,flush,putuoModel}){
 const copper=0x516853,gold=0xe8b85c,wood=0x3e3128,stone=0xd8ccb6
 const ring=(x,y,z,r,h,c)=>drum(x,y,z,r,r,h,12,c)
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
 if(!putuoModel){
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
 }
 flush()
}
