import {bridgeSluices,bridgeHalls,bridgeLanterns,bridgeGates,bridgeAxis,bridgeBay,bridgeBays,bridgeCurve,bridgeDrift,bridgePoint,bridgeStart} from '../src/buildings/gardenBridge.js'

console.log(JSON.stringify({
 sluices:bridgeSluices,halls:bridgeHalls,lanterns:bridgeLanterns,gates:bridgeGates,bays:bridgeBays,step:bridgeBay,curve:bridgeCurve,drift:bridgeDrift,
 start:bridgeStart,axis:bridgeAxis,origin:bridgePoint(bridgeBays/2),startHeight:bridgePoint(0)[1],
 rise:bridgePoint(bridgeBays/2)[1]-bridgePoint(0)[1]
}))
