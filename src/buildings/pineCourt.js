import {courtBrick,courtSoil} from '../core/surfaceKinds.js'

// The trees frame the central approach at uneven intervals, as in the south elevation.
export const courtPines=[
 [-374.9,-38.4,16.8,0],[-349.3,-39.6,16.1,2],[-370.3,-34.7,14.9,1],[-357.2,-35.6,17.4,0],
 [-380.3,-31.4,16.1,1],[-351.8,-29.8,19.2,0],[-368.7,-27.2,18.6,2],[-346.3,-25.9,14.9,1],
 [-375.1,-22.9,19.3,2],[-354.0,-22.2,19.9,1],[-342.9,-30.6,12.8,0]
]

export function pineCourt({height,quad,flush}){
 const colors=[0x97968e,0x9a988f,0x9e9b92,0x92938d,0xa19b90,0x9c998f]
 const backing=0x8a8171,dirt=0x746554,left=-381,right=-343,front=-44.25,back=-13.25
 let seed=21459
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const at=(x,z,depth)=>[x,height(x,z)+depth,z]
 for(let z=front;z<back;z++){
  const next=Math.min(z+1,back)
  quad(at(left,z,.160),at(right,z,.160),at(right,next,.160),at(left,next,.160),backing,courtSoil)
 }
 let row=0,z=front
 while(z<back-.14){
  const next=Math.min(back,z+.41+.14*rand())
  let x=left+(row++%2)*.23
  while(x<right-.22){
   const end=Math.min(right,x+.59+.30*rand())
   const a=(x+end)/2,b=(z+next)/2
   const walked=Math.max(0,1-Math.abs(a+362+.55*Math.sin(b*.2))/3.4)
   const base=.216+.033*(rand()-.5)*(1-.68*walked)-.021*walked
   const root=courtPines.some(([u,v,h])=>Math.hypot(a-u,(b-v)*1.17)<.037*h+.20+.11*Math.sin(a*5+b*3))
   if(!root){
    const gap=.006+rand()*(.015-.008*walked)
    const a0=x+gap,a1=end-gap
    const A=at(a0+.02*rand(),z+gap,base),B=at(a1,z+gap,base-.028*rand())
    const C=at(a1-.02*rand(),next-gap,base+.028*rand()),D=at(a0,next-gap,base-.025*rand())
    const color=colors[Math.floor(rand()*colors.length)]
    quad(A,B,C,D,color,courtBrick)
    const edge=point=>[point[0],point[1]-.048,point[2]]
    if(Math.abs(a+362)<11){
     quad(edge(D),D,C,edge(C),0x898276,courtBrick)
     quad(edge(A),A,D,edge(D),0x8c8277,courtBrick)
    }
   }
   x=end
  }
  z=next
 }
 for(const [x,z,h] of courtPines){
  // The original holes stay, with ochre earth and leaf litter above the joint bed.
  const rootRadius=.037*h+.08
  const skin=(r,a,offset)=>at(x+Math.cos(a)*r,z+Math.sin(a)*r*.855,offset)
  for(let i=0;i<20;i++){
   const a=i*Math.PI/10,b=(i+1)*Math.PI/10
   const radius=t=>rootRadius*(1+.17*Math.cos(t*3+x)+.09*Math.sin(t*7+z))
   quad(at(x,z,.183),skin(radius(a),a,.164),skin(radius(b),b,.164),at(x,z,.183),dirt,courtSoil)
  }
  for(let i=0;i<19;i++){
   const angle=i*2.4,t=.18+.62*rand()
   const X=x+t*Math.cos(angle),Z=z+t*Math.sin(angle)*.9
   const f=.046+.06*rand()
   quad(at(X-f,Z,.182),at(X,Z-f,.182),at(X+f,Z,.182),at(X,Z+f,.182),
    [0x82734d,0x807b51,0x6d683f][i%3],courtSoil)
  }
 }
 flush()
}
