// Offsets are measured from the curved road centre in metres.
export const center=z=>-772.08+(z-590)*.0123
export const strip=10.3
export function sidewalk(box){
 const objects=[]
 function occupy(x,y,z,w,h,l){
  const side=Math.sign(x-center(z)),u=Math.abs(x-center(z))
  objects.push({x,y,z,w,h,l,side,min:u-w/2,max:u+w/2})
 }
 function solid(...args){occupy(...args);box(...args)}
 // The strip runs between the kerb furniture and shop displays. Ease into
 // that corridor over three metres and keep a shoulder clear at the obstacle.
 function lane(side,z,requested){
  let lo=8.25,hi=12.25
  for(const o of objects){
   if(side!==o.side)continue
   const gap=Math.abs(z-o.z)-o.l/2
   if(gap>=3.45)continue
   const t=Math.min(1,(3.45-gap)/3),s=t*t*(3-2*t)
   if(o.min>strip)hi=Math.min(hi,12.25+(o.min-.4-12.25)*s)
   else lo=Math.max(lo,8.25+(o.max+.4-8.25)*s)
  }
  return Math.max(lo,Math.min(hi,requested))
 }
 return {objects,solid,occupy,lane}
}
