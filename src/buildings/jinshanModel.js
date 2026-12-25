import {placeBlenderBuilding} from './blenderBuilding.js'
import groups from './models/jinshanPavilionMesh.js'

export function placeJinshanModel(add,material,x,y,z){
 return placeBlenderBuilding(add,material,x,y,z,groups,'Jinshan Blender pavilion')
}
