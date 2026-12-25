import {placeBlenderBuilding} from './blenderBuilding.js'
import {bridgePoint,bridgeBays} from './gardenBridge.js'
import groups from './models/shuixinBridgeMesh.js'

export function placeShuixinModel(add,material){
 return placeBlenderBuilding(add,material,...bridgePoint(bridgeBays/2),groups,'Shuixin Blender bridge')
}
