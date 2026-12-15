import assert from 'node:assert/strict'
import {collections,exportNotes,importNotes} from '../src/ui/plans.js'
import {roadTrip} from '../src/ui/travel.js'
import {english,routes} from '../src/ui/guide.js'
import {shots} from '../src/cinema/shots.js'
const sample={stars:[0,1],route:[24,11,19,23,91],seen:[0,1,2]}
assert.deepEqual(importNotes(exportNotes(sample),120),sample)
assert.throws(()=>importNotes(exportNotes({...sample,stars:[1000]}),120))
assert.throws(()=>importNotes('null',120))
assert.throws(()=>importNotes(exportNotes({...sample,seen:['11']}),120))
const plan=roadTrip({graph:{path:(a,b)=>({length:Math.abs(a.id-b.id)*10,start:1,walk:0})}})
const ordered=plan.optimize(sample.route)
assert.equal(ordered[0],sample.route[0])
assert(plan.describe(ordered).m<=plan.describe(sample.route).m)
const split=roadTrip({graph:{path:(a,b)=>a.id===1&&b.id===2?null:{length:25,start:0,walk:0}}})
assert.equal(split.describe([1,2,3]).missed,1)
assert.deepEqual(split.optimize([1,2,3]),[1,3,2])
const deadEnd=roadTrip({graph:{path:(a,b)=>a.id===3&&b.id===2?null:{length:b.id===3?2:10,start:0,walk:0}}})
assert.deepEqual(deadEnd.optimize([1,2,3]),[1,2,3])
assert.deepEqual(new Set(ordered),new Set(sample.route))
assert.deepEqual(routes.map(r=>r.length),english.map(r=>r.length))
for(const [name,caption,list] of collections)assert(list.length>=3&&list.every(i=>shots[i]))
console.log('Six itineraries, bilingual coverage, road ordering and strict import passed')
