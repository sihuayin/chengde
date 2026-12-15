import {composeCity,terrainHeight} from '../src/core/dataset.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {alignment} from '../src/traffic/avenue.js'
import {worldIndex} from '../src/explore/network.js'
import {motor} from '../src/explore/explore.js'
const read=k=>JSON.parse(readFileSync(k+'.json','utf8')),d=composeCity(read)
const road=alignment(d.boulevard)
const paths=JSON.parse(readFileSync('paths-test.json'))
read('links48').forEach(([a,b,w,name],i)=>paths.push({id:-20-i,name,w,kind:'link',points:[a,b].map(([x,y,z])=>[x,y+.036,z])}))
const data=readFileSync('graded.bin'),a=new Int16Array(data.buffer,data.byteOffset,data.length/2)
const height=terrainHeight(a)
import {cityStreet} from './fixtures.mjs'
const {objects}=cityStreet(paths)
const index=worldIndex(d,road,paths,height,objects)
for(const o of objects)assert.ok(index.collides(o.x,o.y,o.z,.05))
for(const a of road.rows.filter(a=>a.wet>.12))assert.ok(index.collides(a.x+10.28*a.nx,a.y+.16,a.z+10.28*a.nz,.05))
console.log('Indexed',paths.length,'roads',Math.round(paths.reduce((a,b)=>a+b.length,0)/1000),'km before filtering overlaps')
function drive(id,m=1,dir=1,offset=0){
 const p=index.at(id,m,offset)
 if(dir<0)p.h+=Math.PI
 p.surface=index.nearest(p.x,p.y,p.z,true);p.drive=true;p.speed=0;p.odometer=0
 return p
}
for(const [id,m,dir,offset,len] of [[344,index.byId.get(344).length-40,1,1.88,463],[973,72,-1,0,61],[926,30,1,0,186],[977,16,1,0,99],[956,12,1,0,78],[-1,13343,1,2.4,75]]){
 const p=drive(id,m,dir,offset)
 const keys=new Set(['w'])
 for(let j=0;j<2400&&p.odometer<len;j++){motor(p,1/30,keys,index);if(p.warning)break}
 assert.ok(p.odometer>=len && !p.warning,'Failed drive at '+id+' '+p.warning)
 assert.equal(p.surface?.path.id,id===344?345:id)
 console.log(id,p.odometer.toFixed(2),p.surface?.path.id,p.warning??'pass',p.x.toFixed(1),p.z.toFixed(1))
}
function go(p,keys,until,limit=2100){
 for(let j=0;j<limit&&!until(p);j++){
  motor(p,1/60,new Set(keys),index)
  if(p.timer>0){console.log('Blocked',p.warning,p.surface?.path.id,p.x.toFixed(1),p.z.toFixed(1));return false}
 }
 return until(p)
}
function turns(p,sequence) {
 for (const [keys,until,roadId] of sequence) {
  assert.ok(go(p,keys,until),'Could not finish '+keys)
  assert.equal(p.surface.path.id,roadId)
 }
 console.log('Passed',sequence.map(s=>s[2]).join(' → '),Math.round(p.odometer)+' m')
}
for(const off of [2.4,2.48])turns(drive(-1,13343,1,off),[
 ['w',p=>p.z<593,-1],['wa',p=>p.h< -1.58,973],
 ['w',p=>p.x< -858,973],['wa',p=>p.h< -3.11,926],
 ['w',p=>p.z>811,926],['wa',p=>p.h< -4.70,977],
 ['w',p=>p.x> -800,977]
])
turns(drive(977,75,-1),[
 ['w',p=>p.x< -869,977],['wd',p=>p.h>6.27,926],
 ['w',p=>p.z<597,926],['wd',p=>p.h>7.81,973],
 ['w',p=>p.x> -782,973],['wd',p=>p.h>9.40,-1],
 ['w',p=>p.z>654,-1]
])
for(const [id,s] of [[-1,13343],[973,72],[926,55],[977,33],[-2,120]]){
 const p=drive(id,s,1,id===-1?2.48:0);p.drive=false
 assert.ok(go(p,'w',p=>p.odometer>18))
}
const sample=(x,z,drive=false)=>index.floor(x,height(x,z),z,drive)
assert.ok(index.wet(-127,1665))
assert.match(sample(-127,1665).error,/水域/)
assert.match(sample(-751,548).error,/建筑/)
assert.match(sample(-178,-793).error,/建筑/)
assert.match(sample(6070,547).error,/边界/)
assert.match(sample(-762,547,true).error,/驶出道路/)
const [x,z,w]=d.streets.parking[0]
assert.ok(index.collides(x-w/2+2.435,height(x,z),z+4.23))
const p=drive(-1,13343,1,2.48)
p.parked={x:p.x,y:p.y,z:p.z,h:p.h}
p.x+=2.21;p.drive=false
for(let j=0;j<60;j++)motor(p,1/60,new Set(['a']),index)
assert.match(p.warning,/靠近车辆/)
assert.ok(p.odometer>.8&&p.odometer<1.05)
console.log('Walks, parking, building, water and terrain boundaries passed')
import {planner,navHint} from '../src/explore/roads.js'
const graph=planner(index)
console.log('main component',new Set(graph.nodes.filter(x=>x.group===graph.major).map(x=>x.id)).size,'streets',graph.streets.size)
for(const [start,dest] of [[[-1,13343],[973,18]], [[-1,13343],[977,85]],[[-1,0],[-1,18315]],[[344,index.byId.get(344).length-38],[345,56]],[[-1,13343],[-2,53]]]){
 const v=graph.path(index.at(...start),index.at(...dest))
 assert.ok(v&&Number.isFinite(v.length)&&v.walk<8)
 console.log('route',start,dest,v?.length,v?.walk,v&&navHint(v,index.at(...start)))
}
// Verify the transition from the road deck, across the stepped apron and through Lizheng Gate.
{
 let y=index.approach(36.2)
 for(let i=0;i<=660;i++){
  let z=36.2-i*.1
  const q=index.floor(-361,y,z,false)
  assert.ok(!q.error,JSON.stringify([z,q]));assert.ok(Math.abs(q.y-y)<.39);y=q.y
 }
 assert.ok(index.collides(-358,15,-7))
 assert.ok(!index.collides(-361,15,-7))
 console.log('Lizheng Gate walk: 661 graded samples OK')
}
