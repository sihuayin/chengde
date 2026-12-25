import {placeBlenderBuilding} from './blenderBuilding.js'
import {purenSite} from './purenSite.js'
import groups from './models/purenHallMesh.js'

export function placePurenModel(add,material,height){
 const {x,z}=purenSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Puren Blender hall')
}
