import {placeBlenderBuilding} from './blenderBuilding.js'
import groups from './models/putuoTerraceMesh.js'

export function placePutuoModel(add,material,x,y,z){
 return placeBlenderBuilding(add,material,x,y,z,groups,'Putuo Blender terrace')
}
