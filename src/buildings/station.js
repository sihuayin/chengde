// Procedural station and platforms anchored at the mapped rail terminus
import * as T from 'three'
import {architecturalLight,stationGlass} from '../core/surfaceKinds.js'
// Original Chengde station. Platform orientation follows mapped rail centerlines.
export function oldStation({box,line,quad,height,scene,placeLamp}){
 const h=height(694,1753)+.92
 const at=(u,v,y)=>[695+u*.861-v*.508,h+y,1755+u*.508+v*.861]
 const beam=(u,v,z,y,w,H,c,k=0)=>line(at(u,z,y),at(v,z,y),w,H,c,k)
 for(let j=-8;j<=8;j++){
  const u=j*4.5
  beam(u-2,u+2,-23.92,4.87,1.64,.19,j%2?0xe6ded4:0xbf5340)
  beam(u-1.6,u+1.6,-23.95,4.64,.58,.1,0xffd796,3)
 }
 beam(-90,90,-13,.08,65,3.2,0xbfb9ac,7)
 for(let i of [-1,0,1]){
  const X=i*49,W=i?23:26,H=i?11:17
  beam(X-W,X+W,-3,H,24,H,0xd3bda5)
  beam(X-W-2,X+W+2,-3,H+.52,28,1.05,0xab6a54)
  beam(X-W-1.8,X+W+1.8,-17,H-.18,.47,.48,0x7b493e)
  beam(X-W,X+W,-15.74,H-1.44,.69,.67,0xd9cdb9)
  for(let j=-3;j<=3;j++){
   const u=X+j*6.3
   beam(u-2.75,u+2.75,-15.12,H-1.62,.57,H-2.35,0x304554)
   for(let k=0;k<3;k++){
    const a=u-2.65+k*1.78,b=a+1.70
    quad(at(a,-15.45,1),at(b,-15.45,1),at(b,-15.45,H-1.75),at(a,-15.45,H-1.75),0x668088,stationGlass)
   }
   for(let k=0;k<4;k++)beam(X+j*6.3-2.76,X+j*6.3+2.76,-15.57,2.85+k*(H-4)/4,.22,.16,0xeee3d4)
   box(...at(X+j*6.3,-15.72,.2),.36,H,.37,0xdbcdbd)
  }
 }
 beam(-31,31,-18,5.26,14,.94,0xa87d6a)
 for(let i=-5;i<=5;i++){
  box(...at(i*5.9,-23,.14),.62,4.78,.67,0xd9c2aa)
  placeLamp(...at(i*5.9,-23.5,4.59))
  beam(i*5.9-1.58,i*5.9+1.58,-22.89,4.76,.30,.12,0xc89860,architecturalLight)
 }
 for(let [j,title] of [[1,'承'],[-1,'德']]){
  const cv=document.createElement('canvas');cv.width=cv.height=128
  const ctx=cv.getContext('2d');ctx.fillStyle='#c52a1a';ctx.font='bold 110px "Songti SC",serif';ctx.fillText(title,7,104)
  const m=new T.Mesh(new T.PlaneGeometry(5.8,5.8),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),side:T.DoubleSide,alphaTest:.48}))
  m.position.set(...at(j*5,-14,20));m.rotation.y=Math.PI-.533;scene.add(m)
 }
 for(let v of [23,41]){
  beam(-138,138,v,1.09,9,2.1,0xb7b19f)
  beam(-138,138,v,6.1,10,.52,0xd6d5cd)
  for(let j=-12;j<=12;j++)box(...at(j*11,v,1),.57,5,.57,0xa29c8a)
 }
 const y=height(-713,635)+1.2
 box(-713,y-4,635,39,4,43,0xd4c2a3,7)
 for(let j=0;j<4;j++)box(-713,y+j*.42,635,13-j*1.4,.44,13-j*1.4,0x989086)
 for(let j=0;j<18;j++){
  const a=j*Math.PI/9
  box(-713+Math.cos(a)*15,y,635+Math.sin(a)*15,1.35,.63,1.43,0xc1a792)
  placeLamp(-713+Math.cos(a)*15,y+.7,635+Math.sin(a)*15)
 }
 for(let j=0;j<12;j++){
  let a=j*Math.PI/6,r=4.75,k=j%3
  const p=(u,v)=>[-713+Math.cos(u)*v,y+1.48+11*(1-v/5)+k,635+Math.sin(u)*v]
  quad(p(a,r),p(a+.33,r),p(a+1.42,.6),p(a+1.08,.6),0x9a4531)
 }
}

