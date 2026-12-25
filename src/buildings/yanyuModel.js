import {placeBlenderBuilding} from './blenderBuilding.js'
import groups from './models/yanyuTowerMesh.js'

export function placeYanyuModel(add,material,x,y,z){
 return placeBlenderBuilding(add,material,x,y,z,groups,'Yanyu Blender tower',
  // Preserve the tower's original switching distances after adding the stair.
  {center:[-.044,5.808,0],radius:21.776})
}
