import {lakeTower} from './gardenBridge.js'
// Survey-independent placement aligned to the scene's island and pavilion.
export const yanyuPine=[-241,-799,13.4]
export const yanyuWillow=[-264,-779.5,9.8]
export const yanyuWillows=[
 yanyuWillow,
 [-253,-774,8.6],[-244,-766,12],[-238,-788,8.4],[-267,-833,11.3]
]

// West corridor aperture, in metres. Share the outer casing dimensions
// between the Blender sweeps and the contact shadow on the lime wall.
export const westWindow={centre:1.817,halfWidth:.434,halfHeight:.492}

// The forecourt follows the model's south opening. Vertical offsets are
// relative to lakeTowerBase. Shared by Blender and the pedestrian surface.
export const yanyuCourt={
 lectern:[3.88,10.66],deckRows:20,paving:.022,terraceEnd:10.17,landingEnd:13.24,landingHalf:6.94,
 stairHalf:2.64,cheek:.35,rise:.162,run:.40,steps:11
}
export function yanyuWalkHeight(x,z,level){
 const a=Math.abs(x-lakeTower.x),b=z-lakeTower.z,c=yanyuCourt
 if(b>=-c.terraceEnd&&b<=c.terraceEnd&&a<=17.175)return level+c.paving
 if(b<=c.terraceEnd||a>c.landingHalf)return -Infinity
 if(b<=c.landingEnd)return level+c.paving-c.rise
 if(a>c.stairHalf+c.cheek||b>c.landingEnd+c.steps*c.run)return -Infinity
 const step=(b-c.landingEnd)/c.run
 const down=a>c.stairHalf?step:Math.ceil(step)
 return level+c.paving-(1+down)*c.rise
}

// The south walk curves from the stair foot to the existing east arrival.
export const yanyuPath={
 start:-(yanyuCourt.stairHalf+yanyuCourt.cheek),end:18.6,half:1.08,lift:.046,
 bendStart:3,bendEnd:17,arrivalZ:16,
 apronZ:yanyuCourt.landingEnd+yanyuCourt.steps*yanyuCourt.run+1.08
}
export function pathAxis(x){
 const p=yanyuPath,t=Math.max(0,Math.min(1,(x-p.bendStart)/(p.bendEnd-p.bendStart)))
 return p.apronZ+(p.arrivalZ-p.apronZ)*t*t*(3-2*t)
}
export function yanyuPathHeight(x,z,ground){
 const a=x-lakeTower.x,p=yanyuPath
 if(a<p.start||a>p.end||Math.abs(z-lakeTower.z-pathAxis(a))>p.half)return -Infinity
 return ground+p.lift
}

// Local centre, two footprint radii and height. Group the stones on the
// verges, leaving the open sightline from the foot of the steps to the door.
export const yanyuCrags=[
 [20.58,9.32,1.29,1.16,3.31],[21.82,10.13,1.04,1.07,2.36],
 [22.95,9.27,.88,.83,1.95],[19.64,8.27,.76,1.11,1.89],
 [20.16,10.63,.94,.79,1.48],[22.83,11.09,1.22,.61,1.15],
 [21.21,11.47,.85,.57,.83],[19.31,10.11,.55,.78,.86],
 [24.09,9.79,.67,.71,.66],[20.44,7.33,.79,.65,1.16],
 [19.57,11.37,.68,.56,.61],[23.74,8.08,.64,.89,.98]
]
export const yanyuRocks=[
 [-6.6,15.44,1.21,.81,1.18],[-5.49,15.55,.69,.63,.57],[-6.98,16.24,.93,.51,.48],
 [-4.57,16.21,.49,.42,.33],[-4.06,18.87,.69,.54,.46],
 [4.68,14.95,.94,.71,.81],[5.61,15.28,.62,.48,.37],[4.17,15.54,.49,.41,.28],
 [9.29,19.92,1.03,.65,.92],[10.22,19.75,.68,.41,.41],[8.47,20.25,.66,.54,.33],
 [13.82,12.93,1.14,.73,1.03],[12.67,13.48,.75,.57,.54],[14.81,13.35,.51,.47,.31],
 [16.93,18.52,.77,.53,.43]
]
