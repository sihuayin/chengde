import {placeBlenderBuilding} from './blenderBuilding.js'
import {puningSite} from './puningSite.js'
import groups from './models/puningHallMesh.js'

export function placePuningModel(add,material,height){
 const {x,z}=puningSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Puning Blender hall')
}
