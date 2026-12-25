import layout from './ruyiLayout.json'

const {x,z,heading,gateDepth,hallWidth,hallDepth,gateWidth,gateHalfDepth}=layout
const angle=heading*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
export const ruyiSite={x,z,angle}
export function ruyiPoint(u,v){
 return [x+c*u+s*v,z-s*u+c*v]
}
const [gx,gz]=ruyiPoint(0,gateDepth)
export const ruyiGate={x:gx,z:gz}
export const ruyiCourtyard=ruyiPoint(0,21)

function rectangle(u,v,w,d){
 return [[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]].map(([x,z])=>ruyiPoint(x,z))
}
export const ruyiWalls=[
 rectangle(0,-.63,hallWidth-.51,hallDepth-1.42),
 ...[-1,1].map(side=>rectangle(side*(gateWidth/4+.97),gateDepth,gateWidth/2-1.94,.27))
]
