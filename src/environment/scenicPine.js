// Mature lakeside pines, in metres per metre of tree height. Near branches and
// the distant silhouette use this same skeleton; dimensions remain estimated.
export const scenicPineProfiles=[
 {lean:.067,bend:-.036,start:.50,reach:.356,empty:.08,arms:16},
 {lean:-.091,bend:.043,start:.47,reach:.371,empty:2.34,arms:17},
 {lean:.031,bend:.054,start:.59,reach:.333,empty:4.14,arms:15}
]
const {sin,cos,PI}=Math
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0)
const unit=v=>{const length=Math.hypot(...v);return v.map(n=>n/length)}
// Orient the wide sprig across a branch, mostly parallel to its bedding plane.
function fanTurn(a,b){
 const v=unit(b.map((n,i)=>n-a[i])),side=unit(cross([0,0,1],v)),flat=unit(cross([0,1,0],v))
 return Math.atan2(dot(v,cross(side,flat)),dot(side,flat))
}
export function scenicPine(shape){
 const hero=shape===3
 const p=scenicPineProfiles[hero?0:shape],branches=[],sprigs=[]
 let seed=19271+shape*719
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t)
 const axis=h=>[p.lean*h*h+.012*sin(h*12+shape)*h,h,p.bend*Math.max(0,h)**1.7+.016*sin(h*8)*h]
 const stem=(a,b,r,d)=>branches.push({a,b,r,d})
 const curvePoint=(a,b,c,d,t)=>a.map((v,i)=>.5*((2*b[i])+(-v+c[i])*t+
  (2*v-5*b[i]+4*c[i]-d[i])*t*t+(-v+3*b[i]-3*c[i]+d[i])*t*t*t))
 function curved(points,radii,steps){
  for(let i=0;i<points.length-1;i++){
   const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)]
   let prev=b
   for(let j=1;j<=steps;j++){
    const t=j/steps,next=j===steps?c:curvePoint(a,b,c,d,t)
    stem(prev,next,radii[i]+(radii[i+1]-radii[i])*(j-1)/steps,radii[i]+(radii[i+1]-radii[i])*t)
    prev=next
   }
  }
 }
 let last=axis(-.025)
 for(let i=1;i<=12;i++){
  const h=i/12,next=axis(h),r=.003+.022*(1-(i-1)/12)**1.15
  branches.push({a:last,b:next,r,d:.003+.022*(1-h)**1.15,trunk:true});last=next
 }
 for(let i=0;i<6;i++){
  const a=i*2.399+.23*random(),r=.055+.029*random()
  const elbow=[sin(a)*r*.53,.012,cos(a)*r*.53]
  stem(axis(.064),elbow,.013,.0068)
  stem(elbow,[sin(a+.12)*r,-.014,cos(a+.12)*r],.0068,.0013)
 }
 if(hero){
  for(const [j,angle] of [[3,.56],[4,2.4],[5,4.91]]){
   const p=axis(j/12),q=[p[0]+sin(angle)*.052,p[1]+.015,p[2]+cos(angle)*.052]
   stem(p,q,.009,.0046)
   stem(q,[q[0]+sin(angle+.5)*.046,q[1]+.043,q[2]+cos(angle+.5)*.046],.0046,.0013)
  }
 }
 const heroArms=[[.49,2.61,.93],[.56,4.39,.84],[.60,1.31,.88],[.65,3.44,1.02],
  [.71,5.26,.90],[.76,2.13,.96],[.81,4.02,.82],[.86,.42,.58],[.90,2.86,.70],[.945,5.02,.48]]
 const armCount=hero?heroArms.length:p.arms
 for(let i=0;i<armCount;i++){
  const b=i/(armCount-1),a=hero?heroArms[i][1]:i*2.399+.12*sin(i*3.7+shape)
  const y=hero?heroArms[i][0]:p.start+(.925-p.start)*b+(random()-.5)*.045,trunk=axis(y)
  const opening=Math.max(0,cos(a-p.empty))**2
  const r=p.reach*(hero?heroArms[i][2]:(.72+.27*sin(PI*b))*(.87+.22*random()))*(1-.70*opening)
  const at=(reach,h,angle=a)=>[trunk[0]+sin(angle)*reach,y+h,trunk[2]+cos(angle)*reach]
  const elbow=at(r*.36,-.050,a+.17),joint=at(r*.73,-.031,a-.075),tip=at(r,.008+.023*random(),a+.045)
  const radius=.0101*(1-.54*b)
  curved([trunk,elbow,joint,tip],[radius,radius*.66,.0031,.0009],hero?3:2)
  for(let fork=0;fork<(hero?5:opening>.65?3:4);fork++){
   const side=fork%2?-1:1,direction=a+side*(.25+.15*random())
   // Attach forks to the actual curved carrier, rather than an imaginary
   // straight line through the elbow and tip.
   const start=hero?(fork<3?
    curvePoint(trunk,elbow,joint,tip,.18+fork*.34):
    curvePoint(elbow,joint,tip,tip,.18+(fork-3)*.44)):
    curvePoint(elbow,joint,tip,tip,.06+fork*.20)
   const end=at(r*(hero?.48+.12*fork:.77+.069*fork),.018+.031*random(),direction)
   const mid=mix(start,end,.54);mid[1]-=.015
   curved([start,mid,end],[.00235,.00125,.00048],hero?2:1)
   for(let k=0;k<(hero?4:3);k++){
    const forkAt=t=>t<.5?curvePoint(start,start,mid,end,t*2):curvePoint(start,mid,end,end,(t-.5)*2)
    const angle=direction+side*(.21+k*.33),anchor=hero?forkAt(.18+k*.20):mix(mid,end,.04+k*.25)
    const terminal=hero?forkAt(.40+k*.19):mix(mid,end,Math.min(1,.35+k*.24))
    const length=.057+.023*random()
    const peak=[terminal[0]+sin(angle)*length,terminal[1]+(hero?.008+.030*random()+.009*Math.sin(i*1.7+fork):.022+.016*random()),terminal[2]+cos(angle)*length]
    const width=(hero?.110+.019*random():.094+.023*random())*(k>1?.88:1),retention=.19+.73*random()
    if(hero){
     const lift=.008*Math.sin(i*2.1+fork*1.7)+(k%2?-.008:.006)
     peak[1]+=lift
     stem(anchor,peak,.00085,.00018)
    }
    const turn=hero?fanTurn(anchor,peak)+.24*Math.sin(i+fork*1.9+k):.32+side*.37+k*.83
    sprigs.push({a:anchor,b:peak,width,turn,retention})
    if((fork+i+k)%3===0)sprigs.push({a:anchor.map((v,j)=>v+[.002,hero?-.019:-.009,-.003][j]),
     b:peak.map((v,j)=>v+[-.007,hero?-.024:-.013,.008][j]),width:width*.86,turn:hero?turn+.90:1.68+side*.26,retention})
   }
  }
 }
 // Tuck terminal growth into the open side as well as shortening main arms.
 // Otherwise a fork can curl back across the intended eave sightline.
 const tuck=v=>{
  const forward=v[0]*sin(p.empty)+v[2]*cos(p.empty)
  const inset=forward>0?forward-.07*Math.tanh(forward/.07):0
  const x=v[0]-sin(p.empty)*inset,z=v[2]-cos(p.empty)*inset,r=Math.hypot(x,z)
  const scale=r>.39?(.39+.065*Math.tanh((r-.39)/.065))/r:1
  return [x*scale,v[1],z*scale]
 }
 return {branches:branches.map(s=>({...s,a:tuck(s.a),b:tuck(s.b)})),
  sprigs:sprigs.map(s=>({...s,a:tuck(s.a),b:tuck(s.b)}))}
}
