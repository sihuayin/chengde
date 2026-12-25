import {placeBlenderBuilding} from './blenderBuilding.js'
import groups from './models/nanmuHallMesh.js'

export function placeNanmuModel(add,material,x,y,z){
 return placeBlenderBuilding(add,material,x,y,z,groups,'Nanmu Blender hall')
}
