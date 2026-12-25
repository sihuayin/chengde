import {placeBlenderBuilding} from './blenderBuilding.js'
import groups from './models/pulePavilionMesh.js'

export const puleSite={x:1332,z:-1792}

export function isPuleTerraceFootprint(type,ring){
 return type===2&&ring.length===4&&ring.every(([x,z])=>x>=1306&&x<=1356&&z>=-1818&&z<=-1769)
}

export function placePuleModel(add,material,height){
 const {x,z}=puleSite
 return placeBlenderBuilding(add,material,x,height(x,z),z,groups,'Pule Blender pavilion')
}
