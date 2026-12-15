// Use a smooth arch for short obstructions. Cut between shots where the
// archive contains no safe corridor for a continuous photographic move.
export function flightArc(index,a,b){
 const length=Math.hypot(a.x-b.x,a.z-b.z)
 if(length>900)return null
 const n=Math.max(2,Math.ceil(length/.8))
 let lift=0
 for(let i=1;i<n;i++){
  const u=i/n,x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u
  const y=a.y+(b.y-a.y)*u
  let floor=index.height(x,z)+1.25
  for(const p of index.viewport(x,z,1).lots){
   if(x<p.x0-.5||x>p.x1+.5||z<p.z0-.5||z>p.z1+.5)continue
   if(Number.isFinite(p.top))floor=Math.max(floor,p.top+2)
   else if(index.collides(x,y,z,.6))return null
  }
  lift=Math.max(lift,(floor-y)/(4*u*(1-u)))
  if(lift>Math.min(95,8+length*.32))return null
 }
 return lift
}
