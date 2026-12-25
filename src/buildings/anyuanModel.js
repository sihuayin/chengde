import {placeBlenderBuilding} from './blenderBuilding.js'
import {anyuanSite} from './anyuanSite.js'
import groups from './models/anyuanHallMesh.js'

export function placeAnyuanModel(add,material,height){
 const {x,z}=anyuanSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Anyuan Blender hall')
}
