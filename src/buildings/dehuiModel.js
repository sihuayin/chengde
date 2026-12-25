import {placeBlenderBuilding} from './blenderBuilding.js'
import {dehuiSite} from './dehuiSite.js'
import groups from './models/dehuiGateMesh.js'

export function placeDehuiModel(add,material,height){
 const {x,z}=dehuiSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Dehui Blender gate')
}
