import assert from 'node:assert/strict'
import {trail,roadTrip} from '../src/ui/travel.js'
import {flightArc} from '../src/ui/clearance.js'
import {replanRoute} from '../src/explore/ground.js'
const leg={destination:{id:5},maxGap:8},detour={walk:12,start:0}
assert.equal(replanRoute(leg,detour),null)
assert.equal(replanRoute(leg,{...detour,walk:8}).maxGap,8)
assert.equal(replanRoute({destination:leg.destination},detour).walk,12)
let saved
const store=()=>({getItem:()=>saved,setItem:(k,v)=>saved=v})
const t=trail(store)
t.begin([1,5,6],1)
for(const x of [1,2,3,5,120,121])t.sample({x,y:4,z:-55},.5)
t.stop()
const replay=trail(store)
assert.equal(replay.data.lines.length,2)
assert.equal(replay.data.lines[0].length,3)
assert(!replay.active)
assert.deepEqual(JSON.parse(replay.exportJSON()).axes,['east','up','south'])
const index={height:()=>0,viewport:(x,z)=>({lots:[{x0:48,x1:52,z0:-1,z1:1,top:22}]})}
const p={x:0,z:0,y:6}
assert(flightArc(index,p,{...p,x:100})>=18)
assert.equal(flightArc(index,p,{...p,x:1200}),null)
const roads=roadTrip({graph:{path:()=>({length:120,start:2,walk:1})}})
assert.equal(roads.describe([2,3,4]).m,240)
assert.deepEqual(roads.optimize([2,3,4]).slice(0,1),[2])
console.log('Walking track restoration, gap splitting, road distances and camera clearance passed')
