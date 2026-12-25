import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {composeCity,terrainHeight} from '../src/core/dataset.js'
import {lakeTrees,lakeBroadleaf,middleTree,lakeUnderstory} from '../src/environment/lakeTrees.js'
import {weepingWillow} from '../src/environment/weepingWillow.js'
import {scenicPine} from '../src/environment/scenicPine.js'
import {gardenRoofs,sightlines} from '../src/environment/canopyClearance.js'
import {vegetationHabitat,canopyFit,plantForm} from '../src/environment/vegetation.js'
import {worldIndex} from '../src/explore/network.js'
import {alignment} from '../src/traffic/avenue.js'
import {lakeHalls,hallSteps,hallStepHeight} from '../src/buildings/lakeHallSite.js'

const data=readFileSync('graded.bin')
const height=terrainHeight(new Int16Array(data.buffer,data.byteOffset,data.byteLength/2))
const readAsset=n=>JSON.parse(readFileSync(n+'.json'))
const city=composeCity(readAsset)
const index=worldIndex(city,alignment(city.boulevard),readAsset('paths-test'),height)
const habitat=vegetationHabitat(city,height,gardenRoofs),view=sightlines()
assert.equal(lakeTrees.length,12)
for(const [i,[x,z,h,model,angle]] of lakeTrees.entries()){
 const site={...habitat.edges(x,z),corridor:view(x,z)}
 const form=plantForm(x,height(x,z),z,h,site,'grove')
 assert.equal(form.model,model)
 assert.equal(form.profile[2],angle)
 const fit=canopyFit(form,site,'grove')
 assert(fit>=.56&&fit<=1)
 if(i<2)assert.equal(fit,1)
}
const shrubs=lakeUnderstory(view)
assert.deepEqual(shrubs,lakeUnderstory(view))
assert(shrubs.length>=65)
for(const [x,z,h] of shrubs){
 assert(h>0&&h<1.5&&view(x,z)>.6*h)
 assert(!index.wet(x,z)&&!index.collides(x,height(x,z),z,.38))
}
for(const model of [19,20]){
 const tree=lakeBroadleaf(model)
 assert.deepEqual(tree,lakeBroadleaf(model))
 for(const {a,b,r,d} of tree.branches)assert([...a,...b].every(Number.isFinite)&&r>=d&&d>0)
}
const willow=weepingWillow()
for(const tree of [willow,lakeBroadleaf(19),lakeBroadleaf(20),scenicPine(3)]){
 const mid=middleTree(tree)
 assert(mid.branches.length<tree.branches.length)
 assert.equal(mid.sprigs,tree.sprigs)
 assert.deepEqual(mid.branches.filter(b=>b.trunk),tree.branches.filter(b=>b.trunk))
 if(tree===willow){
  const ends=new Set(mid.branches.map(b=>b.b))
  for(const b of tree.branches)if(b.d===.00022)assert(ends.has(b.b))
 }
}
const flights=lakeHalls.map(([x,z,,l])=>hallSteps(height,x,z,l))
for(const {x,start,end,deck,count,rise,run} of flights){
 assert(rise>.14&&rise<.17)
 assert(Math.abs(deck-(count+1)*rise-height(x,end))<1e-6)
 let previous=height(x,end)
 for(let k=count-1;k>=-1;k--){
  const z=start+(k+.5)*run,top=hallStepHeight(flights,x,z)
  const step=index.floor(x,previous,z,false)
  assert(!step.error&&Math.abs(step.y-top)<1e-6)
  previous=step.y
  assert(top>height(x,z)&&Math.abs(top-(deck-(k+1)*rise))<1e-6)
 }
 assert.equal(hallStepHeight(flights,x,end),-Infinity)
}
const read=name=>readFileSync('../src/environment/'+name)
const map=read('yanyuAO.png')
assert.equal(map.toString('ascii',1,4),'PNG')
assert.equal(map[25],2,'three independent RGB receivers')
for(const name of ['brickWalk','humus','pineBark','willowBark','branchlets']){
 for(const suffix of name==='branchlets'?['']:['','Surface']){
  const image=read(name+suffix+'.webp')
  assert.equal(image.toString('ascii',8,12),'WEBP')
  assert.equal(image.readUInt32LE(4)+8,image.length)
 }
}
console.log(lakeTrees.length,'trees,',shrubs.length,'shrubs,',flights.map(f=>f.count),'treads, AO and garden scans')
