import {gardenRock} from '../core/surfaceKinds.js'
import {sculptedStone} from './sculptedStone.js'
import {heroStone} from './heroStone.js'
import {emitRockAsset} from './westRockAsset.js'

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
 const brokenProfiles=[
  [[0,.90],[.14,.94],[.39+shoulder,1],[.63+shoulder,.89],[.86,.92],[1,.79]],
  [[0,.80],[.16,.98],[.32+shoulder,1],[.59+shoulder,.88],[.84,.90],[1,.77]],
  [[0,.73],[.17,.85],[.41+shoulder,1],[.68+shoulder,.94],[.89,.86],[1,.82]]
 ]
 const profile=fractured?brokenProfiles[Math.floor(sample(seed,33)*3)]:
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
export function jinshanRocks({quad,height,rockAsset}){
 const x=53,z=-856,y=height(x,z),sides=22
 const levels=[[-1.8,10.7],[.4,10.1],[2.2,9.7],[3.4,9.9],[4.1,9.0],[5.8,9.4],[7.40,8.50],[7.93,8.04]]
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
 // Unequal vertical groups replace the four evenly spaced stone courses.
 // Larger bearing stones, inset joints and shallow caps reveal a few primary
 // masses; the enclosed core still carries the unchanged 8 m terrace.
 const groups=[.10,.71,2.42,2.95,3.43,3.94,4.47,4.98,5.54,6.01]
 function placed(u,v,base,w,d,rise,seed,tint,sculpt=-1){
  if(v> -852&&Math.abs(u-x)<2.5+Math.hypot(w,d)*.62)return
  if(sculpt===4)return heroStone(quad,u,base,v,w,d,rise,.12*Math.sin(seed*.31),tint)
  if(sculpt>=0)return sculptedStone(quad,u,base,v,w,d,rise,sculpt,.12*Math.sin(seed*.31),tint)
  gardenBoulder(quad,u,base,v,w,d,rise,seed,tint,true)
 }
 for(const [i,a] of groups.entries()){
  if(i>=3&&i<=6)continue
  const seed=3127+i*173,r=11.35+(sample(seed,0)-.5)*1.6
  const phase=sample(seed,1),bearing=2.95+phase*.85
  const point=(radius,angle)=>[x+Math.cos(angle)*radius,z+Math.sin(angle)*radius]
  let [u,v]=point(r,a)
  const key=i>=4&&i<=7
  placed(u,v,y-.67,5.8+sample(seed,2)*1.3,4.3+sample(seed,3)*1.1,bearing,seed,0xaaa28e,key?i%2:-1)
  const middle=Math.min(2.40+phase*.79,bearing-.86)
  ;[u,v]=point(r-.38-(i%3)*.32,a+.065*Math.sin(i*2.1))
  const cap=(i===7?5.77:i===2?6.27:i===5?5.82:6.05)+.37*sample(seed,7)
  const midRise=Math.max(3.0+.49*sample(seed,6),cap-middle+.16)
  placed(u,v,y+middle,(4.5+sample(seed,4)*1.7)*(i===5?1.07:1),3.6+sample(seed,5)*1.1,midRise,seed+41,0xb1a891,i===5?4:key?(i+1)%2:-1)
  ;[u,v]=point(key?(i===5?8.72:9.0)+.40*sample(seed,8):10.15+.68*sample(seed,8),a-.07*Math.cos(i*1.8))
  placed(u,v,y+cap,(5.0+sample(seed,9)*1.4)*(i===7?.91:1),3.4+sample(seed,10),(key?7.73:8.13)-cap,seed+83,0xb7ad97,key?2:-1)
  if(i%3!==1){
   [u,v]=point(r+1.42,a+.17)
   placed(u,v,y-.40,2.6+.9*sample(seed,11),2.1+.6*sample(seed,12),1.3+.6*sample(seed,13),seed+127,0xa79e86)
  }
 }
 if(rockAsset)rockAsset()
 else emitRockAsset(quad,height)
 // Few unequal basal wedges sit partly buried; they do not form another ring.
 for(const [u,v,h,w,d,rise,seed] of [[39.5,-853.9,-.44,3.0,2.0,1.64,2141],
  [41.0,-864.4,-.52,2.3,1.8,1.15,2179],[45.9,-868.6,-.38,2.6,1.9,1.43,2203]])
  sculptedStone(quad,u,height(u,v)+h,v,w,d,rise,seed%3,.17,0xa99f89)
 // Pack the two stair cheeks, keeping the central 4.4 m approach open.
 for(const side of [-1,1])for(let tier=0;tier<3;tier++){
  gardenBoulder(quad,x+side*(6.4+(tier%2)*.45),y+.12+tier*2.35,z+9.9-tier*.24,
   4.5,3.5,tier===2?2.98:2.65,8971+tier*31+side*227,0xb0a790,true)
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
 for(const [i,[x,z]] of [[36.1,-856.7],[72,-838],[35.4,-858.1],[70,-872]].entries())
  gardenBoulder(quad,x,height(x,z)-(i%2===0?.16:.11),z,.44+i*.055,.38+i*.031,.26,6813+i*71,0xaaa18d,true)
}
