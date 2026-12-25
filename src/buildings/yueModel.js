import {placeBlenderBuilding} from './blenderBuilding.js'
import {yueGate,yueSite} from './yueSite.js'
import groups from './models/yueHallsMesh.js'

export function placeYueModel(add,material,height){
 const {x,z}=yueSite
 return placeBlenderBuilding(add,material,x,height(...yueGate),z,groups,'Yue Se Jiang Sheng and Jing Ji Shan Fang')
}
