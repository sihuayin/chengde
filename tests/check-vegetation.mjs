import assert from 'node:assert/strict'
import {crownKinds} from '../src/environment/crownForms.js'
import {gardenRoofs,sightlines} from '../src/environment/canopyClearance.js'
import {canopyFit,plantForm,treeDensity,vegetationHabitat} from '../src/environment/vegetation.js'
import {jinshanPines} from '../src/buildings/jinshanSite.js'

const square=(x,z,w)=>[[x,z],[x+w,z],[x+w,z+w],[x,z+w]]
const data={
 water:[[square(-80,-36,53),square(-70,-22,16)]],
 buildings:[[2,0,[square(28,-19,31)]],[1,0,[square(104,-9,11)]]],
 boulevard:{hide:[1]},
 districts:{use:[0,0]}
}
const habitat=vegetationHabitat(data,(x,z)=>x>150?185-.014*(x-192)**2:20)
assert.deepEqual(habitat.edges(-60,-18),{shore:4,building:19})
assert.equal(habitat.edges(-84,-15).shore,4)
assert.equal(habitat.edges(42,-8).building,0)
assert.equal(habitat.edges(62,-8).building,3)
assert.equal(habitat.edges(108,-6).building,19)

const open={shore:28,building:19,grove:0,exposed:0}
assert.equal(treeDensity({...open,building:2},.1,9),0)
assert(treeDensity({...open,shore:3},.1,9)<treeDensity({...open,shore:12},.1,9))
assert(treeDensity({...open,shore:12},.1,9)<treeDensity(open,.1,9))
const crest=habitat.site(192,185,10)
assert(crest.exposed>.95)
assert(treeDensity(crest,.1,9)<treeDensity({...crest,exposed:0},.1,9))
assert(treeDensity(open,.62,9)<treeDensity(open,.21,9))

const samples=Array.from({length:32},(_,i)=>plantForm(120+i*.71,19,28,1.8,open,'shrub'))
assert(samples.every(tree=>tree.kind===4&&tree.profile[0]>0&&tree.profile[1]>0))
assert(new Set(samples.map(tree=>tree.profile[2])).size===samples.length)
assert(Math.max(...samples.map(tree=>tree.height))-Math.min(...samples.map(tree=>tree.height))>.7)
assert(new Set(samples.map(tree=>tree.tint.join())).size===samples.length)
assert.deepEqual(samples[4],plantForm(120+4*.71,19,28,1.8,open,'shrub'))
assert.equal(plantForm(0,80,0,8,open,'pine').kind>=5,true)
for(const [x,z,h,shape] of jinshanPines){
 const tree=plantForm(x,7.7,z,h,open,'pine')
 assert.equal(tree.kind,5+shape)
 const opening=[.08,2.34,4.14][shape]-tree.profile[2]
 const inward=Math.atan2(53-x,-856-z)
 assert(Math.abs(Math.sin(opening-inward))<1e-8,'Crown openings must face the pavilion')
 assert.deepEqual(tree,plantForm(x,7.7,z,h,open,'pine'))
}
const willow=Array.from({length:48},(_,i)=>plantForm(-265+i*.51,7,-820,11,open,'willow'))
assert.deepEqual([...new Set(willow.map(({model})=>model))].sort((a,b)=>a-b),[2,10,11])
assert(willow.every(({kind,model})=>kind===2&&crownKinds[model]===kind))
const tree=willow[0]
assert.equal(canopyFit(tree,open,'willow'),1)
assert.equal(canopyFit(tree,{...open,building:1},'willow'),0)
assert.equal(canopyFit(tree,{...open,corridor:-1},'willow'),0)
assert(canopyFit(tree,{...open,shore:2},'willow')<canopyFit(tree,{...open,shore:8},'willow'))
const view=sightlines()
assert(view(-304,-785)<0)
assert(view(-213,1634)<0)
assert.equal(view(900,900),20)
const gardens=vegetationHabitat(data,()=>0,gardenRoofs)
assert.equal(gardens.edges(-257,-807).building,0)
assert.equal(gardens.edges(-529,-1274).building,0)
console.log('Crown families, stable plant variation, shore and eave clearance, and approach sightlines checked')
