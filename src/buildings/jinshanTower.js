import {beamX,beamZ,dressedFoundation,historicTile,jinshanPainting,jinshanPane,nanmu,paintedBracket,paintedPost,roundLacquerPost,stoneCoping} from '../core/surfaceKinds.js'
import {bracketCarrier,cornerCarrier} from './jinshanEaves.js'

// Visible proportions interpreted from Golden Hill Isle 2 / 3 (H2v5o68z,
// CC0). Coordinates retain the existing pavilion platform and approach.
export const jinshanTiers=[
 {base:0,storey:4.63,width:12.8,depth:11.7,core:9.1,coreDepth:8.4,roofWidth:17.0,roofDepth:15.5,rise:2.48},
 {base:5.52,storey:4.03,width:10.0,depth:9.1,core:7.25,coreDepth:6.65,roofWidth:13.8,roofDepth:12.6,rise:2.12},
 {base:10.49,storey:3.72,width:7.65,depth:7.05,core:5.55,coreDepth:5.1,roofWidth:11.2,roofDepth:10.3,rise:1.82}
]

// Lower roofs end just beneath the next veranda deck. They must not continue
// through its floor and balustrade as a complete hip roof would.
export function jinshanRoofPoint(tier,u,v,t){
 const s=jinshanTiers[tier],next=jinshanTiers[tier+1]
 const eave=s.base+s.storey+.05
 const halfWidth=s.roofWidth*.5,halfDepth=s.roofDepth*.5
 const innerWidth=next?next.width*.5+.17:halfWidth-s.roofDepth*.43
 const innerDepth=next?next.depth*.5+.17:0
 const rise=next?next.base-.065-eave:s.rise
 return [u*(halfWidth+(innerWidth-halfWidth)*t),
  eave+rise*(.47*t+.53*t*t)+.38*(u*v)**6*(1-t)**2,
  v*(halfDepth+(innerDepth-halfDepth)*t)]
}

