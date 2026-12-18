import {gardenRock} from '../core/surfaceKinds.js'

const tau=Math.PI*2
const sample=(seed,k)=>{
 let n=Math.imul(seed^Math.imul(k+1,0x9e3779b1),0x85ebca77)
 n=Math.imul(n^(n>>>16),0x7feb352d)
 return ((n^(n>>>15))>>>0)/4294967296
}

// Short, undercut strata make irregular stones rather than another cone.
// End rings meet exactly; each stone has its own stable phase and bedding tilt.
export function gardenBoulder(quad,x,y,z,width,depth,rise,seed,tint=0xaba28b,fractured=false){
 const sides=11,phase=sample(seed,0)*tau,turn=sample(seed,1)*tau
 const shoulder=(sample(seed,3)-.5)*.06
 const profile=fractured?[[0,.83],[.12,.97],[.36+shoulder,1],[.61+shoulder,.97],[.88,.91],[1,.77]]:
  [[0,.72],[.13,.94],[.36+shoulder,1],[.58+shoulder,.96],[.84,.83],[1,.63]]
 const tilt=(sample(seed,2)-.5)*.18
 const ring=([h,scale])=>Array.from({length:sides},(_,i)=>{
  const a=phase+i*tau/sides
  // Every ring is an affine copy of one angular footprint. The side quads
  // stay planar, so their triangulation does not draw giant diagonal seams.
  const r=scale*(.83+.27*sample(seed,8+i)+.075*Math.sin(a*3+seed))
  const u=Math.max(fractured?-width*.39*scale:-Infinity,Math.min(Math.cos(a)*width*.5*r,width*.36*scale))
  const v=Math.min(fractured?depth*.40*scale:Infinity,Math.max(Math.sin(a)*depth*.5*r,-depth*.37*scale))
  // Two broad fracture planes and offset beds give broken, overhanging edges.
  // Corresponding ring edges stay parallel, preserving planar stone facets.
  const dx=width*.085*(Math.sin(phase+h*4.7)-Math.sin(phase))
  const dz=depth*.075*(Math.cos(phase+h*3.9)-Math.cos(phase))
  return [x+u*Math.cos(turn)-v*Math.sin(turn)+dx,
   y+rise*(h+tilt*(u/width*1.2+v/depth*.6)),z+u*Math.sin(turn)+v*Math.cos(turn)+dz]
 })
 let lower=ring(profile[0])
 for(let row=1;row<profile.length;row++){
  const upper=ring(profile[row])
  for(let k=0;k<sides;k++){
   const next=(k+1)%sides
   quad(lower[k],lower[next],upper[next],upper[k],tint,gardenRock,
    1,profile[row][0]-profile[row-1][0],0,profile[row-1][0])
  }
  lower=upper
 }
 for(let k=1;k<sides-1;k++)quad(lower[0],lower[k],lower[k+1],lower[k+1],tint,gardenRock,1,1)
}

// An enclosed rock support replaces the old cylindrical core. The surrounding
// pieces change the visible contour while a central stair sightline stays clear.
export function jinshanRocks({quad,height}){
 const x=53,z=-856,y=height(x,z),sides=22
 const levels=[[-1.8,10.7],[.4,10.1],[2.2,9.7],[3.4,9.9],[4.1,9.0],[5.8,9.4],[7.9,9.2]]
 const ring=([h,r])=>Array.from({length:sides},(_,i)=>{
  const a=i*tau/sides,shape=1+.065*Math.sin(a*3+.7)+.044*Math.sin(a*7)
  return [x+Math.cos(a)*r*shape,y+h,z+Math.sin(a)*r*shape]
 })
 let lower=ring(levels[0])
 for(const level of levels.slice(1)){
  const upper=ring(level)
  for(let i=0;i<sides;i++){
   const next=(i+1)%sides
   quad(lower[i],lower[next],upper[next],upper[i],0xaaa18a,gardenRock)
  }
  lower=upper
 }
 for(let k=1;k<sides-1;k++)quad(lower[0],lower[k],lower[k+1],lower[k+1],0xb5ac96,gardenRock)
 for(let tier=0;tier<4;tier++){
  const count=18-tier
  for(let i=0;i<count;i++){
   const seed=3127+tier*173+i*41
   const a=tau*(i+.19+.47*(tier%2)+.25*sample(seed,0))/count+.035*Math.sin(i*1.7+tier)
   const r=11.55-tier*.56+(sample(seed,1)-.5)*1.65
   const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r
   const w=4.6+2.1*sample(seed,2),d=3.2+1.5*sample(seed,3)
   if(v> -852&&Math.abs(u-x)<2.5+Math.hypot(w,d)*.62)continue
   const base=y-.92+tier*2.08+(sample(seed,4)-.5)*.62
   gardenBoulder(quad,u,base,v,w,d,2.0+.96*sample(seed,5),seed,
    [0xaaa28c,0xb4ab94,0xa69c85,0xbcb29b][i%4],true)
  }
 }
 // Pack the two stair cheeks, keeping the central 4.4 m approach open.
 for(const side of [-1,1])for(let tier=0;tier<3;tier++){
  gardenBoulder(quad,x+side*(6.4+(tier%2)*.45),y+.12+tier*2.35,z+9.9-tier*.24,
   4.5,3.5,2.65,8971+tier*31+side*227,0xb0a790,true)
 }
}

export function jinshanFootRocks({quad,height}){
 for(let i=0;i<22;i++){
  const seed=4719+i*53,a=tau*(i+.39*sample(seed,0))/28
  const r=13.4+3.1*sample(seed,1),x=53+Math.cos(a)*r,z=-856+Math.sin(a)*r
  const w=i%4===0?.62+.52*sample(seed,2):1.8+1.5*sample(seed,2),d=i%4===0?.6+.50*sample(seed,3):1.3+1.2*sample(seed,3)
  if(z> -850&&Math.abs(x-53)<2.5+Math.hypot(w,d)*.62)continue
  gardenBoulder(quad,x,height(x,z)-(i%4===0?.10:.36),z,w,d,i%4===0?.32+.28*sample(seed,4):.69+.75*sample(seed,4),seed,0xaaa28b)
 }
 // A few half-buried chips sit in the soil apron, outside the central stair
 // corridor and clear of the shore. Stay inside the existing face budget.
 for(const [i,[x,z]] of [[31,-839],[72,-838],[33,-860],[70,-872]].entries())
  gardenBoulder(quad,x,height(x,z)-.11,z,.44+i*.055,.38+i*.031,.26,6813+i*71,0xaaa18d,true)
}
