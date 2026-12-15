// Street-level furnishings. Specimen retail displays and names are fictional.
import * as T from 'three'
export function publicSpace({scene,road,paths,box,line,quad,flush,placeLamp,height}){
 const pos=(s,u,h)=>{const p=road.loc(s,u,h);return [p.x,p.y,p.z]}
 const span=(s,l,u,h,w,d,c,k=0)=>line(pos(s-l*.5,u,h),pos(s+l*.5,u,h),w,d,c,k)
 // Cast iron covers, storm drains and dotted tactile tiles along the principal high street.
 for(const [from,to] of [[11470,11800],[12020,13195],[13244,13435],[13528,14440]]){
  for(let s=from;s<to;s+=36){
   let h=road.loc(s)
   const p=(r,j,dh)=>pos(s+r*Math.sin(j*Math.PI/8),2.88+r*Math.cos(j*Math.PI/8),dh)
   for(let j=0;j<16;j++){
    quad(p(.36,j,.023),p(.36,j+1,.023),p(.287,j+1,.023),p(.287,j,.023),0x737373)
    quad(p(.289,j,.022),p(.289,j+1,.022),p(0,0,.022),p(0,0,.022),0x3c4242)
   }
   for(let j=-2;j<=2;j++)span(s,.47,2.88+.068*j,.03,.022,.01,0x76726a)
   for(let side of [-1,1]){
    span(s,.79,side*7.116,.032,.29,.04,0x363638)
    for(let k=-4;k<=4;k++)span(s+.081*k,.028,side*7.116,.049,.278,.028,0x86827b)
    if(s>13244&&s<13432)continue
    if(road.ports?.some(r=>Math.abs(r[2]-s)<10))continue
    for(let n=-1;n<=1;n++)span(s,6,side*(8.22+n*.085),.188,.037,.024,0xe6c46c)
    for(let j=0;j<3;j++)for(let k=0;k<3;k++)box(...pos(s+3.16+j*.107,side*(8.11+k*.109),.171),.053,.024,.052,0xf7cf68)
   }
  }
 }
 flush()
 for(const sign of [-1,1]){
  const x=z=>-772.08+(z-590)*.0123+sign*8.817
  for(let z=493;z<705;z+=4){
   if(Math.abs(z-584)<8)continue
   for(let k=-1;k<=1;k++)line([x(z)+k*.095,15.134,z],[x(z+4)+k*.095,15.134,z+3.95],.032,.015,0xf1c460)
   if((z-493)%32===0){
    const X=x(z)-.78*sign
    box(X,15.092,z,.58,.94,1.06,0x37534c)
    box(X,15.98,z,.66,.13,1.15,0x78674e)
    for(let k of [-1,1]){
     box(X-.3*sign,15.73,z+.256*k,.043,.139,.38,0x222c2b)
     box(X-.31*sign,15.38,z+.256*k,.043,.21,.27,k>0?0x5481ad:0x72956f)
    }
   }
  }
 }
 // Small public stops with slatted seats and glazed screens.
 for(const [j,[,s]] of road.stops.entries()){
  if(j===5||j===0)continue
  const u=s-67
  for(let a of [-1,1]){
   const off=a*9.32
   span(u,7.9,off,3.28,2.47,.175,0x254d4a)
   span(u,7.6,off+a*.99,2.94,.093,2.39,0x618587,8)
   span(u,7.76,off-a*1.12,3.14,.092,.077,0xffe8b6,3)
   for(let k=-2;k<=2;k++)box(...pos(u+k*1.84,off+a*.98,.147),.13,3.11,.13,0x263c3d)
   for(let k=-1;k<=1;k++)span(u,4.5,off+k*.212,.68,.186,.123,0xa7714c)
   for(let q of [-1,1])span(u+q*1.92,.14,off,.61,.55,.51,0x41484a)
   placeLamp(...pos(u,off,2.94))
  }
  flush()
 }
 // Narrow lots along the three shopping lanes.
 for(const id of [917,973,1034]){
  const {points,w}=paths.find(p=>p.id===id)
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz)
   if(d<.34)continue
   const q=(r,o,h)=>[r[0]+dz/d*o,r[1]+h,r[2]-dx/d*o]
   for(const side of [-1,1]){
    const offset=side*(w/2+.68)
    line(q(a,offset,.128),q(b,offset,.128),1.35,1.84,0xbeb59f,7)
    line(q(a,offset-.62*side,.16),q(b,offset-.62*side,.16),.145,.4,0xe7d7bf)
    if(i%4===2){
     const o=offset+1.32*side
     box(...q(a,o,-.8),.14,5.89,.14,0x3a4848)
     line(q(a,o,5.09),q(a,offset,5.31),.16,.13,0x404c4b)
     box(...q(a,offset,5.14),.48,.18,.56,0xffe5af,3)
     placeLamp(...q(a,offset,5.1))
    }
   }
  }
  flush()
 }
 // Cable spans are confined to a single valley street.
 const verge=paths.find(p=>p.id===973).points
 let prev
 for(let j=1;j<verge.length-1;j+=5){
  let [x,y,z]=verge[j];let post=[x,y+6.8,z-5.5]
  box(x,y-1,z-5.5,.18,8.12,.18,0x706b62);box(x,y+6.64,z-5.5,.116,.14,1.29,0x505450)
  if(prev)for(let offset of [-.42,.42]){
   const q=t=>[prev[0]+t*(x-prev[0]),prev[1]+t*(post[1]-prev[1])-1.69*t*(1-t),prev[2]+t*(post[2]-prev[2])+offset]
   for(let n=0;n<8;n++)line(q(n/8),q((n+1)/8),.027,.028,0x232b2c)
  }
  prev=post
 }
 flush()
}
