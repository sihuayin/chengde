import {yingHall} from './yingSite.js'
import {yueGate} from './yueSite.js'

// Bespoke additions to twelve existing sites. Dimensions follow the local hall models.
export const studies=[
 ['德汇门',-112,-101,17,7.8,5,7.3],['安远庙',999,-2507,24,20,6,14.7],
 ['山庄中轴二进',-362,-92,31,13,7,0],['宫苑北院',-362,-282,31,13,7,0],
 ['月色江声',...yueGate,17.44,5.78,4.16,0],['莹心堂',...yingHall,21.7,9.34,4.62,0],
 ['西湖小榭',-228,-961,11,7.48,5,0],['北苑山亭',-529,-1274,12,8.16,5,0],
 ['湖西水院',-250,-563,16,12,5,.5],['永佑寺南殿',6,-1892,22,11,5,0],
 ['普宁寺前殿',502,-3770,19,10,5.77,0],['白台南殿',-1008,-3303,27,12,7,0]
]
export function craft136({line,quad,box,drum,height,flush}){
 for(let [i,[name,x,z,w,l,h,base]] of studies.entries()){
  if(name==='安远庙'||name==='德汇门'||name==='月色江声'||name==='莹心堂')continue
  const y=height(x,z)+base,v=z+l*.5,step=w/Math.ceil(w/3),n=Math.ceil(w/3)
  const tile=[0x4c584f,0x245c63,0x5c5a4a,0x575148,0x395654,0x37645c,0x486254,0x4a5655,0x54625d,0x445554,0x426366,0xbc7c25][i]
  const gold=i===1||i>8?0xffbf51:0xd8ae70
  const p=(t,a,b)=>[x+t,y+a,v+b]
  for(let j=0;j<n;j++){
   const u=step*(j+.5)-w/2
   const point=(a,b,c=.61)=>p(u+a,b+h,c)
   // Hand-built lozenges, interlocking rafter tails and a shadow board.
   box(x+u,y+h-1.13,v+.54,step*.79,.67,.12,tile)
   for(let s of [-1,1]){
    for(let t of [-1,1])quad(point(0,-.81+s*.25),point(t*step*.26,-.81),point(t*step*.21,-.81),point(0,-.81+s*.17),gold)
    line(point(s*.26,-.57,.32),point(s*.61,-.17,1.56),.115,.145,tile)
    box(x+u+s*.61,y+h-.26,v+1.56,.16,.13,.14,gold)
   }
   if(i%3===0||i===1){
    for(let s of [-1,1])line(p(u+s*.75,1.91,-.6),p(u-s*.75,3.69,-.6),.063,.075,0xc68548)
   }
   for(let t=0;t<5;t++){
    const a=u+step*(t-2)/5,b=Math.pow(2*a/w,6)
    line(p(a,h+1.18,0),p(a,h+.35+.42*b,1.97),.16,.13,tile,5)
   }
  }
  for(let side of [-1,1]){
   const q=t=>p(side*(w/2-1.8+3.31*t),h+.35+.88*t*t,1.9+.51*t)
   for(let k=0;k<7;k++)line(q(k/7),q((k+1)/7),.28,.22,tile,5)
   const [a,b,c]=q(.93)
   drum(a,b,c,.17,.093,.39,8,gold,5)
   if(i===0||i===1||i>8){
    const X=x+side*w*.43,Z=v+1.28
    drum(X,y+.62,Z,.44,.33,.37,8,0xc2b9a9)
    drum(X,y+.99,Z,.22,.19,1.18,8,0xdad1bf)
    drum(X,y+2.17,Z,.36,.11,.42,8,0xeadccb)
    for(let k=0;k<4;k++)drum(X,y+1.31+k*.19,Z,.25,.25,.06,8,0xa59d89)
   }
  }
  flush()
 }
}
