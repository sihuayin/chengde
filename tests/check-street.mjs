import {cityStreet} from './fixtures.mjs'
import {readFileSync} from 'node:fs'
import {sidewalk,center} from '../src/buildings/sidewalk.js'
import assert from 'node:assert/strict'
const {objects,boxes}=cityStreet(JSON.parse(readFileSync('paths-test.json')))
const strips=boxes.filter(b=>b[6]===0xce9e47)
assert.equal(strips.length,43)
assert.equal(boxes.filter(b=>b[6]===0x887666).length,20)
const walk=sidewalk(()=>{})
walk.objects.push(...objects)
for(const o of objects){
 for(const [x,,z,w,,l] of strips)
  assert.ok(Math.abs(x-o.x)>=(w+o.w)/2||Math.abs(z-o.z)>=(l+o.l)/2,JSON.stringify(o))
 for(let z=o.z-o.l/2;z<=o.z+o.l/2+.1;z+=.1)for(const u of [8,10,12,14]){
  const x=center(z)+o.side*walk.lane(o.side,z,u)
  assert.ok(Math.abs(x-o.x)>=.30+o.w/2,JSON.stringify(o))
 }
}
console.log(strips.length,'paving strips and',objects.length,'physical obstacles, zero intersections')
