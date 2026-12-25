import {placeBlenderBuilding} from './blenderBuilding.js'
import {wenjinSite} from './wenjinSite.js'
import groups from './models/wenjinLibraryMesh.js'

export function placeWenjinModel(add,material,height){
 const {x,z}=wenjinSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Wenjin Blender library')
}
