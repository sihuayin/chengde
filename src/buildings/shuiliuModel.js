import {placeBlenderBuilding} from './blenderBuilding.js'
import {shuiliuSite} from './shuiliuSite.js'
import groups from './models/shuiliuPavilionMesh.js'

export function placeShuiliuModel(add,material,height){
 const {x,z}=shuiliuSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Shui Liu Yun Zai Blender pavilion')
}
