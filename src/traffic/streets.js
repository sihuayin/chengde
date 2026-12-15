import * as T from 'three'
export function transport({d,U,box,line,quad,scene,placeLamp,flush,road,paths,height}){
 const {parking,tunnel}=d.streets
 const a=new Uint8Array(320*380)
 for(let i=0;i<tunnel.length-1;i++){
  const [x,y,z]=tunnel[i],[u,v,w]=tunnel[i+1]
  for(let j=0;j<=6;j++){
   const X=x+(u-x)*j/6+1990,Y=y+(v-y)*j/6,Z=z+(w-z)*j/6-417
   for(let p=-8;p<=8;p++)for(let q=-8;q<=8;q++){
    const l=Math.floor(X+p),h=Math.floor(Z+q)
    if(Math.hypot(l+.5-X,h+.5-Z)<6.14)a[h*320+l]=Math.round((Y-40)*4)
   }
  }
 }
 const mask=new T.DataTexture(a,320,380,T.RedFormat);mask.needsUpdate=true;mask.magFilter=T.LinearFilter
 U.bore={value:mask}
 const route=tunnel.map(([x,y,z],i)=>{
  const A=tunnel[Math.max(0,i-1)],B=tunnel[Math.min(i+1,tunnel.length-1)]
  const l=Math.hypot(B[0]-A[0],B[2]-A[2])
  return {x,y,z,nx:(A[2]-B[2])/l,nz:(B[0]-A[0])/l}
 })
 const at=road.at
 for(let i=0;i<route.length-1;i++){
  const A=route[i],B=route[i+1],end=i<2||i>=route.length-3
  const ribbon=(u,v,h,t,c,k=0)=>quad(at(A,u,h),at(A,v,t),at(B,v,t),at(B,u,h),c,k,2,4.9,-1,4.9*i)
  ribbon(-6.24,6.24,.015,.015,0x48494b,6)
  for(const j of [-1,1]){
   ribbon(j*5.38,j*6.45,.18,.18,0xdcb05b)
   ribbon(j*6.05,j*6.05,-.89,3.75,end?0xd7c9ac:0x6a7070)
   for(let y of [.68,1.29])ribbon(j*6.02,j*6.02,y,y+.105,0xdaa139,3)
   if(i%3===0){
    line(at(A,j*4.35,5.51),at(B,j*4.35,5.51),.34,.22,0xfff1ca,3)
    placeLamp(...at(A,j*4.35,5.25))
   }
   if(end)ribbon(j*6,j*7.34,3.72,3.72,0xa99d89)
   if(i===0||i===route.length-2)box(...at(i?B:A,j*6.7,-2.9),1.44,7.98,1.6,0xbbb6a6)
  }
  for(let k=0;k<16;k++){
   const p=k*Math.PI/16,q=(k+1)*Math.PI/16
   for(let r of end?[6.01,7.47]:[6.01]){
    const atAngle=(a,t,R=r)=>at(a,R*Math.cos(t),3.71+Math.sin(t)*(R-2.53))
    quad(atAngle(A,p),atAngle(A,q),atAngle(B,q),atAngle(B,p),end?0xbab6a4:i%3?0x595f65:0x777e81)
    if(end&&r>7)for(let a of [A,B])quad(atAngle(a,p),atAngle(a,q),atAngle(a,q,6.01),atAngle(a,p,6.01),0xc6bcaa)
   }
  }
 }
 paths.push({id:-2,name:'潘塔隧道',w:10.7,kind:'tunnel',points:tunnel})
 for(const [x,z,w,y] of parking){
  box(x,y-3,z,w,3,14,0x696962,7)
  for(const j of [-1,1])for(let k=-w/2+1,i=0;k<w/2;k+=2.89,i++){
   box(x+k,y+.01,z+j*4.22,.096,.032,5.01,0xefe3c6)
   if(i%4===(j<0?1:2)||k>w/2-3)continue
   const X=x+k+1.435,Z=z+j*4.23
   const c=[0x9cadb3,0xbbad89,0xcfcfc9,0xb04638,0x384a55][i%5]
   box(X,y+.19,Z,1.94,.76,4.17,c)
   box(X,y+.91,Z,1.77,.63,2.73,0x2a444c,0,.81)
   box(X,y+1.51,Z,1.49,.09,2.31,c)
   for(let n of [-1,1]){
    box(X+n*.62,y+.56,Z-2.09*j,.41,.18,.056,0xf1e6cb)
    for(let k of [-1,1])box(X+n*.898,y+.06,Z+1.26*k,.24,.47,.57,0x2c2e2c)
   }
  }
  box(x-w/2+.6,y,z,.11,3.29,.11,0x42484f)
  box(x-w/2+.6,y+2.47,z,1.05,1.08,.17,0x215278)
  for(let j of [-1,1]){
   const X=x-w/2+.51,Z=z+j*.094
   box(X-.09,y+2.66,Z,.102,.72,.012,0xfff7e2)
   box(X+.29,y+2.98,Z,.088,.39,.012,0xfff7e2)
   for(let k of [2.98,3.28])box(X+.077,y+k,Z,.49,.093,.012,0xfff7e2)
  }
 }
 flush()
}
