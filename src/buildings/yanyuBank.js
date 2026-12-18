import {yanyuWillows} from './yanyuSite.js'
import {copingBlock} from '../terrain/banks.js'
import {bankMasonry,waterlineStone,courtSoil} from '../core/surfaceKinds.js'
import {bankJoins} from '../terrain/shore.js'

export function yanyuShore(x,z){
 return x> -294&&x< -231&&z> -844&&z< -751
}

// This stretch follows the stored shoreline. Rocks and grasses cluster instead of
// repeating at a fixed interval. Projected offsets run towards land on the east.
export function yanyuBank({water,quad,height,flush,plant}){
 const contains=r=>r.some(([x,z])=>x> -286&&x< -282&&z> -813&&z< -810)
 const polygon=water.find(p=>p.some(contains))
 if(!polygon)return
 const index=polygon.findIndex(contains),ring=bankJoins(polygon[index],index>0)
 const sand=[0x958972,0xa69980,0x8b7c67,0x9b8e77,0xb0a28a,0x7f7666]
 const coping=[0x9c907b,0xa99a83,0x9e917c,0xa49780]
 let seed=958
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<ring.length;i++){
  const A=ring[i],B=ring[(i+1)%ring.length],{x:a,z:b}=A,{x:c,z:d}=B
  if(!yanyuShore((a+c)*.5,(b+d)*.5))continue
  const length=Math.hypot(c-a,d-b)
  const sample=(t,offset=0)=>[
   a+(c-a)*t+(A.dx+(B.dx-A.dx)*t)*offset,
   b+(d-b)*t+(A.dz+(B.dz-A.dz)*t)*offset
  ]
  const onWater=(x,z)=>3.12-.00265*z
  const section=t=>{
   const [x,z]=sample(t),crest=.39+.085*Math.sin(x*.33+z*.24)+.048*Math.sin(z*1.69+x*.41)
   const edge=(offset,h)=>{
    const [X,Z]=sample(t,offset)
    return [X,onWater(X,Z)+h,Z]
   }
   const [u,v]=sample(t,1.85)
   return [edge(-.70,-.65),edge(-.51,crest-.25),edge(-.18,crest),
    edge(.74,crest+.01),[u,height(u,v)-.05,v]]
  }
  const count=Math.ceil(length/1.43),shades=[0x807668,0x8b7f6e,0x746956,0x837961]
  let before=section(0)
  for(let j=1;j<=count;j++){
   const after=section(j/count)
   for(let k=0;k<4;k++){
    if(k===3){
     // Round only the narrow soil shoulder. Its ends meet the stone and the
     // terrain directly, avoiding the outline of a separate floating patch.
     const rounded=(section,t)=>{
      const p=section[3].map((v,i)=>v+(section[4][i]-v)*t)
      p[1]+=.06*Math.sin(t*Math.PI)*(.66+.34*Math.sin(p[0]*.71+p[2]*.31))
      return p
     }
     for(let step=0;step<3;step++){
      const t=step/3,n=(step+1)/3
      quad(rounded(before,t),rounded(after,t),rounded(after,n),rounded(before,n),0x686b47,courtSoil)
     }
     continue
    }
    const finish=k<2?bankMasonry:waterlineStone
    quad(before[k],after[k],after[k+1],before[k+1],shades[k],finish)
   }
   copingBlock(quad,before[2],after[2],after[3],before[3],coping[(i+j*3)%coping.length])
   before=after
  }
  // Anchor the plant mask to world distance so it continues across shoreline vertices.
  for(let j=0;j<count;j++){
   const along=(j+.2+.6*rnd())/count
   const outside=rnd()>.75
   const [x,z]=sample(along,outside?-.73:.46+rnd()*.43)
   const level=onWater(x,z)
   if(outside||Math.sin(along*19.4+i)>.05){
    const size=.38+.69*rnd(),rise=.13+.34*rnd()
    const support=Math.min(height(x,z),height(x+size*.6,z),height(x-size*.6,z),height(x,z+size*.5),height(x,z-size*.5))
    const bed=outside?level-.29:Math.max(level-.21,support-.23)
    const corners=Array.from({length:6},(_,k)=>{
     const angle=k*Math.PI/3+rnd()*.42,r=size*(.72+.45*rnd())
     const X=x+Math.cos(angle)*r,Z=z+Math.sin(angle)*r*.70
     return [[X,bed-.12,Z],[x+(X-x)*.71,bed+rise*(.60+.39*rnd()),z+(Z-z)*.71]]
    })
    for(let k=0;k<6;k++){
     const [A,B]=corners[k],[C,D]=corners[(k+1)%6]
     quad(A,C,D,B,sand[(j+k)%6],waterlineStone)
    }
    for(const k of [1,3])quad(corners[0][1],corners[k][1],corners[k+1][1],corners[k+2][1],sand[j%6],waterlineStone)
   }
   const cover=.53*Math.sin(z*.27+x*.082)+.33*Math.sin(z*.48+x*.33+.7)+.14*Math.sin(x*1.38-z*.53)
   const groups=cover-.04
   if(!outside&&groups>.12){
    const blades=7+Math.floor(groups*17)
    for(let k=0;k<blades;k++){
     const X=x+(rnd()-.5)*1.26,Z=z+(rnd()-.5)*1.38,h=.24+.57*rnd()*rnd()+.28*groups
     const Y=Math.max(level+.16,height(X,Z)-.035),turn=rnd()*Math.PI*2
     const C=(a,b,w)=>[X+a+w*Math.cos(turn),Y+h*b,Z+a*.61+w*Math.sin(turn)]
     const slant=(rnd()-.4)*.32,color=[0x505e3f,0x6b7650,0x617347,0x817b54][k%4]
     quad(C(0,0,-.023),C(0,0,.023),C(slant*.51,.62,.018),C(slant*.51,.62,-.018),color)
     quad(C(slant*.51,.62,-.018),C(slant*.51,.62,.018),C(slant,1,0),C(slant,1,0),color)
    }
   }
  }
 }
 for(const [x,z,h] of yanyuWillows){
  plant(x,height(x,z),z,h,'willow')
 }
 flush()
}
