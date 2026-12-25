import photoRegions from './nanmuPhotoRegions.json' with {type:'json'}
import {pineCourt} from './pineCourt.js'
import {nanmu,carving,chamberWood as wood,chamberStone,brocade,brass,silkWindow,enamel,lacquerRelief,lattice,gateInscription,historicTile,cutStone,chamberFloor,decoratedEnamel,beamX,beamZ,chamberBeamX,chamberBeamZ,dressedFoundation,stoneCoping,paintedBracket,nanmuPhoto} from '../core/surfaceKinds.js'

// Rectified details from the CC0 interior photograph and the credited gate photograph.
// Each inset uses a small gutter to keep the next atlas panel out of its mip levels.
export function panel(quad,index,x,y,z,w,h,tint=0xffffff,finish=carving){
 const p=(a,b)=>[x+a*w,y+b*h,z]
 quad(p(-.5,0),p(.5,0),p(.5,1),p(-.5,1),tint,index===11?gateInscription:finish,
  .242,.242,(index%4)*.25+.004,.754-Math.floor(index/4)*.25)
}

// The origin is the middle of the raised hall floor. South is positive z.
export function nanmuHall({box,line,quad,drum,height,flush,blenderModel}){
 const X=-362,Z=-54,Y=height(X,Z)+.76,vertical=.84
 blenderModel?.(X,Y,Z)
 const pt=(x,y,z)=>[X+x,Y+y*vertical,Z+z]
 const timber=(kind,w,h,l)=>w>2*Math.max(h,l)?(kind===wood?chamberBeamX:beamX):
  l>2*Math.max(h,w)?(kind===wood?chamberBeamZ:beamZ):kind
 const block=(x,y,z,w,h,l,color,kind=0)=>{
  box(...pt(x,y,z),w,h*vertical,l,color,kind===wood||kind===nanmu?timber(kind,w,h,l):kind)
 }
 const post=(x,y,z,r,R,h,sides,color,kind=0)=>drum(...pt(x,y,z),r,R,h*vertical,sides,color,kind)
 const face=(index,x,y,z,w,h,tint,finish)=>panel(quad,index,...pt(x,y,z),w,h*vertical,tint,finish)
 const beam=(a,b,w,h,color,kind=0)=>{
  const axis=Math.abs(a[0]-b[0])>Math.abs(a[2]-b[2])?beamX:beamZ
  line(pt(...a),pt(...b),w,h*vertical,color,kind===nanmu?axis:kind)
 }
 const board=(x,y,z,w,h,c,k,a=1,b=1)=>{
  const p=(u,v)=>pt(x+w*u,y+h*v,z)
  quad(p(-.5,0),p(.5,0),p(.5,1),p(-.5,1),c,k,a,b)
 }
 const pair=[-1,1],umber=0x674434,light=0x93674a,deep=0x432c23,ash=0xafa592
 const latticeLeaf=(x,z,side,back)=>{
  const tint=back?0x6d5140:0x554436
  const w=.663
  for(let row=0;row<3;row++){
   const bottom=1.66+row*.864
   for(let column=-3;column<=3;column++){
    const offset=column*.085
    block(x+offset,bottom+.125,z,.022,.575,.057,tint,nanmu)
    for(const y of [bottom+.047,bottom+.732]){
     const corner=(cy,cz)=>pt(x+offset+cy,y+cz,z+side*.034)
     for(const sign of pair){
      quad(corner(-.033,.049+sign*.032),corner(-.021,.05+sign*.049),
       corner(.035,.05-sign*.035),corner(.022,.05-sign*.051),tint,nanmu)
     }
    }
   }
   for(const h of [.095,.722])block(x,bottom+h,z,w,.03,.056,0x735745,beamX)
  }
 }
 pineCourt({height,quad,flush})
 // Shallow flights separated by solid cheeks, as in the south elevation.
 block(0,-2,0,38,1.84,19.85,ash,dressedFoundation)
 block(0,-.16,0,38.23,.16,20.04,0xc1b8a8,stoneCoping)
 block(0,-.025,0,33.2,.036,13.72,0x785653,chamberFloor)
 for(let bay=-1;bay<=1;bay++){
  for(let i=0;i<5;i++){
   const h=.93-.142*i,z=10.18+i*.38
   block(bay*5,-.93,z,4.56,h,.39,i%2?0xaaa79e:0xb7b1a3,dressedFoundation)
   const tread=[0x95948f,0xa4a199,0xafab9f,0xa39d91]
   for(let j=0;j<4;j++){
    const x=bay*5+(j-1.5)*1.14
    block(x,-.936+h,z+.183,1.13,.023+.005*Math.sin(j*2.4+i),.035,tread[(j+i)%4],stoneCoping)
   }
  }
  for(const s of pair)if(bay===0||s===bay)
   beam([bay*5+s*2.5,.09,9.91],[bay*5+s*2.5,-.59,12],.47,.55,ash,stoneCoping)
 }
 // The open central bay lies behind the outer colonnade.
 block(0,.009,6.83,2.89,.087,.39,0x766456,nanmu)
 block(0,.083,6.89,2.89,.017,.183,0x886d51,beamX)
 for(const side of pair){
  block(side*1.40,.106,6.73,.21,4.43,.38,deep,nanmu)
  block(side*1.30,.106,6.17,.14,4.34,.92,umber,nanmu)
  block(side*1.33,4.35,6.25,.22,.21,1.02,light,nanmu)
  for(const h of [.48,1.74,3.78])block(side*1.214,h,6.31,.032,.059,.21,0x92714f,nanmu)
 }
 block(0,4.28,6.45,2.93,.38,.91,deep,beamX)
 for(const s of pair){
  block(0,4.66,s*6.84,35,.87,.34,umber,nanmu)
  block(0,4.53,s*6.84,35,.16,.41,light,nanmu)
  for(let bay=-3;bay<=3;bay++){
   for(let j=0;j<6;j++){
    const x=5*bay+(j-2.5)*.79,z=s*6.84
    const open=s>0&&!bay&&j>0&&j<5
    if(!open){
     block(x,.01,z,.776,1.48,.144,deep,nanmu)
     block(x,.19,z,.602,1.12,.179,umber,nanmu)
     for(const a of pair){
      block(x+a*.356,.07,z,.076,4.48,.18,light,nanmu)
      block(x+a*.295,.23,z,.023,1.04,.197,light,nanmu)
     }
     for(const h of [.12,1.34,1.47,1.62,2.85,2.97,4.1,4.32,4.49])
      block(x,h,z,.673,.059,.18,h===1.47?0xa37e51:umber,nanmu)
     if(s>0&&Math.abs(bay)<3)board(x,1.51,z,.681,3,0x353333,nanmu)
     else board(x,1.51,z,.681,3,s<0?0xffdda4:0x41372a,s<0?silkWindow:lattice,s<0?7:3,s<0?1:14)
     for(const h of [1.54,2.88,4.13])for(const a of pair)
      block(x+a*.24,h,z,.102,.104,.199,0xc7a066)
     block(x+(j%2?1:-1)*.29,1.36,z+s*.11,.048,.28,.084,0xb9955d)
     if(Math.abs(bay)<3)latticeLeaf(x,z+s*.122,s,s<0)
    }else{
     const edge=Math.sign(x)*(j===2||j===3?1.46:1.59)
     block(edge,0,z-.39,.115,4.5,.8,umber,nanmu)
     for(const h of [.15,1.42,2.9,4.07,4.4])block(edge,h,z-.39,.162,.043,.804,light,nanmu)
    }
    board(x,4.77,z+s*.18,.665,.52,s<0?0xe9cda1:0x3f3c33,s<0?silkWindow:lattice,1,5)
   }
  }
  for(let i=0;i<=7;i++){
   const x=i*5-17.5,z=s*8.92
   if(!blenderModel){
    block(x,-.008,z,.783,.087,.77,0xa09a8c,cutStone)
    post(x,.075,z,.39,.379,.068,24,ash,cutStone)
    post(x,.143,z,.379,.336,.076,24,0xb5ac9c,cutStone)
    post(x,.219,z,.336,.283,.077,24,0xa9a092,cutStone)
    post(x,.286,z,.289,.277,.055,16,0x5f493c,nanmu)
    post(x,.33,z,.276,.248,4.86,16,umber,nanmu)
   }
   post(x,0,s*6.84,.228,.208,5.7,14,deep,nanmu)
   if(!blenderModel){
    for(let k=0;k<4;k++){
     block(x,4.47+k*.115,z,.66+k*.44,.13,.36,umber,nanmu)
     for(const a of pair)block(x+a*(.31+.21*k),4.46+k*.115,z,.077,.113,.38,light,nanmu)
    }
    block(x,5.10,s*8.69,.347,.093,2.89,0x4b362d,paintedBracket)
    block(x,5.18,s*8.69,.35,.31,2.89,deep,nanmu)
   }
  }
  if(!blenderModel){
   block(0,4.93,s*8.92,35.8,.55,.42,umber,nanmu)
   block(0,5.46,s*8.92,36,.12,.49,light,nanmu)
  }
  block(s*17.41,0,0,.32,5.83,13.7,umber,nanmu)
  for(let j=-2;j<=2;j++)post(s*17.49,0,j*3.02,.26,.24,5.66,14,deep,nanmu)
 }
 flush()
 // The ceiling is closed even when seen from the open bay. Deep beams span each column line.
 if(!blenderModel){
  const ceiling=(a,b)=>pt(a,5.83,b)
  quad(ceiling(-18,-9.7),ceiling(18,-9.7),ceiling(18,9.7),ceiling(-18,9.7),deep,wood)
  for(let i=-28;i<=28;i++)block(i*.625,5.71,0,.081,.15,19.4,light,wood)
  for(let j=-15;j<=15;j++)block(0,5.7,j*.625,35.4,.14,.083,umber,wood)
 }
 for(let i=-3.5;i<=3.5;i++){
  const x=5*i
  block(x,5.36,0,.35,.36,18.3,umber,wood)
  for(const z of [-3.17,3.53]){
   post(x,0,z,.24,.201,5.42,18,0x704e3c,wood)
   post(x,0,z,.31,.282,.23,16,0x745950,chamberStone)
   block(x,5.1,z,.5,.28,.55,deep,wood)
  }
 }
 if(!blenderModel)curvedRoof({pt,quad,beam,post})
 flush()
 throneRoom({block,post,face,pt,quad,beam,blenderModel})
 flush()
}

