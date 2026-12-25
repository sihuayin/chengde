import {placeBlenderBuilding} from './blenderBuilding.js'
import {xumiSite} from './xumiSite.js'
import groups from './models/xumiHallMesh.js'

export function placeXumiModel(add,material,height){
 const {x,z}=xumiSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Xumi Blender temple')
}
