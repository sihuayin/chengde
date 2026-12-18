import {westRockSurface} from '../core/surfaceKinds.js'

// Authored western escarpment, in the existing Jinshan coordinate system.
// Part heights and radial setbacks differ; no repeated three-course stack.
export const westRockParts=[
 {a:2.70,b:3.25,rows:[[-.72,12.55,-.018],[1.45,12.80,.012],[3.85,11.62,.035],[4.85,10.75,-.015]],ridge:[0,.38,-.12,.10],tilt:.32,heights:[0,.36,-.27,0]},
 {a:2.73,b:3.20,rows:[[4.42,10.98,.015],[5.10,11.15,-.015],[6.16,10.82,-.005],[6.42,9.30,.008],[7.67,8.91,.018]],ridge:[.12,-.22,.31,0],tilt:-.14,heights:[.02,-.31,.24,0]},
 {a:3.23,b:3.86,rows:[[-.66,12.95,.016],[2.26,12.25,-.018],[2.57,11.73,-.012],[4.86,11.86,.019],[5.63,11.45,.021],[5.87,9.76,.012],[7.69,9.14,.008]],ridge:[0,-.16,-.27,.23,.36,-.03],tilt:.26,
  fractions:[0,.19,.39,.59,.80,1],heights:[0,.39,.18,-.30,-.16,0]},
 {a:3.84,b:4.34,rows:[[-.70,12.26,-.008],[1.38,12.69,.025],[4.10,11.42,-.012],[5.20,11.15,.018],[5.52,9.89,.020],[7.64,9.15,.012]],ridge:[.18,.31,-.25,0],tilt:-.30,heights:[0,-.24,.32,0]}
]
const standardFractions=[0,.30,.68,1]
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=v=>{const l=Math.hypot(...v);return v.map(n=>n/Math.max(l,1e-10))}
const normal=([a,b,c])=>unit(cross(sub(b,a),sub(c,a)))
const fold=tris=>{const [a,b]=tris.map(normal);return a.reduce((s,n,i)=>s+n*b[i],0)}
// Pick the diagonal that introduces the gentler false fold on a warped face.
export function fractureTriangles(A,B,C,D){
 const first=[[A,B,C],[A,C,D]],second=[[A,B,D],[B,C,D]]
 return fold(first)>=fold(second)?first:second
}
export function westRockPart(quad,height,part){
 const {a,b,rows,ridge,tilt}=part,origin=height(53,-856)
 const fractions=part.fractions||standardFractions,count=fractions.length+2
 const rings=rows.map(([h,r,shift],row)=>{
  const outside=fractions.map((t,i)=>{
   const angle=a+(b-a)*t+shift*(1-Math.abs(2*t-1)*.28)
   const scar=part.a===3.23&&row===2&&i===1?-.22:
    part.a===3.84&&row===2&&i===2?-.18:0
   // Shoulder offsets die towards the ends. The front is not an entire
   // annular step: local returns and interruptions stop the bedding line.
   const pinch=part.a===3.23?[.55,.68,.12,.70,.62,.58][i]:
    part.a===2.73?[.40,.05,.50,.55][i]:part.a===3.84?[.50,.10,.48,.50][i]:0
   const outerRow=part.a===3.23?4:part.a===2.73?2:part.a===3.84?3:-9
   const shoulder=row===outerRow?-pinch:row===outerRow+1?pinch:0
   const radius=r+ridge[i]*(row===0?.55:1)+scar+shoulder
   const weight=row===0?.16:row===rows.length-1?.08:1
   const y=origin+h+tilt*(t-.5)*(row===0?.5:1)+(part.heights?.[i]||0)*weight
   return [53+Math.cos(angle)*radius,y,-856+Math.sin(angle)*radius]
  })
  // Flat interior closure lives inside the existing enclosed support core.
  return [...outside,[53+Math.cos(b+shift)*7.55,origin+h,-856+Math.sin(b+shift)*7.55],
   [53+Math.cos(a+shift)*7.55,origin+h,-856+Math.sin(a+shift)*7.55]]
 })
 const tris=[]
 for(let row=0;row<rings.length-1;row++)for(let i=0;i<count;i++){
  const j=(i+1)%count,A=rings[row][i],B=rings[row][j],C=rings[row+1][j],D=rings[row+1][i]
  tris.push(...fractureTriangles(A,B,C,D))
 }
 for(let i=1;i<count-1;i++)tris.push([rings[0][0],rings[0][i+1],rings[0][i]],
  [rings.at(-1)[0],rings.at(-1)[i],rings.at(-1)[i+1]])
 const volume=tris.reduce((sum,[A,B,C])=>{
  const a=A.map((v,i)=>v-[53,origin,-856][i]),b=B.map((v,i)=>v-[53,origin,-856][i]),c=C.map((v,i)=>v-[53,origin,-856][i])
  return sum+(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6
 },0)
 const uv=p=>{let a=Math.atan2(p[2]+856,p[0]-53);if(a<0)a+=Math.PI*2;return [a*12,p[1]-origin]}
 for(const tri of tris){
  const [A,B,C]=volume>0?tri:[tri[0],tri[2],tri[1]]
  quad(A,B,C,C,0xafa58f,westRockSurface,0,0,0,0,[uv(A),uv(B),uv(C),uv(C)])
 }
}
export function westRock({quad,height}){
 for(const part of westRockParts)westRockPart(quad,height,part)
}
