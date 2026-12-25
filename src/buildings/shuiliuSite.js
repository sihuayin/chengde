import layout from './shuiliuLayout.json'

const {x,z,heading,floor,approach}=layout
const angle=heading*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
export const shuiliuSite={x,z,angle,floor}
export function shuiliuPoint(u,v){
 return [x+u*c+v*s,z-u*s+v*c]
}
export const shuiliuAccess=shuiliuPoint(0,approach)

export const shuiliuScreens=[-1,1].map(sign=>
 [[2.3,3.81],[6.62,3.81],[6.62,4.13],[2.3,4.13]].map(([u,v])=>shuiliuPoint(u*sign,v)))