// Hipped lower slopes, timber gables, restrained raised corners and a rounded grey crest.
function curvedRoof({pt,quad,beam,post}){
 const sides=[-1,1],slate=0x81817c
 const e=(u,s,t)=>[u*(20-3.6*Math.min(1,t/.35)),6.21+4.65*t*(.57+.43*t)+.84*u**8*(1-t)**2,s*11*(1-t)]
 for(const s of sides){
  for(let row=0;row<20;row++){
   const a=row/20,b=a+.05
   for(let j=-16;j<16;j++){
    const u=j/16,v=u+.0625
    const path=[e(u,s,a),e(v,s,a),e(v,s,b),e(u,s,b)]
    quad(...path.map(p=>pt(...p)),slate,historicTile,0,0,0,0,path.map(([x,,z])=>[x/.32+.5,(11-Math.abs(z))/.32]))
    if(!row){
     const [p,q]=path
     beam(p,q,.33,.34,0x503a2e,nanmu)
     const soffit=([x,y,z],t)=>pt(x,y-.33-.16*t,z-s*1.52*t)
     quad(soffit(p,0),soffit(q,0),soffit(q,1),soffit(p,1),0x563a2b,nanmu)
    }
   }
   const a0=e(s,1,a),b0=e(s,1,b)
   for(const k of sides){
    const ridge=t=>{const [x,y,z]=e(s,k,t);return [x,y+.154,z]}
    beam(ridge(a),ridge(b),.29,.265,0x98958a)
   }
   if(row<7){
    const side=(p,t)=>pt(p[0],p[1]-.56*(1-t**6)*(Math.abs(p[2])-7.15)/3.85,p[2]*t)
    for(let j=-10;j<10;j++){
     const l=j/10,r=(j+1)/10
     quad(side(a0,l),side(a0,r),side(b0,r),side(b0,l),slate,historicTile,(r-l)*a0[2]/.32,.83,l*a0[2]/.32,row*.83)
    }
   }else{
    const g=p=>pt(p[0]-.12*s,p[1],p[2])
    quad(g(a0),g(b0),g(e(s,-1,b)),g(e(s,-1,a)),0x614838,nanmu)
   }
  }
  for(let i=-62;i<=62;i++){
   const [x,y,z]=e(i*.016,s,0)
   const disc=(j,r,d)=>pt(x+r*Math.cos(j*Math.PI/6),y-.057+r*Math.sin(j*Math.PI/6),z+s*d)
   for(let j=0;j<12;j++){
    quad(disc(j,.133,.016),disc(j+1,.133,.016),disc(j+1,.128,.178),disc(j,.128,.178),0x7e7668,cutStone)
    quad(disc(j,.128,.178),disc(j+1,.128,.178),disc(j+1,.107,.216),disc(j,.107,.216),0x9d988d,cutStone)
    quad(disc(j,.107,.216),disc(j+1,.107,.216),disc(j+1,.035,.207),disc(j,.035,.207),j%2?0x878173:0x9c9689,cutStone)
    quad(disc(j,.035,.207),disc(j+1,.035,.207),disc(j+1,0,.234),disc(j,0,.234),0xa59d8f,cutStone)
   }
   const drip=(offset,h,d)=>pt(x+offset,y+h,z+s*d)
   quad(drip(.102,-.117,.176),drip(.22,-.158,.174),drip(.162,-.286,.188),drip(.105,-.237,.192),0x7e7769,cutStone)
   beam([x,y-.34,z-s*.06],[x,y-.25,z-s*1.65],.129,.156,0x9b7150,nanmu)
  }
  post(16.4*s,10.84,0,.225,.15,.28,10,0x969588)
 }
 beam([-16.45,11,0],[16.45,11,0],.45,.22,0x95948d)
}

