import {placeBlenderBuilding} from './blenderBuilding.js'
import {lengCenter} from './lengSite.js'
import groups from './models/lengHallsMesh.js'

export function placeLengModel(add,material,height){
 const [x,z]=lengCenter
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Lengxiang Pavilion')
}
