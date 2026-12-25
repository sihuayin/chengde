import {placeBlenderBuilding} from './blenderBuilding.js'
import {shuxiangSite} from './shuxiangSite.js'
import groups from './models/shuxiangHallMesh.js'

export function placeShuxiangModel(add,material,height){
 const {x,z}=shuxiangSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Shuxiang Blender hall')
}
