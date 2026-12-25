import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {composeCity,terrainHeight} from '../src/core/dataset.js'
import {alignment} from '../src/traffic/avenue.js'
import {worldIndex} from '../src/explore/network.js'
import {lakeTower,lakeTowerBase} from '../src/buildings/gardenBridge.js'
import {yanyuCourt,yanyuWalkHeight,pathAxis,yanyuPath,yanyuPathHeight} from '../src/buildings/yanyuSite.js'

import {shoreSections,yanyuWater,yanyuBank} from '../src/buildings/yanyuBank.js'

const read=k=>JSON.parse(readFileSync(k+'.json','utf8'))
const d=composeCity(read),grid=readFileSync('graded.bin')
const height=terrainHeight(new Int16Array(grid.buffer,grid.byteOffset,grid.length/2))
// The south bank has two runs. The second run uses a cumulative
// station but its remaining length is local to that run.
const sections=shoreSections(d.water,height)
assert(Math.abs(sections.at(-1).s-28.808)<.002)
assert.equal(sections[0].width,1.85)
assert.equal(sections.at(-1).width,1.85)
for(const [i,r] of sections.entries()){
 assert(r.width>=1.85&&r.width<3.6)
 assert.equal(r.ground,height(r.x+r.dx*r.width,r.z+r.dz*r.width))
 if(i)assert(r.s>sections[i-1].s&&Math.abs(r.width-sections[i-1].width)<.72)
}
const lake=yanyuWater(d.water)
function checkBank(modelled){
 let covered=0
 yanyuBank({modelled,height,water:lake,flush(){},plant(){},quad(a,b,c,d){
  if([a,b,c,d].every(([x,y,z])=>x< -270&&z> -791&&z< -783))covered++
 }})
 return covered
}
assert(checkBank(false)>0)
assert.equal(checkBank(true),0,'No duplicate legacy coping behind the model')
const index=worldIndex(d,alignment(d.boulevard),read('paths-test'),height)
const level=lakeTowerBase(height),c=yanyuCourt
const end=c.landingEnd+c.run*c.steps
for(const dx of [-2.34,0,2.34]){
 const x=lakeTower.x+dx
 let y=height(x,lakeTower.z+end+.06)
 for(let i=0;i<=148;i++){
  const z=lakeTower.z+end+.06-i*.08
  const floor=index.floor(x,y,z,false)
  assert(!floor.error,floor.error+' at '+[x,z])
  assert(Math.abs(y-floor.y)<.19,'No jump at the stair foot or landing')
  y=floor.y
 }
 assert.equal(y,level+c.paving)
}
for(const [x,z] of [[0,end+.01],[c.stairHalf+c.cheek+.01,end-.15],[7,12],[18,0],[0,-11]]){
 assert.equal(yanyuWalkHeight(lakeTower.x+x,lakeTower.z+z,level),-Infinity)
}
// Walk from the actual arrival, then turn north towards the porch.
for(const offset of [-.69,0,.69]){
 let y=height(-246,-791)
 for(let j=0;j<=170;j++){
  const dx=17-j*.1,x=lakeTower.x+dx,z=lakeTower.z+pathAxis(dx)+offset
  const step=index.floor(x,y,z,false)
  assert(!step.error,step.error+' at '+[x,z])
  assert(Math.abs(step.y-y)<(j?.04:.22))
  assert(Math.abs(step.y-height(x,z)-yanyuPath.lift)<.001)
  y=step.y
 }
 for(let z=pathAxis(0)+offset;z>=6;z-=.08){
  const step=index.floor(lakeTower.x,y,lakeTower.z+z,false)
  assert(!step.error&&Math.abs(step.y-y)<.19)
  y=step.y
 }
 assert.equal(y,level+c.paving)
}
for(const [x,z] of [[0,end-.02],[17,14.8],[19,16],[-3.05,18]]){
 assert.equal(yanyuPathHeight(lakeTower.x+x,lakeTower.z+z,5),-Infinity)
}
console.log('Yanyu landing, garden walk and three continuous pedestrian approaches checked')
