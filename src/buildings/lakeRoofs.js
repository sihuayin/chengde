import {historicTile,paintedBracket,paintedPost,stoneCoping,jinshanPane} from '../core/surfaceKinds.js'

// These small auxiliary buildings are visible beyond Yanyu on the flight
// across the lake. The footprint comes from the map. Roof profiles are inferred.
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function lakeRoofPlan(ring){
 // Keep concave halls and pavilions on their own architecture pass.
 return ring.length===4&&ring.every(([x,z],i)=>x>=-265&&x<=-65&&z>=-1020&&z<=-770&&distance(ring[i],ring[(i+1)%4])>4)
}

export function lakeRoof(ring,y,base,floors,line,writer){
 const {quad}=writer
 const offset=distance(ring[0],ring[1])>distance(ring[1],ring[2])?0:1
 const [a,b,c,d]=ring.map((_,i)=>ring[(i+offset)%4])
 const w=distance(a,b),l=distance(b,c)
 const rise=Math.min(3.6,l*.26),end=Math.min(.42,l*.44/w)
 const point=(u,v,t)=>{
  u=.5+(u-.5)*(1+1.52/w-(1.52/w+2*end)*t)
  v=.5+(v-.5)*(1+1.52/l)*(1-t)
  const at=k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v
  const lift=.36*(Math.abs((u-.5)*2)/(1+1.52/w))**5*(1-t)**3
  return [at(0),y+.36+rise*t*(.64+.36*t)+lift,at(1)]
 }
 const side=(i,s,t)=>i===0?point(s,0,t):i===1?point(1,s,t):i===2?point(1-s,1,t):point(0,1-s,t)
 for(let i=0;i<4;i++){
  const span=i%2?l:w
  const uv=(s,t)=>[(s-.5)*(span+1.52-t*(1.52+(i%2?l:2*w*end)))/.39,t*l*1.31]
  for(let k=0;k<8;k++){
   const left=k/8,right=(k+1)/8
   const fascia=s=>side(i,s,0).map((v,j)=>j===1?v-.22:v)
   line(side(i,left,0),side(i,right,0),.22,.29,0x61382a,paintedBracket)
   line(fascia(left),fascia(right),.28,.076,0x486457,paintedBracket)
   for(let row=0;row<5;row++){
    const t=row/5,h=(row+1)/5
    if(i%2&&row===4){
     const start=writer.count
     for(const [u,v] of [[left,t],[right,t],[.5,h]])
      writer.vertex(side(i,u,v),0x555e5c,historicTile,...uv(u,v))
     writer.triangle(start,start+1,start+2)
     continue
    }
    quad(side(i,left,t),side(i,right,t),side(i,right,h),side(i,left,h),
     0x555e5c,historicTile,0,0,0,0,[uv(left,t),uv(right,t),uv(right,h),uv(left,h)])
   }
  }
  for(let j=0;j<5;j++)line(side(i,0,j/5),side(i,0,(j+1)/5),.28,.19,0x707369,stoneCoping)
 }
 const ridge=t=>point(t,.5,1)
 line(ridge(0),ridge(1),.36,.23,0x696e64,stoneCoping)

 // Project the bays along each surveyed wall, including the slight skew
 // between its ends. The front faces stay within the eaves.
 const cx=(a[0]+b[0]+c[0]+d[0])/4,cz=(a[1]+b[1]+c[1]+d[1])/4
 const storey=(y-base-.72)/floors
 for(let i=0;i<4;i++){
  const p=ring[i],q=ring[(i+1)%4],length=distance(p,q)
  const dx=(q[0]-p[0])/length,dz=(q[1]-p[1])/length
  const sign=Math.sign((p[0]-cx)*dz-(p[1]-cz)*dx)
  const pt=(s,h,out=0)=>[p[0]+s*dx+sign*out*dz,h,p[1]+s*dz-sign*out*dx]
  const panel=(left,right,low,high,out,color,k)=>quad(pt(left,low,out),pt(right,low,out),pt(right,high,out),pt(left,high,out),color,k)
  const count=Math.max(2,Math.round(length/3.45)),step=length/count
  line(pt(0,base+.63),pt(length,base+.63),.36,1.24,0x92897a,stoneCoping)
  line(pt(0,y+.36),pt(length,y+.36),.68,.89,0x522c23,paintedBracket)
  for(let j=0;j<=count;j++){
   const x=j*step
   line(pt(x-.13,y),pt(x+.13,y),.35,y-base-.59,0x7f3025,paintedPost)
  }
  for(let h=0;h<floors;h++){
   const sill=base+.72+h*storey
   line(pt(0,sill),pt(length,sill),h?.68:.47,h?.41:.14,h?0x513831:0xb0a897,h?paintedBracket:stoneCoping)
   for(let j=0;j<count;j++){
    const x=(j+.5)*step,left=x-.407*step,right=x+.407*step
    const low=sill+(h===0&&j===Math.floor(count/2)?.03:.59),high=sill+storey-.63
    panel(left,right,low,high,.045,0x486060,jinshanPane)
    // Recessed sill, lintel, and a short return under each roof bay.
    for(const t of [low,high])line(pt(left-.1,t+.062,.13),pt(right+.1,t+.062,.13),.19,.14,0x6c3127,paintedBracket)
    if(h===floors-1){
     line(pt(left,y-.28,.26),pt(right,y-.28,.26),.16,.22,0x32554f,paintedBracket)
     for(const side of [left,right])line(pt(side-.16,y-.15,.32),pt(side+.16,y-.15,.32),.51,.27,0x875339,paintedBracket)
    }
    for(let k=0;k<=4;k++){
     const u=left+(right-left)*k/4
     panel(u-.046,u+.046,low,high,.084,0x81392c,paintedPost)
    }
    for(const t of [low,high-.64,high])
     panel(left-.06,right+.06,t-.067,t+.067,.098,0x612e25,paintedBracket)
   }
  }
 }
}

// Recessed side bays for the smaller lake halls, facing the water.
export function flankWindows(x,y,z,w,l,box){
 const bays=Math.max(2,Math.round((l-2)/3.25)),step=(l-2)/bays
 for(const s of [-1,1]){
  const plane=x+s*(w/2-1)
  box(plane,y+.91,z,.24,.61,l-2,0x908b7e,stoneCoping)
  for(const h of [1.79,3.99])box(plane+s*.148,y+h,z,.26,.12,l-1.89,0x733629,paintedBracket)
  for(let i=0;i<=bays;i++){
   const axis=z+(i-bays*.5)*step
   box(plane+s*.19,y+1.04,axis,.24,3.63,.22,0x81382b,paintedPost)
   box(plane+s*.19,y+.91,axis,.41,.24,.4,0x918471,stoneCoping)
   box(plane+s*.22,y+4.44,axis,.78,.26,.67,0x395951,paintedBracket)
   box(plane+s*.42,y+4.68,axis,1.03,.14,.89,0x8b6544,paintedBracket)
  }
  for(let i=0;i<bays;i++){
   const mid=z+(i+.5-bays/2)*step
   box(plane+s*.038,y+1.76,mid,.09,2.24,step*.75,0x425b59,jinshanPane)
   for(const h of [1.68,3.24,4.01])
    box(plane+s*.109,y+h,mid,.16,.105,step*.82,0x6e3528,paintedBracket)
   for(const j of [-2,-1,0,1,2])
    box(plane+s*.103,y+1.76,mid+j*step*.175,.097,2.25,.072,0x874234,paintedPost)
  }
 }
}
