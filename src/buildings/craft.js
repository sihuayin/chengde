import {dressedFoundation,paintedBracket,paintedPost,stoneCoping} from '../core/surfaceKinds.js'
import {yanyuShore} from './yanyuBank.js'
import {gardenBoulder} from './gardenRocks.js'
// Curved tile courses and projecting rafters. The builder supplies the roof parametrization.
export function eaves(corner,w,c,box,line,quad,featured=false){
 const gilt=c===0xdfa641,glaze=gilt?0xf2c161:0x888575,n=Math.ceil(w/.46)
 for(const sign of [-1,1])for(let i=1;i<n;i++){
  const u=2*i/n-1,[x,y,z]=corner(u,sign,0)
  const top=r=>{let p=corner(u,sign,r);p[1]+=.083;return p}
  if(!featured)for(let k=0;k<4;k++)line(top(k*.25),top(k*.25+.25),.088,.1,glaze,5)
  // Glazed round end and central boss.
  const p=(j,r,d)=>[x+r*Math.cos(j*Math.PI/4),y-.088+r*Math.sin(j*Math.PI/4),z+sign*d]
  for(let k=0;k<8;k++)quad(p(k,.122,.198),p(k+1,.122,.198),p(k+1,.048,.215),p(k,.048,.215),glaze,5)
  box(x,y-.17,z+sign*.18,.12,.15,.11,gilt?0xb9742e:0x524838,paintedBracket)
  box(x,y-.443,z-sign*.305,.159,.163,.71,gilt?0xac4531:0x407a6a,paintedBracket)
  if(i%6===0){
   for(const b of [-1,1])line([x,y-1.05,z-sign*1.26],[x+b*.8,y-.46,z-sign*.65],.146,.196,0x9b572c,paintedBracket)
   box(x,y-.683,z-sign*.53,.26,.278,.63,0xcc9041,paintedBracket)
  }
 }
}
export function craft({box,line,quad,drum,height,water,roof,flush}){
 const {sin,cos,PI,hypot}=Math
 // The slight central incline follows the same graded mesh as the walking controller.
 for(let i=0;i<9;i++)box(-361,12.11,12.613+i*1.226,3.68,.793+i*.153,1.232,0xb8aa93,dressedFoundation)
 for(let i=0;i<47;i++)for(let j=-1;j<=1;j++){
  const v=12-i,u=-361+1.19*j,p=(x,z)=>[x,height(x,z)+.093,z]
  quad(p(u-.59,v),p(u+.59,v),p(u+.59,v-.987),p(u-.59,v-.987),[0xb9aa93,0xaa9e89,0xab9e8b][(i+j+1)%3],7)
 }
 flush()
 // Gilded temple terrace, perimeter galleries and cornice ornaments.
 const x=-1008,z=-3630,y=154.29
 for(const sign of [-1,1]){
  for(let i=-10;i<=10;i++){
   let X=x+4.34*i,Z=z+35*sign
   for(let k of [-1,1]){
    box(X,y,Z+k*1.64,.29,3.16,.31,0x8d3427)
    box(X,y+2.9,Z+k*1.68,.65,.38,.61,0x37635d)
    box(X,y+.39,Z+k*1.64,4.36,.2,.15,0xbb763f)
   }
   for(let k of [-1,1])line([X,y+3.19,Z+k*2.51],[X,y+4.32,Z],4.37,.36,0x8f5a30,5)
  }
  for(let j=-7;j<=7;j++){
   const X=x+sign*44.4,Z=z+4.35*j
   box(X,y-.08,Z,1.13,1.46,.54,0xf2d499)
   box(X,y+1.27,Z,1.3,.27,.74,0x9a4833)
   box(X,y+.72,Z,.42,.33,4.36,0x8d3d25)
  }
  for(let i=-9;i<=9;i++)box(x+i*4.62,y+4.22,z+sign*35,4.65,.31,.32,0xe3a54d,5)
 }
 flush()
 // Octagonal reliquaries and gilded corner spires either side of the main hall.
 for(const s of [-1,1])for(const t of [-1,1]){
  const X=502+31*s,Z=-3910+t*17,Y=height(X,Z)
  for(let i=0;i<4;i++)box(X,Y-1+i*.81,Z,7.24-i*.7,1.65,7.24-i*.7,0xd4c09c)
  drum(X,Y+3,Z,2.3,1.84,3.4,12,0xe4d4b4)
  drum(X,Y+6.4,Z,2.34,1.14,1.83,12,0xf1e1bc)
  for(let i=0;i<9;i++)drum(X,Y+8.23+i*.41,Z,1.34-i*.12,1.06-i*.12,.42,10,0xc48632,5)
  drum(X,Y+11.8,Z,.49,.051,1.19,10,0xffd577,5)
 }
 flush()
 // Scatter shore stones directly along the mapped lake rings without changing their shape.
 for(const polygon of water)for(const ring of polygon)for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[a,b]=ring[(i+1)%ring.length]
  if(z> -550||z< -970||x>49||x< -324)continue
  let len=hypot(a-x,b-z)
  let seed=(Math.round(x*31)^Math.round(z*73))>>>0
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let j=.25+random()*1.3;j<len;j+=1.45+random()*3.2){
   const offset=(random()-.5)*1.13
   let X=x+(a-x)*j/len+(b-z)/len*offset,Z=z+(b-z)*j/len-(a-x)/len*offset,Y=3.12-.00265*Z
   if(hypot(X+53,Z+761)<17||yanyuShore(X,Z))continue
   const w=1.25+random()*1.96,d=.93+random()*1.51,h=.64+random()*.72
   const local=Math.abs(X-53)<60&&Math.abs(Z+856)<65
   gardenBoulder(quad,X,Y-.41-random()*(local?.38:.24),Z,w,d,h,seed,random()>.5?0xaaa08a:0x958c78)
   if(random()>.68)gardenBoulder(quad,X+.34,Y-(local?.28:.14),Z+.42,w*.60,d*.69,h*.72,seed+47,0xb0a58d)
  }
 }
 flush()
 // Timber landing on the southern lake edge.
 for(let i=0;i<24;i++){
  const x=-80+i*.29
  box(x,6.24,-754,.283,.31,8.7,0x976544,paintedBracket)
  if(i%6===0)for(const z of [-757,-751])drum(x,3.6,z,.23,.21,3.03,7,0x5c3922,paintedPost)
 }
 for(const s of [-1,1]){
  for(let i=-1;i<=1;i++)box(-76.68+s*2.44,6.55,-753+i*2.26,.2,3.53,.21,0x783121,paintedPost)
  box(-76.68+s*2.44,9.88,-753,.51,.35,5.43,0x2c594f)
 }
 roof(-76.68,10.18,-753,7.23,6.59,2.38,0x465053)
 for(let i=0;i<6;i++){
  const z=-749.5+i*.46,tread=6.49-i*.16
  box(-76.66,5.2,z,4.6,tread-5.2,.48,0xa09a84,dressedFoundation)
  line([-78.97,tread+.014,z+.223],[-74.35,tread+.014,z+.223],.081,.071,0xb2a590,stoneCoping)
 }
 flush()
}
