import {bridgeBays,bridgePoint,gardenBridge,lakeCrossings,lakeFootbridges} from '../src/buildings/gardenBridge.js'
import {palaceDetails,shopDetails} from '../src/buildings/localCraft.js'
import {nanmuHall} from '../src/buildings/nanmuHall.js'
import {carving,lattice,silkWindow,bridgeFlag,paintedBracket} from '../src/core/surfaceKinds.js'
import {lizhengMasonry,gateGallery} from '../src/buildings/resortMasonry.js'
import assert from 'node:assert/strict'
let count=0
const points=(...args)=>{assert(args.flat(Infinity).every(Number.isFinite));count++}
const ctx={box:points,line:points,drum:points,quad:points,placeLamp:points,height:()=>16}
palaceDetails(ctx)
const boxes=[],uplights=[]
lizhengMasonry({...ctx,x:-361,y:14,z:-7,box:(...args)=>{points(...args);boxes.push(args)},
 placeLamp(x,y,z,power=.77,halo=true){
  points(x,y,z,power)
  if(!halo)uplights.push({x,y,z,power})
 }
})
assert.equal(uplights.length,4)
assert(uplights.every(({x,z,power})=>Math.abs(x+361)>4&&z>-1.44&&power>0))
assert(boxes.some(([x,y,z,w,h])=>x===-361&&y>19&&w>35&&h>4))
assert(!boxes.some(([x,y,z,w,h])=>Math.abs(x+361)<w/2&&y<19&&y+h>15&&Math.abs(z+7)<5.6))
assert(count>400)
const names=[]
for(const side of [-1,1])for(let j=0;j<16;j++)shopDetails({...ctx,X:-764,Y:15,z:506+12.8*j,side,j,sign:(...v)=>names.push(v[5])})
assert.equal(new Set(names).size,16)
console.log(count,'finite craft primitives across 16 shop themes, palace and temples')

const surfaces=new Set(),entrance=[]
nanmuHall({...ctx,flush(){},box(...p){
 points(...p)
 const [x,y,z,w,h,d]=p
 if(Math.abs(x+362)<w/2&&y<20&&y+h>17.2&&z+d/2>=-48&&z-d/2<=-45)entrance.push(p)
},quad(...p){points(...p);surfaces.add(p[5])}})
assert.deepEqual(entrance,[],'The central approach must remain open for the dolly shot')
for(const kind of [carving,lattice,silkWindow])assert(surfaces.has(kind))
gateGallery({...ctx,x:-361,y:24,z:-7,roof:points})
console.log('Main hall, open doors, interior surfaces and gate gallery checked')

const paving=[],bridgeRails=[]
gardenBridge({
 box:points,drum:points,
 quad(...args){
  points(...args)
  if(args[5]===bridgeFlag)paving.push(args)
 },
 line(...args){
  points(...args)
  if(args[5]===paintedBracket)bridgeRails.push(args)
 }
})
assert.equal(paving.length,bridgeBays*6)
assert(paving.every(([a,b,c,d,,kind,,,,,uv])=>kind===bridgeFlag&&a[0]<b[0]&&d[0]<c[0]&&
 uv.length===4&&uv.every(([across,along])=>Math.abs(across)<2.4&&along>=0&&along<=1)))
for(const side of [-1,1])for(let i=1;i<bridgeBays;i++){
 const join=bridgePoint(i,side*2.44,.896)
 assert(bridgeRails.some(([a])=>a.every((v,j)=>v===join[j])))
 assert(bridgeRails.some(([,b])=>b.every((v,j)=>v===join[j])))
}
console.log('Chengde hall details, bridge paving, and continuous chamfered rail alignment verified')

const abutments=[]
lakeFootbridges({line:points,quad:points,box(...args){points(...args);abutments.push(args)}})
assert.equal(abutments.length,2*lakeCrossings.length)
assert(abutments.every(([,bottom,, ,height])=>height>0&&bottom+height<7))