function throneRoom({block,post,face,pt,quad,beam,blenderModel}){
 const pair=[-1,1],ebony=0x382c2a,trim=0x87654a,bronze=0xc09551,gold=0xfac844
 const lathe=(x,y,z,profile,c,k=brass)=>{
  for(let i=1;i<profile.length;i++){
   const [a,r]=profile[i-1],[b,R]=profile[i]
   post(x,y+a,z,r,R,b-a,16,c,k)
  }
 }
 // Dais, inset stair, carpet and fretwork fascia.
 block(0,0,-2.36,7.46,.85,3.86,ebony,wood)
 for(const h of [.08,.64,.76])block(0,h,-2.36,7.58,.075,3.97,trim,wood)
 for(let i=0;i<5;i++){
  const z=1.49-i*.409,h=(i+1)*.164
  block(0,.012,z,2.14,h,.409,0x777982,chamberStone)
  const edge=(a,v,height,bend)=>{
   const slack=.012*(1.-a*a)+.007*Math.cos(a*Math.PI+v*2.1)
   return pt(a*(.532+.014*Math.cos(v*2.1)),height+.033+slack,v+bend)
  }
  const back=z-.409*.5+.014,front=z+.409*.5+.014
  for(let j=-16;j<16;j++){
   const a=j/16,b=(j+1)/16
   quad(edge(a,back,h,0),edge(b,back,h,0),edge(b,front-.048,h,.007),edge(a,front-.048,h,.007),0xd4ad58,brocade)
   quad(edge(a,front-.048,h,.007),edge(b,front-.048,h,.007),edge(b,front,h-.023,.014),edge(a,front,h-.023,.014),0xd4ad58,brocade)
   quad(edge(a,front,h-.023,.014),edge(b,front,h-.023,.014),edge(b,front,h-.164,0),edge(a,front,h-.164,0),0xcb9f4e,brocade)
  }
  for(const side of pair)quad(edge(side,back,h,0),edge(side,front,h-.023,.014),
   edge(side,front,h-.041,.014),edge(side,back,h-.018,0),0xc6a15a,brocade)
 }
 for(const s of pair){
  beam([s*1.09,.11,1.66],[s*1.09,.98,-.45],.164,.158,ebony)
  const rail=(t,top,out)=>pt(s*(1.09+out),.14+.88*t+(top?.38:0),1.57-2.02*t)
  for(let j=0;j<6;j++){
   const t=j/6,r=(j+1)/6
   for(const side of pair){
    quad(rail(t,false,side*.045),rail(r,false,side*.045),rail(r,true,side*.045),rail(t,true,side*.045),
     0x9798a1,carving,.223/6,.224,.766+.223*t,.015)
   }
   quad(rail(t,true,-.051),rail(r,true,-.051),rail(r,true,.051),rail(t,true,.051),0x56423a,wood)
  }
  for(const z of [1.56,-.43]){
   const h=z>0?.028:.85
   block(1.125*s,h,z,.154,.381,.185,0x50403c,wood)
   lathe(s*1.125,h+.381,z,[[0,.093],[.061,.073],[.102,.09],[.155,.041]],0x836442)
  }
  for(let j=0;j<4;j++){
   const x=s*(1.456+j*.625)
   face(7,x,.18,-.416,.589,.431,0xb1a9a0)
   block(x-.31,.16,-.394,.042,.482,.068,trim,wood)
  }
 }
 // Framed central landscape and four narrower leaves behind the seat.
 for(let i=-2;i<=2;i++){
  const x=i*.89,w=i===0?1.01:.87,z=-3.31+.135*Math.abs(i)
  block(x,.84,z,w,3.03,.168,ebony,wood)
  face(i===0?1:i===-2?2:i===2?14:i===-1?15:9,x,i===0?1.92:1.06,z+.098,w-.065,i===0?1.6:2.46,0xbfc0bc,lacquerRelief)
  face(6,x,3.53,z+.099,w,.341,0x927f78,lacquerRelief)
  for(const a of pair){
   block(x+a*(w*.5-.016),1.04,z+.104,.038,2.86,.058,0x463835,wood)
   block(x+a*(w*.5-.057),1.04,z+.11,.018,2.49,.033,0x8b7968,wood)
  }
  // The top rail of each leaf is carved into lobes with a rounded front edge.
  const outline=t=>3.76+.12*Math.cos(t*Math.PI)+.09*Math.cos(t*12)
   +.27*Math.exp(-2.4*(x+w*t)**2)+.05*Math.abs(i)
  const crown=(t,h,d)=>pt(x+t*w,3.62+(outline(t)-3.62)*h,z+d)
  for(let j=0;j<36;j++){
   const a=j/36-.5,b=a+1/36
   const textured=(u,v)=>[.505+.239*(u+.5),.505+.233*v]
   quad(crown(a,0,.079),crown(b,0,.079),crown(b,1,.079),crown(a,1,.079),0xbaac9d,lacquerRelief,0,0,0,0,
    [textured(a,0),textured(b,0),textured(b,1),textured(a,1)])
   quad(crown(a,1,.079),crown(b,1,.079),crown(b,1.08,.041),crown(a,1.08,.041),0x4a3e34,wood)
   quad(crown(a,1.08,.041),crown(b,1.08,.041),crown(b,1,-.097),crown(a,1,-.097),0x382e2a,wood)
  }
  for(const side of pair){
   block(x+side*(w*.5-.057),1.065,z+.16,.041,2.55,.075,0x453d39,wood)
   block(x+side*(w*.5-.031),1.10,z+.173,.019,2.43,.037,0x726456,wood)
  }
 }
 block(0,4.53,-3.21,5.17,.71,.38,0x76503b,wood)
 block(0,4.23,-2.97,2.49,1.05,.174,ebony,wood)
 if(blenderModel){
  const [u,v,w,h]=photoRegions.inscription
  const p=(x,y)=>pt(x,y,-2.87)
  quad(p(-1.215,4.25),p(1.215,4.25),p(1.215,5.245),p(-1.215,5.245),0xffffff,nanmuPhoto,w,h,u,v)
 }else face(0,0,4.25,-2.87,2.43,.995)
 for(const s of pair){
  block(0,4.748+s*.516,-2.874,2.4,.029,.056,bronze,brass)
  block(s*1.228,4.24,-2.87,.034,1.017,.055,bronze,brass)
 }
 // Cushion and scalloped back rest sit forward of the carved screen.
 for(const [h,w,d,c] of [[.84,2.12,1.43,trim],[.95,1.99,1.33,ebony],[1.22,1.98,1.35,ebony],[1.34,2.08,1.45,trim],[1.43,1.77,1.17,ebony]])
  block(0,h,-2.16,w,.11,d,c,wood)
 block(0,1.087,-2.16,1.89,.234,1.398,ebony,wood)
 face(3,0,1.145,-1.422,1.92,.205,0x907257)
 face(10,0,.941,-1.411,1.97,.145,0x84664f)
 // Stretched seat cushion with a soft crown and a braided edge.
 const cushion=(a,b,lift)=>pt(.76*a,1.548+lift+(1.-a**6)*(1.-b**6)*.117,-2.17+.46*b)
 for(let i=-12;i<12;i++)for(let j=-5;j<5;j++){
  const a=i/12,b=(i+1)/12,c=j/5,d=(j+1)/5
  quad(cushion(a,c,.013),cushion(b,c,.013),cushion(b,d,.013),cushion(a,d,.013),
   0xe8bd5a,brocade)
 }
 for(const side of pair)for(let i=-12;i<12;i++){
  const a=i/12,b=(i+1)/12
  quad(cushion(a,side,.014),cushion(b,side,.014),cushion(b,side,-.075),cushion(a,side,-.075),
   i%2?0xcba34d:0xd2aa52,brocade)
 }
 // The carved screen's timber frame has a projecting lip and a recessed inner bevel.
 for(const h of [1.03,3.50])block(0,h,-3.10,4.38,.041,.134,0x4f423c,wood)
 for(const a of pair){
  block(a*2.17,1.04,-3.089,.076,2.8,.15,0x433a35,wood)
  block(a*2.12,1.05,-2.994,.022,2.76,.037,0x726054,wood)
 }
 const edge=t=>1.668+.51*Math.sqrt(1-t**4)+.19*Math.exp(-8*t*t)+.019*Math.cos(19*t)
 const back=(t,f,d)=>pt(.535*t,1.609+(edge(t)-1.609)*f,
  -2.54+d+.065*(1.-t*t)*Math.sin(Math.PI*f)+.023*Math.sin(t*17.)*f)
 for(let i=-32;i<32;i++){
  const a=i/32,b=a+1/32
  quad(back(a,0,.075),back(b,0,.075),back(b,1,.075),back(a,1,.075),0xffefde,carving,.242/64,.242,.004+(i+32)*.242/64,.004)
  quad(back(a,.98,.083),back(b,.98,.083),back(b,1,.071),back(a,1,.071),0xc59847,brocade)
  quad(back(a,1,.071),back(b,1,.071),back(b,1,-.08),back(a,1,-.08),gold,brocade)
  quad(back(a,0,-.08),back(b,0,-.08),back(b,1,-.08),back(a,1,-.08),gold,brocade)
 }
 for(const s of pair){
  for(const z of [-1.71,-2.58]){
   block(s*.855,.94,z,.148,.36,.159,trim,wood)
   post(s*.8,1.48,z,.073,.057,.288,10,ebony,wood)
   post(s*.8,1.768,z,.075,.026,.074,10,trim,wood)
  }
  block(s*.8,1.729,-2.15,.125,.094,1.04,ebony,wood)
  // Two round silk bolsters and their piping.
  for(let i=0;i<24;i++){
   const p=(k,d,r=.158)=>pt(s*.537+r*Math.cos(k*Math.PI/12),1.81+r*Math.sin(k*Math.PI/12),-2.12+d)
   quad(p(i,-.399),p(i+1,-.399),p(i+1,.399),p(i,.399),0xe7bd58,brocade)
   quad(p(i,.4),p(i+1,.4),p(i+1,.42,.138),p(i,.42,.138),0xc09b4c,brass)
   quad(p(i,.42,.138),p(i+1,.42,.138),p(i+1,.431,0),p(i,.431,0),0xe7bc50,brocade)
  }
  // Long-handled fans and patterned metal finials.
  const x=s*1.24
  post(x,.87,-2.78,.027,.02,2.49,9,bronze,brass)
  lathe(x,2.81,-2.78,[[0,.05],[.19,.175],[.27,.069]],bronze)
  const fan=(a,r)=>pt(x+.39*Math.cos(a)*r,3.466+.478*Math.sin(a)*r,-2.78+.054*(1-r))
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,b=a+Math.PI/16
   const tex=t=>[.375+.106*Math.cos(t),.625+.11*Math.sin(t)]
   quad(fan(a,1),fan(b,1),fan(b,0),fan(a,0),0xc7b296,carving,0,0,0,0,[tex(a),tex(b),[.375,.625],[.375,.625]])
  }

  // Cloisonné vessels on matching tables. The legs and pierced handles are free-standing.
  function band(a,v,y,r,R,h,index,count,tint,kind=carving){
   for(let i=0;i<count*8;i++){
    const p=(k,d,b)=>pt(a+d*Math.sin(k*Math.PI/(4*count)),y+b,v+d*Math.cos(k*Math.PI/(4*count)))
    const start=(index%4)*.25+.004+(i%8)*.242/8
    quad(p(i,r,0),p(i+1,r,0),p(i+1,R,h),p(i,R,h),tint,kind,.242/8,.242,start,.754-Math.floor(index/4)*.25)
   }
  }
  for(const [u,v,floor] of [[1.96,.39,.02],[2.99,-1.85,.85]]){
   const a=u*s
   for(const [h,r] of [[.02,.395],[.15,.346],[.72,.365],[.83,.402],[.88,.363]])
    post(a,floor+h,v,r,r,.051,24,0x987650,brass)
   for(let i=0;i<6;i++){
    const t=i*Math.PI/3
    for(let j=0;j<8;j++){
     const tip=k=>{
      const r=.296-.055*Math.sin(k*Math.PI/8)
      return pt(a+r*Math.sin(t),floor+.14+.078*k,v+r*Math.cos(t))
     }
     const shape=(k,i)=>{
      const [X,Y,Z]=tip(k),r=.031+.015*Math.cos(k*Math.PI/4)
      return [X+r*Math.sin(i*Math.PI/3),Y,Z+r*Math.cos(i*Math.PI/3)]
     }
     for(let m=0;m<6;m++)quad(shape(j,m),shape(j,m+1),shape(j+1,m+1),shape(j+1,m),0x826444,brass)
    }
   }
   for(const h of [.762,.873])band(a,v,floor+h,.352,.347,.11,8,7,0xcdab81)
   const foot=floor+.987
   for(let i=0;i<3;i++){
    const t=i*Math.PI*2/3,b=a+.117*Math.sin(t),z=v+.117*Math.cos(t)
    post(b,foot,z,.042,.035,.12,10,0x286487,enamel)
    post(b,foot+.105,z,.042,.055,.049,10,bronze,brass)
   }
   lathe(a,foot+.119,v,[[0,.105],[.048,.160],[.094,.203],[.154,.223],[.213,.218],
    [.253,.184],[.282,.147],[.312,.142],[.336,.141],[.353,.177],[.369,.179],[.394,.168],
    [.438,.139],[.474,.104],[.504,.065],[.515,.04]],0x285971,enamel)
   band(a,v,foot+.174,.164,.211,.038,4,5,0x9cbdc6,decoratedEnamel)
   band(a,v,foot+.213,.211,.224,.065,4,5,0xa9c6d3,decoratedEnamel)
   band(a,v,foot+.278,.224,.210,.059,4,5,0xa9c6d3,decoratedEnamel)
   band(a,v,foot+.337,.21,.163,.042,4,5,0x93b9c6,decoratedEnamel)
   for(const [h,r] of [[.177,.163],[.406,.143],[.447,.142],[.481,.179],[.505,.18],[.595,.097]]){
    post(a,foot+h,v,r*.991,r,.0067,28,0xb4a176,brass)
    post(a,foot+h+.0067,v,r,r*.991,.0055,28,0xa88b56,brass)
   }
   lathe(a,foot+.626,v,[[0,.039],[.021,.066],[.049,.066],[.079,.052],[.104,.03],[.12,.008]],0xb39b66)
   for(const k of pair){
    // The ear is a rolled metal section, curved outward with a hollow centre.
    const handle=t=>{
     const y=.282+.29*t
     const x=.189+.071*t+.031*Math.sin(t*Math.PI*1.22)
     return [a+k*x,foot+y,v+(t-.5)*.028]
    }
    for(let j=0;j<12;j++){
     const rim=(t,i)=>{
      const [X,Y,Z]=handle(t),angle=i*Math.PI/4
      const r=.016+.006*Math.sin(t*Math.PI)
      return pt(X+r*Math.cos(angle),Y,Z+.026*Math.sin(angle))
     }
     for(let i=0;i<8;i++)quad(rim(j/12,i),rim(j/12,i+1),rim((j+1)/12,i+1),rim((j+1)/12,i),0xb4a17b,brass)
    }
    block(a+k*.228,foot+.553,v+.006,.086,.032,.067,0xb3a075,brass)
   }
  }
  // Paired incense stands beside the dais.
  lathe(3.47*s,.02,.67,[[0,.383],[.12,.374],[.19,.237],[.94,.152],[1.1,.242],[1.16,.425],[1.27,.374]],0xb68a4d)
  lathe(3.47*s,1.29,.67,[[0,.25],[.18,.328],[.38,.35],[.46,.25],[.57,.13],[.66,.174],[.76,.038]],0x344959,enamel)
 }
}
