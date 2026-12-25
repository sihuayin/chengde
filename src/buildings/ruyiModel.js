import {placeBlenderBuilding} from './blenderBuilding.js'
import {ruyiSite} from './ruyiSite.js'
import groups from './models/ruyiHallsMesh.js'

export function placeRuyiModel(add,material,height){
 const {x,z}=ruyiSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Ruyi Isle Blender halls')
}
