import layout from './dehuiLayout.json'

const {x,z,heading,piers,halfDepth,deck}=layout
const angle=heading*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)

export const dehuiSite={x,z,angle,halfDepth,deck}

export function dehuiPoint(across,depth){
 return [x+across*c+depth*s,z-across*s+depth*c]
}

export function isDehuiFootprint(type,ring){
 return type===2&&ring.length===4&&ring.every(([u,v])=>u> -126&&u< -100&&v> -116&&v< -103)
}

export const dehuiMasonry=piers.map(([a,b])=>
 [[a,-halfDepth],[b,-halfDepth],[b,halfDepth],[a,halfDepth]].map(([u,v])=>dehuiPoint(u,v)))

export function isDehuiAuxiliary(type,ring){
 if(type!==2||ring.length!==4)return false
 return ring.every(([x,z])=>x>-138.2&&x< -128.9&&z>-102&&z< -96)||
  ring.every(([x,z])=>x>-104&&x< -89&&z>-109.5&&z< -100.8)
}
