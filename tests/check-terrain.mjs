import {prepareTerrain} from '../src/terrain/grid.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const grid=k=>new Int16Array(Uint8Array.from(readFileSync(k+'.bin')).buffer)
const a=grid('graded'),b=grid('summits49'),tiles=prepareTerrain(a,b)
let bytes=0
for(const {positions,normals,x,z,step,min,max,far} of tiles){
 bytes+=positions.byteLength+normals.byteLength
 for(let i=0;i<129*129;i++){
  const u=x/step+i%129+384,v=z/step+Math.floor(i/129)+384
  assert.equal(positions[i],(far?b:a)[v*769+u])
  assert(positions[i]*.1>=min&&positions[i]*.1<=max)
  assert(Math.hypot(normals[i*2],normals[i*2+1])<=128)
 }
}
assert.equal(tiles.length,84)
assert(bytes<6*1048576)
console.log(tiles.length,'tiles, height reconstruction exact, compact terrain bytes',bytes)
