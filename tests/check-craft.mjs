import {palaceDetails,shopDetails} from '../src/buildings/localCraft.js'
import assert from 'node:assert/strict'
let count=0
const points=(...args)=>{assert(args.flat().every(Number.isFinite));count++}
const ctx={box:points,line:points,drum:points,quad:points,placeLamp:points,height:()=>16}
palaceDetails(ctx)
assert(count>400)
const names=[]
for(const side of [-1,1])for(let j=0;j<16;j++)shopDetails({...ctx,X:-764,Y:15,z:506+12.8*j,side,j,sign:(...v)=>names.push(v[5])})
assert.equal(new Set(names).size,16)
console.log(count,'finite craft primitives across 16 shop themes, palace and temples')
