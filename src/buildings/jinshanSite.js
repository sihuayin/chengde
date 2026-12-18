// The six existing roots are retained. Heights and crown openings are tuned
// for the photographed framing, not a surveyed reconstruction of the trees.
import {scenicPineProfiles} from '../environment/scenicPine.js'
export const jinshanPines=[
 [41,-866,21.4,0],[65,-869,24.0,1],[34,-852,12.6,2],
 [72,-859,16.5,0],[38,-841,11.8,1],[69,-842,10.8,2]
]
export const jinshanPineForms=new Map(jinshanPines.map(([x,z,,shape])=>[
 `${x},${z}`,{shape,model:x===41&&z===-866?17:14+shape,width:z< -865?1.12:1,angle:scenicPineProfiles[shape].empty-Math.atan2(53-x,-856-z)}
]))
