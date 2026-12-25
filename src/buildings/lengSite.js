import layout from './yueLayout.json'
import {yuePoint,yueSite} from './yueSite.js'

const {u,v,floor,post,deck}=layout.pavilion
const c=Math.cos(yueSite.angle),s=Math.sin(yueSite.angle)
export const lengPoint=(a,b)=>yuePoint(u+a,v+b)
export const lengCenter=lengPoint(0,0),lengAccess=lengPoint(0,7.3)
const [x,z]=lengCenter
const rails=[
 [-post,post,-post,-post],[-post,-post,-post,post],
 [-post,-1.055,post,post],[1.055,post,post,post],
 [3.38,6.45,-.966,-.966],[3.38,6.45,.966,.966],
 [post,post,-post,-1.055],[post,post,1.055,post]
]
export const lengSeats=rails.map(([l,r,t,b])=>
 [[l-.18,t-.18],[r+.18,t-.18],[r+.18,b+.18],[l-.18,b+.18]].map(([a,b])=>lengPoint(a,b)))

export function lengWalkHeight(X,Z,ground){
 const dx=X-x,dz=Z-z
 if(Math.abs(dx)>9||Math.abs(dz)>14)return -Infinity
 const a=c*dx-s*dz,b=s*dx+c*dz
 if(Math.max(Math.abs(a),Math.abs(b))<=deck+.072)return ground+floor
 if(Math.abs(a)<=1.26&&b>deck&&b<deck+1.15){
  const i=Math.min(3,1+Math.floor((b-deck-.072)/.36))
  return ground+floor-i*(floor-.061)/4
 }
 if(a>deck&&a<=7.52&&Math.abs(b)<1.11){
  const i=Math.min(3,1+Math.floor((a-deck-.072)/.36))
  return ground+floor-i*.13
 }
 if((Math.abs(a)<1.14&&b>=deck+1.15&&b<11.55)||
    (a>=-1.14&&a<=5.04&&Math.abs(b-12.344)<.795))return ground+.061
 return -Infinity
}

export function lengGrass(X,Z){
 const dx=X-x,dz=Z-z
 if(Math.abs(dx)>44||Math.abs(dz)>16)return 1
 const a=c*dx-s*dz,b=s*dx+c*dz
 // The cross path continues through the gate model to the east.
 if(a>0&&a<43&&Math.abs(b-12.344)<1.46)return 0
 if(Math.abs(a+u)<2.21&&b>3.25&&b<12.35)return 0
 return Math.max(Math.abs(a),Math.abs(b))<3.65||
  (a>0&&a<8.77&&Math.abs(b)<1.74)||(Math.abs(a)<1.97&&b>0&&b<13.79)?0:1
}