export function jinshanTower({box,line,quad,drum,height,flush,placeLamp}){
 const X=53,Z=-856,Y=height(X,Z)+8
 const at=(x,y,z)=>[X+x,Y+y,Z+z]
 const red=0x934d40,dark=0x50362b,teal=0x4c7561,green=0x839b77,gold=0xb59c66,stone=0xb4aa96
 // Subtle, chamfered paving sits only centimetres above the existing slab.
 // Stair tread positions and all navigation heights remain untouched.
 function flag(x,y,z,w,d,seed){
  const chip=.025+.018*(.5+.5*Math.sin(seed*2.19)),bevel=.023
  const outline=(inset,h)=>[[-w/2+chip,-d/2], [w/2-chip,-d/2], [w/2,-d/2+chip],
   [w/2,d/2-chip],[w/2-chip,d/2],[-w/2+chip,d/2],[-w/2,d/2-chip],[-w/2,-d/2+chip]]
   .map(([u,v])=>at(x+u*(1-inset*2/w),h,z+v*(1-inset*2/d)))
  const low=outline(0,y),top=outline(bevel,y+.016)
  const colors=[0xb9b09e,0xc1b7a3,0xb6ad9b,0xbdb4a0]
  const tint=colors[seed%4]
  for(let i=0;i<8;i++)quad(low[i],low[(i+1)%8],top[(i+1)%8],top[i],tint,stoneCoping)
  for(let i=1;i<7;i++)quad(top[0],top[i],top[i+1],top[i+1],tint,stoneCoping)
 }
 // axis 0: front/back; axis 1: side elevations. All beams follow their grain.
 function facePoint(axis,side,u,h,v){return axis?at(side*v,h,u):at(u,h,side*v)}
 function faceBox(axis,side,u,h,v,w,r,d,color,kind){
  box(...facePoint(axis,side,u,h,v),axis?d:w,r,axis?w:d,color,kind)
 }
 function painting(axis,side,u,h,v,w,r,index){
  const uv=index%4*.25+.008,V=.992-Math.floor(index/4)*.25
  const p=(a,b)=>facePoint(axis,side,u+a*w,h+b*r,v)
  quad(p(-.5,0),p(.5,0),p(.5,1),p(-.5,1),0xffffff,jinshanPainting,.234,-.234,uv,V)
 }
 function rail(axis,side,half,depth,base,entrance=false){
  const count=Math.ceil(half*2/.88)
  for(let i=0;i<count;i++){
   const a=-half+2*half*i/count,b=-half+2*half*(i+1)/count,u=(a+b)*.5,w=b-a
   if(entrance&&Math.abs(u)<2.02)continue
   const q=(t,h,v=depth)=>facePoint(axis,side,t,base+h,v)
   line(q(a,1.02),q(b,1.02),.13,.095,green,paintedBracket)
   line(q(a,.26),q(b,.26),.10,.085,teal,paintedBracket)
   faceBox(axis,side,a,base+.13,depth,.072,.97,.085,teal,paintedPost)
   faceBox(axis,side,u,base+.43,depth,.046,.37,.073,gold,paintedPost)
   line(q(a+.12,.77),q(b-.12,.77),.064,.052,green,paintedBracket)
   for(const sign of [-1,1])faceBox(axis,side,u+sign*w*.22,base+.53,depth,.041,.25,.067,green,paintedPost)
  }
 }
 box(...at(0,-.54,0),16,.54,16,stone,dressedFoundation)
 box(...at(0,-.10,0),16.28,.14,16.28,0xc4bba8,stoneCoping)
 // The last existing step ends south of the terrace. A short level landing
 // joins its tread to the pavilion floor without moving the stair or arrival.
 box(...at(0,-.29,10.55),4.12,.29,5.20,stone,dressedFoundation)
 box(...at(0,-.025,10.55),4.16,.055,5.22,0xbeb49f,stoneCoping)
 for(let row=0;row<11;row++)for(let col=0;col<10;col++){
  const x=(col-4.5)*1.62,z=(row-5)*1.47
  if(Math.abs(x)<5.85&&Math.abs(z)<5.2)continue
  flag(x,.041,z,1.605,1.455,row*11+col)
 }
 for(let row=0;row<7;row++)for(let side=0;side<2;side++)
  flag((side-.5)*2.06,.032,8.38+row*.72,2.043,.706,row*2+side)
 for(const [tier,s] of jinshanTiers.entries()){
  const {base,storey,width,depth,core,coreDepth}=s
  box(...at(0,base+.014,0),width+.39,.15,depth+.39,tier?0x6d5543:0xb4a992,tier?beamX:stoneCoping)
  box(...at(0,base+storey-.38,0),width,.17,depth,dark,beamX)
  for(const axis of [0,1])for(const side of [-1,1]){
   const half=(axis?depth:width)*.5,wall=(axis?core:coreDepth)*.5
   const coreSpan=axis?coreDepth:core,postDepth=(axis?width:depth)*.5
   const along=axis?beamZ:beamX
   const floor=base+.15,screenHeight=storey-1.17
   // Grey brick is restricted to the short lower skirt; upper storeys are timber.
   faceBox(axis,side,0,floor,wall,coreSpan,tier?.25:.65,.24,tier?dark:0x77786d,tier?paintedPost:dressedFoundation)
   const leaves=8,leafWidth=coreSpan/leaves
   for(let j=0;j<leaves;j++){
    const u=(j+.5-leaves*.5)*leafWidth,bottom=floor+(tier?.24:.62)
    const glassHeight=screenHeight-(tier?.24:.62)-.78
    // A deep, opaque interior avoids transparent sorting and shows parallax
    // behind the individual timber fretwork. It never projects into the gallery.
    faceBox(axis,side,u,bottom,wall-.43,leafWidth*.96,screenHeight-(tier?.24:.62),.07,0x56544b,nanmu)
    faceBox(axis,side,u,bottom+.10,wall+.010,leafWidth*.74,.66,.07,red,paintedPost)
    const paneBase=bottom+.81,paneWidth=leafWidth*.78
    const p=(a,b)=>facePoint(axis,side,u+a*leafWidth,paneBase+b*glassHeight,wall-.30)
    quad(p(-.40,0),p(.40,0),p(.40,1),p(-.40,1),0x67756a,jinshanPane,1,1)
    // Short return jambs and a sill make the 0.35 m reveal readable at an angle.
    for(const k of [-1,1]){
     faceBox(axis,side,u+k*leafWidth*.414,paneBase,wall-.115,.038,glassHeight,.43,dark,along)
     faceBox(axis,side,u+k*leafWidth*.455,bottom,wall+.086,.045,screenHeight-(tier?.24:.62)+.06,.14,red,paintedPost)
    }
    // Rectangular returns follow the photographed grid instead of a diagonal
    // procedural diamond. Repeated lines are thick enough for moving views.
    for(let bar=0;bar<=4;bar++)faceBox(axis,side,u+paneWidth*(bar/4-.5),paneBase,wall+.052,.022,glassHeight,.038,0x9a8461,along)
    for(let row=0;row<=6;row++){
     const h=paneBase+glassHeight*row/6
     faceBox(axis,side,u,h,wall+.053,paneWidth,.021,.040,0x9a8461,along)
     if(row===1||row===5)faceBox(axis,side,u,h+.057,wall+.054,paneWidth,.018,.041,0x8b7759,along)
    }
    for(const h of [.76,.83,screenHeight-(tier?.24:.62)-.01])faceBox(axis,side,u,bottom+h,wall+.096,leafWidth*.91,.051,.17,gold,along)
    if(!tier)painting(axis,side,u,bottom+.13,wall+.052,leafWidth*.68,.57,4)
   }
   // Three bays, freestanding red posts and an open gallery in front of the core.
   for(let j=0;j<=3;j++){
    const u=half*(j/1.5-1)
    drum(...facePoint(axis,side,u,base+.12,postDepth),tier?.205:.255,tier?.177:.219,storey-.20,16,red,roundLacquerPost)
    drum(...facePoint(axis,side,u,base+.055,postDepth),tier?.25:.31,tier?.235:.29,.13,16,stone,stoneCoping)
    const scale=[1,.88,.78][tier]
    bracketCarrier({quad,point:(a,b,c)=>facePoint(axis,side,a,b,c)},u,base+storey-.70*scale,postDepth,scale,axis)
    // Transverse beams visibly bridge the depth of the veranda.
    line(facePoint(axis,side,u,base+storey-.41,wall),facePoint(axis,side,u,base+storey-.41,postDepth+.49),.18,.20,dark,axis?beamX:beamZ)
   }
   const beamHeight=Math.max(.38,.54*width/12.8)
   faceBox(axis,side,0,base+storey-beamHeight-.07,postDepth,half*2+.34,beamHeight,.30,teal,paintedBracket)
   // Each bay has its own framed painting panel; the source strip's proportions
   // are preserved instead of stretching one small crop across a whole facade.
   for(let bay=0;bay<3;bay++){
    const span=half*2/3
    painting(axis,side,(bay-1)*span,base+storey-beamHeight-.015,postDepth+.164,span-.52,beamHeight-.115,bay===1?3:5+bay%2)
   }
   for(const h of [-.46,-.08])faceBox(axis,side,0,base+storey+h,postDepth+.022,half*2+.30,.042,.37,gold,along)
   // Only the photographed front gets the source plaques. Other elevations
   // retain timber panels, since their inscriptions are not visible in reference.
   if(axis===0&&side===1){
    const plaqueWidth=[3.52,3.12,2.66][tier]
    faceBox(axis,side,0,base+storey-1.24,wall+.16,plaqueWidth+.15,.74,.16,dark,paintedBracket)
    painting(axis,side,0,base+storey-1.19,wall+.25,plaqueWidth,.61,tier)
   }
   // Lower front has a clear arrival; side and upper rails remain continuous.
   rail(axis,side,half,postDepth+.10,base+.14,!tier&&axis===0&&side===1)
   faceBox(axis,side,0,base+.18,wall+.15,coreSpan+.15,.075,.36,dark,along)
  }
  // Warm window spill follows the existing dusk/night system at restrained power.
  if(!tier)for(const side of [-1,1])placeLamp(...at(side*3.65,2.52,4.4),.48,false)
  roof(s,tier)
 }
 flush()

 function roof(s,tier){
  const {base,storey,roofWidth:w,roofDepth:d,rise}=s
  const next=jinshanTiers[tier+1],run=next?(d-next.depth-.34)*.5:d*.5
  const hip=next?(w-next.width-.34)*.5:d*.43
  const roofRise=next?next.base-.065-(base+storey+.05):rise
  const corner=(u,v,t)=>at(...jinshanRoofPoint(tier,u,v,t))
  for(let face=0;face<4;face++){
   const pt=(u,t)=>face===0?corner(u,1,t):face===1?corner(1,-u,t):face===2?corner(-u,-1,t):corner(-1,u,t)
   const tile=(p,t)=>[(p[face%2?2:0]-(face%2?Z:X))/.32,t*Math.hypot(face%2?hip:run,roofRise)/.34]
   for(let k=0;k<16;k++)for(let row=0;row<10;row++){
    const a=-1+k/8,b=a+.125,t=row/10,n=(row+1)/10
    const A=pt(a,t),B=pt(b,t),C=pt(b,n),D=pt(a,n)
    quad(A,B,C,D,0x818175,historicTile,0,0,0,0,[tile(A,t),tile(B,t),tile(C,n),tile(D,n)])
    if(!row){
     line(A,B,.125,.105,0x7e5140,paintedBracket)
     const soffit=p=>[X+(p[0]-X)*.83,p[1]-.27,Z+(p[2]-Z)*.83]
     quad(A,B,soffit(B),soffit(A),dark,face%2?beamX:beamZ)
    }
   }
   for(let row=0;row<10;row++)line(pt(1,row/10),pt(1,(row+1)/10),.17,.11,0x827a66,stoneCoping)
   const count=Math.ceil((face%2?d:w)/.34)
   for(let i=1;i<count;i++){
    const u=i*2/count-1,p=pt(u,0),q=pt(u,.37)
    const scale=[1,.88,.78][tier]
    line([p[0],p[1]-.16*scale,p[2]],[q[0],q[1]-.23*scale,q[2]],.067*scale,.075*scale,0x6c6650,paintedBracket)
    const center=[p[0],p[1]-.045,p[2]]
    const tangent=face%2?[0,0,1]:[1,0,0]
    const outward=face===0?[0,0,1]:face===1?[1,0,0]:face===2?[0,0,-1]:[-1,0,0]
    const ring=(j,r)=>[center[0]+tangent[0]*r*Math.cos(j*Math.PI/4)+outward[0]*.085,
     center[1]+r*Math.sin(j*Math.PI/4),center[2]+tangent[2]*r*Math.cos(j*Math.PI/4)+outward[2]*.085]
    for(let j=0;j<8;j++)quad(ring(j,.071*scale),ring(j+1,.071*scale),ring(j+1,.039*scale),ring(j,.039*scale),0x858273,stoneCoping)
   }
  }
  for(const sx of [-1,1])for(const sz of [-1,1])cornerCarrier({line,point:at},sx,sz,tier,s,corner)
  if(!next){
   line(corner(-1,0,1),corner(1,0,1),.24,.16,0x827a67,stoneCoping)
   for(const side of [-1,1]){
    const p=corner(side,0,1)
    drum(p[0],p[1]-.02,p[2],.14,.062,.34,8,0x827a67,stoneCoping)
   }
  }
 }
}
