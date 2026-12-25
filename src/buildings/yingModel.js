import {placeBlenderBuilding} from './blenderBuilding.js'
import {yingSite} from './yingSite.js'
import groups from './models/yingHallsMesh.js'

export function placeYingModel(add,material,height){
 const {x,z}=yingSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Yingxin Hall and Hushan Yanhua')
}
