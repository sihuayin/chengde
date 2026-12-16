import {palaceDetails,shopDetails} from '../src/buildings/localCraft.js'
import {nanmuHall} from '../src/buildings/nanmuHall.js'
import {carving,lattice,silkWindow} from '../src/core/surfaceKinds.js'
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
