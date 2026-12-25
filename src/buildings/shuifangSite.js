import layout from './shuifangLayout.json'

const {x,z,heading,width,depth,frontDepth,rearWidth,rearEnd}=layout
const angle=heading*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)

export const shuifangSite={x,z,angle}
export function shuifangPoint(u,v){
 return [x+u*c+v*s,z-u*s+v*c]
}
export const shuifangAccess=shuifangPoint(0,13.9)

export function isShuifangFootprint(type,ring){
 return type===2&&ring.length===8&&ring.every(([u,v])=>u> -197&&u< -164&&v> -872&&v< -852.7)
}

function wall(u0,u1,v0,v1){
 return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>shuifangPoint(u,v))
}
export const shuifangWalls=[
 wall(-width/2,width/2,-depth/2,depth/2),
 wall(-10.83,10.83,depth/2,frontDepth),
 wall(-rearWidth/2,rearWidth/2,rearEnd,-depth/2)
]
