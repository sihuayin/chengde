import {placeBlenderBuilding} from './blenderBuilding.js'
import groups from './models/yongyouPagodaMesh.js'

export function placeYongyouModel(add,material,x,y,z){
 return placeBlenderBuilding(add,material,x,y,z,groups,'Yongyou Blender pagoda')
}