export function terminal({box,line,quad,height,scene,plant}){
 const O=[1578,10785],y=height(...O)+.22
 const at=(u,h,v)=>[O[0]+u*.798-v*.603,y+h,O[1]+u*.603+v*.798]
 function beam(a,b,h,z,w,d,c,k=0){line(at(a,h,z),at(b,h,z),w,d,c,k)}
 beam(-122,122,1.2,-47,142,4,0xc7c0b2,7)
 for(let j=-2;j<=2;j++)beam(-98,98,1.32,-61+j*9,.29,.11,0xb2a68b)
 // Landscaped arrival forecourt, drop-off canopies and curbs
 for(let sign of [-1,1]){
  for(let i=0;i<4;i++){
   const u=sign*(43+19.5*i)
   beam(u-8,u+8,1.97,-79,33,.84,0x817e6d)
   beam(u-7.55,u+7.55,2.17,-79,32,.51,0x617640)
   for(let j=0;j<4;j++){
    const [x,h,z]=at(u,2,-91+8.2*j)
    plant(x,h,z,7.7+1.3*Math.sin(u+j*1.74))
    for(const side of [-1,1])plant(x+side*3.5,h,z+side*2.66,3.4+.68*Math.sin(u+side*j))
    if(j===1||j===3){
     beam(u-6.6,u-2.8,2.67,-91+8.2*j,1.21,.53,0x906441)
     beam(u+2.8,u+6.6,2.67,-91+8.2*j,1.21,.53,0x906441)
    }
   }
  }
  for(let j=0;j<8;j++){
   const u=sign*(15+j*14)
   box(...at(u,1.2,-54),.23,7.47,.23,0x495863)
   box(...at(u,8.6,-54),1.73,.2,.46,0xffeba6,3)
  }
  for(let j=0;j<4;j++)beam(sign*41,sign*116,1.29,-101-j*3,1.12,.1,0xe1dcc4)
 }
 for(let j=-4;j<=4;j++){
  const u=j*6
  beam(u-.23,u+.23,1.36,-89,72,.1,0x9e9f94)
 }
 for(let j=0;j<5;j++)beam(-123,123,1.29,-124+j*1.5,.87,.09,0xe3e2d6)
 for(let i=-5;i<6;i++){
  const x=i*14
  let h=19.5+6*Math.pow(Math.cos(i/5.6*1.57),2)
  beam(x-7,x+7,h,0,60,h-1,0x587786)
  for(let bay=-3;bay<4;bay++){
   const a=x+bay*2-1,b=a+2
   for(let row=0;row<4;row++){
    const bottom=6.68+row*(h-6.68)/4,top=6.68+(row+1)*(h-6.68)/4
    quad(at(a,bottom,-30.12),at(b,bottom,-30.12),at(b,top,-30.12),at(a,top,-30.12),0x7a949e,stationGlass)
   }
  }
  for(let j=-3;j<=3;j++){
   let X=x+j*2
   beam(X-.061,X+.061,h,-30.27,.49,h-1,0xc9d0ce)
  }
  for(let k=1;k<=4;k++)beam(x-7,x+7,k*4,-30.35,.62,.22,0xe3ded3)
  for(let k=0;k<2;k++){
   const u=x-7+k*7
   const h0=20+7*Math.pow(Math.cos(u/80*1.57),2),h1=20+7*Math.pow(Math.cos((u+7)/80*1.57),2)
   for(let j=0;j<5;j++){
    let a=u+1.4*j
    line(at(a,h0+(h1-h0)*j/5+.1,-39),at(a,h0+(h1-h0)*j/5+.1,39),.13,.19,0x848b8a)
   }
   line(at(u,h0,0),at(u+7,h1,0),79,1.82,0xe0e1d6)
   line(at(u,h0-1,-39.53),at(u+7,h1-1,-39.53),.32,.61,0x5c747c)
   line(at(u,h0-.78,-39.54),at(u+7,h1-.78,-39.54),.19,.12,0xc4ced0)
   line(at(u,h0-1.52,-39.54),at(u+7,h1-1.52,-39.54),.20,.10,0xc5a176,architecturalLight)
  }
  for(let t of [-6.6,6.6])box(...at(x+t,1.32,-35),.94,h-2,.94,0xd8dcda)
 }
 for(let i=-12;i<=12;i++){
  const u=i*5.9,h=17.8+6.5*Math.cos(u/77*1.57)**2
  for(let k of [0,1,2]){
   const a=7+k*(h-7)/3,b=a+(h-7)/3
   line(at(u-2.9,a,-30.97),at(u+2.9,b,-30.97),.102,.167,0x96a8af)
  }
  beam(u-2.91,u+2.92,6.87,-31.1,1.22,.27,0x415461)
  if(i%2===0)beam(u-2.73,u+2.73,6.53,-31.44,.37,.09,0xfce6b3,3)
 }
 for(let s of [-1,1])for(let j=0;j<8;j++){
  let u=s*(7+3*j)
  beam(u-.95,u+.95,1.46,-57,5,.27,0xd9cfc3,7)
  beam(u-.75,u+.75,1.56,-57,4.38,.12,0xb69d78)
 }
 beam(-36,36,6.51,-39,18,1.2,0xb9c8cf)
 // Modular steel trusses and recessed lighting over the arrival doors.
 for(let j=-4;j<=4;j++){
  const u=j*8
  for(let k=0;k<4;k++){
   line(at(u,4.93,-47+k*4),at(u,5.9,-45+k*4),.18,.19,0x768a90)
   line(at(u,5.9,-45+k*4),at(u,4.93,-43+k*4),.18,.19,0x768a90)
  }
  line(at(u,4.93,-47),at(u,4.93,-31),.32,.2,0x3e5a61)
  if(j===4)continue
  beam(u+.34,u+7.66,5.14,-46,.21,.14,0xe7bc82,architecturalLight)
  beam(u+.24,u+7.76,4.82,-46.94,.13,.105,0xcf9c64,architecturalLight)
  quad(at(u+.27,1.48,-31.6),at(u+7.73,1.48,-31.6),at(u+7.73,4.03,-31.6),at(u+.27,4.03,-31.6),0x637f86,stationGlass)
  for(let k=1;k<5;k++)beam(u+1.54*k-.065,u+1.54*k+.065,4.04,-31.69,.19,2.66,0x60737a)
  beam(u+.13,u+7.87,4.32,-30.89,1,3.02,0x294452,8)
 }
 for(let i of [-1,1]){
  const x=i*39
  for(let j=0;j<4;j++){
   const z=-67-3*j
   line(at(x-1,1.45,z),at(x+1,1.45,z),.28,.1,0xe3c491)
  }
 }
 for(let i of [-1,0,1]){
  const cv=document.createElement('canvas');cv.width=cv.height=256
  const c=cv.getContext('2d');c.font='bold 222px "Songti SC",serif';c.fillStyle='#b52817';c.textBaseline='middle';c.textAlign='center';c.fillText('承德南'[1-i],128,129)
  const m=new T.Mesh(new T.PlaneGeometry(7.3,7.4),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),alphaTest:.44,side:T.FrontSide}))
  m.position.set(...at(i*10,30,-37));m.rotation.y=Math.PI-.648;scene.add(m)
  const reverse=m.clone();reverse.position.set(...at(-i*10,30,37));reverse.rotation.y=-.648;scene.add(reverse)
 }
 // Ballast beds, rails and platform markings
 for(const off of [-70,-33,-24,24,33,70]){
  const q=(u,h,v)=>[1521+u-(off+v)*.32,y+h,10844+u*.338+(off+v)*.947]
  line(q(-297,.35,0),q(297,.35,0),5.7,.6,0x6a6359)
  if(Math.abs(off)===33){
   for(let u=-250;u<250;u+=25){
    box(...q(u,.3,3.61),.16,7.23,.16,0x414648)
    line(q(u,7.47,3.63),q(u,6.93,-.4),.19,.137,0x565859)
    line(q(u,6.87,0),q(u+25,6.87,0),.064,.064,0x31343c)
    line(q(u,.66,3),q(u+23,.66,3),.25,.12,0xeec451)
   }
  }
  if(off===70){
   line(q(-296,.28,0),q(296,.28,0),10.4,4.8,0x666460)
   for(let j=-295;j<296;j+=1.15)line(q(j,.43,-1.32),q(j,.43,1.32),.23,.13,0x968d80)
   for(let j=-288;j<=288;j+=32){
    box(...q(j,.28,-4.1),.26,8.35,.26,0x51595c)
    line(q(j,7.32,-4.22),q(j,7.32,.52),.14,.13,0x414b54)
    line(q(j,8.38,-4.13),q(j,7.32,-.4),.11,.11,0x505657)
   }
   line(q(-288,7.17,0),q(288,7.17,0),.052,.052,0x313f46)
  }
  for(let side of [-1,1])line(q(-296,.52,side*.82),q(296,.52,side*.82),.21,.18,0xc3bdaf)
 }
 for(let i of [-1,1]){
  let x=1521-i*18,z=10844+i*51
  line([x-193,y+9,z-65],[x+193,y+9,z+65],15,.83,0xbcc6cd)
  line([x-193,y+1,z-65],[x+193,y+1,z+65],15,3,0xafa997)
  for(const v of [-6,6])line([x-193-v*.32,y+1.08,z-65+v*.947],[x+193-v*.32,y+1.08,z+65+v*.947],.37,.09,0xedcd7b)
  for(let j=-176;j<=176;j+=16)box(x+j,y,z+j*.338,.61,9,.66,0xd4d2c7)
 }
}
