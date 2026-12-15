import {partition} from '../src/core/batches.js'
import {needsReflection} from '../src/core/reflections.js'
import assert from 'node:assert/strict'
const i=new Uint16Array([0,1,2,2,3,4])
assert.equal(partition(i,[0,0,0,.1,0,0,.1,0,.1,3,0,3,4,0,4]),3)
assert.deepEqual([...i],[2,3,4,0,1,2])
const view={age:.01,travel:5,angle:.03,light:0,visible:true}
assert.equal(needsReflection(view),false)
for(const state of [{cut:true},{age:.52},{detail:true},{angle:.22},{travel:77},{wet:true,age:.06}]){
 assert.equal(needsReflection({...view,...state}),true)
}
assert.equal(needsReflection({...view,age:.9,visible:false}),false)
console.log('Index partition preserves triangles and reflection invalidation covers cuts and wet roads')
