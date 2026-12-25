// The 16 m relief grid fills the space below the pavilions. Bound the water
// between the existing courtyard foundations and the two bridge landings.
// Values are x, north bank z and south bank z in the scenic coordinate frame.
const sections=[
 [-150,-805,-795],[-144,-810,-794.5],[-137,-815,-794],[-133,-818,-789],
 [-129,-819,-780],[-121,-815,-775],[-114,-807,-773],[-109,-803,-773.5],
 [-100,-802,-775],[-90,-801.8,-780],[-83,-802,-786],[-79,-801,-792]
]
export const shuixinInlet=[
 ...sections.map(([x,z])=>[x,z]),
 ...sections.map(([x,,z])=>[x,z]).reverse()
]

export function inShuixinInlet(x,z){
 if(x<sections[0][0]||x>sections.at(-1)[0]||z< -819||z> -773)return false
 for(let i=1;i<sections.length;i++){
  const [u,v,w]=sections[i]
  if(x>u)continue
  const [a,b,c]=sections[i-1],t=(x-a)/(u-a)
  return z>=b+(v-b)*t&&z<=c+(w-c)*t
 }
 return false
}

// Use the same cross sections for the colour, reflected and depth passes.
// Outside the small inlet the original terrain and its LOD stay untouched.
export const inletClip=`
bool inletAt(vec2 p){
 if(p.x<${sections[0][0]}.||p.x>${sections.at(-1)[0]}.||p.y< -819.||p.y> -773.)return false;
 vec2 edge;
 ${sections.slice(1).map(([x,a,b],i)=>{
  const [u,c,d]=sections[i]
  return `if(p.x<=${x}.)edge=mix(vec2(${c},${d}),vec2(${a},${b}),(p.x-(${u}.))/${x-u}.);else `
 }).join('')}return false;
 return p.y>=edge.x&&p.y<=edge.y;
}`

// Cut-stone banks meet the original ground exactly at the cut. Cover the
// small change of grade at either end with the overhanging top course.
export function inletBank(height,water,quad,masonry,coping){
 for(const [i,[x,z]] of shuixinInlet.entries()){
  const [u,v]=shuixinInlet[(i+1)%shuixinInlet.length]
  const length=Math.hypot(u-x,v-z),n=Math.ceil(length/1.48)
  const nx=(z-v)/length,nz=(u-x)/length
  const at=(t,h,offset=0)=>{
   const a=x+(u-x)*t,b=z+(v-z)*t
   const y=water(a,b),top=Math.max(height(a,b)+.048,y+.42)
   return [a+nx*offset,y-.47+(top-y+.47)*h,b+nz*offset]
  }
  for(let j=0;j<n;j++){
   const a=j/n,b=(j+1)/n
   quad(at(a,0),at(b,0),at(b,1),at(a,1),0x897966,masonry)
   const cap=(t,f,h)=>{
    const [x,y,z]=at(t,1,f)
    return [x,y+h,z]
   }
   const p=cap(a,-.34,.03),q=cap(b,-.34,.03),r=cap(b,.12,.03),s=cap(a,.12,.03)
   quad(p,s,r,q,j%3?0xb2a492:0xa79984,coping)
   quad(s,r,cap(b,.12,-.14),cap(a,.12,-.14),0x9c8971,coping)
   quad(cap(a,.12,-.14),cap(b,.12,-.14),cap(b,0,-.14),cap(a,0,-.14),0x897966,masonry)
  }
 }
}
