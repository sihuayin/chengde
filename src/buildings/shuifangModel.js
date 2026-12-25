import {placeBlenderBuilding} from './blenderBuilding.js'
import {shuifangSite} from './shuifangSite.js'
import groups from './models/shuifangHallMesh.js'

export function placeShuifangModel(add,material,height){
 const {x,z}=shuifangSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Shui Fang Yan Xiu Blender hall')
}
