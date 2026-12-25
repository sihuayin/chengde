// Root shoulders in units of tree height. Same rings for Blender and the live grove.
// The buried half of each ring anchors the root on a slightly sloping bank.
export function rootFlare(willow){
 const roots=[]
 for(let i=0;i<(willow?7:6);i++){
  const angle=i*2.4+(willow?.6:.17)
  const reach=(willow?.116:.083)*(.98+.23*Math.sin(i*1.97))
  const r=(willow?.019:.014)*(1+.21*Math.sin(i*1.6))
  const sections=[[.15,.042,1,.037],[.32,.014,.87,.027],[.62,.001,.58,.014],[1,-.016,.22,.005]]
  roots.push(sections.map(([t,h,w,rise])=>{
   const a=angle+.24*Math.sin(t*4+i)
   const c=Math.cos(a),s=Math.sin(a)
   return Array.from({length:8},(_,j)=>{
    const b=j*Math.PI/4,lateral=r*w*Math.cos(b)
    return [c*reach*t-s*lateral,h+rise*Math.sin(b),s*reach*t+c*lateral]
   })
  }))
 }
 return roots
}
