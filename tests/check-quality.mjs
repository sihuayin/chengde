import {governor} from '../src/ui/adaptive.js'
import assert from 'node:assert/strict'
const sample=governor()
const run=(ms,n)=>Array.from({length:n},()=>sample(ms)).filter(Boolean)
assert.deepEqual(run(16,200),[])
assert.deepEqual(run(95,1),[])
assert.deepEqual(run(16,200),[])
const slow=run(42,500)
assert.equal(slow.length,5)
assert.deepEqual(slow.at(-1),[0,.72])
assert.deepEqual(run(20,500),[])
assert.deepEqual(run(16,3500).at(-1),[1,1])
console.log('Automatic resolution and quality react to prolonged load and recover without single-frame oscillation')
