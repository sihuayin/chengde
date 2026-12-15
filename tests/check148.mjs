import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shots,shotAt} from '../src/cinema/shots.js'
import {cuts,perCut,movieLength,filmFrame} from '../src/cinema/route.js'
const cam=new T.PerspectiveCamera(55,16/9,.1,32000),focus=new T.Vector3()
const src=readFileSync('../src/ui/ui.js','utf8')
const lists=src.split('const sets=[')[1].split('for(const [name,ids] of sets)')[0]
const slots=[...lists.matchAll(/\[([0-9,]+)\]/g)].flatMap(m=>m[1].split(',').map(Number)).sort((a,b)=>a-b)
assert.deepEqual(slots,Array.from({length:120},(_,i)=>i))
assert.equal(shots.length,120)
assert.equal(new Set(shots.map(x=>x[0])).size,120)
assert.equal(cuts.length,60);assert.equal(perCut,120);assert.equal(movieLength,7200)
for(const aspect of [16/9,390/844]){
 cam.aspect=aspect
 for(const i of slots)for(const t of [0,.4,1]){
  shotAt(i,t,cam,focus)
  assert([cam.fov,...cam.position,...focus,...cam.quaternion].every(Number.isFinite))
  assert(cam.position.distanceTo(focus)>1)
 }
}
cam.aspect=16/9
let prev=-1
for(let n=0;n<movieLength;n++){
 const row=filmFrame(n,cam,focus,shots)
 assert([row.light,row.season,row.rain,row.dawn,cam.fov,...cam.position,...focus].every(Number.isFinite))
 assert(row.season>=0&&row.season<=3)
 if(n>=6480&&n<6960){
  assert(row.season>=prev);prev=row.season
 }
}
assert.equal(prev,3)
console.log('120 unique named views in five groups, landscape and portrait. 7200 finite film key samples, last 480-frame season sequence 0 to 3.')
