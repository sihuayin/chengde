// V14 • land use driven massing and details. All dimensions in metres.
export function blocks({box,line,quad,surface,flush,height,d}){
 const decks=new Map(d.districts.slopes.map(([i,...r])=>[i,r]))
 function roof(i,y,type){
  const r=decks.get(i)
  if(!r)return
  const at=(u,v,h)=>[r[0]+u*(r[2]-r[0])+v*(r[6]-r[0]),y+h,r[1]+u*(r[3]-r[1])+v*(r[7]-r[1])]
  const sy=Math.hypot(r[6]-r[0],r[7]-r[1])
  const roofs=type===5?Math.max(1,Math.ceil(sy/15)):1,h=Math.min(2.45,sy*.205/roofs),tint=type===5?[0x6f929a,0x5585a2,0x8f9796][i%3]:[0x77534a,0x986455,0x525555,0x536069,0x805047][i%5]
  if(type===5&&sy>9&&Math.hypot(r[2]-r[0],r[3]-r[1])>17){
   const [x,b,z]=at(.16,.31,0),H=6+i%7
   box(x,b,z,1.05,H,1.05,0x70584a,0,.75)
   for(let q=0;q<3;q++)box(x,b+H-.73-1.15*q,z,.97,.45,.97,0xe1d4ba)
   for(let v of [.32,.36])line(at(.16,v,h+.88),at(.84,v,h+.88),.31,.31,0xb8b5ab)
   for(let u of [.36,.59,.84])line(at(u,.29,h+.72),at(u,.41,h+.72),.24,h+.72,0x736558)
  }
  for(let j=0;j<roofs;j++){
   let t=(j+.5)/roofs
   for(const side of [-1,1]){
    let q=t+side*.5/roofs
    quad(at(-.024,q,.04),at(1.024,q,.04),at(1.024,t,h),at(-.024,t,h),tint,9)
    for(const a of [0,1])quad(at(a,q,0),at(a,t,0),at(a,t,h),at(a,t,h),0xccb9a4)
   }
   line(at(-.024,t,h+.08),at(1.024,t,h+.08),.26,.22,0x534943)
  }
 }
 function accents(type,row,cx,cz,y,base,idx){
  let edge=0,best=0
  for(let i=0;i<row.length;i++){
   const a=row[i],b=row[(i+1)%row.length],l=Math.hypot(a[0]-b[0],a[1]-b[1])
   if(l>best){best=l;edge=i}
  }
  if(best<10)return
  const [x,z]=row[edge],[u,v]=row[(edge+1)%row.length]
  let a=(u-x)/best,b=(v-z)/best,s=(x-cx)*b-(z-cz)*a>0?1:-1
  const p=(w,h,f)=>[x+w*a+s*b*f,h,z+w*b-s*a*f]
  const band=(w,l,h,t,f,c,d=.23,k=0)=>line(p(w,h,f),p(l,h,f),d,t,c,k)
  const m=best*.5
  if(type===1||type===2){
   for(let off of [.8,best-.8])band(off-.46,off+.46,y+.98,y-base+1,.26,type===2?0x304f61:0xb49880,.74)
   if(type===2)for(let off=4;off<best-2;off+=4.9)band(off,off+.19,y+.55,y-base+.6,.22,0xb4c2c3,.46)
   else for(let i=1;i<4;i++)band(.15,best-.15,base+(y-base)*i*.25,.43,.18,0xebdfca,.5)
   band(.1,best-.1,y+.96,1.2,0,0xbab9ac,.63)
   band(m-4,m+4,base+3.6,.51,1.31,0x6a7779,3.4)
   band(m-3.4,m+3.4,base+3.13,3.15,.15,0x2b5159,.33)
   for(let k of [-1,1])box(...p(m+3.57*k,base,2.47),.3,3.42,.3,0xb4c5cf)
  }
  if(type===3||type===4){
   for(let h=base+3.25;h<y;h+=3.25)band(.1,best-.1,h,.38,.18,type===3?0xb46346:0x618794,.58)
   band(m-4.5,m+4.5,base+3.57,.53,1.6,0xe6dcc9,3.7)
   for(let v of [-3.9,3.9])box(...p(m+v,base,3.13),.47,3.56,.47,0xd8cebc)
   if(type===4){
    band(m-2.3,m+2.3,y+1.45,4.7,.4,0xf4f0df,.95)
    band(m-1.53,m+1.53,y-.42,.9,1.04,0xa73732,.35)
    band(m-.46,m+.46,y+.67,3.16,1.06,0xb53937,.39)
   }
  }
  if(type===5)for(let w=3.7;w<best-3;w+=8)band(w-2.55,w+2.55,base+4.3,4.42,.09,0x547180,.3)
  if(type===0&&idx%4===0&&best>18)band(m-1,m+1,y+.26,y-base,.43,0x946952,.93)
 }
 for(const [a,b,c,e] of d.districts.pitches){
  const at=(u,v,h=.38)=>{const x=a[0]+(b[0]-a[0])*u+(e[0]-a[0])*v,z=a[1]+(b[1]-a[1])*u+(e[1]-a[1])*v;return [x,height(x,z)+h,z]}
  for(let i=0;i<18;i++)for(let j=0;j<8;j++){
   const p=(s,t)=>at((i+s)/18,(j+t)/8,.63)
   quad(p(0,0),p(1,0),p(1,1),p(0,1),i%2?0x53825e:0x528d68)
  }
  for(let q of [.05,.5,.95])for(let j=0;j<8;j++)line(at(q,.05+.9*j/8,.76),at(q,.05+.9*(j+1)/8,.76),.21,.16,0xf9f1d6)
  for(let q of [.05,.95])for(let j=0;j<18;j++)line(at(.05+.9*j/18,q,.76),at(.05+.9*(j+1)/18,q,.76),.21,.16,0xf9f1d6)
  const mid=t=>at(.5+.089*Math.cos(t),.5+.147*Math.sin(t),.78)
  for(let j=0;j<32;j++)line(mid(j*Math.PI/16),mid((j+1)*Math.PI/16),.21,.18,0xffffff)
 }
 function detail(r,cx,cz,y,base,idx,type,floors){
  const mall=idx===11176,industrial=type===5
  for(let j=0;j<r.length;j++){
   const [x,z]=r[j],[u,v]=r[(j+1)%r.length],L=Math.hypot(u-x,v-z)
   if(L<4)continue
   const a=(u-x)/L,b=(v-z)/L,s=(x-cx)*b-(z-cz)*a>0?1:-1
   const p=(t,h,d)=>[x+t*a+b*s*d,h,z+t*b-a*s*d]
   const strip=(t,l,h,d,W,H,c,k=0)=>line(p(t,h,d),p(t+l,h,d),W,H,c,k)
   if(mall){
    strip(0,L,y+.88,.12,.4,1.33,0x514238)
    strip(0,L,y+.51,.41,.22,.18,0xecc280,3)
    strip(0,L,base+4.86,.35,.92,1.51,0x424849)
    strip(0,L,base+3.56,1.07,2.02,.18,0x947655)
    strip(0,L,base+7.34,.32,.59,.51,0xbcb298)
    for(let t=.37;t<L;t+=2.42){
     strip(t,.16,y-.26,.48,.85,y-base-5.13,0xb9986b)
     strip(t+.2,.079,y-.26,.52,.65,y-base-5.13,0x574642)
     strip(t,.29,base+3.54,1.75,.3,3.54,0x3f5051)
    }
    for(let t=2.1;t<L-1.52;t+=4.71)strip(t-1.38,2.76,base+3.46,.17,.31,3.64,0x335b65,8)
   }else if(industrial&&L>13){
    strip(0,L,y+.13,.03,.34,.47,0x495f70)
    for(let t=2;t<L;t+=6.8)strip(t,.22,y,.26,.53,y-base+.5,0x7b8790)
    if(j===0||j===2)strip(1.5,6,base+4.57,.37,.23,4.72,0x637181,9)
   }else if(floors>=10){
    for(let t=2;t<L-1;t+=9.2)strip(t,.64,y+.61,.225,.55,y-base+.4,0x626876)
    for(let h=base+6.6;h<y;h+=13)strip(0,L,h,.08,.51,.34,0xf5e9ce)
   }else if(floors>2&&L>12){
    strip(0,L,y+.14,.15,.59,.47,0x6b5950)
    strip(0,L,base+3.6,.21,.72,.32,0xe2d8c8)
   }
  }
  if(mall){
   for(const [X,Z] of [[-751,225],[-739,262]]){
    box(X,y,Z,22,1.6,21,0xb1a383)
    for(let j=-3;j<=3;j++){
     box(X+j*2.94,y+1.6,Z,2.85,.45,19,0x53747e,8)
     box(X+j*2.94,y+2.06,Z,.14,.12,19,0xb7b2a9)
     for(let k=-3;k<=3;k++)box(X+j*2.94,y+2.063,Z+k*2.6,2.95,.1,.073,0xb2b8b3)
    }
   }
   for(let i=0;i<6;i++){
    let x=-778+i*2.87
    box(x,y,222,2.43,2.62,4.51,0xcabfb1)
    for(let k=-2;k<=2;k++)box(x,y+2.63,222+k*.71,2.08,.16,.48,0x44494d)
   }
  }
 }
 return {roof,accents,detail}
}
