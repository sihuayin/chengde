// The six existing roots are retained. Heights and crown openings are tuned
// for the photographed framing, not a surveyed reconstruction of the trees.
import {pineProfiles} from '../environment/crownForms.js'
export const jinshanPines=[
 [41,-866,11.2,0],[65,-869,12.8,1],[34,-852,10.0,2],
 [72,-859,11.6,0],[38,-841,9.6,1],[69,-842,10.8,2]
]
export const jinshanPineForms=new Map(jinshanPines.map(([x,z,,shape])=>[
 `${x},${z}`,{shape,angle:pineProfiles[shape].empty-Math.atan2(53-x,-856-z)}
]))
