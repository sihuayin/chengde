import assert from 'node:assert/strict'
import {branchPoint,selectShoreCasters,shoreShadowStep} from '../src/environment/branchGeometry.js'
const a=[0,.4,0],b=[.3,.7,-.1],bend=[.01,.025,.008]
assert.deepEqual(branchPoint(a,b,0,bend),a)
assert(branchPoint(a,b,1,bend).every((v,i)=>Math.abs(v-b[i])<1e-12))
for(let i=0;i<=100;i++)assert(branchPoint(a,b,i/100,bend).every(Number.isFinite))
assert(branchPoint(a,b,.5,bend)[1]>(a[1]+b[1])/2)
const batch=(points,models)=>[points.flatMap(([x,z])=>[x,7,z,10]),[],models,models.flatMap(()=>[1,1,.4,.6])]
const roots=[[-253,-774],[-244,-766],[-238,-788],[-267,-833]]
const batches=new Map([['trees',batch([...roots,[-250,-775],[-251,-775],[-250,-776],[-240,-775],[-5,0]],
 [2,10,11,2,3,0,12,1,3])]])
const selected=selectShoreCasters(batches,roots)
assert.equal(selected.length,6,'Shadow submission is limited to four planted willows and two broadleaf trees')
assert.deepEqual(selected.slice(0,4).map(({root})=>[root[0],root[2]]),roots)
assert(selected.every(({model})=>model!==1),'Pines use their separate shadow path')
assert.deepEqual(selected,selectShoreCasters(batches,roots))
assert.equal(shoreShadowStep(20),1/30)
assert.equal(shoreShadowStep(60),1/15)
assert.equal(shoreShadowStep(110),.16)
assert(shoreShadowStep(20)<shoreShadowStep(60)&&shoreShadowStep(60)<shoreShadowStep(110))
console.log('Curved branch endpoints, finite bends and bounded deterministic shore shadow selection checked')

const planted=[[-264,-779.5],[-241,-799]]
const shoreTrees=selectShoreCasters(new Map([['grove',batch(planted,[18,17])]]),planted)
assert.deepEqual(shoreTrees.map(e=>e.model),[18,17],'Lake willow and old pine cast shadows')
