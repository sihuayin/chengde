import {palaceFrame,palaceSeconds} from '../src/cinema/palace.js'
import * as T from 'three'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shots,shotAt} from '../src/cinema/shots.js'
import {cuts,perCut,movieLength,filmFrame} from '../src/cinema/route.js'
import {resortFrame,resortSeconds} from '../src/cinema/resort.js'
const cam=new T.PerspectiveCamera(55,16/9,.1,32000),focus=new T.Vector3()
const src=readFileSync('../src/ui/ui.js','utf8')
const lists=src.split('const sets=[')[1].split('for(const [name,ids] of sets)')[0]
const slots=[...lists.matchAll(/\[([0-9,]+)\]/g)].flatMap(m=>m[1].split(',').map(Number)).sort((a,b)=>a-b)
assert.deepEqual(slots,Array.from({length:121},(_,i)=>i))
assert.equal(shots.length,121)
assert.equal(new Set(shots.map(x=>x[0])).size,121)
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
console.log('121 unique named views in five groups, landscape and portrait. 7200 finite film key samples, last 480-frame season sequence 0 to 3.')

// Check film framing and state on both sides of each cut, including the exact end.
for(const aspect of [16/9,390/844]){
 cam.aspect=aspect
 const visited=new Map(),settings={cut(index){this.index=index}}
 for(let frame=0;frame<=resortSeconds*24;frame++){
  const {i,args}=resortFrame(frame/24,cam,focus,settings)
  assert([cam.fov,...cam.position,...focus,...args.filter(x=>typeof x==='number')].every(Number.isFinite))
  assert(cam.position.distanceTo(focus)>1)
  assert(cam.fov>30&&cam.fov<80)
  visited.set(settings.index,i)
 }
 assert.deepEqual([...visited.values()],[1,5,69,69,120,44,12,13,71])
}
console.log('Nine Mountain Resort cuts in landscape and portrait, including last frame.')

for(const aspect of [16/9,390/844]){
 cam.aspect=aspect
 let previous=Infinity
 const stages=new Set()
 for(let i=0;i<=palaceSeconds*24;i++){
  const frame=palaceFrame(i/24,cam,focus,{cut:index=>assert.equal(index,240)})
  stages.add(frame.title)
  assert(cam.position.z<=previous)
  assert(previous===Infinity||previous-cam.position.z<.11)
  previous=cam.position.z
  assert([cam.fov,...cam.position,...focus].every(Number.isFinite))
  if(cam.position.z< -44&&cam.position.z> -48){
   assert(Math.abs(cam.position.x+362)<.85)
   assert(cam.position.y>17.8&&cam.position.y<20.9)
  }
 }
 assert.equal(stages.size,3)
}
console.log('The continuous 20-second palace route crosses the open entrance in landscape and portrait.')
