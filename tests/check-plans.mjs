import assert from 'node:assert/strict'
import {collections,itinerary,exportNotes,importNotes} from '../src/ui/plans.js'
import {english,routes} from '../src/ui/guide.js'
import {shots} from '../src/cinema/shots.js'
const sample={stars:[0,1],route:[24,11,19,23,91],seen:[0,1,2]}
assert.deepEqual(importNotes(exportNotes(sample),120),sample)
assert.throws(()=>importNotes(exportNotes({...sample,stars:[1000]}),120))
assert.throws(()=>importNotes('null',120))
assert.throws(()=>importNotes(exportNotes({...sample,seen:['11']}),120))
const plan=itinerary(shots),ordered=plan.optimize(sample.route)
assert.equal(ordered[0],sample.route[0])
assert(plan.length(ordered)<=plan.length(sample.route))
assert.deepEqual(new Set(ordered),new Set(sample.route))
assert.deepEqual(routes.map(r=>r.length),english.map(r=>r.length))
for(const [name,caption,list] of collections)assert(list.length>=3&&list.every(i=>shots[i]))
console.log('Six itineraries, bilingual coverage, distance ordering and strict import passed')
