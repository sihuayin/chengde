import {gardenBridge,lakeFootbridges} from './gardenBridge.js'
import {yanyuBank} from './yanyuBank.js'
import {yanyuTower} from './yanyuTower.js'
import {jinshanRocks} from './gardenRocks.js'
import {jinshanTower} from './jinshanTower.js'
import {nanmuHall} from './nanmuHall.js'
import {palaceDetails} from './localCraft.js'
import {verandas} from './verandas.js'
// Simplified architectural studies. Units are local metres.
import {lakeside} from './lakeside.js'
import {details} from './details.js'
import {ornaments} from './ornament.js'
import {eaves,craft} from './craft.js'
import {courts} from './ornamentalCourts.js'
import * as T from 'three'
import {craft136} from './architecture.js'
import {roofTile,historicTile,architecturalLight,limewash,cutStone,nanmu,beamX,paintedPost,paintedBracket,dressedFoundation,stoneCoping} from '../core/surfaceKinds.js'
import {landmarkFinish} from './landmarkFinish.js'
import {resortFinish} from './resortFinish.js'
import {lizhengMasonry,gateGallery} from './resortMasonry.js'
export function monuments({box,line,quad,surface,height,rand,placeLamp,scene,flush,water,plant,rockAsset}){
 const {sin,cos,PI,max,min}=Math
 const gold=0xdfa641,ochre=0xc2822d,red=0xa4412e,deep=0x773126,white=0xefdfbd,tile=0x465053,dark=0x352a27,jade=0x28665b
 function roundEave(x,y,z,outer,inner,rise){
  const sides=48,rows=7,tiles=Math.round(outer*2*PI/.46)
  const course=Math.hypot(rise,outer-inner)/(.41*rows),around=tiles/sides
  const pt=(i,t)=>{
   const a=i*2*PI/sides,r=outer+(inner-outer)*t
   return [x+r*sin(a),y+rise*(.32*t+.68*t*t),z+r*cos(a)]
  }
  for(let i=0;i<sides;i++){
   for(let j=0;j<rows;j++){
    quad(pt(i,j/rows),pt(i+1,j/rows),pt(i+1,(j+1)/rows),pt(i,(j+1)/rows),
     0xc89536,roofTile,around,course,i*around,j*course)
   }
   if(i%2===0)line(pt(i,0),pt(i+2,0),.31,.31,0xab7734)
   const [a,b,c]=pt(i+.5,0)
   drum(a,b-.31,c,.109,.119,.22,6,0xbc8a3f,5)
  }
 }
 function drum(x,y,z,a,b,h,sides,c,k=0,phase=0){
  const ring=(r,H)=>Array.from({length:sides},(_,i)=>[x+r*sin(i*2*PI/sides+phase),H,z+r*cos(i*2*PI/sides+phase)])
  const lo=ring(a,y),hi=ring(b,y+h)
  for(let i=0;i<sides;i++){let j=(i+1)%sides;quad(lo[i],lo[j],hi[j],hi[i],c,k)}
  if(b>.01)surface([hi.map(p=>[p[0],p[2]])],y+h,c,k)
 }
 function roof(x,y,z,w,l,h,c){
  const glazed=c===gold
  const lakeStudy=x> -285&&x<95&&z> -970&&z< -710
  const featured=lakeStudy||(x===-362&&z>=-282&&z<=-54)||
   [-7,-101,-793,-856,-799.2,-3630,-3245,-3303,-3441,-3866].includes(z)||
   x>=480&&x<=524&&z>=-3930&&z<=-3890
  const corner=(u,v,f)=>[x+u*(w*.5-f*min(w*.47,l*.48)),y+h*(f*.46+f*f*.54+.21*(1-f)**2*(u*v)**4),z+v*l*(.5-f*(featured?.5:.493))]
  const color=featured?(glazed?0xc89536:z===-54||z===-7?0x66665c:z===-856?0x515e51:lakeStudy?0x697168:0x485958):c
  const material=!glazed&&(lakeStudy||[-7,-793,-856].includes(z))?historicTile:roofTile
  const across=featured?12:8,rows=featured?8:4
  for(let face=0;face<4;face++){
   const pt=(a,f)=>face===0?corner(a,1,f):face===1?corner(1,-a,f):face===2?corner(-a,-1,f):corner(-1,a,f)
   // Continuous tile coordinates measured along each roof face. The hip trims the outer courses.
   const side=face%2,run=side?min(w*.47,l*.48):l*.5
   const courses=Math.hypot(run,h)/.41
   const tile=(p,f)=>[(p[side?2:0]-(side?z:x))/.46,f*courses]
   for(let j=0;j<across;j++){
    const a=j*2/across-1,b=(j+1)*2/across-1
    for(let i=0;i<rows;i++){
     const u=i/rows,v=(i+1)/rows
     const A=pt(a,u),B=pt(b,u),C=pt(b,v),D=pt(a,v)
     if(featured){
      quad(A,B,C,D,color,material,0,0,0,0,[tile(A,u),tile(B,u),tile(C,v),tile(D,v)])
     }else quad(A,B,C,D,color,5)
    }
    line(pt(a,0),pt(b,0),.27,.37,glazed?ochre:dark)
   }
   for(let i=0;i<rows;i++)line(pt(1,i/rows),pt(1,(i+1)/rows),featured?.34:.28,.28,glazed?0xe8b653:0x767d70,5)
   const [u,v,r]=pt(1,0)
   drum(u,v,r,.16,.083,.47,5,glazed?gold:0x998563,5)
  }
  const detailedEaves=(z===-54||z===-7||z===-3630||z===-3910||z===-793)&&w>22
  if(detailedEaves)eaves(corner,w,c,box,line,quad,featured)
  if(w>=15&&(!featured||!detailedEaves)||z===-856){
   // End caps stand proud of the eave and cast small shadows over the fascia.
   for(const side of [-1,1]){
    const n=Math.ceil(w/.47)
    for(let i=0;i<=n;i++){
     const u=i*2/n-1,[X,Y,Z]=corner(u,side,0)
     const col=glazed?0xd5a44e:0x6b7874
     if(!featured)line([X,Y+.088,Z+side*.088],corner(u,side,.22),.108,.14,col,5)
     box(X,Y-.19,Z+.06*side,.19,.19,.25,col,5,.75)
    }
   }
  }
  line(corner(-1,0,1),corner(1,0,1),.48,.46,c==gold?0xffd370:0x646d68,5)
  // Curved hip-ridge crest, upturned end pieces and ceramic ridge caps.
  if(w>l*1.3)for(let sign of [-1,1]){
   const [X,H,Z]=corner(sign,0,1)
   box(X,H,Z,.48,.71,.66,c==gold?gold:tile,5,.63)
   drum(X+sign*.12,H+.6,Z,.23,.09,.64,6,c==gold?gold:0x6a6957,5)
   for(let k of [-1,1])for(let j=1;j<=4;j++){
    const [u,v,q]=corner(sign,k,j*.058)
    drum(u,v,q,.116,.068,.44,6,c==gold?gold:0x837658,5)
    drum(u,v+.33,q,.125,.04,.17,5,ochre,5)
   }
  }
  if(w<l*1.3&&z!==-856)drum(x,y+h,z,.57,.18,1.5,8,gold,5)
 }
 function hall(x,y,z,w,l,h,c=tile){
  const unpainted=z===-54,gatehouse=z===-7,jinshan=z===-856
  const lakeStudy=x> -285&&x<95&&z> -970&&z< -710
  const frames=unpainted?0x514333:lakeStudy?0x8d4338:0xa73123,brackets=unpainted?0x554635:lakeStudy?0x385f55:0x28695c
  const trim=unpainted?0x675746:lakeStudy?0x9b835c:0xad8356
  const inset=unpainted?0x322f29:0x3d332c
  box(x,y-(z===-7?0:4),z,w+2,z===-7?.9:4.9,l+2,0xb8ae99,dressedFoundation)
  box(x,y+.9,z,w-2,h-.9,l-2,unpainted?0x4a3e34:lakeStudy?0x8b4537:red,unpainted?nanmu:limewash)
  for(let s of [-1,1]){
   box(x,y+1.9,z+s*(l/2-.92),w-2,h*.54,.19,inset)
   for(let i=0,n=Math.ceil(w/3);i<=n;i++){
    let u=x+w*(i/n-.5)
    if(unpainted||jinshan||lakeStudy)drum(u,y+.85,z+s*l*.5,unpainted?.25:.21,.17,h-.27,12,frames,unpainted?nanmu:paintedPost)
    else box(u,y+.85,z+s*l*.5,.4,h,.4,frames,paintedPost)
    box(u,y+h-.5,z+s*l*.51,.97,.33,.94,brackets,paintedBracket)
    box(u,y+h-.23,z+s*l*.51,1.35,.38,1.18,trim,paintedBracket)
    for(let b of [-1,1]){
     box(u+b*.34,y+h-.77,z+s*(l*.5+.34),.19,.52,.39,unpainted?brackets:0x237474,paintedBracket)
     box(u+b*.47,y+h-.41,z+s*(l*.5+.61),.56,.16,.38,unpainted?trim:0xcb974b,paintedBracket)
     box(u+b*.61,y+h-.26,z+s*(l*.5+.74),.29,.33,.61,unpainted?brackets:0x1c675d,paintedBracket)
    }
    box(u,y+h+.027,z+s*(l*.5+.9),.29,.21,1.79,unpainted?frames:0x812f28)
    box(u,y+.63,z+s*l*.5,.69,.57,.67,0x938779,cutStone,.83)
    if(i<n)for(let k=0;k<3;k++)box(u+(k+.5)*w/n/3,y+h+.05,z+s*(l*.5+1.19),.22,.16,1.55,unpainted?frames:0x973523)
    if(i<n)for(let k=1;k<4;k++)box(u+w/n*.5,y+1.9+h*.12*k,z+s*(l/2-.75),w/n,.062,.09,unpainted?trim:0xad5734)
    if(i<n)for(let k=1;k<=3;k++)box(u+k*w/n/4,y+1.9,z+s*(l/2-.76),.085,h*.54,.075,unpainted?trim:0xa76345)
   }
   if(lakeStudy){
    box(x,y+.92,z+s*(l*.5-.87),w-1.8,.19,.34,0xaaa18c,stoneCoping)
    box(x,y+h-.12,z+s*(l*.5+.43),w+1.1,.15,.72,0x4d5144,paintedBracket)
    box(x,y+.69,z+s*(l*.5+.03),w+.35,.12,.56,0xb6aa95,stoneCoping)
    if(w<18)for(const a of [-1,1]){
     const u=x+a*w*.23,v=z+s*(l*.5-.70)
     box(u,y+h-1.18,v,w*.15,.23,.045,0xb79b6f,architecturalLight)
     for(const h0 of [-.025,.23])box(u,y+h-1.18+h0,v+s*.035,w*.16,.032,.045,frames,beamX)
    }
   }
   if(w>=15&&!unpainted){
    const depth=z===-7?.46:.39
    const Z=z+s*(l*.5+depth)
    const count=Math.ceil(w/3)
    for(let i=0;i<count;i++){
     const u=x+w*((i+.5)/count-.5),W=w/count
     box(u,y+h-.98,Z,W*.61,.59,.13,0x164048,beamX)
     for(let k of [-1,1]){
      box(u,y+h-.73+k*.238,Z+s*.086,W*.61,.046,.052,0xe6b661)
      box(u+W*k*.265,y+h-.94,Z+s*.092,.066,.47,.049,0xe6b661)
      const p=(a,b)=>[u+a,y+h-.729+b,Z+s*.132]
      for(let j of [-1,1])quad(p(0,.192*j),p(W*k*.183,0),p(W*k*.127,0),p(0,.117*j),0xd1a654)
     }
     box(u,y+h-.79,Z+s*.094,.162,.157,.087,0xb4362d)
     if(h>4.7&&w<38)for(let k=0;k<7;k++){
      const U=u+(k-3)*W*.099
      box(U,y+1.88,z+s*(l*.5-.67),.037,h*.51,.086,0x9b502a)
     }
    }
   }
   if([-7,-793,-856,-101].includes(z)){
    const bays=Math.ceil(w/3),bayWidth=w/bays,v=z+s*(l*.5-.7)
    for(let i=0;i<bays;i++){
     const u=x+(i+.5-bays*.5)*bayWidth
     if(i%3!==1)box(u,y+2.02,v,bayWidth*.86,h*.48,.043,i%3===0?0xb0713f:0x794c31,architecturalLight)
    }
   }
   if(w>17&&!unpainted&&!gatehouse&&z!==-793){
    if(z===-3630&&s>0){
    box(x,y+h-1.55,z+s*(l*.5+.42),4.67,1.66,.16,0xc09b53)
    box(x,y+h-1.48,z+s*(l*.5+.53),4.53,1.51,.09,0x15383b)
    }
    for(let k of [-1,1])for(let j=0;j<2;j++){
     let X=x+k*(w*.42-j*1.1),Z=z+s*(l*.5+1.16)
     drum(X,y+h-1.97,Z,.125,.125,.43,6,0xe2a745,5)
     drum(X,y+h-1.58,Z,.26,.43,.36,10,0xaf2015,architecturalLight)
     drum(X,y+h-1.22,Z,.43,.26,.49,10,0xc92f15,architecturalLight)
     if(j===0)placeLamp(X,y+h-1.12,Z+s*.22,.94)
     drum(X,y+h-.73,Z,.31,.18,.16,8,0xe6ac4c,5)
    }
   }
   box(x,y+1.76,z+s*(l/2-.69),w-1,.23,.22,unpainted?trim:0xbd5936)
   box(x,y+h-.99,z+s*(l/2-.57),w-1,.16,.23,unpainted?trim:0xc18b3a)
   box(x,y+h-.6,z+s*l*.5,w+1,.75,.62,unpainted?frames:jade)
   if(!unpainted&&w<=17&&[-856,-793,-101].includes(z))for(let j of [-1,1]){
    placeLamp(x+j*w*.25,y+h*.61,z+s*(l/2+.27),.59)
   }
  }
  if(w>15&&z!==-7&&Math.abs(y-height(x,z))<1.35){
   for(let t=0;t<6;t++)box(x,y-.1,z+l*.5+1.19+.36*t,Math.min(9,w*.4)+t*.12,1.02-t*.148,.38,0xcac2b0)
   for(let a of [-1,1]){
    const X=x+a*(Math.min(9,w*.4)/2+.36)
    line([X,y+1.48,z+l*.5+.9],[X,y+.62,z+l*.5+3.2],.39,.81,0xa69e8c)
    for(let i=0;i<2;i++)drum(X,y+.18-i*.34,z+l*.5+1.02+i*2,.24,.23,1.76-i*.38,8,0xddd4be)
   }
  }
  roof(x,y+h+.3,z,w+4,l+4,l*.36,c)
 }
 function plaque(text,x,y,z,w,h,gilt=false){
  const cv=document.createElement('canvas');cv.width=512;cv.height=160
  const q=cv.getContext('2d');q.fillStyle=gilt?'#b18a46':'#13363d';q.fillRect(0,0,512,160)
  q.textAlign='center';q.textBaseline='middle';q.fillStyle=gilt?'#272521':'#f4d592'
  q.font='bold 104px "Songti SC",serif';q.fillText(text,256,87,459)
  q.strokeStyle='#d8b169';q.lineWidth=5;q.strokeRect(6,6,500,148)
  let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv)}))
  m.position.set(x,y,z);scene.add(m)
 }
 function whiteBlock(x,z,y,w,d,h,rows,cols){
  box(x,y-8,z,w,h+8,d,0xe7dfcc,limewash,.985)
  box(x,y+h-.35,z,w+.38,.35,d+.4,0xa6977d)
  box(x,y+h,z,w+.35,.72,d+.4,0x843d30)
  box(x,y+h+.72,z,w+.52,.46,d+.78,white)
  box(x,y+h+1.2,z,w-1,.07,d-1,0x999082)
  for(let k=0;k<rows;k++){
   const Y=y+h-(k+.7)*h/rows
   for(let i=0;i<cols;i++){
    let u=x+((i+.5)/cols-.5)*w*.92
    const edge=z+d*.496
    box(u,Y-.15,edge,1.42,1.95,.85,0xa79a86)
    box(u,Y,edge+.29,1.09,1.58,.48,0x3e302b)
    box(u,Y+1.61,edge+.18,1.58,.20,.84,0xd5c2a1)
    box(u,Y-.18,edge+.21,1.52,.19,.91,0xcdb99c)
   }
   for(let s of [-1,1])for(let j=0;j<Math.floor(d/5);j++)box(x+s*w*.495,Y,z-d*.5+3+j*5,1,1.55,1.16,0x52352d)
  }
 }
 const X=-1008,Y=96,Z=-3630
 whiteBlock(X,Z,Y,131,96,21,4,27)
 whiteBlock(X,-3575,89,139,27,19,4,30)
 whiteBlock(X,-3555,78,119,21,13,3,23)
 for(let sign of [-1,1]){
  whiteBlock(X+sign*59,-3618,99,28,70,39,6,5)
  whiteBlock(X+sign*71,-3609,92,20,40,22,4,4)
  whiteBlock(X+sign*59,-3574,85,26,34,30,5,5)
  whiteBlock(X+sign*52,-3542,77,28,22,14,3,5)
  hall(X+sign*58,139.2,-3624,14,12,5,0x836a48)
  hall(X+sign*52,92.2,-3542,12,10,5,0x7e745c)
  for(let i=0;i<5;i++){
   let z=-3493+i*51,x=X+sign*(38+15*sin(i*2.37+sign)),y=height(x,z)
   let h=14+(4-i)*1.4
   whiteBlock(x,z,y-3,25+8*(i%2),19,h,3,6)
   if(i%2===0)hall(x,y+h-2,z,13,11,5,0x686557)
  }
 }
 // Perimeter altars, upper gallery and the foreground processional path
 for(let s of [-1,1]){
  for(let i=0;i<25;i++){
   let z=-3520+i*10,x=X+s*(81+6*sin(i*.31))
   let next=X+s*(81+6*sin((i+1)*.31))
   let h=height(x,z)+4.4,h2=height(next,z+10)+4.4
   line([x,h,z],[next,h2,z+10],1.4,8.1,0xd6c8af)
   line([x,h+.42,z],[next,h2+.42,z+10],1.89,.78,0x85392e)
  }
  for(let i=0;i<6;i++){
   const u=X+s*(12.5+5*i)
   drum(u,117.4,Z+41,.45,.42,3.2,8,0x77432c)
   drum(u,120.5,Z+41,1.64,.11,1.67,8,0xcb9947,5)
  }
 }
 // Main crimson terrace, based on the south-elevation photograph
 const base=Y+21
 box(X,base,Z,94,35,76,0xa03627,limewash,.991)
 for(let j of [-1,1]){
  for(let k=0;k<7;k++){
   let u=X+j*(7.77+k*5.18)
   box(u,base+.4,Z+37.99,.105,31.3,.39,0x831f18)
  }
  for(let k=0;k<19;k++){
   let z=Z-35+k*3.88
   box(X+j*47.09,base+33.4,z,.41,1.54,1.13,0xe9cb93)
  }
 }
 box(X,base+35,Z,94,1.35,76,0x5c2119)
 box(X,base+36.35,Z,95,.66,76.8,0xe7caa3)
 box(X,base+37.01,Z,93,.26,75,0x914736)
 for(let i=-8;i<=8;i++)for(let k=0;k<6;k++){
  let x=X+i*5.18,y=base+2.3+k*5.28,z=Z+37.96
  if(i===0){
   box(x,y-1,z,4.3,5.16,1.07,0x62271c)
   box(x,y,z+.56,2.8,3,.33,0x282221)
   box(x,y+2.99,z+.7,4.5,.41,.89,ochre,5)
   box(x,y-.2,z+.74,3.05,.35,.39,ochre)
   continue
  }
  box(x,y,z,1.62,1.99,.64,0xe8c695)
  box(x,y+.27,z+.38,1.07,1.38,.18,0x342724)
  box(x,y+1.94,z+.36,1.83,.23,.51,ochre,5)
 }
 for(let i=-14;i<=14;i++){
  let x=X+3.17*i
  box(x,base+33.1,Z+38.04,.83,1.7,.65,0xe3c191)
  box(x,base+34.8,Z+38.24,1.51,.24,.95,0xf2d7a2)
 }
 for(let sign of [-1,1]){
  for(let j=-6;j<=6;j++)for(let k=0;k<6;k++)box(X+sign*46.9,base+2.4+k*5.28,Z+j*5.24,.72,1.7,1.44,0xe9cb93)
  for(let j of [1,3]){
   const u=X+sign*j*5.18
   drum(u,base-1,Z+39,.28,.18,19,8,0x723b2b)
   drum(u,base+17,Z+39,.41,.16,2.4,8,gold,5)
   for(let a of [-1,1])line([u+a*2.9,base+.4,Z+40],[u,base+16,Z+39],.12,.19,0xcaac68)
  }
  hall(X+sign*33,base+37.4,Z+26,14,11,4,gold)
  hall(X+sign*33,base+37.4,Z-26,14,11,4,gold)
 }
 hall(X,base+37.3,Z,34,27,5.7,gold)
 hall(X,base+44,Z,23,21,5.8,gold)
 for(let i=-8;i<=8;i++)placeLamp(X+i*5.3,base+35,Z+38.88)
 for(let i=0;i<169;i++){
  let z=-3530+i*1.65,y=height(X,z)+.66
  box(X,y-3,z,9,3,1.78,0xb5a48e)
  for(let j of [-1,1])box(X+j*4.4,y-.5,z,.5,1.36,1.76,white)
 }
 for(let z of [-3303,-3441])hall(X,height(X,z),z,27,12,7,gold)
 for(let i=-2;i<=2;i++){
  let z=-3322,x=X+i*6.2,y=height(x,z)
  box(x,y-3,z,5.9,11,6,0xc99a4e)
  drum(x,y+8,z,2.32,1.35,4,10,[0x694638,0xe5dbcb,0xc89c3a,0xa43526,0x536969][i+2])
  drum(x,y+12,z,1.1,.13,3,10,gold,5)
 }
 whiteBlock(-357,-3245,49,78,53,19,4,14)
 box(-357,68,-3245,59,18,41,0xa24632,limewash)
 hall(-357,86,-3245,43,32,5,gold)
 hall(-357,93,-3245,27,18,4,gold)
 // Courtyards of three additional outlying temples. POI centroids, illustrative forms.
 for(const [x,z,name,tone] of [[-1758,-3607,'殊像寺',0x827151],[999,-2507,'安远庙',0x516063],[914,-1238,'溥仁寺',0x6f6544]]){
  let y=height(x,z)+1.7
  for(const s of [-1,1]){
   const a=x+s*32
   for(let k=0;k<12;k++){
    let v=z-49+8*k
    const e=[a,height(a,v)+3.61,v],f=[a,height(a,v+8)+3.61,v+8]
    line(e,f,1.13,7.3,0x9a4832)
    line([a,e[1]+.25,v],[a,f[1]+.25,v+8],1.53,.42,tone,5)
   }
   for(let k of [-1,1])hall(x+s*23,height(x+s*23,z+k*15),z+k*15,9,19,4.73,tone)
  }
  terrace(x,z,35,29,y)
  if(x===999){
   whiteBlock(x,z,y,28,22,13,3,7)
   hall(x,y+13,z,24,20,6,tone)
  }else hall(x,y,z,27,17,8.5,tone)
  hall(x,height(x,z+39),z+39,18,10,5.6,tone)
  plaque(name,x,height(x,z+39)+4.2,z+44.5,4.7,1.5)
  hall(x,height(x,z-34),z-34,21,12,6.9,tone)
 }
 // Imperial summer residence, southern axis and island pavilions
 nanmuHall({box,line,quad,drum,height,flush})
 for(let i=1;i<7;i++){
  const z=-54-i*38
  hall(-362,height(-362,z),z,31,13,7)
  for(const s of [-1,1])hall(-362+s*31,height(-362+s*31,z),z,12,19,5)
 }
 for(let [x,z,w] of [[-92,-524,18],[-89,-552,23],[-89,-580,16],[-228,-961,11],[-275,-365,9],[-529,-1274,12],[-334,-42,12],[-372,-706,14],[-273,-685,14],[-28,-827,12]]){
  const y=height(x,z)
  hall(x,y,z,w,w*.68,5)
  if(w>=16)hall(x,y+6,z,w*.74,w*.56,4)
 }
 for(let [x,z,w,l] of [[-181,-762,20,10],[-216,-819,14,9],[-208,-787,12,14],[-201,-744,13,11],[-231,-847,15,9],[-210,-882,11,9],[-145,-786,13,13],[-264,-505,12,10],[-250,-563,16,12]]){
  hall(x,height(x,z)+.5,z,w,l,5,tile)
 }
 for(let [x,z,w] of [[6,-1892,22],[6,-1967,20],[-25,-1932,12],[37,-1932,12]]){
  hall(x,height(x,z),z,w,11,5,tile)
 }
 // Lake bridge, meadow tents, garden walk and mountain lookout.
 gardenBridge({box,line,quad,drum})
 for(let i=-3;i<=3;i++){
  let x=-583+i*21,z=-1638+.95*i*i,y=height(x,z)+.22
  drum(x,y-1,z,6.11,6,4,24,0xe4dabe)
  drum(x,y+2.99,z,6.46,1.05,2.61,24,0xf4e8cd)
  drum(x,y+3.27,z,6.01,5.75,.16,24,0x3e6d87)
  drum(x,y+5.59,z,1.11,.83,.27,16,0x35556c)
  box(x,y,z+5.95,2,2.75,.19,0x773729)
 }
 for(const [x,z] of [[-1287,-1150],[-840,-2000],[-605,-982]]){
  let y=height(x,z)+2.1
  terrace(x,z,17,17,y)
  for(let i=0;i<8;i++)drum(x+4.6*cos(i*PI/4),y,z+4.6*sin(i*PI/4),.23,.22,5.71,9,red)
  drum(x,y+5.2,z,6.9,3.46,2.27,8,tile,5)
  drum(x,y+7.4,z,3.46,.42,2.59,8,tile,5)
  drum(x,y+9.88,z,.57,.14,1.17,8,gold)
 }
 for(let j=0;j<24;j++){
  const z=-48-j*10,y=height(-362,z)
  box(-362,y-1,z,8.6,1.31,10.14,0xb5a489,7)
  for(const s of [-1,1])if(j%4===2){
   drum(-362+s*5.9,y,z,1.12,.83,.97,8,0xb4a995)
   drum(-362+s*5.9,y+.97,z,.71,1.14,1.05,12,0x645443)
   drum(-362+s*5.9,y+2.02,z,1.22,.22,.62,12,0x5a6a59)
  }
 }
 // Courtyard walls and covered passages on the south palace axis.
 for(let sign of [-1,1]){
  for(let i=0;i<24;i++){
   const X=-362+sign*39,z=-39-i*10,y=height(X,z)
   const y2=height(X,z-10)
   line([X,y+3.34,z],[X,y2+3.34,z-10],1.1,6.3,0x983b28)
   line([X,y+3.81,z],[X,y2+3.81,z-10],1.58,.62,0x485253,5)
   if(i<2)continue
   const v=X-sign*17.6
   for(let n=0;n<3;n++){
    let zz=z-n*3.34,Y=height(v,zz)
    box(v,Y-1,zz,.23,4.88,.26,0x94392b)
   }
   line([v,height(v,z)+4.06,z],[v,height(v,z-10)+4.06,z-10],3.4,.58,0x4b4e46,5)
  }
 }
 for(let i=0;i<5;i++){
  const z=-69-i*38
  for(let j=0;j<6;j++)box(-362,height(-362,z-j*.5)-.9,z-j*.5,9,1.13+j*.14,.53,0xada290)
 }
 plaque('萬法歸一',X,base+48.97,Z+11.1,4.55,1.41)
 // Lizheng Gate. Open central passage, lateral arches and the approach wall.
 const gx=-361,gz=-7,gy=height(gx,gz)+.2
 lizhengMasonry({x:gx,z:gz,y:gy,box,line,quad,drum,height,placeLamp})
 gateGallery({x:gx,y:gy+10,z:gz,box,quad,drum,roof})
 // Octagonal Yongyou pagoda octagonal pagoda, tapering masonry and bronze finial
 let x=6,z=-1929,y=height(x,z)
 drum(x,y-4,z,11,11,7,8,0xaaa28a);drum(x,y+3,z,10,8.2,3,8,white)
 for(let i=0;i<9;i++){
  let a=7.58-i*.389,h=6.23-i*.171,b=y+6+6.23*i-.171*i*(i-1)/2
  drum(x,b,z,a,a-.32,h,8,0xdbc8a8,limewash)
  drum(x,b+.19,z,a+.057,a+.02,.19,8,0xbea081)
  drum(x,b+h-1.62,z,a+.13,a+.12,.21,8,0x9e714d)
  for(let j=0;j<8;j++){
   let p=(j+.5)*PI/4
   drum(x+sin(p)*a*.887,b+.68,z+cos(p)*a*.887,.73,.73,h*.48,6,0x4b362b)
  }
  for(let j=0;j<8;j++){
   let u=j*PI/4
   drum(x+sin(u)*a,b,z+cos(u)*a,.16,.13,h-.49,6,0x8d6444)
   drum(x+sin(u)*(a+1.41),b+h-1.75,z+cos(u)*(a+1.41),.184,.06,.6,6,ochre)
  }
  drum(x,b+h-1.32,z,a+1.5,a+1.5,.39,8,0x413e33)
  drum(x,b+h-.93,z,a+1.5,a-.35,1.37,8,0x726452,5)
 }
 drum(x,y+56,z,5,.86,4,8,0x8e724a,5)
 drum(x,y+60,z,.9,.07,7,10,gold,5)
 for(let i=0;i<6;i++)drum(x,y+61+i*.82,z,1.21-i*.123,1.21-i*.123,.28,10,ochre,5)
 for(let [x,z] of [[502,-3910]]){
  let y=height(x,z)
  for(let i=0;i<3;i++)hall(x,y+i*8,z,35-i*5,27-i*4,10,gold)
 }
 for(let a of [-1,1])for(let b of [-1,1]){
  let x=502+21*a,z=-3910+19*b
  hall(x,height(x,z),z,10,11,10,gold)
  hall(x,height(x,z)+11,z,8,8,7,gold)
 }
 {
  const x=1293,z=-1789,y=height(x,z)
  drum(x,y-.98,z,17.5,17.4,1.35,48,0xa79b88,7)
  drum(x,y+.37,z,17.41,17.1,.47,48,0xcbbba2,7)
  drum(x,y+.84,z,16.23,16.23,.32,48,0xdfd0b5,7)
 }
 for(let i=0;i<2;i++){
  let x=1293,z=-1789,y=height(x,z)+i*10
  drum(x,y-5,z,15-i*3,15-i*3,14,32,red)
  for(let j=0;j<20;j++){
   let a=j*PI*.1
   drum(x+sin(a)*(15-i*3),y,z+cos(a)*(15-i*3),.25,.25,9,6,0x752519)
  }
  drum(x,y+7.67,z,17-i*3,17-i*3,.39,48,0xb58848)
  drum(x,y+8,z,18-i*3,18-i*3,.95,48,0x255750)
  drum(x,y+8.81,z,18.46-i*3,18.3-i*3,.24,48,0x946945)
  roundEave(x,y+9,z,19-i*3,i?1.5:10,8)
  if(i)drum(x,y+17,z,1.6,.44,5,12,gold,5)
 }
 lakeside({drum,box,line,quad,height,placeLamp})
 // Qing-period lakeside studies. Follow the land/water polygons, with stylised architecture.
 function gallery(x,z,w,l,y,rail=white){
  const lakeStudy=x> -285&&x<95&&z> -970&&z< -710
  const finish=lakeStudy?(rail===white?stoneCoping:paintedBracket):0
  for(const side of [-1,1]){
   for(let j=0;j<=12;j++)box(x+w*(j/12-.5),y,z+side*l/2,.16,1.23,.16,rail,finish)
   for(let h of [.48,1.01])box(x,y+h,z+side*l/2,w,.145,.19,rail,finish)
   for(let j=0;j<=7;j++)box(x+side*w/2,y,z+l*(j/7-.5),.18,1.17,.18,rail,finish)
   box(x+side*w/2,y+1,z,.19,.17,l,rail,finish)
  }
 }
 function terrace(x,z,w,l,y){
  box(x,y-5,z,w,5,l,0xbdb4a2,dressedFoundation)
  for(let h of [-1.25,-.37])box(x,y+h,z,w+.45,.29,l+.51,white,stoneCoping)
  gallery(x,z,w-.5,l-.5,y)
 }
 yanyuTower({height,box,quad,drum,line,flush,placeLamp})
 yanyuBank({water,quad,height,flush,plant})
 // Jinshan waterfront pavilion and terraced rock garden
 {
  const x=53,z=-856,y=height(x,z)
  jinshanRocks({quad,height,rockAsset})
  jinshanTower({box,line,quad,drum,height,flush,placeLamp})
  for(let j=0;j<25;j++)box(x,height(x,z)+.26*j,z+26-j*.53,3.64,1.84,.58,0xb6a788)
 }
 lakeFootbridges({line,quad,box})
 // Dehui gate on the east side of the palace
 {
  let x=-112,z=-101,y=height(x,z)
  for(let side of [-1,1]){
   box(x+side*6.15,y-2,z,7.76,9.4,9.1,red)
   box(x+side*19,y-2,z,18,7.5,2.15,red)
   box(x+side*19,y+5.5,z,18,.62,2.68,tile,5)
  }
  box(x,y+5,z,20,2.58,9.1,red)
  hall(x,y+7.3,z,17,7.8,5,tile)
  plaque('德彙門',x,y+6.37,z+4.65,3.65,1.2)
 }
 // Puning Temple axial courtyards and gilded pinnacles
 for(let i=0;i<=3;i++){
  const z=-3866+i*32,y=height(502,z)
  if(i!==1)hall(502,y,z,i===0?29:19,i===0?15:10,i===0?7.4:5.77,i===0?gold:tile)
  for(let s of [-1,1]){
   const x=502+s*37
   hall(x,height(x,z),z,11,19,5.2,tile)
   line([x+11*s,height(x,z)+3.8,z-17],[x+11*s,height(x,z+30)+3.8,z+17],1.8,8.2,red)
  }
 }
 for(let a of [-1,1])for(let b of [-1,1]){
  let x=502+21*a,z=-3910+19*b,y=height(x,z)
  drum(x,y+21,z,1.31,.31,3.7,8,gold,5)
 }
 // Gold roofs, galleries and stupas on the Xumi Fushou terrace.
 for(let j of [-1,1]){
  for(let i=0;i<10;i++){
   const z=-3267+i*6
   box(-357+j*29.5,74,z,.61,10,.64,ochre,5)
   box(-357+j*29.55,80,z,1,.72,6.21,white)
  }
  for(let i=0;i<3;i++)whiteBlock(-357+j*48,-3225+i*38,44-3*i,19,25,17,3,4)
  for(let i=0;i<4;i++){
   let x=-357+j*(8+i*5.8)
   box(x,71,-3224,2.9,5,1.7,0x45271a)
   box(x,76,-3224,3.62,.59,2.4,ochre,5)
  }
 }
 for(let j=0;j<5;j++)drum(-304,65+6*j,-3287,8-j*.88,6-j*.89,6,8,0xd0b26c,5)
 drum(-304,95,-3287,2,.3,7,8,gold,5)
 // Yongyou pagoda balcony rails and bells
 for(let j=0;j<9;j++)for(let k=0;k<8;k++){
  let h=height(6,-1929)+6+6.23*j-.171*j*(j-1)/2
  let a=k*PI/4,b=a+PI/4,r=8.62-j*.389
  const p=(u,t)=>[6+sin(u)*r,h+t,-1929+cos(u)*r]
  line(p(a,.5),p(b,.5),.21,.32,0x8f7141)
  for(let t of [.21,.84])line(p(a,t),p(b,t),.12,.13,0xb4914e)
  drum(...p(a,4.19-.17*j),.27,.095,.54,8,ochre,5)
 }
 // Faceted Hama Shi outcrop and weathered base of Qingchui
 function stone(x,y,z,w,h,l,c,t=0){
  let prev
  for(let j=0;j<=22;j++){
   let a=PI*(j/22-.5),ring=[]
   for(let k=0;k<23;k++){
    let b=k*2*PI/23,r=cos(a)*(1+.093*sin(5*b+3*a)+.031*cos(b*11)+.018*sin(31*a+2*b))
    ring.push([x+w*cos(b)*r,y+h*sin(a)+t*cos(b)*r,z+l*sin(b)*r])
   }
   if(prev)for(let k=0;k<23;k++)quad(prev[k],prev[(k+1)%23],ring[(k+1)%23],ring[k],j%6===1?0x986043:j%6===0?0xb97f5a:c,4)
   prev=ring
  }
 }
 {
  const h=height(2803,-1584)
  stone(2800,h-3,-1584,26,12,17,0x976345)
  stone(2795,h+8,-1584,18,12,11,0xb27854,-1.5)
  stone(2810,h+14,-1583,13,6,9.3,0xc18c67,2.1)
  stone(2812,h+10,-1584,10,2,7.6,0x9c6046)
  for(let j of [-1,1])stone(2807,h+18,-1584+j*5,4.9,4,3.25,0xb27953)
 }
 for(let i=0;i<18;i++){
  let a=i*2.4,x=2692+cos(a)*(14+i),z=-1907+sin(a)*17
  stone(x,height(x,z)-3.6,z,5+4*sin(i)**2,5+cos(i)*4,7,0x9d7357)
 }
 // Eroded red sandstone shaft of Qingchui Peak
 x=2692;z=-1907;y=height(x,z)
 const profile=[[-20,22],[-4,13],[0,6.7],[4,5.7],[9,5.46],[17,5.91],[25,7.22],[32,7.97],[34,7.53],[36,6.11],[37,4.57],[37.6,.01]]
 let last
 for(let j=0;j<profile.length-1;j++)for(let m=0;m<=(j===profile.length-2?5:4);m++){
  const f=m/5,h=profile[j][0]*(1-f)+profile[j+1][0]*f,a=profile[j][1]*(1-f)+profile[j+1][1]*f
  const row=Array.from({length:64},(_,i)=>{
   const t=i*PI/32,crack=Math.abs(sin(7*t+h*.018)),r=a*(1+.047*sin(5*t+h*.051)+.037*cos(11*t)-.041*Math.exp(-Math.abs(sin(3*t+h*.018))*25)-.046*Math.exp(-Math.abs(h-11.4-.51*cos(t*2))*2.2)+.016*sin(27*t+h*.53)-.079*Math.exp(-crack*16)-.021*Math.cos(h*4.2+t*3)-.034*Math.exp(-Math.abs(Math.sin(h*.86+t*.79))*9)+.02*sin(h*2.71+t*2))
   return [x+sin(t)*r+.062*h,y+h+(.34*sin(t*3)+.12*cos(t*9))*(h>36?.15:1),z+cos(t)*r*.854+.31*cos(h*.15)]
  })
  if(last)for(let i=0;i<64;i++){
   let k=(i+1)%64;quad(last[i],last[k],row[k],row[i],h>36?0x77745b:h<0?0x95674c:Math.sin(h*.97+i*.082)>.84?0xad7151:0xc28762,4)
  }
  last=row
 }
 // Preserve the deterministic placement of other city assets.
 for(let j=0;j<1166;j++)rand()
 for(let i=0;i<12;i++){
  let a=i*2.4,u=x+2.15+cos(a)*3.1,v=z+sin(a)*2.41
  drum(u,y+36.28,v,.31,.16,1.38,6,0x684b34)
  drum(u,y+37.16,v,1.03,.13,.52+sin(a)**2,7,0x526437)
 }
 for(let i=0;i<6;i++){
  const u=x+1.4,v=z+1.13,A=[u,y+36.56+i*.49,v],B=[u+sin(i*2.4)*(2+i*.29),y+37.9+i*.35,v+cos(i*2.4)*2.01]
  line(A,B,.193,.27,0x604635)
  drum(B[0],B[1]-.12,B[2],1.62,.33,.72,9,i%2?0x374625:0x465933)
 }
 drum(x+1.4,y+36,z+1.13,.35,.09,3.52,7,0x513a29)
 flush()
 craft({box,line,quad,drum,height,water,roof,flush})
 ornaments({box,line,quad,drum,height,flush,placeLamp})
 details({box,line,quad,drum,height,flush})
 verandas({box,line,quad,drum,height,flush})
 craft136({box,line,quad,drum,height,flush})
 landmarkFinish({box,line,quad,drum,height,flush})
 resortFinish({box,line,quad,drum,height,flush,plant,water})
 palaceDetails({box,line,quad,height,drum})
 flush()
 return courts({box,line,quad,drum,height,scene,placeLamp,plaque,roof,flush,water})
}
