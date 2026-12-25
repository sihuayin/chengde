import assert from 'node:assert/strict'
import {crownKinds,crownForms,crownAtlasRows} from '../src/environment/crownForms.js'
import {gardenRoofs,sightlines} from '../src/environment/canopyClearance.js'
import {canopyFit,plantForm,treeDensity,vegetationHabitat} from '../src/environment/vegetation.js'
import {jinshanPines} from '../src/buildings/jinshanSite.js'
import {weepingWillow} from '../src/environment/weepingWillow.js'
import {yanyuPine,yanyuWillow} from '../src/buildings/yanyuSite.js'
import {scenicPine} from '../src/environment/scenicPine.js'
import {pineViewPair,pineViewCount,pineViewRows,pineViewColumns,pineProjection,pineHeightAt} from '../src/environment/pineViews.js'
import {jinshanMeadow} from '../src/environment/jinshanMeadow.js'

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
for(const h of [0,.12,.5,.93,1.04]){
 const uv=pineProjection.base+h*pineProjection.scale
 assert(Math.abs(pineHeightAt(uv)-h)<1e-12,'Atlas roots and crown tips must retain near-tree height before wind and lean')
}
assert.equal(pineViewRows*pineViewColumns,4*pineViewCount)
for(let i=-800;i<=800;i++){
 const angle=i*Math.PI/400,a=pineViewPair(angle),b=pineViewPair(angle+Math.PI*2)
 assert(a.first>=0&&a.first<pineViewCount&&a.second===(a.first+1)%pineViewCount&&a.blend>=0&&a.blend<1)
 const cyclic=(a.first+a.blend-b.first-b.blend+pineViewCount)%pineViewCount
 assert(cyclic<1e-10||Math.abs(cyclic-pineViewCount)<1e-10,'Azimuth interpolation must be continuous through a full turn')
}
assert.equal(crownKinds.length,crownForms.length)
assert(crownKinds.length<=4*crownAtlasRows&&crownKinds.length>4*(crownAtlasRows-1),'Every crown must fit a complete atlas cell')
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
 const hero=x===41&&z===-866
 assert.equal(tree.model,hero?17:14+shape,'Only the selected rear pine receives the authored sample crown')
 const opening=[.08,2.34,4.14][shape]-tree.profile[2]
 const inward=Math.atan2(53-x,-856-z)
 assert(Math.abs(Math.sin(opening-inward))<1e-8,'Crown openings must face the pavilion')
 assert.deepEqual(tree,plantForm(x,7.7,z,h,open,'pine'))
 assert(Math.hypot(x-53,z+856)>h*.40,'Tall scenic pines must retain a roof and entry sightline')
 const {branches,sprigs}=scenicPine(hero?3:shape)
 assert(branches.length*10+sprigs.length*4<(hero?6500:3600),'Each scenic pine must stay within its individual branch budget')
 assert.deepEqual(scenicPine(hero?3:shape),{branches,sprigs})
 assert(branches.flatMap(({a,b,r,d})=>[...a,...b,r,d]).every(Number.isFinite))
 assert(sprigs.flatMap(({a,b,width,turn,retention})=>[...a,...b,width,turn,retention]).every(Number.isFinite))
 for(const {a,b,width} of sprigs){
  for(const p of [a,b]){
   assert(p[1]>.4&&p[1]<1.12,'The mature crown must remain above its open lower trunk')
   assert(Math.hypot(p[0],p[2])+width/2<.54,'Scenic foliage must fit the shared near/far crown envelope')
   const [sx,sz,angle,seed]=tree.profile,lean=(seed-.5)*.12
   const u=(p[0]+lean*p[1]*p[1])*sx,v=(p[2]+(seed-.5)*.078*p[1]*p[1])*sz
   const px=x+tree.height*(Math.cos(angle)*u-Math.sin(angle)*v)
   const pz=z+tree.height*(Math.sin(angle)*u+Math.cos(angle)*v)
   const py=7.7+tree.height*p[1],pad=tree.height*width*.5
   for(const [base,wide,deep] of [[4.68,17,15.5],[9.60,13.8,12.6],[14.26,11.2,10.3]]){
    if(Math.abs(py-(15.7+base))<pad+.6)assert(Math.abs(px-53)>wide/2+pad||Math.abs(pz+856)>deep/2+pad,
     'Scenic needle clusters must remain clear of the pavilion roof envelope')
   }
  }
 }
}
assert.equal(jinshanMeadow(-250,-770,1.2),1.2,'Other gardens retain their grass scale')
assert.equal(jinshanMeadow(53,-832,1.2),0,'Keep the stair arrival free of high grass')
for(const [x,z] of jinshanPines)assert.equal(jinshanMeadow(x,z,1.2),0,'Bare root collars stay clear')
const meadow=Array.from({length:100},(_,i)=>jinshanMeadow(25+i*.55,-822-i*.23,1.2))
assert(meadow.some(n=>n===0)&&meadow.some(n=>n>0))
assert(meadow.every(n=>Number.isFinite(n)&&n>=0&&n<=1.2*.49),'Keep scenic grass below the original tall clumps')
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

const treeSite=[yanyuPine,yanyuWillow]
for(const [i,[x,z,h]] of treeSite.entries()){
 const placement=i?'willow':'pine'
 const form=plantForm(x,7,z,h,open,placement)
 assert.equal(form.model,17+i)
 assert.equal(crownKinds[form.model],form.kind)
 assert.equal(canopyFit(form,open,placement),1)
 const {branches,sprigs}=i?weepingWillow():scenicPine(3)
 const [w,d,angle]=form.profile
 const positions=[...branches,...sprigs].flatMap(s=>[s.a,s.b])
 for(const [a,b,c] of positions){
  const X=x+263+h*(a*w*Math.cos(angle)-c*d*Math.sin(angle))
  const Z=z+807+h*(a*w*Math.sin(angle)+c*d*Math.cos(angle))
  assert(Number.isFinite(b)&& (i?Z>20:X>17.5),'Crown outside path and terrace')
 }
 if(i){
  assert.deepEqual(weepingWillow(),{branches,sprigs})
  assert.equal(branches.filter(s=>s.trunk).length,4)
  assert(sprigs.some(({b})=>b[0]<-.3&&b[1]<.15),'Long shoots toward the lake')
  assert(branches.length*10+sprigs.length*4+72<16000)
 }
}
