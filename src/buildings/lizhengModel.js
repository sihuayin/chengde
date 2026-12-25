import {placeBlenderBuilding} from './blenderBuilding.js'
import groups from './models/lizhengGateMesh.js'

export function placeLizhengModel(add,material,x,y,z){
 return placeBlenderBuilding(add,material,x,y,z,groups,'Lizheng Blender gate')
}
