import {groundMemory,landing,footpath,dismount} from '../src/explore/ground.js'
import assert from 'node:assert/strict'
const wall=(x,y,z)=>Math.abs(x)<.8&&Math.abs(z)<3
const index={collides:wall,nearest:()=>null,wet:()=>false,height:()=>0,
 floor:(x,y,z)=>wall(x,y,z)?{error:'wall'}:{y:0}}
const a={x:-7,y:0,z:0,h:0},b={x:9,y:0,z:0,h:0}
assert(landing(index,{x:0,z:0}).offset>0)
const path=footpath(index,a,b)
assert(path.length>16&&path.line.every(p=>!wall(p.x,p.y,p.z)))
assert.equal(footpath(index,a,{x:240,z:0}),null)
assert(dismount(index,a).x>a.x)
let value
const storage=()=>({setItem:(_,v)=>value=v,getItem:()=>value})
groundMemory(index,storage).save({...a,bike:true,parked:b})
const state=groundMemory(index,storage).restore()
assert(state.bike&&state.parked.x===9&&!('speed' in state))
value='{"x":"NaN"}'
assert.equal(groundMemory(index,storage).restore(),null)
console.log('Walking routes clear barriers, dismount and location persistence validated')
